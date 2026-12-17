import { Component, inject } from '@angular/core';

import { FlairMode } from './flair-modes';
import { FlairService } from './flair.service';
import { XmasComponent } from './xmas/xmas.component';

/**
 * Placed inside the header logo; renders the decorations of the active FlairService mode.
 *
 * CommentLastReviewed: 2026-12-08
 */
@Component({
  selector: 'app-flair',
  imports: [XmasComponent],
  templateUrl: './flair.component.html',
  host: { 'aria-hidden': 'true', class: 'contents' },
})
export class FlairComponent {
  // Injects
  private readonly flairService = inject(FlairService);

  protected readonly FlairMode = FlairMode;
  protected readonly activeMode = this.flairService.activeMode;
}
