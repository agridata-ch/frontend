/** Hidden modes; the value is also the class set on `<html>` while the mode is active. */
export enum FlairMode {
  Xmas = 'xmas',
}

export interface FlairModeConfig {
  /** Toggles the mode when typed anywhere outside a form field. */
  codeword: string;
  /** Limits when the mode can be turned on and restored; always available when omitted. */
  isAvailable?: (now: Date) => boolean;
}

export const FLAIR_MODES: Record<FlairMode, FlairModeConfig> = {
  [FlairMode.Xmas]: {
    codeword: 'xmas',
    isAvailable: (now) => now.getMonth() === 11, // only available during christmas time
  },
};
