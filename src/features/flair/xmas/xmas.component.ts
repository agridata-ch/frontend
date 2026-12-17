import {
  afterNextRender,
  Component,
  DestroyRef,
  DOCUMENT,
  inject,
  ViewEncapsulation,
} from '@angular/core';

import { XmasTreesComponent } from './xmas-trees.component';

const RUB_REVERSALS = 6;
const RUB_TARGET_SELECTOR = 'app-header-widget';
const RUB_WINDOW_MS = 1000;
const STORM_CLASS = 'xmas-storm';
const STORM_DURATION_MS = 8000;

/**
 * Christmas mode, rendered by FlairComponent inside the header logo while the mode is active:
 * Santa hat, handbell trees and the global xmas.css (header snow, avatar baubles, snowstorm).
 * Rubbing the header back and forth adds `xmas-storm` on `<html>` for a short snowstorm.
 *
 * CommentLastReviewed: 2026-12-08
 */
@Component({
  selector: 'app-xmas',
  imports: [XmasTreesComponent],
  templateUrl: './xmas.component.html',
  styleUrl: './xmas.css',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'contents' },
})
export class XmasComponent {
  // Injects
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  private readonly root = this.document.documentElement;
  private lastRubDirection = 0;
  private lastRubX: number | undefined;
  private rubReversals: number[] = [];
  private stormTimer: ReturnType<typeof setTimeout> | undefined;

  private readonly handlePointerMove = (event: MouseEvent): void => {
    const canRub =
      !this.root.classList.contains(STORM_CLASS) &&
      event.target instanceof Element &&
      event.target.closest(RUB_TARGET_SELECTOR) !== null;
    if (!canRub) {
      this.lastRubX = undefined;
      return;
    }
    const direction = Math.sign(event.clientX - (this.lastRubX ?? event.clientX));
    this.lastRubX = event.clientX;
    if (direction === 0 || direction === this.lastRubDirection) {
      return;
    }
    this.lastRubDirection = direction;
    const now = Date.now();
    this.rubReversals = [...this.rubReversals.filter((t) => now - t < RUB_WINDOW_MS), now];
    if (this.rubReversals.length >= RUB_REVERSALS) {
      this.rubReversals = [];
      this.root.classList.add(STORM_CLASS);
      this.stormTimer = setTimeout(
        () => this.root.classList.remove(STORM_CLASS),
        STORM_DURATION_MS,
      );
    }
  };

  private readonly listenForRubbing = afterNextRender(() => {
    this.document.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.destroyRef.onDestroy(() => {
      this.document.removeEventListener('pointermove', this.handlePointerMove);
      clearTimeout(this.stormTimer);
      this.root.classList.remove(STORM_CLASS);
    });
  });
}
