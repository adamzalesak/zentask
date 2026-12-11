<?php

declare(strict_types=1);

namespace App\Auth\Csrf;

final readonly class CsrfTokenView
{
    public function __construct(public string $token)
    {
    }
}
