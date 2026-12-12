<?php

declare(strict_types=1);

namespace App\Todo\Domain;

use App\User\Domain\User;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

/**
 * Aggregate root. No setters: state changes through intention-revealing methods that
 * enforce the invariants of docs/specs/2026-12-11-mvp/03 and 05 (ADR 0007).
 */
#[ORM\Entity(repositoryClass: TodoRepository::class)]
#[ORM\Table(name: 'todo')]
#[ORM\UniqueConstraint(name: 'uniq_todo_owner_number', columns: ['owner_id', 'number'])]
#[ORM\UniqueConstraint(name: 'uniq_todo_owner_key', columns: ['owner_id', 'key'])]
class Todo
{
    public const TITLE_MAX = 200;
    public const DESCRIPTION_MAX = 5000;

    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Column]
    private int $number;

    #[ORM\Column(name: '`key`', length: 32)]
    private string $key;

    #[ORM\Column(length: self::TITLE_MAX)]
    private string $title;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $description = null;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $completedAt = null;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    private \DateTimeImmutable $updatedAt;

    /** In the trash since (ADR 0019): invisible to the API, restorable until purged. */
    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $deletedAt = null;

    private function __construct()
    {
    }

    public static function create(User $owner, int $number, TodoKey $key, string $title, ?string $description, \DateTimeImmutable $now): self
    {
        $todo = new self();
        $todo->id = Uuid::v7();
        $todo->owner = $owner;
        $todo->number = $number;
        $todo->key = $key->toString();
        $todo->title = self::validTitle($title);
        $todo->description = self::validDescription($description);
        $todo->createdAt = $now;
        $todo->updatedAt = $now;

        return $todo;
    }

    public function rename(string $title, \DateTimeImmutable $now): void
    {
        $this->title = self::validTitle($title);
        $this->updatedAt = $now;
    }

    /** `null`, empty or whitespace clears the description. */
    public function describe(?string $description, \DateTimeImmutable $now): void
    {
        $this->description = self::validDescription($description);
        $this->updatedAt = $now;
    }

    /** Idempotent: completing a completed todo keeps the original completedAt. */
    public function complete(\DateTimeImmutable $now): void
    {
        if (null !== $this->completedAt) {
            return;
        }
        $this->completedAt = $now;
        $this->updatedAt = $now;
    }

    /** Idempotent. */
    public function reopen(\DateTimeImmutable $now): void
    {
        if (null === $this->completedAt) {
            return;
        }
        $this->completedAt = null;
        $this->updatedAt = $now;
    }

    /** Moves the todo to the trash; it keeps its key and state for a restore. */
    public function delete(\DateTimeImmutable $now): void
    {
        $this->deletedAt ??= $now;
    }

    public function restore(): void
    {
        $this->deletedAt = null;
    }

    private static function validTitle(string $title): string
    {
        // PostgreSQL cuts strings at NUL: the stored value would differ from the accepted one.
        if (str_contains($title, "\0")) {
            throw InvalidTodo::forTitle('This value must not contain NUL characters.');
        }
        $title = trim($title);
        if ('' === $title) {
            throw InvalidTodo::forTitle('This value should not be blank.');
        }
        if (mb_strlen($title) > self::TITLE_MAX) {
            throw InvalidTodo::forTitle(\sprintf('This value is too long. It should have %d characters or less.', self::TITLE_MAX));
        }

        return $title;
    }

    private static function validDescription(?string $description): ?string
    {
        if (null !== $description && str_contains($description, "\0")) {
            throw InvalidTodo::forDescription('This value must not contain NUL characters.');
        }
        $description = null === $description ? '' : trim($description);
        if ('' === $description) {
            return null;
        }
        if (mb_strlen($description) > self::DESCRIPTION_MAX) {
            throw InvalidTodo::forDescription(\sprintf('This value is too long. It should have %d characters or less.', self::DESCRIPTION_MAX));
        }

        return $description;
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getOwner(): User
    {
        return $this->owner;
    }

    public function getNumber(): int
    {
        return $this->number;
    }

    public function getKey(): string
    {
        return $this->key;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function isCompleted(): bool
    {
        return null !== $this->completedAt;
    }

    public function getCompletedAt(): ?\DateTimeImmutable
    {
        return $this->completedAt;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }

    public function isDeleted(): bool
    {
        return null !== $this->deletedAt;
    }

    public function getDeletedAt(): ?\DateTimeImmutable
    {
        return $this->deletedAt;
    }
}
