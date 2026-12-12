<?php

declare(strict_types=1);

namespace App\Todo\Features\PurgeDeletedTodos;

use App\Shared\Bus\Command;

/**
 * @implements Command<int>
 */
final readonly class PurgeDeletedTodosCommand implements Command
{
    public function __construct(public int $retentionDays)
    {
    }
}
