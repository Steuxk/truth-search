import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { repositoryRoot, toRepositoryRelativePath } from "../ingestion/paths.js";

const DEFAULT_OUTPUT_DIRECTORY = path.join(repositoryRoot, "data/raw-documents/tjc-sg-doctrine-articles");

type DownloadedPage = {
  title: string;
  url: string;
  fileName: string;
  sourceFilePath: string;
  downloadedAt: string;
};

const urls = parseUrls(process.argv.slice(2));

if (urls.length === 0) {
  console.error("Usage: npm run download:tjc-sg-doctrine -w @truth-search/api -- --url https://tjc.sg/en/read/should-infants-be-baptised");
  process.exitCode = 1;
} else {
  const outputDirectory = path.resolve(process.env.TJC_SG_DOCTRINE_ARTICLES_DIR ?? DEFAULT_OUTPUT_DIRECTORY);
  await mkdir(outputDirectory, { recursive: true });

  const pages: DownloadedPage[] = [];

  for (const url of urls) {
    console.log(`Downloading ${url}`);
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Could not download ${url}: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();
    const title = extractTitle(html) ?? titleFromUrl(url);
    const fileName = `${slugFromUrl(url)}.html`;
    const absolutePath = path.join(outputDirectory, fileName);
    await writeFile(absolutePath, html, "utf8");

    pages.push({
      title,
      url,
      fileName,
      sourceFilePath: toRepositoryRelativePath(absolutePath),
      downloadedAt: new Date().toISOString()
    });
  }

  const manifestPath = path.join(outputDirectory, "manifest.json");
  const existingManifest = await readExistingManifest(manifestPath);
  const pageMap = new Map<string, DownloadedPage>();

  for (const page of existingManifest.pages ?? []) {
    if (isDownloadedPage(page)) {
      pageMap.set(page.sourceFilePath, page);
    }
  }

  for (const page of pages) {
    pageMap.set(page.sourceFilePath, page);
  }

  const manifest = {
    source: "tjc.sg - Doctrine",
    downloadedAt: new Date().toISOString(),
    outputDirectory: toRepositoryRelativePath(outputDirectory),
    pageCount: pageMap.size,
    pages: [...pageMap.values()].sort((left, right) => left.sourceFilePath.localeCompare(right.sourceFilePath))
  };

  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(JSON.stringify(manifest, null, 2));
}

function parseUrls(args: string[]) {
  const parsedUrls: string[] = [];

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--url") {
      const value = args[index + 1];
      if (value) {
        parsedUrls.push(value);
        index += 1;
      }
      continue;
    }

    if (arg?.startsWith("--url=")) {
      parsedUrls.push(arg.slice("--url=".length));
      continue;
    }

    if (arg && /^https?:\/\//i.test(arg)) {
      parsedUrls.push(arg);
    }
  }

  return parsedUrls;
}

async function readExistingManifest(manifestPath: string): Promise<{ pages?: unknown[] }> {
  try {
    return JSON.parse(await readFile(manifestPath, "utf8")) as { pages?: unknown[] };
  } catch {
    return {};
  }
}

function extractTitle(html: string) {
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if (heading) {
    return htmlToText(heading);
  }

  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  return title ? htmlToText(title).replace(/\s*\|\s*True Jesus Church Singapore\s*$/i, "") : null;
}

function titleFromUrl(url: string) {
  return slugFromUrl(url)
    .split("-")
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

function slugFromUrl(url: string) {
  const parsedUrl = new URL(url);
  const slug = parsedUrl.pathname.split("/").filter(Boolean).at(-1);
  return slug?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "doctrine";
}

function htmlToText(html: string) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function isDownloadedPage(value: unknown): value is DownloadedPage {
  if (!value || typeof value !== "object") {
    return false;
  }

  const page = value as Partial<DownloadedPage>;
  return (
    typeof page.title === "string" &&
    typeof page.url === "string" &&
    typeof page.fileName === "string" &&
    typeof page.sourceFilePath === "string" &&
    typeof page.downloadedAt === "string"
  );
}
