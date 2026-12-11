<?php

declare(strict_types=1);

namespace App\Tests\Fixtures;

use App\User\Domain\UserRegistered;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

/**
 * A reaction that fails on demand, to prove a failing reaction rolls back the
 * registration (ADR 0016). Registered only in the test environment.
 */
#[AsMessageHandler(bus: 'event.bus')]
final class ThrowOnUserRegistered
{
    public static bool $enabled = false;

    public function __invoke(UserRegistered $event): void
    {
        if (self::$enabled) {
            throw new \RuntimeException('Reaction failed on purpose.');
        }
    }
}
