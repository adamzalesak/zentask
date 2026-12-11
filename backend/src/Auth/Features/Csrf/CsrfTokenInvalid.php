<?php

declare(strict_types=1);

namespace App\Auth\Features\Csrf;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

final class CsrfTokenInvalid extends ProblemException
{
    public function type(): ProblemType
    {
        return ProblemType::CsrfTokenInvalid;
    }
}
