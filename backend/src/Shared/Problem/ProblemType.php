<?php

declare(strict_types=1);

namespace App\Shared\Problem;

/**
 * Every Problem Details `type` the API can return (ADR 0013). Exported to OpenAPI as an
 * enum, so the frontend's types are generated from this list, never copied.
 */
enum ProblemType: string
{
    case MalformedRequest = '/problems/malformed-request';
    case Unauthenticated = '/problems/unauthenticated';
    case InvalidCredentials = '/problems/invalid-credentials';
    case Forbidden = '/problems/forbidden';
    case CsrfTokenInvalid = '/problems/csrf-token-invalid';
    case NotFound = '/problems/not-found';
    case MethodNotAllowed = '/problems/method-not-allowed';
    case UsernameTaken = '/problems/username-taken';
    case UnsupportedMediaType = '/problems/unsupported-media-type';
    case ValidationFailed = '/problems/validation-failed';
    case TooManyLoginAttempts = '/problems/too-many-login-attempts';
    case TooManyRequests = '/problems/too-many-requests';
    /** Any other HTTP error status; the `status` and `title` say which. */
    case HttpError = '/problems/http-error';
    case InternalError = '/problems/internal-error';
}
