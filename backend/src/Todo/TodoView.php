<?php

declare(strict_types=1);

namespace App\Todo;

use App\Todo\Domain\Todo;
use OpenApi\Attributes as OA;

/** A todo as the API exposes it: addressed by key, internal id never exposed (ADR 0015). */
#[OA\Schema(required: ['key', 'title', 'description', 'completed', 'completedAt', 'createdAt', 'updatedAt'])]
final readonly class TodoView
{
    public function __construct(
        #[OA\Property(example: 'ZEN00001')]
        public string $key,
        public string $title,
        public ?string $description,
        public bool $completed,
        #[OA\Property(format: 'date-time')]
        public ?string $completedAt,
        #[OA\Property(format: 'date-time')]
        public string $createdAt,
        #[OA\Property(format: 'date-time')]
        public string $updatedAt,
    ) {
    }

    public static function fromTodo(Todo $todo): self
    {
        return new self(
            $todo->getKey(),
            $todo->getTitle(),
            $todo->getDescription(),
            $todo->isCompleted(),
            $todo->getCompletedAt()?->setTimezone(new \DateTimeZone('UTC'))->format(\DATE_ATOM),
            $todo->getCreatedAt()->setTimezone(new \DateTimeZone('UTC'))->format(\DATE_ATOM),
            $todo->getUpdatedAt()->setTimezone(new \DateTimeZone('UTC'))->format(\DATE_ATOM),
        );
    }
}
