<?php

declare(strict_types=1);

namespace App\Todo\Features\PurgeDeletedTodos;

use App\Shared\Bus\CommandBus;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Attribute\Option;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Output\OutputInterface;

/** Run periodically (cron) in production; ADR 0019. */
#[AsCommand(name: 'app:todo:purge-deleted', description: 'Delete for good the todos that have been in the trash longer than the retention')]
final readonly class PurgeDeletedTodosConsoleCommand
{
    public const DEFAULT_RETENTION_DAYS = 30;

    public function __construct(private CommandBus $commands)
    {
    }

    public function __invoke(
        OutputInterface $output,
        #[Option(description: 'Keep todos deleted fewer days ago than this')] int $days = self::DEFAULT_RETENTION_DAYS,
    ): int {
        if ($days < 1) {
            $output->writeln('<error>--days must be at least 1.</error>');

            return Command::INVALID;
        }

        $purged = $this->commands->dispatch(new PurgeDeletedTodosCommand($days));
        $output->writeln(\sprintf('Purged %d todo(s) deleted more than %d days ago.', $purged, $days));

        return Command::SUCCESS;
    }
}
