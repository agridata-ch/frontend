export const environment = {
  production: false,
  instanceName: 'REF',
  appBaseUrl: 'https://ref.agridata.ch',
  apiBaseUrl: 'https://api.ref.agridata.ch',
  cmsBaseUrl: 'https://cms.agridata.ch',
  cmsMediaUrl: 'https://media.agridata.ch/',
  cmsContactUrl: 'https://cms.agridata.ch/api/contact',
  cmsOnboardingFormUrl: 'https://cms.agridata.ch/api/onboarding-form',
  canResetTestData: false,
  titleEnvPrefix: 'r-',

  googleAnalyticsEnabled: false,
  googleAnalyticsMeasurementId: '',
  googleAnalyticsDebug: false,

  oidc: {
    authority: 'https://idp-rf.agate.ch/auth/realms/agate',
    clientId: 'agridata-rf',
    redirectUrl: 'https://ref.agridata.ch/auth-response',
    postLogoutRedirectUri: 'https://ref.agridata.ch',
    scope: 'openid offline_access',
    responseType: 'code',
    silentRenew: true,
    useRefreshToken: true,
    secureRoutes: ['https://api.ref.agridata.ch'],
  },
};
