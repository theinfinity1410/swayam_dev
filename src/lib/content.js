/**
 * Pure helpers for merging the Supabase site_content row with the
 * built-in fallbacks. Kept free of React so the merge rules can be tested.
 */

export const SKILL_GROUPS = ['languages', 'frameworks', 'infrastructure', 'aiml'];

export const STAT_LABEL_KEYS = [
  'yearsExperienceLabel',
  'recordsProcessedLabel',
  'projectsBuiltLabel',
];

/** Sections whose columns were added after the original table. */
export const OPTIONAL_SECTION_KEYS = ['open_source', 'stealth_startup'];

export function parseJsonObject(value) {
  if (value == null) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
      return parseJsonObject(JSON.parse(trimmed));
    } catch {
      return null;
    }
  }
  if (typeof value === 'object' && !Array.isArray(value)) return value;
  return null;
}

/**
 * A saved skills object replaces each category outright.
 * Missing categories keep the fallback. A JSON string (text column
 * or a double-encoded jsonb value) is parsed first — spreading a
 * string would leave the fallback list on screen.
 */
export function mergeSkills(fallback, stored) {
  const parsed = parseJsonObject(stored);
  if (!parsed) return fallback;

  const merged = { ...fallback };
  for (const key of SKILL_GROUPS) {
    if (Array.isArray(parsed[key])) merged[key] = parsed[key];
  }
  return merged;
}

/**
 * Stat values from the row win. Label fields were added later, so a
 * row that only has the three numbers still gets the fallback labels.
 */
export function mergeStats(fallback, stored) {
  const parsed = parseJsonObject(stored);
  if (!parsed) return { ...fallback };

  const merged = { ...fallback, ...parsed };
  for (const key of STAT_LABEL_KEYS) {
    if (typeof merged[key] !== 'string' || merged[key].trim() === '') {
      merged[key] = fallback[key];
    }
  }
  return merged;
}

/**
 * The third hero stat used to append "+" unconditionally, so a value
 * like 99.27% rendered as 99.27%+. Leave values that already end in
 * % or + alone.
 */
export function withPlusSuffix(value) {
  const text = String(value ?? '').trim();
  if (!text || text.endsWith('+') || text.endsWith('%')) return text;
  return `${text}+`;
}

/** True when the third hero stat should render an extra "+" after the value. */
export function shouldAppendPlus(value) {
  const text = String(value ?? '').trim();
  return text !== '' && withPlusSuffix(text) !== text;
}

/**
 * The file shipped at /resume.pdf is what the site serves until an
 * admin upload is newer than that bundle. Older storage objects
 * (the previous resume left in the bucket) must not shadow it.
 */
export function resolveResume(fallback, stored) {
  const parsed = parseJsonObject(stored);
  if (!parsed?.url) return { ...fallback };

  const bundledAt = Date.parse(fallback.lastUpdated || '') || 0;
  const storedAt = Date.parse(parsed.lastUpdated || '') || 0;
  if (storedAt > bundledAt) return { ...fallback, ...parsed };
  return { ...fallback };
}

/** Cache-bust the iframe when the resume is replaced. */
export function resumeFrameSrc(resume) {
  const url = resume?.url || '/resume.pdf';
  const version = Date.parse(resume?.lastUpdated || '');
  if (!version) return url;
  return `${url}${url.includes('?') ? '&' : '?'}v=${version}`;
}

/**
 * Prefer the real column. If it was never added, a previous save may
 * have parked the list under seo._extra so the rest of the row could
 * still be written.
 */
export function resolveSectionList(row, key, fallback) {
  if (row && Array.isArray(row[key])) return row[key];
  const seo = parseJsonObject(row?.seo);
  const parked = seo?._extra?.[key];
  if (Array.isArray(parked)) return parked;
  return fallback;
}

export function isMissingColumnError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  if (code === '42703' || code === 'PGRST204') return true;
  const msg = `${error.message || ''} ${error.details || ''} ${error.hint || ''}`;
  return /column .* does not exist/i.test(msg)
    || (/schema cache/i.test(msg) && /column/i.test(msg));
}

export function skillSignature(skills) {
  return JSON.stringify(SKILL_GROUPS.map((key) => skills?.[key] || []));
}

export function cloneSkills(skills) {
  return {
    languages: [...(skills?.languages || [])],
    frameworks: [...(skills?.frameworks || [])],
    infrastructure: [...(skills?.infrastructure || [])],
    aiml: [...(skills?.aiml || [])],
  };
}
