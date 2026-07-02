export type IngestionProfileName = "trc_meeting_minutes" | "ia_trc_resolutions" | "tjc_org_article" | "offering_feast";

export type IngestionWarningCode =
  | "meeting_missing_date"
  | "proposal_missing_title"
  | "proposal_missing_resolution"
  | "proposal_suspiciously_short"
  | "proposal_extremely_long"
  | "content_missing_heading"
  | "content_suspiciously_short"
  | "content_extremely_long"
  | "duplicate_proposal_id"
  | "resolution_marker_unattached"
  | "page_range_missing"
  | "unknown_section_type";

export type IngestionWarning = {
  code: IngestionWarningCode;
  message: string;
  meetingIndex?: number;
  proposalIndex?: number;
  unitId?: string;
};

export type DocumentUnitChunk = {
  chunkIndex: number;
  chunkText: string;
  heading: string | null;
  topic: string | null;
  excerpt: string;
  metadata: {
    profile: IngestionProfileName;
    source_type?: string;
    source_name?: string;
    source_priority?: string;
    source_line?: string;
    source_pdf: string;
    unit_type: "proposal" | "resolution" | "outline_section";
    unit_id: string;
    meeting_index: number;
    meeting_title: string;
    meeting_date: string | null;
    meeting_location: string | null;
    proposal_index: number;
    proposal_local_index: number;
    proposal_id: string | null;
    proposal_title: string | null;
    source_reference?: string | null;
    section_id?: string | null;
    section_title?: string | null;
    page_start: number | null;
    page_end: number | null;
    section_type: "proposal" | "resolution" | "outline_section";
    chunk_part_index: number;
    chunk_part_count: number;
  };
};

export type DocumentUnit = {
  unitId: string;
  unitType: "proposal" | "resolution" | "outline_section";
  meetingIndex: number;
  proposalIndex: number;
  proposalLocalIndex: number;
  proposal_id: string | null;
  proposal_title: string | null;
  meeting_title: string;
  meeting_date: string | null;
  meeting_location: string | null;
  pageStart: number | null;
  pageEnd: number | null;
  text: string;
  hasResolution: boolean;
  wordCount: number;
  warnings: IngestionWarning[];
  chunks: DocumentUnitChunk[];
};

export type MeetingReviewSummary = {
  meetingIndex: number;
  meeting_title: string;
  meeting_date: string | null;
  meeting_location: string | null;
  pageStart: number;
  pageEnd: number;
  proposalCount: number;
};

export type IngestionReviewArtifact = {
  schemaVersion: 1;
  profile: IngestionProfileName;
  documentName: string;
  sourcePdfPath: string;
  sourceFileName: string;
  extractedTextPath: string;
  generatedAt: string;
  stats: {
    meetingsDetected: number;
    proposalsDetected: number;
    resolutionsDetected: number;
    chunksGenerated: number;
    warningCount: number;
  };
  warnings: IngestionWarning[];
  meetings: MeetingReviewSummary[];
  units: DocumentUnit[];
};
