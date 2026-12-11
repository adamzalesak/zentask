<?php

declare(strict_types=1);

namespace App\Auth\Features\Login;

/**
 * Body of `POST /api/auth/login`. Documentation only: the request is read by Symfony's
 * `json_login` authenticator.
 */
final readonly class LoginInput
{
    public function __construct(
        public string $username,
        public string $password,
    ) {
    }
}
