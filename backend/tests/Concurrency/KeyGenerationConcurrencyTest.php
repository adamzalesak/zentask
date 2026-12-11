<?php

declare(strict_types=1);

namespace App\Tests\Concurrency;

use App\Shared\Bus\CommandBus;
use App\User\Features\Register\RegisterCommand;
use DAMA\DoctrineTestBundle\PHPUnit\SkipDatabaseRollback;
use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Process\Process;

/**
 * ADR 0005 / spec 03 AC 5: parallel creates for one user, in separate processes (one
 * user's HTTP requests would be serialised by the session lock), yield gap-free unique
 * numbers. A barrier makes the race deterministic: every process is started while the
 * sequence table is locked, so all of them are waiting at the same point before any
 * proceeds.
 */
#[SkipDatabaseRollback]
final class KeyGenerationConcurrencyTest extends KernelTestCase
{
    private const PROCESSES = 12;

    private string $username;

    protected function setUp(): void
    {
        self::bootKernel();
        $this->username = 'race'.bin2hex(random_bytes(5));
        // Committed for real (no DAMA rollback): the processes must see the user.
        self::getContainer()->get(CommandBus::class)->dispatch(
            new RegisterCommand('Race', 'Condition', $this->username, 'password123'),
        );
    }

    protected function tearDown(): void
    {
        // FK cascades remove the user's todos and key sequence.
        $this->connection()->executeStatement('DELETE FROM app_user WHERE username = ?', [$this->username]);
        parent::tearDown();
    }

    public function test_parallel_creates_yield_unique_gapless_keys(): void
    {
        // The test's own connection is the barrier (this class runs without DAMA's
        // wrapping transaction, so this is a real transaction).
        $barrier = $this->connection();
        $barrier->beginTransaction();
        $barrier->executeStatement('LOCK TABLE todo_key_sequence IN ACCESS EXCLUSIVE MODE');

        $processes = [];
        try {
            for ($i = 1; $i <= self::PROCESSES; ++$i) {
                $process = new Process(['php', 'bin/console', 'app:todo:create', $this->username, "T$i", '--env=test'], \dirname(__DIR__, 2));
                $process->setTimeout(60);
                $process->start();
                $processes[] = $process;
            }

            $this->waitForWaiters($barrier, self::PROCESSES);
        } finally {
            $barrier->commit();
        }

        foreach ($processes as $process) {
            $process->wait();
            self::assertSame(0, $process->getExitCode(), $process->getErrorOutput().$process->getOutput());
        }

        $numbers = $this->connection()->fetchFirstColumn(
            'SELECT t.number FROM todo t JOIN app_user u ON u.id = t.owner_id WHERE u.username = ? ORDER BY t.number',
            [$this->username],
        );
        self::assertSame(range(1, self::PROCESSES), $numbers);
    }

    /** Polls pg_locks until $count backends wait for the locked table (max 20 s). */
    private function waitForWaiters(Connection $barrier, int $count): void
    {
        $deadline = microtime(true) + 20;
        do {
            $waiting = $barrier->fetchOne(
                "SELECT count(*) FROM pg_locks l JOIN pg_class c ON c.oid = l.relation WHERE c.relname = 'todo_key_sequence' AND NOT l.granted",
            );
            \assert(\is_int($waiting));
            if ($waiting >= $count) {
                return;
            }
            usleep(50_000);
        } while (microtime(true) < $deadline);

        self::fail(\sprintf('Only %d of %d processes reached the barrier within 20 s.', $waiting, $count));
    }

    private function connection(): Connection
    {
        return self::getContainer()->get(Connection::class);
    }
}
