const { normalizeInterests } = require('../constants/interests');

/**
 * Calculates how well an event aligns with a student's selected interests.
 *
 * Explainable Algorithm:
 * - Normalize both the student's interests and the event's interestTags.
 * - Count how many of the event's tags appear in the student's interests.
 * - Compute matchPercentage = round((matchedCount / totalEventTags) * 100).
 *
 * Using event tags as the denominator rewards events focused closely on the
 * student's interests regardless of how many total interests the student selected.
 */
function calculateEventMatch(studentInterests = [], eventInterestTags = []) {
  const normalizedStudent = normalizeInterests(studentInterests);
  const normalizedTags = normalizeInterests(eventInterestTags);

  if (normalizedStudent.length === 0 || normalizedTags.length === 0) {
    return {
      matchPercentage: 0,
      matchedTags: [],
      totalEventTags: normalizedTags.length,
    };
  }

  const studentSet = new Set(normalizedStudent.map((item) => item.toLowerCase()));
  const matchedTags = normalizedTags.filter((tag) => studentSet.has(tag.toLowerCase()));
  const matchPercentage = Math.round((matchedTags.length / normalizedTags.length) * 100);

  return {
    matchPercentage,
    matchedTags,
    totalEventTags: normalizedTags.length,
  };
}

/**
 * Ranks events for a student's "Recommended For You" feed.
 * - Events with >0% match are sorted highest-to-lowest matchPercentage,
 *   breaking ties by total matched tags and then earliest event date.
 * - If no events match the student's interests, upcoming events are returned
 *   as alternatives so the student always discovers relevant campus activities.
 */
function buildRecommendations(studentInterests = [], events = []) {
  const enriched = events.map((event) => {
    const plain = typeof event.toObject === 'function' ? event.toObject() : { ...event };
    const { matchPercentage, matchedTags } = calculateEventMatch(
      studentInterests,
      plain.interestTags || []
    );

    return {
      ...plain,
      matchPercentage,
      matchedTags,
    };
  });

  const matched = enriched
    .filter((item) => item.matchPercentage > 0)
    .sort((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      if (b.matchedTags.length !== a.matchedTags.length) {
        return b.matchedTags.length - a.matchedTags.length;
      }
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

  if (matched.length > 0) {
    return {
      hasMatches: true,
      recommended: matched,
      alternatives: [],
    };
  }

  const alternatives = [...enriched].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return {
    hasMatches: false,
    recommended: [],
    alternatives,
  };
}

module.exports = {
  calculateEventMatch,
  buildRecommendations,
};
