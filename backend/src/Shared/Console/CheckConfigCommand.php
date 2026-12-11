<?php

declare(strict_types=1);

namespace App\Shared\Console;

use App\Todo\Domain\KeyFormat;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * The app-wide configuration check run by the container entrypoint: builds every service
 * that validates configuration (today the Todo module's KeyFormat), so bad config stops
 * the container at start instead of every request failing later. New checks join here.
 */
#[AsCommand(name: 'app:config:check', description: 'Validate application configuration')]
final readonly class CheckConfigCommand
{
    public function __construct(private KeyFormat $keyFormat)
    {
    }

    public function __invoke(OutputInterface $output): int
    {
        $output->writeln(\sprintf(
            'Configuration OK: todo keys like %s%s.',
            $this->keyFormat->prefix,
            str_pad('1', $this->keyFormat->digits, '0', \STR_PAD_LEFT),
        ));

        return Command::SUCCESS;
    }
}
