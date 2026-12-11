<?php

declare(strict_types=1);

namespace App\Auth\Csrf;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

final class CsrfTokenInvalid extends ProblemException
{
    public function type(): ProblemType
    {
        return ProblemType::CsrfTokenInvalid;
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
