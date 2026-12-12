<?php

declare(strict_types=1);

namespace App\Shared\Problem;

/**
 * Every Problem Details `type` the API can return, with its status and title — the one
 * table of ADR 0013. Exported to OpenAPI as an enum, so the frontend's types are
 * generated from this list, never copied.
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
    case IdempotencyKeyReused = '/problems/idempotency-key-reused';
    case TooManyLoginAttempts = '/problems/too-many-login-attempts';
    case TooManyRequests = '/problems/too-many-requests';
    /** Any other HTTP error status; the `status` and `title` say which. */
    case HttpError = '/problems/http-error';
    case InternalError = '/problems/internal-error';

    /** The HTTP status; for HttpError the response keeps the exception's own status. */
    public function status(): int
    {
        return match ($this) {
            self::MalformedRequest => 400,
            self::Unauthenticated, self::InvalidCredentials => 401,
            self::Forbidden, self::CsrfTokenInvalid => 403,
            self::NotFound => 404,
            self::MethodNotAllowed => 405,
            self::UsernameTaken => 409,
            self::UnsupportedMediaType => 415,
            self::ValidationFailed, self::IdempotencyKeyReused => 422,
            self::TooManyLoginAttempts, self::TooManyRequests => 429,
            self::HttpError, self::InternalError => 500,
        };
    }

    public function title(): string
    {
        return match ($this) {
            self::MalformedRequest => 'Malformed request',
            self::Unauthenticated => 'Authentication required',
            self::InvalidCredentials => 'Invalid username or password',
            self::Forbidden => 'Forbidden',
            self::CsrfTokenInvalid => 'Missing or invalid CSRF token',
            self::NotFound => 'Not found',
            self::MethodNotAllowed => 'Method not allowed',
            self::UsernameTaken => 'Username is already taken',
            self::UnsupportedMediaType => 'Unsupported media type',
            self::ValidationFailed => 'Validation failed',
            self::IdempotencyKeyReused => 'Idempotency key reused',
            self::TooManyLoginAttempts => 'Too many login attempts',
            self::TooManyRequests => 'Too many requests',
            self::HttpError => 'HTTP error',
            self::InternalError => 'Internal server error',
        };
    }
}
