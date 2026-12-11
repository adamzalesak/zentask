import type {ApiError} from '@/api/api-error';
import {getGetMeQueryOptions, type UserView} from '@/api/generated/zentask';

/**
 * The only way the app reads the current user. Route guards handle its 401 themselves,
 * so it opts out of the global "session expired → login" redirect.
 */
export function meQueryOptions() {
  return getGetMeQueryOptions<UserView, ApiError>({
    query: {meta: {skipUnauthorizedRedirect: true}},
  });
}
