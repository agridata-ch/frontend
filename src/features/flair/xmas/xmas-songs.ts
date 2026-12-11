/** Pitches a tree can ring; declaration order is pitch order (low to high). */
export enum Note {
  C = 'c',
  D = 'd',
  E = 'e',
  F = 'f',
  G = 'g',
  A = 'a',
  B = 'b',
}

/** One note of a song; `beat` and `length` are in quarter beats. */
export interface SongNote {
  beat: number;
  note: Note;
  length: number;
}

/** A looping melody; `notes` must be sorted by beat. */
export interface Song {
  bpm: number;
  beats: number;
  notes: SongNote[];
}

const FLASH_BEATS = 0.4;
const LONG_NOTE_BEATS = 2;
const LONG_NOTE_RELEASE_BEATS = 0.6;
const OFF: Keyframe = { opacity: 0, transform: 'scale(1)' };
const ON: Keyframe = { opacity: 1, transform: 'scale(1.3)' };
const PRE_HIT_BEATS = 0.05;

/** Jingle Bells chorus, 120 bpm. */
export const JINGLE_BELLS: Song = {
  bpm: 120,
  beats: 32,
  notes: [
    { beat: 0, note: Note.E, length: 1 },
    { beat: 1, note: Note.E, length: 1 },
    { beat: 2, note: Note.E, length: 2 },
    { beat: 4, note: Note.E, length: 1 },
    { beat: 5, note: Note.E, length: 1 },
    { beat: 6, note: Note.E, length: 2 },
    { beat: 8, note: Note.E, length: 1 },
    { beat: 9, note: Note.G, length: 1 },
    { beat: 10, note: Note.C, length: 1.5 },
    { beat: 11.5, note: Note.D, length: 0.5 },
    { beat: 12, note: Note.E, length: 4 },
    { beat: 16, note: Note.F, length: 1 },
    { beat: 17, note: Note.F, length: 1 },
    { beat: 18, note: Note.F, length: 1.5 },
    { beat: 19.5, note: Note.F, length: 0.5 },
    { beat: 20, note: Note.F, length: 1 },
    { beat: 21, note: Note.E, length: 1 },
    { beat: 22, note: Note.E, length: 1 },
    { beat: 23, note: Note.E, length: 0.5 },
    { beat: 23.5, note: Note.E, length: 0.5 },
    { beat: 24, note: Note.E, length: 1 },
    { beat: 25, note: Note.D, length: 1 },
    { beat: 26, note: Note.D, length: 1 },
    { beat: 27, note: Note.E, length: 1 },
    { beat: 28, note: Note.D, length: 2 },
    { beat: 30, note: Note.G, length: 2 },
  ],
};

/**
 * Web Animations keyframes for the bell of one note: a flash on every hit of that note, long
 * notes stay lit while held.
 */
export function buildBellKeyframes(song: Song, note: Note): Keyframe[] {
  const at = (beat: number) => Math.min(Math.max(beat / song.beats, 0), 1);
  const hits = song.notes
    .filter((songNote) => songNote.note === note)
    .flatMap(({ beat, length }) => {
      const hold = length >= LONG_NOTE_BEATS ? length - LONG_NOTE_RELEASE_BEATS : 0;
      return [
        { ...OFF, offset: at(beat - PRE_HIT_BEATS) },
        { ...ON, offset: at(beat) },
        { ...ON, offset: at(beat + hold) },
        { ...OFF, offset: at(beat + hold + FLASH_BEATS) },
      ];
    });
  return [{ ...OFF, offset: 0 }, ...hits, { ...OFF, offset: 1 }];
}

/** Loop duration of a song in milliseconds. */
export function songDurationMs(song: Song): number {
  return (song.beats * 60_000) / song.bpm;
}
