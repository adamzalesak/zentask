<?php

declare(strict_types=1);

namespace App\Tests\Unit\Shared;

use App\Shared\Domain\RecordsDomainEvents;
use PHPUnit\Framework\TestCase;

final class RecordsDomainEventsTest extends TestCase
{
    public function test_release_returns_recorded_events_once(): void
    {
        $a = new \stdClass();
        $b = new \stdClass();
        $aggregate = new class {
            use RecordsDomainEvents;

            public function happen(object $event): void
            {
                $this->recordThat($event);
            }
        };

        $aggregate->happen($a);
        $aggregate->happen($b);

        self::assertSame([$a, $b], $aggregate->releaseEvents());
        self::assertSame([], $aggregate->releaseEvents());
    }
}
