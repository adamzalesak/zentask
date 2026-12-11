<?php

declare(strict_types=1);

namespace App\User\Domain;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

final class UsernameTaken extends ProblemException
{
    public function type(): ProblemType
    {
        return ProblemType::UsernameTaken;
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
