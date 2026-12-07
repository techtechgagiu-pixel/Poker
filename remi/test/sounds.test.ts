import { describe, it, expect } from 'vitest';
import { SOUND_REACTIONS, SOUND_IDS } from '../src/shared/sounds';
describe('sound reactions', () => {
  it('have unique ids and an emoji each', () => {
    expect(new Set(SOUND_IDS).size).toBe(SOUND_REACTIONS.length);
    SOUND_REACTIONS.forEach((s) => expect(s.emoji.length).toBeGreaterThan(0));
  });
});
