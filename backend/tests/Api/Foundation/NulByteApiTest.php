<?php

declare(strict_types=1);

namespace App\Tests\Api\Foundation;

use App\Tests\Api\ApiTestCase;

/**
 * PostgreSQL (libpq) cuts strings at a NUL byte: without guards, a lookup could match a
 * different record and the stored value could differ from the one in the response.
 */
final class NulByteApiTest extends ApiTestCase
{
    public function test_login_with_a_nul_byte_in_the_username_fails(): void
    {
        $username = $this->registerViaHttp();
        $this->json('POST', '/api/auth/logout');

        $this->json('POST', '/api/auth/login', ['username' => $username."\0zz", 'password' => self::PASSWORD]);

        self::assertResponseStatusCodeSame(401);
    }

    public function test_a_key_with_a_nul_byte_is_not_found(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');

        $this->json('GET', '/api/todos/ZEN00001%00junk');

        self::assertResponseStatusCodeSame(404);
    }

    public function test_a_title_with_a_nul_byte_is_rejected(): void
    {
        $this->registerAndLogin();

        $result = $this->json('POST', '/api/todos', ['title' => "a\0b"]);

        self::assertResponseStatusCodeSame(422);
        self::assertIsArray($result['body']['violations']);
        self::assertIsArray($result['body']['violations'][0]);
        self::assertSame('title', $result['body']['violations'][0]['field']);
    }

    public function test_a_name_with_a_nul_byte_is_rejected(): void
    {
        $this->json('POST', '/api/auth/register', [
            'firstName' => "Anette\0",
            'lastName' => 'Black',
            'username' => 'user'.bin2hex(random_bytes(4)),
            'password' => self::PASSWORD,
        ]);

        self::assertResponseStatusCodeSame(422);
    }
}
