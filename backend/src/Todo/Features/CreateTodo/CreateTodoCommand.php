<?php

declare(strict_types=1);

namespace App\Todo\Features\CreateTodo;

use App\Shared\Bus\Command;
use Symfony\Component\Uid\Uuid;

/**
 * @implements Command<CreatedTodo>
 */
final readonly class CreateTodoCommand implements Command
{
    public function __construct(
        public Uuid $ownerId,
        public string $title,
        public ?string $description,
        /** Makes a retry safe (ADR 0018); null = every request creates. */
        public ?Uuid $idempotencyKey = null,
    ) {
    }

    /** What the key stands for: the same key must come with the same body. */
    public function fingerprint(): string
    {
        return hash('sha256', json_encode([$this->title, $this->description], \JSON_THROW_ON_ERROR));
    }
}
