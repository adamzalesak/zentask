<?php

declare(strict_types=1);

namespace App\Todo\Features\DeleteTodo;

use App\Shared\Bus\Command;
use Symfony\Component\Uid\Uuid;

/**
 * @implements Command<null>
 */
final readonly class DeleteTodoCommand implements Command
{
    public function __construct(
        public Uuid $ownerId,
        public string $key,
    ) {
    }
}
