<?php

declare(strict_types=1);

namespace App\Tests\Unit\Todo;

use App\Shared\Problem\ProblemType;
use App\Todo\Domain\InvalidTodo;
use App\Todo\Domain\KeyFormat;
use App\Todo\Domain\Todo;
use App\Todo\Domain\TodoKey;
use App\User\Domain\User;
use PHPUnit\Framework\TestCase;

final class TodoTest extends TestCase
{
    public function test_create_trims_title_and_nulls_blank_description(): void
    {
        $todo = $this->todo('  Buy milk ', " \n ");

        self::assertSame('Buy milk', $todo->getTitle());
        self::assertNull($todo->getDescription());
        self::assertSame('ZEN00001', $todo->getKey());
        self::assertSame(1, $todo->getNumber());
        self::assertFalse($todo->isCompleted());
    }

    public function test_description_is_trimmed(): void
    {
        self::assertSame('Two lines', $this->todo('Title', "  Two lines \n")->getDescription());
    }

    public function test_blank_title_is_rejected(): void
    {
        try {
            $this->todo('   ', null);
            self::fail('Expected InvalidTodo');
        } catch (InvalidTodo $e) {
            self::assertSame(422, $e->status());
            self::assertSame(ProblemType::ValidationFailed, $e->type());
            self::assertSame('title', $e->violations()[0]['field']);
        }
    }

    public function test_title_over_200_and_description_over_5000_are_rejected(): void
    {
        $this->todo(str_repeat('a', 200), str_repeat('b', 5000));

        try {
            $this->todo(str_repeat('a', 201), null);
            self::fail('Expected InvalidTodo for the title');
        } catch (InvalidTodo $e) {
            self::assertSame('title', $e->violations()[0]['field']);
        }

        try {
            $this->todo('Title', str_repeat('b', 5001));
            self::fail('Expected InvalidTodo for the description');
        } catch (InvalidTodo $e) {
            self::assertSame('description', $e->violations()[0]['field']);
        }
    }

    public function test_length_counts_characters_not_bytes(): void
    {
        self::assertSame(200, mb_strlen($this->todo(str_repeat('ř', 200), null)->getTitle()));
    }

    public function test_complete_is_idempotent_and_keeps_first_completed_at(): void
    {
        $todo = $this->todo('Title', null);
        $first = new \DateTimeImmutable('2026-12-11 11:00:00');

        $todo->complete($first);
        $todo->complete(new \DateTimeImmutable('2026-12-11 12:00:00'));

        self::assertTrue($todo->isCompleted());
        self::assertEquals($first, $todo->getCompletedAt());
        self::assertEquals($first, $todo->getUpdatedAt());
    }

    public function test_reopen_clears_completed_at(): void
    {
        $todo = $this->todo('Title', null);
        $todo->complete(new \DateTimeImmutable('2026-12-11 11:00:00'));

        $todo->reopen(new \DateTimeImmutable('2026-12-11 12:00:00'));
        $todo->reopen(new \DateTimeImmutable('2026-12-11 13:00:00'));

        self::assertFalse($todo->isCompleted());
        self::assertNull($todo->getCompletedAt());
        self::assertEquals(new \DateTimeImmutable('2026-12-11 12:00:00'), $todo->getUpdatedAt());
    }

    public function test_state_changes_bump_updated_at(): void
    {
        $todo = $this->todo('Title', null);
        self::assertEquals(new \DateTimeImmutable('2026-12-11 10:00:00'), $todo->getUpdatedAt());

        $todo->rename('New title', $renamed = new \DateTimeImmutable('2026-12-11 11:00:00'));
        self::assertSame('New title', $todo->getTitle());
        self::assertEquals($renamed, $todo->getUpdatedAt());

        $todo->describe('Details', $described = new \DateTimeImmutable('2026-12-11 12:00:00'));
        self::assertSame('Details', $todo->getDescription());
        self::assertEquals($described, $todo->getUpdatedAt());

        $todo->describe('  ', new \DateTimeImmutable('2026-12-11 13:00:00'));
        self::assertNull($todo->getDescription());
        self::assertEquals(new \DateTimeImmutable('2026-12-11 10:00:00'), $todo->getCreatedAt());
    }

    public function test_rename_validates_like_create(): void
    {
        $this->expectException(InvalidTodo::class);

        $this->todo('Title', null)->rename(' ', new \DateTimeImmutable());
    }

    public function test_delete_moves_to_trash_and_restore_brings_it_back(): void
    {
        $todo = $this->todo('Title', null);
        $deletedAt = new \DateTimeImmutable('2026-12-12 10:00:00');

        $todo->delete($deletedAt);
        $todo->delete(new \DateTimeImmutable('2026-12-12 11:00:00'));

        self::assertTrue($todo->isDeleted());
        self::assertEquals($deletedAt, $todo->getDeletedAt(), 'a second delete keeps the first time');

        $todo->restore();

        self::assertFalse($todo->isDeleted());
        self::assertNull($todo->getDeletedAt());
        self::assertSame('ZEN00001', $todo->getKey(), 'restored with its own key');
    }

    private function todo(string $title, ?string $description): Todo
    {
        $owner = User::register('Anette', 'Black', 'anette', 'hash', new \DateTimeImmutable());

        return Todo::create(
            $owner,
            1,
            TodoKey::create(new KeyFormat('ZEN', 5), 1),
            $title,
            $description,
            new \DateTimeImmutable('2026-12-11 10:00:00'),
        );
    }
}
