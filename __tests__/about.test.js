import { SCHOOL, SUPERVISOR, TEAM, LINKS, OPEN_FOOD_FACTS_CREDIT, PRIVACY_POINTS } from '../src/constants/about';
import appJson from '../app.json';

describe('écran À propos', () => {
  test('la mention Open Food Facts cite la licence ODbL', () => {
    expect(OPEN_FOOD_FACTS_CREDIT).toContain('Open Food Facts');
    expect(OPEN_FOOD_FACTS_CREDIT).toContain('ODbL');
  });

  test('toute l’équipe et l’encadrante sont renseignées', () => {
    expect(TEAM).toHaveLength(3);
    TEAM.forEach((m) => {
      expect(m.name.trim()).not.toBe('');
      expect(m.role.trim()).not.toBe('');
    });
    expect(SUPERVISOR).toContain('Fagroud');
    expect(SCHOOL.classe).toBe('4IIRA G1');
  });

  test('les liens sont des adresses https', () => {
    Object.values(LINKS).forEach((url) => expect(url).toMatch(/^https:\/\//));
  });

  test('l’application a un numéro de version et des points de confidentialité', () => {
    expect(appJson.expo.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(PRIVACY_POINTS.length).toBeGreaterThan(3);
  });
});
