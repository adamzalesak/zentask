<?php

declare(strict_types=1);

namespace App\Todo\CreateTodo;

use App\Shared\Bus\CommandBus;
use App\User\Domain\UserRepository;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * The same CreateTodoCommand as the API, from the CLI (handlers are independent of
 * HTTP, ADR 0007). Used by the key-generation concurrency test.
 */
#[AsCommand(name: 'app:todo:create', description: 'Create a todo for a user and print its key')]
final class CreateTodoConsoleCommand extends Command
{
    public function __construct(private readonly CommandBus $commands, private readonly UserRepository $users)
    {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this
            ->addArgument('username', InputArgument::REQUIRED)
            ->addArgument('title', InputArgument::REQUIRED);
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $username = $input->getArgument('username');
        $title = $input->getArgument('title');
        \assert(\is_string($username) && \is_string($title));

        $user = $this->users->findByUsername($username);
        if (null === $user) {
            $output->writeln(\sprintf('<error>User "%s" not found.</error>', $username));

            return Command::FAILURE;
        }

        $todo = $this->commands->dispatch(new CreateTodoCommand($user->getId(), $title, null));
        $output->writeln($todo->key);

        return Command::SUCCESS;
    }
}
