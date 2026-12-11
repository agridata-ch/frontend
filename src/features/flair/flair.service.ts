import { DestroyRef, DOCUMENT, inject, Service, signal } from '@angular/core';

import { FLAIR_MODES, FlairMode } from './flair-modes';

const MODES = Object.values(FlairMode).map((mode) => ({ mode, ...FLAIR_MODES[mode] }));
const MAX_CODEWORD_LENGTH = Math.max(...MODES.map(({ codeword }) => codeword.length));
const STORAGE_KEY = 'agridata-flair';

/**
 * Switches hidden modes on and off. Typing a mode's codeword anywhere outside a form field
 * activates it (or turns it off when it is already active); only one mode is active at a time.
 * A mode with an availability window can only be turned on and restored inside it; turning it off
 * always works. The active mode is persisted per browser and set as a class on `<html>`; FlairComponent renders
 * the matching decorations.
 *
 * CommentLastReviewed: 2026-12-08
 */
@Service()
export class FlairService {
  // Injects
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  // Signals
  private readonly mode = signal<FlairMode | null>(null);
  readonly activeMode = this.mode.asReadonly();

  private keys = '';

  /** Restores the persisted mode and starts listening. Called once from the app initializer. */
  start(): void {
    this.setMode(this.readStoredMode());
    this.document.addEventListener('keydown', this.handleKeydown);
    this.destroyRef.onDestroy(() =>
      this.document.removeEventListener('keydown', this.handleKeydown),
    );
  }

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.key.length !== 1 || this.isEditable(event.target)) {
      return;
    }
    this.keys = (this.keys + event.key.toLowerCase()).slice(-MAX_CODEWORD_LENGTH);
    const match = MODES.find(({ codeword }) => this.keys.endsWith(codeword));
    if (!match) {
      return;
    }
    this.keys = '';
    const next = this.mode() === match.mode ? null : match.mode;
    if (next && !this.isAvailable(next)) {
      return;
    }
    this.setMode(next);
    this.writeStoredMode(next);
  };

  private isAvailable(mode: FlairMode): boolean {
    return FLAIR_MODES[mode].isAvailable?.(new Date()) ?? true;
  }

  private isEditable(target: EventTarget | null): boolean {
    return (
      target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))
    );
  }

  private isMode(value: string | null): value is FlairMode {
    return Object.values(FlairMode).some((mode) => mode === value);
  }

  private readStoredMode(): FlairMode | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return this.isMode(stored) && this.isAvailable(stored) ? stored : null;
    } catch {
      return null;
    }
  }

  private setMode(mode: FlairMode | null): void {
    const previous = this.mode();
    if (previous) {
      this.document.documentElement.classList.remove(previous);
    }
    if (mode) {
      this.document.documentElement.classList.add(mode);
    }
    this.mode.set(mode);
  }

  private writeStoredMode(mode: FlairMode | null): void {
    try {
      if (mode) {
        localStorage.setItem(STORAGE_KEY, mode);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // storage blocked (private mode): mode just won't survive a reload
    }
  }
}
