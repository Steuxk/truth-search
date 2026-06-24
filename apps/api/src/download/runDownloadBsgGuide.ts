import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { repositoryRoot, toRepositoryRelativePath } from "../ingestion/paths.js";

type Logger = {
  info: (message: string) => void;
  warn: (message: string) => void;
};

type TocEntry = {
  order: number;
  title: string;
  url: string;
  fileName: string;
};

type DownloadOptions = {
  guideUrl: string;
  outputDirectory: string;
  delayMs: number;
  dryRun: boolean;
  force: boolean;
  retries: number;
  logger: Logger;
};

const DEFAULT_GUIDE_URL = "https://bsg.tjc.org/tjc_bsg_guide/genesis/";
const DEFAULT_OUTPUT_ROOT = path.join(repositoryRoot, "data/raw-documents/tjc-bsg-guides");
const USER_AGENT = "truth-search-local-import/0.1 (+https://bsg.tjc.org/)";

try {
  const options = parseArgs(process.argv.slice(2));
  const result = await downloadBsgGuide(options);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}

async function downloadBsgGuide(options: DownloadOptions) {
  const guideHtml = await fetchHtml(options.guideUrl, options.retries);
  const guideTitle = getGuideTitle(guideHtml) ?? getGuideSlug(options.guideUrl);
  const entries = extractTocEntries(guideHtml, options.guideUrl);

  if (entries.length === 0) {
    throw new Error(`No table-of-contents links were found at ${options.guideUrl}`);
  }

  options.logger.info(`Found ${entries.length} TOC page(s) for ${guideTitle}`);

  if (!options.dryRun) {
    await mkdir(options.outputDirectory, { recursive: true });
  }

  const downloadedEntries = [];

  for (const entry of entries) {
    options.logger.info(`${options.dryRun ? "Would download" : "Downloading"} ${entry.url}`);

    if (options.dryRun) {
      downloadedEntries.push(entry);
      continue;
    }

    const outputPath = path.join(options.outputDirectory, entry.fileName);

    if (!options.force && (await fileExists(outputPath))) {
      options.logger.info(`Skipping existing ${toRepositoryRelativePath(outputPath)}`);
      downloadedEntries.push({
        ...entry,
        sourceFilePath: toRepositoryRelativePath(outputPath)
      });
      continue;
    }

    const html = await fetchHtml(entry.url, options.retries);
    await writeFile(outputPath, html, "utf8");
    downloadedEntries.push({
      ...entry,
      sourceFilePath: toRepositoryRelativePath(outputPath)
    });

    if (options.delayMs > 0) {
      await sleep(options.delayMs);
    }
  }

  const manifest = {
    source: "tjc_bsg",
    guideTitle,
    guideUrl: options.guideUrl,
    downloadedAt: new Date().toISOString(),
    outputDirectory: toRepositoryRelativePath(options.outputDirectory),
    pageCount: downloadedEntries.length,
    pages: downloadedEntries
  };

  if (!options.dryRun) {
    await writeFile(path.join(options.outputDirectory, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  }

  return manifest;
}

function parseArgs(args: string[]): DownloadOptions {
  let guideUrl = process.env.BSG_GUIDE_URL ?? DEFAULT_GUIDE_URL;
  let outputRoot = process.env.BSG_OUTPUT_ROOT ?? DEFAULT_OUTPUT_ROOT;
  let outputDirectory: string | undefined;
  let delayMs = Number.parseInt(process.env.BSG_DOWNLOAD_DELAY_MS ?? "250", 10);
  let retries = Number.parseInt(process.env.BSG_DOWNLOAD_RETRIES ?? "3", 10);
  let dryRun = false;
  let force = false;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }

    if (arg === "--guide-url") {
      guideUrl = requireValue(args, index);
      index += 1;
      continue;
    }

    if (arg === "--guide") {
      const guideSlug = slugify(requireValue(args, index));
      guideUrl = `https://bsg.tjc.org/tjc_bsg_guide/${guideSlug}/`;
      index += 1;
      continue;
    }

    if (arg === "--output-root") {
      outputRoot = requireValue(args, index);
      index += 1;
      continue;
    }

    if (arg === "--output-dir") {
      outputDirectory = requireValue(args, index);
      index += 1;
      continue;
    }

    if (arg === "--delay-ms") {
      delayMs = Number.parseInt(requireValue(args, index), 10);
      index += 1;
      continue;
    }

    if (arg === "--retries") {
      retries = Number.parseInt(requireValue(args, index), 10);
      index += 1;
      continue;
    }

    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }

    if (arg === "--force") {
      force = true;
      continue;
    }

    if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    }

    guideUrl = arg;
  }

  if (!Number.isFinite(delayMs) || delayMs < 0) {
    throw new Error("--delay-ms must be a non-negative integer");
  }

  if (!Number.isFinite(retries) || retries < 0) {
    throw new Error("--retries must be a non-negative integer");
  }

  const normalizedGuideUrl = normalizeGuideUrl(guideUrl);
  const resolvedOutputDirectory = path.resolve(
    outputDirectory ?? path.join(outputRoot, getGuideSlug(normalizedGuideUrl))
  );

  return {
    guideUrl: normalizedGuideUrl,
    outputDirectory: resolvedOutputDirectory,
    delayMs,
    dryRun,
    force,
    retries,
    logger: console
  };
}

