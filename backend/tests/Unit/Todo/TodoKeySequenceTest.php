<?php

declare(strict_types=1);

namespace App\Tests\Unit\Todo;

use App\Todo\Domain\TodoKeySequence;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Uid\Uuid;

final class TodoKeySequenceTest extends TestCase
{
    public function test_take_returns_consecutive_numbers_from_one(): void
    {
        $sequence = TodoKeySequence::start(Uuid::v7());

        self::assertSame(1, $sequence->take());
        self::assertSame(2, $sequence->take());
        self::assertSame(3, $sequence->take());
    }
}
