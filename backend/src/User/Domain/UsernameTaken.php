<?php

declare(strict_types=1);

namespace App\User\Domain;

use App\Shared\Problem\ProblemException;

final class UsernameTaken extends ProblemException
{
    public function slug(): string
    {
        return 'username-taken';
    }

    public function status(): int
    {
        return 409;
    }

    public function title(): string
    {
        return 'Username is already taken';
    }

    public function violations(): array
    {
        return [['field' => 'username', 'message' => 'This username is already taken.']];
    }
}
