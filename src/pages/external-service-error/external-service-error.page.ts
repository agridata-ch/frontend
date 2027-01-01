import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';

import { I18nPipe } from '@/shared/i18n/i18n.pipe';
import { getRedirectUriFromState } from '@/shared/lib/redirect-uri.helper';
import { ButtonComponent, ButtonVariants } from '@/shared/ui/button';
import { ReturnToAppComponent } from '@/shared/ui/return-to-app';

/**
 * Displays an error page when an external service the backend depends on is unavailable. Offers a
 * return to the data consumer's application when the create link guard navigated here with a
 * redirect_uri. A redirect_uri in the URL alone is ignored.
 *
 * CommentLastReviewed: 2026-12-17
 */
@Component({
  selector: 'app-external-service-error',
  imports: [ButtonComponent, I18nPipe, ReturnToAppComponent],
  templateUrl: './external-service-error.page.html',
})
export class ExternalServiceErrorPage {
  private readonly location = inject(Location);

  protected readonly ButtonVariants = ButtonVariants;
  protected readonly redirectUri = getRedirectUriFromState(this.location.getState());
}
