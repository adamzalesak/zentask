<?php

declare(strict_types=1);

namespace App\Shared\Bus;

/**
 * A state-changing message for `command.bus` (wrapped in a transaction).
 *
 * @template TResult
 */
interface Command
{
}
