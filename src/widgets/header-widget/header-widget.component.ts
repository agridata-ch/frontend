import { Component, computed, inject, resource } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AgridataStateService } from '@/entities/api/agridata-state.service';
import { CmsService, StrapiCollectionTypeResponse } from '@/entities/cms';
import { environment } from '@/environments/environment';
import { FlairComponent } from '@/features/flair';
import { LanguageSelectComponent } from '@/features/language-select';
import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { I18nPipe, I18nService } from '@/shared/i18n';
import { createResourceErrorHandlerEffect } from '@/shared/lib/api.helper';
import { AuthService } from '@/shared/lib/auth';
import { ButtonComponent, ButtonVariants } from '@/shared/ui/button';
import { AccountOverlayComponent } from '@/widgets/account-overlay';
import { ContactSupportInfoComponent } from '@/widgets/contact-support-info';
import { NavigationWidgetComponent } from '@/widgets/navigation-widget';
import { NotificationOverlayComponent } from '@/widgets/notification-overlay';

/**
 * Implements the header logic. It renders the application logo, includes language selection, and
 * conditionally shows the account overlay or login button depending on authentication state (a logout
 * button for authenticated users without any role). It integrates authentication services and ensures
 * reactive updates when user data changes.
 *
 * CommentLastReviewed: 2026-11-17
 */
@Component({
  selector: 'app-header-widget',
  imports: [
    RouterLink,
    LanguageSelectComponent,
    I18nPipe,
    AccountOverlayComponent,
    NavigationWidgetComponent,
    ButtonComponent,
    ContactSupportInfoComponent,
    NotificationOverlayComponent,
    FlairComponent,
  ],
  templateUrl: './header-widget.component.html',
  styleUrl: './header-widget.component.css',
})
export class HeaderWidgetComponent {
  private readonly authService = inject(AuthService);
  private readonly strapiService = inject(CmsService);
  private readonly i18nService = inject(I18nService);
  private readonly router = inject(Router);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly stateService = inject(AgridataStateService);

  protected readonly cmsPagesResource = resource({
    params: () => ({
      isAuthenticated: this.authService.isAuthenticated(),
      locale: this.i18nService.lang(),
    }),
    loader: ({ params }) => {
      return params.isAuthenticated
        ? Promise.resolve(null)
        : this.strapiService.fetchCmsPages(params.locale);
    },
  });

  handleCmsPageResourceErrors = createResourceErrorHandlerEffect(
    this.cmsPagesResource,
    this.errorHandler,
  );

  readonly cmsPages = computed(() => {
    if (!this.cmsPagesResource.error()) {
      const data = (this.cmsPagesResource.value() as StrapiCollectionTypeResponse)?.data;
      return data ? [...data].sort((a, b) => (a.position > b.position ? 1 : -1)) : [];
    }
    return [];
  });

  readonly currentCmsPageSlug = computed(() => {
    const url = this.stateService.currentRoute();
    return url?.startsWith('/cms/') ? url.replace('/cms/', '') : null;
  });

  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());

  readonly environment = computed(() => (environment.production ? null : environment.instanceName));
  readonly envColor = computed(() => {
    switch (environment?.instanceName) {
      case 'local':
        return 'border-t-green-500';
      case 'DEV':
        return 'border-t-orange-400';
      case 'TEST':
        return 'border-t-purple-400';
      case 'INT':
        return 'border-t-blue-500';
      case 'REF':
        return 'border-t-yellow-400';
      default:
        return 'border-t-green-500';
    }
  });

  readonly hasRole = this.authService.hasRole;
  readonly userInfo = this.authService.userInfo;
  readonly ButtonVariants = ButtonVariants;

  login = () => {
    this.authService.login();
  };

  logout = () => {
    void this.authService.logout();
  };
}
