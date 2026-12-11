<?php

declare(strict_types=1);

namespace App\Tests\Api\Todo;

use App\Tests\Api\ApiTestCase;
use App\Tests\Fixtures\ThrowOnUserRegistered;
use Doctrine\DBAL\Connection;

final class KeySequenceApiTest extends ApiTestCase
{
    protected function tearDown(): void
    {
        ThrowOnUserRegistered::$enabled = false;
        parent::tearDown();
    }

    public function test_registration_starts_a_key_sequence(): void
    {
        $this->registerAndLogin('anette');

        $next = $this->connection()->fetchOne(
            'SELECT s.next_number FROM todo_key_sequence s JOIN app_user u ON u.id = s.owner_id WHERE u.username = ?',
            ['anette'],
        );

        self::assertSame(1, $next);
    }

    public function test_failing_reaction_rolls_back_registration(): void
    {
        ThrowOnUserRegistered::$enabled = true;

        $result = $this->json('POST', '/api/auth/register', [
            'firstName' => 'Boom', 'lastName' => 'Boom', 'username' => 'boom', 'password' => self::PASSWORD,
        ]);

        self::assertSame(500, $result['status']);
        self::assertSame(0, $this->connection()->fetchOne("SELECT COUNT(*) FROM app_user WHERE username = 'boom'"));
    }

    private function connection(): Connection
    {
        return static::getContainer()->get(Connection::class);
    }
}
