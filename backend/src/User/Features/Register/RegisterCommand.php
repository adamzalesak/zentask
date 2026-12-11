<?php

declare(strict_types=1);

namespace App\User\Features\Register;

use App\Shared\Bus\Command;
use App\User\Domain\User;

/**
 * @implements Command<User>
 */
final readonly class RegisterCommand implements Command
{
    public function __construct(
        public string $firstName,
        public string $lastName,
        public string $username,
        #[\SensitiveParameter]
        public string $plainPassword,
    ) {
    }
}
