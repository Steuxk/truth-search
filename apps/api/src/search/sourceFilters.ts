import { sql } from "drizzle-orm";
import { normalizeSourceFilters, SOURCE_FILTER_PROFILE_MAP, type SourceFilterId } from "@truth-search/shared";

export function buildSourceProfileFilterSql(sourceFilters: SourceFilterId[]) {
  const profiles = getSourceFilterProfiles(sourceFilters);

  if (profiles.length === 0) {
    return sql`true`;
  }

  return sql`c.metadata ->> 'profile' in (${sql.join(
    profiles.map((profile) => sql`${profile}`),
    sql`, `
  )})`;
}

export function getSourceFilterProfiles(sourceFilters: SourceFilterId[]) {
  const normalizedFilters = normalizeSourceFilters(sourceFilters);

  if (normalizedFilters.includes("all")) {
    return [];
  }

  return [
    ...new Set(
      normalizedFilters.flatMap((filter) =>
        filter === "all" ? [] : [...SOURCE_FILTER_PROFILE_MAP[filter as keyof typeof SOURCE_FILTER_PROFILE_MAP]]
      )
    )
  ];
}

export function sourceFiltersAllowProfile(sourceFilters: SourceFilterId[], profile: string) {
  const profiles = getSourceFilterProfiles(sourceFilters);
  return profiles.length === 0 || profiles.some((allowedProfile) => allowedProfile === profile);
}
