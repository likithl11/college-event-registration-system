const {
  calculateEventMatch,
  buildRecommendations,
} = require('../src/utils/matching');

describe('Smart Event Matching Algorithm', () => {
  test('calculates 100% match when all event tags match student interests', () => {
    const result = calculateEventMatch(
      ['Artificial Intelligence', 'Machine Learning', 'Web Development'],
      ['Artificial Intelligence', 'Machine Learning']
    );

    expect(result.matchPercentage).toBe(100);
    expect(result.matchedTags).toEqual([
      'Artificial Intelligence',
      'Machine Learning',
    ]);
  });

  test('calculates partial match percentage case-insensitively', () => {
    const result = calculateEventMatch(
      ['web development', 'robotics'],
      ['Web Development', 'Coding', 'Hackathons', 'Workshops']
    );

    expect(result.matchPercentage).toBe(25);
    expect(result.matchedTags).toEqual(['Web Development']);
  });

  test('returns 0% when student has no matching interests or tags are empty', () => {
    expect(calculateEventMatch(['Sports'], ['Robotics', 'Coding']).matchPercentage).toBe(0);
    expect(calculateEventMatch([], ['Robotics']).matchPercentage).toBe(0);
    expect(calculateEventMatch(['Robotics'], []).matchPercentage).toBe(0);
  });

  test('sorts recommended events from highest to lowest match percentage', () => {
    const events = [
      {
        _id: '1',
        title: 'Low Match',
        interestTags: ['Artificial Intelligence', 'Sports', 'Cultural Activities', 'Workshops'],
        date: new Date('2026-10-10'),
      },
      {
        _id: '2',
        title: 'Perfect Match',
        interestTags: ['Artificial Intelligence', 'Machine Learning'],
        date: new Date('2026-10-20'),
      },
      {
        _id: '3',
        title: 'Half Match',
        interestTags: ['Artificial Intelligence', 'Robotics'],
        date: new Date('2026-10-15'),
      },
      {
        _id: '4',
        title: 'Unmatched Event',
        interestTags: ['Sports'],
        date: new Date('2026-10-05'),
      },
    ];

    const result = buildRecommendations(
      ['Artificial Intelligence', 'Machine Learning'],
      events
    );

    expect(result.hasMatches).toBe(true);
    expect(result.recommended.map((e) => e.title)).toEqual([
      'Perfect Match',
      'Half Match',
      'Low Match',
    ]);
    expect(result.recommended.map((e) => e.matchPercentage)).toEqual([100, 50, 25]);
  });

  test('returns upcoming events as alternatives when no interests match', () => {
    const events = [
      {
        _id: '1',
        title: 'Music Night',
        interestTags: ['Cultural Activities'],
        date: new Date('2026-11-20'),
      },
      {
        _id: '2',
        title: 'Football Cup',
        interestTags: ['Sports'],
        date: new Date('2026-11-10'),
      },
    ];

    const result = buildRecommendations(['Robotics'], events);

    expect(result.hasMatches).toBe(false);
    expect(result.recommended).toEqual([]);
    expect(result.alternatives.map((e) => e.title)).toEqual([
      'Football Cup',
      'Music Night',
    ]);
    expect(result.alternatives[0].matchPercentage).toBe(0);
  });
});
