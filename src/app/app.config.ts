import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { provideTransloco, TRANSLOCO_TRANSPILER } from '@jsverse/transloco';
import { authInterceptor, provideAuth } from 'angular-auth-oidc-client';

import { GlobalErrorHandler } from '@/app/error/global-error-handler';
import { agbConsentInterceptor } from '@/app/interceptors/agb-consent.interceptor';
import { errorHttpInterceptor } from '@/app/interceptors/error-http-interceptor';
import { impersonationInterceptor } from '@/app/interceptors/impersonation-interceptor';
import { AgridataTitleStrategy } from '@/app/title.strategy';
import { Configuration } from '@/entities/openapi';
import { environment } from '@/environments/environment';
import { FlairService } from '@/features/flair';
import { i18nConfig } from '@/shared/i18n/i18n.config';
import { GA_MEASUREMENT_ID, GA_SCRIPT_URL } from '@/shared/lib/analytics.config';
import { oidcConfig } from '@/shared/lib/auth';

import { routes } from './app.routes';
import { SkipMissingParamTranspiler } from './skip-missing-param-transpiler';
import { TranslocoHttpLoader } from './transloco-loader';

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: GA_MEASUREMENT_ID, useValue: environment.googleAnalyticsMeasurementId },
    { provide: GA_SCRIPT_URL, useValue: 'https://www.googletagmanager.com/gtag/js' },
    { provide: TitleStrategy, useClass: AgridataTitleStrategy },
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideAppInitializer(() => inject(FlairService).start()),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions(),
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
    ),
    provideHttpClient(
      withInterceptors([
        agbConsentInterceptor,
        errorHttpInterceptor,
        authInterceptor(),
        impersonationInterceptor,
      ]),
    ),
    {
      provide: Configuration,
      useValue: new Configuration({ basePath: environment.apiBaseUrl }),
    },
    provideTransloco({
      config: {
        ...i18nConfig,
      },
      loader: TranslocoHttpLoader,
    }),
    provideAuth({
      config: {
        ...oidcConfig,
      },
    }),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    { provide: TRANSLOCO_TRANSPILER, useClass: SkipMissingParamTranspiler },
  ],
};
