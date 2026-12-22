import { ActivatedRouteSnapshot } from '@angular/router';

/** Query param carrying the data consumer's return URL. */
export const REDIRECT_URI_QUERY_PARAM = 'redirect_uri';

/** Navigation state key carrying the data consumer's return URL, set only by the create link guard. */
export const REDIRECT_URI_STATE_KEY = 'redirectUri';

/** Reads the data consumer's redirect_uri query param from a route snapshot. */
export function getRedirectUri(route: ActivatedRouteSnapshot): string | undefined {
  return route.queryParamMap.get(REDIRECT_URI_QUERY_PARAM) ?? undefined;
}

/** Reads the return URL from the history state, set only when the create link guard navigated here. */
export function getRedirectUriFromState(state: unknown): string | undefined {
  return typeof state === 'object' &&
    state !== null &&
    REDIRECT_URI_STATE_KEY in state &&
    typeof state[REDIRECT_URI_STATE_KEY] === 'string'
    ? state[REDIRECT_URI_STATE_KEY]
    : undefined;
}
