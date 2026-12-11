<?php

declare(strict_types=1);

namespace App\Tests\Unit\Todo;

use App\Todo\Domain\KeyFormat;
use App\Todo\Domain\TodoKey;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class TodoKeyTest extends TestCase
{
    #[DataProvider('keys')]
    public function test_formats_prefix_and_zero_padded_number(string $prefix, int $digits, int $number, string $expected): void
    {
        self::assertSame($expected, TodoKey::create(new KeyFormat($prefix, $digits), $number)->toString());
    }

    /**
     * @return iterable<array{string, int, int, string}>
     */
    public static function keys(): iterable
    {
        yield ['ZEN', 5, 1, 'ZEN00001'];
        yield ['ZEN', 5, 100000, 'ZEN100000'];
        yield ['ABC', 3, 1, 'ABC001'];
        yield ['ABC', 3, 1000, 'ABC1000'];
    }

    public function test_number_must_be_positive(): void
    {
        $this->expectException(\InvalidArgumentException::class);

        TodoKey::create(new KeyFormat('ZEN', 5), 0);
    }
}
