<?php

declare(strict_types=1);

namespace App\User\Domain;

use Symfony\Component\Uid\Uuid;

/** Domain event: a user account was created (ADR 0016). */
final readonly class UserRegistered
{
    public function __construct(public Uuid $userId)
    {
    }
}
