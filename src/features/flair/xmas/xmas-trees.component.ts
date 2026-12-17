import { Component, DOCUMENT, effect, ElementRef, inject, viewChildren } from '@angular/core';

import { buildBellKeyframes, JINGLE_BELLS, Note, songDurationMs } from './xmas-songs';

/**
 * Christmas trees under the header logo (see FlairService). Renders one tree per
 * pitch the song uses, low to high, and lets each tree's star ring its note like a handbell.
 *
 * CommentLastReviewed: 2026-12-08
 */
@Component({
  selector: 'app-xmas-trees',
  templateUrl: './xmas-trees.component.html',
  styleUrl: './xmas-trees.component.css',
  host: { 'aria-hidden': 'true', class: 'flex justify-between pointer-events-none' },
})
export class XmasTreesComponent {
  // Injects
  private readonly document = inject(DOCUMENT);

  protected readonly notes = Object.values(Note).filter((note) =>
    JINGLE_BELLS.notes.some((n) => n.note === note),
  );

  private readonly bells = viewChildren<ElementRef<HTMLElement>>('bell');

  private readonly playEffect = effect((onCleanup) => {
    const reducedMotion = this.document.defaultView?.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reducedMotion) {
      return;
    }
    const animations = this.bells().map((bell, i) =>
      bell.nativeElement.animate(buildBellKeyframes(JINGLE_BELLS, this.notes[i]), {
        duration: songDurationMs(JINGLE_BELLS),
        iterations: Infinity,
      }),
    );
    onCleanup(() => animations.forEach((animation) => animation.cancel()));
  });
}
