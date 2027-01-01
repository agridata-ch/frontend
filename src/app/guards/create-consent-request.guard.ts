import { HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  NavigationBehaviorOptions,
  RedirectCommand,
  Router,
} from '@angular/router';

import { DataRequestService } from '@/entities/api';
import { AgridataStateService } from '@/entities/api/agridata-state.service';
import { ConsentRequestOpenedDto, UidDto } from '@/entities/openapi';
import { ROUTE_PATHS } from '@/shared/constants/constants';
import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { ExternalServiceHttpError } from '@/shared/error/external-service-http-error';
import { AuthService } from '@/shared/lib/auth';
import { getRedirectUri, REDIRECT_URI_STATE_KEY } from '@/shared/lib/redirect-uri.helper';

export enum InvitationErrorKey {
  InvalidLink = 'invalidLink',
  NoCompanies = 'noCompanies',
  NotFound = 'notFound',
  TechnicalError = 'technicalError',
  UidNotAuthorized = 'uidNotAuthorized',
}

/**
 * Guard to open consent requests for a given data request and handle navigation based on the
 * opened consent requests and the active user UID.
 * It checks for the presence of a dataRequestId in the route parameters and optionally a uid
 * in the query parameters. If a uid is provided, it verifies that the uid is in the list of
 * authorized uids for the current user. It then opens (creates or reopens) the consent requests
 * of the given uid, or of all user uids, for the specified data request and navigates to the consent request detail page for the active uid.
 * Every failure leads to the error page with a specific message; a given redirect_uri is passed
 * along as navigation state (not as query param), so only pages reached through this guard offer
 * a return to the consumer's application.
 *
 * CommentLastReviewed: 2026-12-17
 */
@Service()
export class CreateConsentRequestGuard implements CanActivate {
  // Injects
  private readonly agridataStateService = inject(AgridataStateService);
  private readonly authService = inject(AuthService);
  private readonly dataRequestService = inject(DataRequestService);
  private readonly errorService = inject(ErrorHandlerService);
  private readonly router = inject(Router);

  async canActivate(route: ActivatedRouteSnapshot): Promise<RedirectCommand> {
    const { dataRequestId, redirectUrl, uid } = this.extractRouteParameters(route);
    const navigation: NavigationBehaviorOptions = redirectUrl
      ? { state: { [REDIRECT_URI_STATE_KEY]: redirectUrl } }
      : {};

    if (!dataRequestId) {
      return this.fail(
        new Error('No dataRequestId provided in route parameters.'),
        InvitationErrorKey.InvalidLink,
        navigation,
      );
    }

    try {
      const uidDtos = await this.authService.initializeAuthorizedUids();

      if (!uidDtos || uidDtos.length === 0) {
        return this.fail(new Error('user has no uids'), InvitationErrorKey.NoCompanies, navigation);
      }

      if (uid) {
        if (!this.isValidUid(uid, uidDtos)) {
          return this.fail(
            new Error(`Provided uid is not authorized: ${uid}`),
            InvitationErrorKey.UidNotAuthorized,
            navigation,
          );
        }
        this.agridataStateService.setActiveUid(uid);
      }

      const consentRequests = await this.dataRequestService.openConsentRequestsForUids(
        dataRequestId,
        uid ? [uid] : uidDtos.map((userUid) => userUid.uid),
      );

      return consentRequests.length === 0
        ? this.fail(
            new Error(`No consent requests opened for dataRequestId: ${dataRequestId}`),
            InvitationErrorKey.TechnicalError,
            navigation,
          )
        : this.navigateToConsentRequest(consentRequests, dataRequestId, navigation);
    } catch (error) {
      return error instanceof ExternalServiceHttpError
        ? new RedirectCommand(
            this.router.createUrlTree([ROUTE_PATHS.EXTERNAL_SERVICE_ERROR]),
            navigation,
          )
        : this.fail(this.toError(error), this.errorKey(error, uid), navigation);
    }
  }

  // An unauthorized UID (400/403) is only blamed when the link actually named one.
  private errorKey(error: unknown, uid?: string): InvitationErrorKey {
    const status = error instanceof HttpErrorResponse ? error.status : undefined;
    if (status === 404) {
      return InvitationErrorKey.NotFound;
    }
    return (status === 400 || status === 403) && uid
      ? InvitationErrorKey.UidNotAuthorized
      : InvitationErrorKey.TechnicalError;
  }

  private extractRouteParameters(route: ActivatedRouteSnapshot): {
    dataRequestId?: string;
    redirectUrl?: string;
    uid?: string;
  } {
    const dataRequestId = route.paramMap.get('dataRequestId') ?? '';
    const uid = route.queryParamMap.get('uid');

    return {
      dataRequestId,
      redirectUrl: getRedirectUri(route),
      uid: uid ?? undefined,
    };
  }

  private fail(
    error: Error | HttpErrorResponse,
    key: InvitationErrorKey,
    navigation: NavigationBehaviorOptions,
  ): RedirectCommand {
    this.errorService.handleError(
      error,
      { i18n: `errors.invitation.${key}.message` },
      { i18n: `errors.invitation.${key}.title` },
    );
    return new RedirectCommand(this.router.createUrlTree([ROUTE_PATHS.ERROR]), navigation);
  }

  private isValidUid(uid: string, uidDtos: UidDto[]): boolean {
    return uidDtos.some((userUid) => userUid.uid === uid);
  }

  private navigateToConsentRequest(
    consentRequests: ConsentRequestOpenedDto[],
    dataRequestId: string,
    navigation: NavigationBehaviorOptions,
  ): RedirectCommand {
    let activeUid = this.agridataStateService.activeUid();

    if (!activeUid && consentRequests.length > 0) {
      activeUid = consentRequests[0].dataProducerUid;
      this.agridataStateService.setActiveUid(activeUid);
    }

    return new RedirectCommand(
      this.router.createUrlTree([
        ROUTE_PATHS.CONSENT_REQUEST_PRODUCER_PATH,
        activeUid,
        dataRequestId,
      ]),
      navigation,
    );
  }

  private toError(error: unknown): Error | HttpErrorResponse {
    return error instanceof Error || error instanceof HttpErrorResponse
      ? error
      : new Error('Unknown error occurred while opening consent requests', { cause: error });
  }
}
