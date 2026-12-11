<?php

declare(strict_types=1);

namespace App\Todo\Features\UpdateTodo;

use App\Shared\Bus\Command;
use App\Todo\TodoView;
use Symfony\Component\Uid\Uuid;

/**
 * @implements Command<TodoView>
 */
final readonly class UpdateTodoCommand implements Command
{
    public function __construct(
        public Uuid $ownerId,
        public string $key,
        public string $title,
        public ?string $description,
    ) {
    }
}
