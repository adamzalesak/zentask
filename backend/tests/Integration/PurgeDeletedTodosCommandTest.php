<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use App\Shared\Bus\CommandBus;
use App\Todo\Features\CreateTodo\CreateTodoCommand;
use App\User\Domain\UserRepository;
use App\User\Features\Register\RegisterCommand;
use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Tester\CommandTester;

/** ADR 0019: the trash is emptied after the retention period, nothing else is touched. */
final class PurgeDeletedTodosCommandTest extends KernelTestCase
{
    public function test_purges_only_todos_deleted_longer_ago_than_the_retention(): void
    {
        $kernel = self::bootKernel();
        $commands = self::getContainer()->get(CommandBus::class);
        $commands->dispatch(new RegisterCommand('Anette', 'Black', 'purge', 'password123'));
        $owner = self::getContainer()->get(UserRepository::class)->findByUsername('purge');
        self::assertNotNull($owner);
        foreach (['Kept', 'Recently deleted', 'Long deleted'] as $title) {
            $commands->dispatch(new CreateTodoCommand($owner->getId(), $title, null));
        }
        $db = self::getContainer()->get(Connection::class);
        $db->executeStatement("UPDATE todo SET deleted_at = now() - interval '1 day' WHERE title = 'Recently deleted'");
        $db->executeStatement("UPDATE todo SET deleted_at = now() - interval '31 days' WHERE title = 'Long deleted'");

        $tester = new CommandTester((new Application($kernel))->find('app:todo:purge-deleted'));
        $tester->execute([]);

        $tester->assertCommandIsSuccessful();
        self::assertStringContainsString('Purged 1 todo', $tester->getDisplay());
        self::assertSame(['Kept', 'Recently deleted'], $db->fetchFirstColumn('SELECT title FROM todo ORDER BY number'));
    }
}