function requireValue(args: string[], index: number) {
  const value = args[index + 1];

  if (!value || value.startsWith("-")) {
    throw new Error(`Missing value for ${args[index]}`);
  }

  return value;
}

function normalizeGuideUrl(rawUrl: string) {
  const url = new URL(rawUrl);
  url.hash = "";
  return url.href;
}

async function fetchHtml(url: string, retries: number) {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "User-Agent": USER_AGENT
        }
      });

      if (!response.ok) {
        const retryable = response.status === 429 || response.status >= 500;

        if (retryable && attempt < retries) {
          await sleep(backoffDelayMs(attempt));
          continue;
        }

        throw new Error(`Could not download ${url}: HTTP ${response.status}`);
      }

      const contentType = response.headers.get("content-type") ?? "";

      if (!contentType.includes("text/html")) {
        throw new Error(`Expected HTML from ${url}, received ${contentType || "unknown content type"}`);
      }

      return response.text();
    } catch (error) {
      lastError = error;

      if (attempt < retries) {
        await sleep(backoffDelayMs(attempt));
        continue;
      }
    }
  }

  if (lastError instanceof Error) {
    throw lastError;
  }

  throw new Error(`Could not download ${url}`);
}

function extractTocEntries(html: string, guideUrl: string): TocEntry[] {
  const guideHost = new URL(guideUrl).host;
  const seenUrls = new Set<string>();
  const links = [...html.matchAll(/<a\b[^>]*\bhref=(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi)];
  const entries: TocEntry[] = [];

  for (const match of links) {
    const anchorHtml = match[0] ?? "";

    if (!/\bclass=(["'])[^"']*\btoc-item\b[^"']*\1/i.test(anchorHtml)) {
      continue;
    }

    const href = decodeHtml(match[2] ?? "").trim();
    const title = decodeHtml(stripTags(match[3] ?? "")).replace(/\s+/g, " ").trim();

    if (!href || href.startsWith("#") || !title) {
      continue;
    }

    const url = new URL(href, guideUrl);
    url.hash = "";

    if (url.host !== guideHost || !isBsgContentUrl(url)) {
      continue;
    }

    const canonicalUrl = url.href;

    if (seenUrls.has(canonicalUrl)) {
      continue;
    }

    seenUrls.add(canonicalUrl);
    entries.push({
      order: entries.length + 1,
      title,
      url: canonicalUrl,
      fileName: `${String(entries.length + 1).padStart(3, "0")}-${slugify(title)}.html`
    });
  }

  return entries;
}

function isBsgContentUrl(url: URL) {
  return /^\/tjc_bsg_(?:guide|lesson)\//.test(url.pathname);
}

function getGuideTitle(html: string) {
  const h2 = html.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1];
  const title = h2 ? decodeHtml(stripTags(h2)).replace(/\s+/g, " ").trim() : "";
  return title || undefined;
}

function getGuideSlug(guideUrl: string) {
  const url = new URL(guideUrl);
  const parts = url.pathname.split("/").filter(Boolean);
  return slugify(parts.at(-1) ?? "guide");
}

function stripTags(html: string) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ");
}

function decodeHtml(text: string) {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function sleep(delayMs: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

function backoffDelayMs(attempt: number) {
  return 500 * 2 ** attempt;
}

async function fileExists(filePath: string) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function printHelp() {
  console.log(`Download TJC Bible Study Guide table-of-contents pages.

Usage:
  npm run download:bsg-guide -w @truth-search/api
  npm run download:bsg-guide -w @truth-search/api -- --guide matthew
  npm run download:bsg-guide -w @truth-search/api -- --guide-url https://bsg.tjc.org/tjc_bsg_guide/genesis/

Options:
  --guide <slug>        Download https://bsg.tjc.org/tjc_bsg_guide/<slug>/
  --guide-url <url>     Download a specific guide URL
  --output-root <path>  Root folder for guide folders
  --output-dir <path>   Exact output folder
  --delay-ms <ms>       Delay between page downloads, default 250
  --retries <count>     Retry failed requests, default 3
  --force               Re-download files that already exist
  --dry-run             Print manifest without writing files
`);
}
