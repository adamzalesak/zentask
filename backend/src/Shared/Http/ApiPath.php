<?php

declare(strict_types=1);

namespace App\Shared\Http;

/** The one definition of "an API request", shared by the API-wide listeners. */
final class ApiPath
{
    public static function matches(string $pathInfo): bool
    {
        return '/api' === $pathInfo || str_starts_with($pathInfo, '/api/');
    }
}
