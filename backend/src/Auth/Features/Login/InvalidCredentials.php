<?php

declare(strict_types=1);

namespace App\Auth\Features\Login;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

/** Same answer for an unknown user and a wrong password (ADR 0003). */
final class InvalidCredentials extends ProblemException
{
    public function type(): ProblemType
    {
        return ProblemType::InvalidCredentials;
    }
}
