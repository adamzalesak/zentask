<?php

declare(strict_types=1);

namespace App\Auth\Login;

use App\Shared\Problem\ProblemException;

final class TooManyLoginAttempts extends ProblemException
{
    public function slug(): string
    {
        return 'too-many-login-attempts';
    }

    public function status(): int
    {
        return 429;
    }

    public function title(): string
    {
        return 'Too many login attempts';
    }
}
