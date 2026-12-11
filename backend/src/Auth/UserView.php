<?php

declare(strict_types=1);

namespace App\Auth;

use App\User\Domain\User;

/** The current user as the API exposes it (no internal id). */
final readonly class UserView
{
    public function __construct(
        public string $username,
        public string $firstName,
        public string $lastName,
    ) {
    }

    public static function fromUser(User $user): self
    {
        return new self($user->getUsername(), $user->getFirstName(), $user->getLastName());
    }
}
