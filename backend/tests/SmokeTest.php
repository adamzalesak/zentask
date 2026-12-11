<?php

declare(strict_types=1);

namespace App\Tests;

use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;

final class SmokeTest extends KernelTestCase
{
    public function test_database_is_reachable(): void
    {
        self::bootKernel();
        $connection = self::getContainer()->get(Connection::class);
        self::assertSame(1, $connection->fetchOne('SELECT 1'));
    }
}
