/** Sound reactions: each player may use each one once per match. Sounds are synthesized in the browser. */
export const SOUND_REACTIONS = [
  { id: 'clap', emoji: '👏', ro: 'Aplauze', en: 'Applause' },
  { id: 'laugh', emoji: '😂', ro: 'Râs', en: 'Laugh' },
  { id: 'chicken', emoji: '🐔', ro: 'Cotcodac', en: 'Chicken' },
  { id: 'drum', emoji: '🥁', ro: 'Ba-dum-tss', en: 'Ba-dum-tss' },
  { id: 'sad', emoji: '🎺', ro: 'Trompeta tristă', en: 'Sad trombone' },
  { id: 'fanfare', emoji: '🎉', ro: 'Fanfară', en: 'Fanfare' },
  { id: 'boom', emoji: '💥', ro: 'Bum!', en: 'Boom!' },
  { id: 'kiss', emoji: '😘', ro: 'Pupic', en: 'Kiss' },
] as const;
export type SoundId = (typeof SOUND_REACTIONS)[number]['id'];
export const SOUND_IDS: string[] = SOUND_REACTIONS.map((s) => s.id);
