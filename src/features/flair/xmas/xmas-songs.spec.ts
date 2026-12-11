import { buildBellKeyframes, JINGLE_BELLS, Note, Song, songDurationMs } from './xmas-songs';

describe('xmas-songs', () => {
  const song: Song = {
    bpm: 120,
    beats: 8,
    notes: [
      { beat: 0, note: Note.C, length: 1 },
      { beat: 2, note: Note.D, length: 1 },
      { beat: 4, note: Note.C, length: 4 },
    ],
  };

  /** Opacity of the last keyframe at or before the given offset. */
  const opacityAt = (frames: Keyframe[], offset: number) =>
    frames.filter((frame) => (frame.offset ?? 0) <= offset).at(-1)?.['opacity'];

  describe('buildBellKeyframes', () => {
    it('should start at offset 0, end at offset 1 and never go backwards', () => {
      const offsets = buildBellKeyframes(JINGLE_BELLS, Note.E).map((frame) => frame.offset ?? 0);

      expect(offsets[0]).toBe(0);
      expect(offsets.at(-1)).toBe(1);
      expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
    });

    it('should flash on each hit of the note and go dark in between', () => {
      const frames = buildBellKeyframes(song, Note.D);

      expect(opacityAt(frames, 2 / 8)).toBe(1);
      expect(opacityAt(frames, 3 / 8)).toBe(0);
      expect(opacityAt(frames, 0)).toBe(0);
    });

    it('should keep a long note lit while it is held', () => {
      const frames = buildBellKeyframes(song, Note.C);

      expect(opacityAt(frames, 4 / 8)).toBe(1);
      expect(opacityAt(frames, 7 / 8)).toBe(1);
    });

    it('should stay dark for a note the song does not use', () => {
      const frames = buildBellKeyframes(song, Note.G);

      expect(frames).toHaveLength(2);
      expect(frames.every((frame) => frame['opacity'] === 0)).toBe(true);
    });
  });

  it('should compute the loop duration from beats and bpm', () => {
    expect(songDurationMs(JINGLE_BELLS)).toBe(16_000);
  });
});
