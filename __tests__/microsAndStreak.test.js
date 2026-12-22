import { dailyMicros, computeStreak } from '../src/utils/nutrition';

describe('dailyMicros and computeStreak', () => {
  test('dailyMicros sums sugar, salt, and fiber accurately with optional date filtering', () => {
    const meals = [
      { loggedAt: '2026-12-22T08:00:00', nutrients: { kcal: 200, sugar: 4.2, salt: 0.4, fiber: 3.1 } },
      { loggedAt: '2026-12-22T13:00:00', nutrients: { kcal: 400, sugar: 2.3, salt: 1.5, fiber: 4.4 } },
      { loggedAt: '2026-12-21T19:00:00', nutrients: { kcal: 500, sugar: 10, salt: 2, fiber: 5 } },
    ];
    expect(dailyMicros(meals, '2026-12-22')).toEqual({ sugar: 6.5, salt: 1.9, fiber: 7.5 });
    expect(dailyMicros(meals)).toEqual({ sugar: 16.5, salt: 3.9, fiber: 12.5 });
  });

  test('computeStreak counts consecutive days ending today or yesterday and stops on gaps', () => {
    expect(computeStreak([], '2026-12-22')).toBe(0);

    const streakToday = [
      { loggedAt: '2026-12-22T09:00:00' },
      { loggedAt: '2026-12-22T12:00:00' },
      { loggedAt: '2026-12-21T19:00:00' },
      { loggedAt: '2026-12-20T08:00:00' },
      { loggedAt: '2026-12-18T08:00:00' },
    ];
    expect(computeStreak(streakToday, '2026-12-22')).toBe(3);

    // Before breakfast today: preserve streak from yesterday.
    const streakYesterday = [
      { loggedAt: '2026-12-21T19:00:00' },
      { loggedAt: '2026-12-20T08:00:00' },
    ];
    expect(computeStreak(streakYesterday, '2026-12-22')).toBe(2);

    // Gap of 2+ days resets streak.
    const broken = [{ loggedAt: '2026-12-20T08:00:00' }];
    expect(computeStreak(broken, '2026-12-22')).toBe(0);
  });
});
