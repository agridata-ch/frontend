import { Component, computed, effect, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { faFileCheck } from '@awesome.me/kit-0b6d1ed528/icons/classic/regular';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { filter, map, startWith } from 'rxjs';

import { ConsentRequestService } from '@/entities/api';
import { AgridataStateService } from '@/entities/api/agridata-state.service';
import { ConsentRequestAggregationSummaryDto } from '@/entities/openapi';
import { FORCE_RELOAD_CONSENT_REQUESTS_STATE_PARAM } from '@/shared/consent-request';
import { ROUTE_PATHS } from '@/shared/constants/constants';
import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { ErrorOutletComponent } from '@/shared/error-alert-outlet/error-outlet.component';
import { I18nDirective, I18nService } from '@/shared/i18n';
import {
  createResourceErrorHandlerEffect,
  createResourceValueComputed,
} from '@/shared/lib/api.helper';
import { ButtonComponent, ButtonVariants } from '@/shared/ui/button';
import { ConsentRequestMigrationAlertsComponent } from '@/widgets/consent-request-migration-alerts';
import { ConsentRequestTableComponent } from '@/widgets/consent-request-table';
import { ConsentRequestsTourIntroComponent } from '@/widgets/consent-requests-tour/consent-requests-tour-intro/consent-requests-tour-intro.component';
import { UidMissingAlertComponent } from '@/widgets/uid-missing-alert';

/**
 * Handles the display and interaction of consent requests for producers. It displays a table of
 * consent requests and provides a detail view for individual requests. It updates the selected
 * request based on route parameters, synchronizes state with the URL, and reloads data as needed.
 *
 * CommentLastReviewed: 2026-11-27
 */
@Component({
  selector: 'app-consent-request-producer-page',
  imports: [
    ConsentRequestMigrationAlertsComponent,
    ConsentRequestsTourIntroComponent,
    ConsentRequestTableComponent,
    ErrorOutletComponent,
    FontAwesomeModule,
    I18nDirective,
    RouterOutlet,
    UidMissingAlertComponent,
    ButtonComponent,
  ],
  templateUrl: './consent-request-producer.page.html',
})
export class ConsentRequestProducerPage {
  private readonly agridataStateService = inject(AgridataStateService);
  private readonly consentRequestService = inject(ConsentRequestService);
  private readonly router = inject(Router);
  private readonly errorService = inject(ErrorHandlerService);
  private readonly i18nService = inject(I18nService);
  private readonly activeRoute = inject(ActivatedRoute);

  // :aggregationId is a child route param (ConsentRequestDetailsComponent), not this
  // component's own route param, so input() never gets bound — read it from the child route because we use it to show the product-tour or not
  protected readonly aggregationId = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.activeRoute.firstChild?.snapshot.paramMap.get('aggregationId') ?? undefined),
    ),
  );

  // Constants
  protected readonly ButtonVariants = ButtonVariants;
  protected readonly fileIcon = faFileCheck;
  protected readonly uidMissing = this.agridataStateService.uidMissing;

  // Resources
  readonly consentRequestResource = resource({
    params: () => ({
      uid: this.agridataStateService.activeUid(),
      uidMissing: this.agridataStateService.uidMissing(),
    }),
    loader: ({ params }) => {
      return !params?.uid || params.uidMissing
        ? Promise.resolve([])
        : this.consentRequestService.fetchConsentRequests(params.uid);
    },
    defaultValue: [],
  });

  // Effects
  private readonly forceReloadConsentRequestsEffect = effect(() => {
    const nav = this.router.currentNavigation();
    if (nav?.extras?.state?.[FORCE_RELOAD_CONSENT_REQUESTS_STATE_PARAM]) {
      this.consentRequestResource.reload();
    }
  });

  // The UID switch only updates the active uid; keep the :uid route param in sync with it.
  private readonly syncUidToUrlEffect = effect(() => {
    const uid = this.agridataStateService.activeUid();
    if (uid && uid !== this.activeRoute.snapshot.paramMap.get('uid')) {
      void this.router.navigate([ROUTE_PATHS.CONSENT_REQUEST_PRODUCER_PATH, uid]);
    }
  });

  private readonly handleFetchConsentRequestErrorsEffect = createResourceErrorHandlerEffect(
    this.consentRequestResource,
    this.errorService,
  );

  // Computed
  protected readonly consentRequests = createResourceValueComputed(this.consentRequestResource, []);

  protected readonly locale = computed(() => this.i18nService.lang());

  readonly showTourIntro = computed(() => {
    const userPreferences = this.agridataStateService.userPreferences();
    // don't show the tour intro if there is a consent request id in the route (so we don't interrupt the user when they are navigating directly to a specific request)
    // or if the user has already seen the tour intro or if there are no consent requests
    return (
      !this.aggregationId() &&
      !userPreferences.hasSeenConsentRequestTourIntro &&
      this.consentRequestResource.value().length > 0 &&
      !this.agridataStateService.uidMissing()
    );
  });

  // Methods
  protected closeTourIntro() {
    this.agridataStateService.saveTourIntroSeen(true);
  }

  // opens the detail panel for the whole aggregation. The aggregation id equals the underlying
  // data-request id and is what getConsentRequestAggregation expects.
  protected navigateToRequest = (request?: ConsentRequestAggregationSummaryDto | null) => {
    const aggregationId = request?.id;
    if (aggregationId) {
      void this.router.navigate([aggregationId], { relativeTo: this.activeRoute });
    }
  };

  protected navigateToMyFarm = async () => {
    await this.router.navigate([ROUTE_PATHS.MY_FARM_PATH]);
  };
}
