<?php

declare(strict_types=1);

namespace App\Tests\Api\Auth;

use App\Tests\Api\ApiTestCase;

final class RegisterApiTest extends ApiTestCase
{
    public function test_register_creates_account_and_logs_in(): void
    {
        $result = $this->register('anette');

        self::assertSame(201, $result['status']);
        self::assertSame(['username' => 'anette', 'firstName' => 'Anette', 'lastName' => 'Black'], $result['body']);

        $me = $this->json('GET', '/api/auth/me');
        self::assertSame(200, $me['status']);
        self::assertSame('anette', $me['body']['username']);
    }

    public function test_register_lowercases_username(): void
    {
        $result = $this->register('Anette');

        self::assertSame(201, $result['status']);
        self::assertSame('anette', $result['body']['username']);
    }

    public function test_register_rejects_taken_username_in_any_casing(): void
    {
        self::assertSame(201, $this->register('anette')['status']);
        $this->json('POST', '/api/auth/logout');

        $result = $this->register('ANETTE');

        self::assertSame(409, $result['status']);
        self::assertSame('/problems/username-taken', $result['body']['type']);
    }

    public function test_username_with_a_trailing_newline_is_rejected(): void
    {
        $result = $this->json('POST', '/api/auth/register', [
            'firstName' => 'Anette',
            'lastName' => 'Black',
            'username' => "anette\n",
            'password' => 'password123',
        ]);

        self::assertSame(422, $result['status']);
    }

    public function test_register_validates_fields(): void
    {
        $result = $this->json('POST', '/api/auth/register', [
            'firstName' => '   ',
            'lastName' => 'Black',
            'username' => 'ab',
            'password' => 'short',
        ]);

        self::assertSame(422, $result['status']);
        self::assertSame('/problems/validation-failed', $result['body']['type']);
        self::assertIsArray($result['body']['violations']);
        $fields = [];
        foreach ($result['body']['violations'] as $violation) {
            self::assertIsArray($violation);
            self::assertIsString($violation['field']);
            $fields[$violation['field']] = true;
        }
        self::assertEqualsCanonicalizing(['firstName', 'password', 'username'], array_keys($fields));
    }

    public function test_register_rejects_invalid_username_characters(): void
    {
        $result = $this->register('anette black');

        self::assertSame(422, $result['status']);
    }

    public function test_register_requires_csrf_token(): void
    {
        $result = $this->json('POST', '/api/auth/register', [
            'firstName' => 'Anette', 'lastName' => 'Black', 'username' => 'anette', 'password' => self::PASSWORD,
        ], csrf: false);

        self::assertSame(403, $result['status']);
        self::assertSame('/problems/csrf-token-invalid', $result['body']['type']);
    }

    /**
     * @return array{status: int, body: array<mixed>}
     */
    private function register(string $username): array
    {
        return $this->json('POST', '/api/auth/register', [
            'firstName' => 'Anette',
            'lastName' => 'Black',
            'username' => $username,
            'password' => self::PASSWORD,
        ]);
    }
}
