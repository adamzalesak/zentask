<?php

declare(strict_types=1);

namespace App\Todo\Features\CreateTodo;

use App\Shared\Bus\CommandBus;
use App\User\Domain\UserRepository;
use Symfony\Component\Console\Attribute\Argument;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Attribute\Option;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Uid\Uuid;

/**
 * The same CreateTodoCommand as the API, from the CLI (handlers are independent of
 * HTTP, ADR 0007). Used by the concurrency tests; --idempotency-key makes a retried
 * script safe (ADR 0018).
 */
#[AsCommand(name: 'app:todo:create', description: 'Create a todo for a user and print its key')]
final readonly class CreateTodoConsoleCommand
{
    public function __construct(private CommandBus $commands, private UserRepository $users)
    {
    }

    public function __invoke(
        #[Argument] string $username,
        #[Argument] string $title,
        OutputInterface $output,
        #[Option(description: 'A UUID; a rerun with the same key and title creates nothing')] ?string $idempotencyKey = null,
    ): int {
        $user = $this->users->findByUsername($username);
        if (null === $user) {
            $output->writeln(\sprintf('<error>User "%s" not found.</error>', $username));

            return Command::FAILURE;
        }

        if (null !== $idempotencyKey && !Uuid::isValid($idempotencyKey)) {
            $output->writeln('<error>--idempotency-key must be a UUID.</error>');

            return Command::INVALID;
        }

        $key = null === $idempotencyKey ? null : Uuid::fromString($idempotencyKey);
        $todo = $this->commands->dispatch(new CreateTodoCommand($user->getId(), $title, null, $key))->todo;
        $output->writeln($todo->key);

        return Command::SUCCESS;
    }
}
