<?php

declare(strict_types=1);

namespace App\Auth\Csrf;

use App\Shared\Problem\ProblemException;

final class CsrfTokenInvalid extends ProblemException
{
    public function slug(): string
    {
        return 'csrf-token-invalid';
    }

    public function status(): int
    {
        return 403;
    }

    public function title(): string
    {
        return 'Missing or invalid CSRF token';
    }
}
