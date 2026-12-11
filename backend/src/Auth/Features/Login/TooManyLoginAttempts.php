<?php

declare(strict_types=1);

namespace App\Auth\Features\Login;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

final class TooManyLoginAttempts extends ProblemException
{
    public function type(): ProblemType
    {
        return ProblemType::TooManyLoginAttempts;
    }
}
