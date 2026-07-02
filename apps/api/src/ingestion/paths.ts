import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");

export const processedDirectories = {
  debug: path.join(repositoryRoot, "data/processed/debug"),
  extracted: path.join(repositoryRoot, "data/processed/extracted"),
  cleaned: path.join(repositoryRoot, "data/processed/cleaned"),
  parsed: path.join(repositoryRoot, "data/processed/parsed"),
  review: path.join(repositoryRoot, "data/processed/review"),
  approved: path.join(repositoryRoot, "data/processed/approved"),
  imported: path.join(repositoryRoot, "data/processed/imported")
};

export const trcMeetingMinutesPaths = {
  sourcePdfPath: "data/raw-documents/1988-2025 USGA TRC Meeting Minutes (English).pdf",
  legacyExtractedTextPath: path.join(
    repositoryRoot,
    "data/processed/debug/1988-2025-USGA-TRC-Meeting-Minutes-English.extracted.txt"
  ),
  extractedTextPath: path.join(
    processedDirectories.extracted,
    "1988-2025-USGA-TRC-Meeting-Minutes-English.extracted.txt"
  ),
  cleanedTextPath: path.join(processedDirectories.cleaned, "1988-2025-USGA-TRC-Meeting-Minutes-English.cleaned.txt"),
  parsedMeetingsPath: path.join(processedDirectories.parsed, "1988-2025-USGA-TRC-Meeting-Minutes-English.meetings.json"),
  parsedProposalsPath: path.join(processedDirectories.parsed, "1988-2025-USGA-TRC-Meeting-Minutes-English.proposals.json"),
  reviewJsonPath: path.join(processedDirectories.review, "1988-2025-USGA-TRC-Meeting-Minutes-English.review.json"),
  reviewMarkdownPath: path.join(processedDirectories.review, "1988-2025-USGA-TRC-Meeting-Minutes-English.review.md"),
  approvedJsonPath: path.join(processedDirectories.approved, "1988-2025-USGA-TRC-Meeting-Minutes-English.review.json"),
  importedJsonPath: path.join(processedDirectories.imported, "1988-2025-USGA-TRC-Meeting-Minutes-English.imported.json")
};

export const iaTrcResolutionsPaths = {
  sourcePdfPath: "data/raw-documents/IA TRC Resolutions (English) - 2025 Edition.pdf",
  legacyExtractedTextPath: path.join(processedDirectories.debug, "IA-TRC-Resolutions-English-2025-Edition.extracted.txt"),
  extractedTextPath: path.join(processedDirectories.extracted, "IA-TRC-Resolutions-English-2025-Edition.extracted.txt"),
  cleanedTextPath: path.join(processedDirectories.cleaned, "IA-TRC-Resolutions-English-2025-Edition.cleaned.txt"),
  parsedSectionsPath: path.join(processedDirectories.parsed, "IA-TRC-Resolutions-English-2025-Edition.sections.json"),
  parsedResolutionsPath: path.join(processedDirectories.parsed, "IA-TRC-Resolutions-English-2025-Edition.resolutions.json"),
  reviewJsonPath: path.join(processedDirectories.review, "IA-TRC-Resolutions-English-2025-Edition.review.json"),
  reviewMarkdownPath: path.join(processedDirectories.review, "IA-TRC-Resolutions-English-2025-Edition.review.md"),
  approvedJsonPath: path.join(processedDirectories.approved, "IA-TRC-Resolutions-English-2025-Edition.review.json"),
  importedJsonPath: path.join(processedDirectories.imported, "IA-TRC-Resolutions-English-2025-Edition.imported.json")
};

export const offeringFeastPaths = {
  sourceMarkdownPath: "data/raw-documents/offering_feast.md",
  extractedTextPath: path.join(processedDirectories.extracted, "Offering-and-Feast.extracted.txt"),
  cleanedTextPath: path.join(processedDirectories.cleaned, "Offering-and-Feast.cleaned.txt"),
  parsedSectionsPath: path.join(processedDirectories.parsed, "Offering-and-Feast.sections.json"),
  reviewJsonPath: path.join(processedDirectories.review, "Offering-and-Feast.review.json"),
  reviewMarkdownPath: path.join(processedDirectories.review, "Offering-and-Feast.review.md"),
  approvedJsonPath: path.join(processedDirectories.approved, "Offering-and-Feast.review.json"),
  importedJsonPath: path.join(processedDirectories.imported, "Offering-and-Feast.imported.json")
};

export async function ensureProcessedDirectories() {
  await Promise.all(Object.values(processedDirectories).map((directory) => mkdir(directory, { recursive: true })));
}

export function resolveFromRepositoryRoot(filePath: string) {
  return path.isAbsolute(filePath) ? filePath : path.resolve(repositoryRoot, filePath);
}

export function toRepositoryRelativePath(filePath: string) {
  return path.isAbsolute(filePath) ? path.relative(repositoryRoot, filePath) : filePath;
}
