import { Component, computed, input } from '@angular/core';

import { DataRequestStateEnum } from '@/entities/openapi';
import { formatDate } from '@/shared/date';
import { I18nPipe } from '@/shared/i18n/i18n.pipe';
import { AgridataBadgeComponent, BadgeSize } from '@/shared/ui/badge';

import { getDataRequestStateBadgeVariant } from './data-request-state-badge.model';

/**
 * Badge showing the state of a data request. A pending termination shows the end of the notice period.
 *
 * CommentLastReviewed: 2026-11-30
 */
@Component({
  selector: 'app-data-request-state-badge',
  imports: [AgridataBadgeComponent, I18nPipe],
  templateUrl: './data-request-state-badge.component.html',
  host: { class: 'contents' },
})
export class DataRequestStateBadgeComponent {
  // Inputs
  readonly size = input<BadgeSize>(BadgeSize.MD);
  readonly stateCode = input<DataRequestStateEnum>();
  readonly terminationPeriodUntil = input<string>();

  // Computed Signals
  protected readonly formattedDate = computed(() => formatDate(this.terminationPeriodUntil()));
  protected readonly textKey = computed(() => {
    const stateCode = this.stateCode();
    return stateCode ? `data-request.stateCode.${stateCode}` : '';
  });
  protected readonly variant = computed(() => getDataRequestStateBadgeVariant(this.stateCode()));
}
