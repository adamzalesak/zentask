<?php

declare(strict_types=1);

namespace App\Auth\Login;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

final class TooManyLoginAttempts extends ProblemException
{
    public function type(): ProblemType
    {
        return ProblemType::TooManyLoginAttempts;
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
