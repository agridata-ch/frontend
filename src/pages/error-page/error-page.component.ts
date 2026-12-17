import { Location } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';

import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { ErrorAlertList } from '@/shared/error-alert-list/error-alert-list.component';
import { I18nPipe } from '@/shared/i18n';
import { getRedirectUriFromState } from '@/shared/lib/redirect-uri.helper';
import { ButtonComponent } from '@/shared/ui/button';
import { ReturnToAppComponent } from '@/shared/ui/return-to-app';

/**
 * A page that displays error messages to the user.
 * It retrieves errors from the ErrorHandlerService and provides a method to close them. When the
 * create link guard navigated here with a redirect_uri, it offers a (unverified) return to the data
 * consumer's application while the error is shown. A redirect_uri in the URL alone is ignored.
 *
 * CommentLastReviewed: 2026-12-21
 */
@Component({
  selector: 'app-error-page',
  imports: [ButtonComponent, ErrorAlertList, I18nPipe, ReturnToAppComponent],
  templateUrl: './error-page.component.html',
})
export class ErrorPage {
  // Injects
  private readonly errorService = inject(ErrorHandlerService);
  private readonly location = inject(Location);
  private readonly router = inject(Router);

  // Constants
  private readonly stateRedirectUri = getRedirectUriFromState(this.location.getState());

  // Computed Signals
  protected readonly errors = computed(() =>
    this.errorService
      .getAllErrors()()
      .filter((e) => !e.isHandled),
  );
  // History state survives reload and back/forward, so offer the return only while the error shows.
  protected readonly redirectUri = computed(() =>
    this.errors().length > 0 ? this.stateRedirectUri : undefined,
  );

  protected back(): void {
    this.errorService.markAllAsHandled();
    void this.router.navigate(['/']);
  }

  protected closeErrors(): void {
    this.errorService.markAllAsHandled();
  }
}
