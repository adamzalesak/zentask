<?php

declare(strict_types=1);

namespace App\Tests\Unit\Todo;

use App\Todo\Domain\KeyFormat;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class KeyFormatTest extends TestCase
{
    public function test_valid_config_is_accepted(): void
    {
        $format = new KeyFormat('ZEN', 5);

        self::assertSame('ZEN', $format->prefix);
        self::assertSame(5, $format->digits);
    }

    #[DataProvider('invalidConfigs')]
    public function test_invalid_config_fails_fast(string $prefix, int $digits): void
    {
        $this->expectException(\InvalidArgumentException::class);

        new KeyFormat($prefix, $digits);
    }

    /**
     * @return iterable<string, array{string, int}>
     */
    public static function invalidConfigs(): iterable
    {
        yield 'lowercase prefix' => ['zen', 5];
        yield 'empty prefix' => ['', 5];
        yield 'prefix too long' => ['TOOLONGPREFIX', 5];
        yield 'digits 0' => ['ZEN', 0];
        // The number columns are INT: more than 10 digits could never be filled.
        yield 'digits 11' => ['ZEN', 11];
    }
}
