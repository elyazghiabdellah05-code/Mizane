import { calculateMacros } from '../src/utils/macroCalculator';

describe('macroCalculator', () => {
  test('calculates Mifflin-St Jeor maintenance and balanced macros for male', () => {
    const res = calculateMacros({
      age: 25,
      sex: 'male',
      heightCm: 175,
      weightKg: 70,
      activityKey: 'moderate',
      goalKey: 'maintain',
      planKey: 'balanced',
    });
    expect(res.bmr).toBe(1674);
    expect(res.kcal).toBe(res.tdee);
    expect(res.protein).toBeGreaterThan(100);
    expect(res.carbs).toBeGreaterThan(200);
    expect(res.fat).toBeGreaterThan(50);
  });

  test('applies weight loss deficit and clamps to 1200 kcal minimum', () => {
    const res = calculateMacros({
      age: 40,
      sex: 'female',
      heightCm: 155,
      weightKg: 45,
      activityKey: 'sedentary',
      goalKey: 'loss',
      planKey: 'highProtein',
    });
    expect(res.kcal).toBeGreaterThanOrEqual(1200);
  });
});