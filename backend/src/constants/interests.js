/**
 * Standard student interest options and event categories used across
 * registration, event tagging, and the Smart Event Matching engine.
 */
const INTEREST_OPTIONS = [
  'Artificial Intelligence',
  'Machine Learning',
  'Web Development',
  'Coding',
  'Hackathons',
  'Robotics',
  'Sports',
  'Cultural Activities',
  'Entrepreneurship',
  'Workshops',
];

const EVENT_CATEGORIES = [
  'Technical',
  'Workshop',
  'Hackathon',
  'Cultural',
  'Sports',
  'Entrepreneurship',
  'Seminar',
];

const CANONICAL_INTEREST_MAP = new Map(
  INTEREST_OPTIONS.map((item) => [item.toLowerCase(), item])
);

/**
 * Normalizes an array (or comma-separated string) of interest labels:
 * trims whitespace, deduplicates case-insensitively, and preserves canonical labels.
 */
function normalizeInterests(input) {
  if (!input) return [];

  const list = Array.isArray(input)
    ? input
    : String(input)
        .split(',')
        .map((item) => item.trim());

  const seen = new Set();
  const normalized = [];

  for (const raw of list) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) continue;

    seen.add(lower);
    normalized.push(CANONICAL_INTEREST_MAP.get(lower) || trimmed);
  }

  return normalized;
}

module.exports = {
  INTEREST_OPTIONS,
  EVENT_CATEGORIES,
  normalizeInterests,
};
