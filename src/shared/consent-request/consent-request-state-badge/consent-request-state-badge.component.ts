import { Component, computed, input } from '@angular/core';

import { ConsentRequestAggregationStateEnum, ConsentRequestStateEnum } from '@/entities/openapi';
import { formatDate } from '@/shared/date';
import { I18nPipe } from '@/shared/i18n/i18n.pipe';
import { TooltipDirective } from '@/shared/tooltip';
import { AgridataBadgeComponent, BadgeSize } from '@/shared/ui/badge';

import { getConsentStateBadgeVariant } from './consent-request-state-badge.model';

/** States that carry a decision date, shown in the tooltip. */
const DATED_STATES = new Set<string>([
  ConsentRequestAggregationStateEnum.Granted,
  ConsentRequestAggregationStateEnum.PartiallyGranted,
  ConsentRequestAggregationStateEnum.Declined,
  ConsentRequestAggregationStateEnum.LegallyPermitted,
]);

/**
 * Badge showing the state of a consent request or consent-request aggregation. States that carry a
 * decision date (granted, partially granted, declined, legally permitted) get a tooltip when a date is passed.
 *
 * CommentLastReviewed: 2026-11-30
 */
@Component({
  selector: 'app-consent-request-state-badge',
  imports: [AgridataBadgeComponent, I18nPipe, TooltipDirective],
  templateUrl: './consent-request-state-badge.component.html',
  host: { class: 'contents' },
})
export class ConsentRequestStateBadgeComponent {
  // Inputs
  readonly lastStateChangeDate = input<string>();
  readonly size = input<BadgeSize>(BadgeSize.MD);
  readonly stateCode = input<ConsentRequestStateEnum | ConsentRequestAggregationStateEnum>();

  // Computed Signals
  protected readonly formattedDate = computed(() => formatDate(this.lastStateChangeDate()));
  protected readonly textKey = computed(
    () => `consent-request.stateCode.${this.stateCode() ?? 'UNKNOWN'}`,
  );
  protected readonly tooltipKey = computed(() => {
    const stateCode = this.stateCode();
    return stateCode && DATED_STATES.has(stateCode) && this.lastStateChangeDate()
      ? `consent-request.stateCode.tooltip.${stateCode}`
      : '';
  });
  protected readonly variant = computed(() => getConsentStateBadgeVariant(this.stateCode()));
}
