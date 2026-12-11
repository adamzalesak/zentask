import {queryOptions} from '@tanstack/react-query';
import type {ApiError} from '@/api/api-error';
import {getGetMeQueryKey, getMe, type UserView} from '@/api/generated/zentask';

/**
 * The only way the app reads the current user. Route guards handle its 401 themselves,
 * so it opts out of the global "session expired → login" redirect.
 */
export function meQueryOptions() {
  return queryOptions<UserView, ApiError>({
    queryKey: getGetMeQueryKey(),
    queryFn: ({signal}) => getMe({signal}),
    meta: {skipUnauthorizedRedirect: true},
  });
}
