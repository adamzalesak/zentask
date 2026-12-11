<?php

declare(strict_types=1);

namespace App\Auth\Features\Csrf;

final readonly class CsrfTokenView
{
    public function __construct(public string $token)
    {
    }
}
