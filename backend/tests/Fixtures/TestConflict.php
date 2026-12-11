<?php

declare(strict_types=1);

namespace App\Tests\Fixtures;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemType;

final class TestConflict extends ProblemException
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
        return 'Test conflict';
    }
}
