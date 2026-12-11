<?php

declare(strict_types=1);

namespace App\Auth\Login;

use App\Shared\Problem\ProblemException;

/** Same answer for an unknown user and a wrong password (ADR 0003). */
final class InvalidCredentials extends ProblemException
{
    public function slug(): string
    {
        return 'invalid-credentials';
    }

    public function status(): int
    {
        return 401;
    }

    public function title(): string
    {
        return 'Invalid username or password';
    }
}
