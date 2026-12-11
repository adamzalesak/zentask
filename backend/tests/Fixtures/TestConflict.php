<?php

declare(strict_types=1);

namespace App\Tests\Fixtures;

use App\Shared\Problem\ProblemException;

final class TestConflict extends ProblemException
{
    public function slug(): string
    {
        return 'test-conflict';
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
