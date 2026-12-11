<?php

declare(strict_types=1);

namespace App\Todo\Features\CreateTodo;

use App\Shared\Bus\Command;
use App\Todo\TodoView;
use Symfony\Component\Uid\Uuid;

/**
 * @implements Command<TodoView>
 */
final readonly class CreateTodoCommand implements Command
{
    public function __construct(
        public Uuid $ownerId,
        public string $title,
        public ?string $description,
    ) {
    }
}
