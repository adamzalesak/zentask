<?php

declare(strict_types=1);

namespace App\Tests\Api\Todo;

use App\Tests\Api\ApiTestCase;

/** ADR 0018: a retried create (same Idempotency-Key) answers like the first, once. */
final class IdempotentCreateApiTest extends ApiTestCase
{
    private const KEY = '0193b6a2-7c1e-4f0a-9d2b-5e8f1a3c4d6e';

    public function test_a_retry_returns_the_first_response_and_creates_nothing(): void
    {
        $this->registerAndLogin();

        $first = $this->create(['title' => 'Buy milk', 'description' => null]);
        self::assertResponseHeaderSame('Idempotent-Replayed', 'false');
        $retry = $this->create(['title' => 'Buy milk', 'description' => null]);

        self::assertResponseStatusCodeSame(201);
        self::assertResponseHeaderSame('Location', '/api/todos/ZEN00001');
        self::assertResponseHeaderSame('Idempotent-Replayed', 'true');
        self::assertSame($first['body'], $retry['body']);
        self::assertSame(1, $this->todoCount());
        // No number was burned by the retry.
        self::assertSame('ZEN00002', $this->createTodo('Next')['key']);
    }

    public function test_the_same_key_with_a_different_body_is_rejected(): void
    {
        $this->registerAndLogin();
        $this->create(['title' => 'Buy milk', 'description' => null]);

        $result = $this->create(['title' => 'Buy bread', 'description' => null]);

        self::assertResponseStatusCodeSame(422);
        self::assertSame('/problems/idempotency-key-reused', $result['body']['type']);
        self::assertSame(1, $this->todoCount());
    }

    public function test_a_retry_after_the_todo_was_deleted_does_not_recreate_it(): void
    {
        $this->registerAndLogin();
        $first = $this->create(['title' => 'Buy milk', 'description' => null]);
        $this->json('DELETE', '/api/todos/ZEN00001');

        $retry = $this->create(['title' => 'Buy milk', 'description' => null]);

        self::assertResponseStatusCodeSame(201);
        self::assertSame($first['body'], $retry['body']);
        self::assertSame([], $this->json('GET', '/api/todos')['body']['items']);
    }

    public function test_keys_are_per_user(): void
    {
        $this->registerAndLogin();
        $this->create(['title' => 'Of user A', 'description' => null]);
        $this->json('POST', '/api/auth/logout');
        $this->registerAndLogin();

        $result = $this->create(['title' => 'Of user B', 'description' => null]);

        self::assertResponseStatusCodeSame(201);
        self::assertSame('Of user B', $result['body']['title']);
        self::assertResponseHeaderSame('Idempotent-Replayed', 'false');
    }

    public function test_without_a_key_every_request_creates(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Same');
        $this->createTodo('Same');

        self::assertSame(2, $this->todoCount());
    }

    public function test_a_key_that_is_not_a_uuid_is_rejected(): void
    {
        $this->registerAndLogin();

        $result = $this->json('POST', '/api/todos', ['title' => 'x'], headers: ['Idempotency-Key' => 'not-a-uuid']);

        self::assertResponseStatusCodeSame(400);
        self::assertSame('/problems/malformed-request', $result['body']['type']);
        self::assertSame([], $this->json('GET', '/api/todos')['body']['items']);
    }

    public function test_a_rejected_create_does_not_consume_the_key(): void
    {
        $this->registerAndLogin();
        $this->create(['title' => '   ', 'description' => null]);
        self::assertResponseStatusCodeSame(422);

        // Only a created todo is recorded: the corrected request goes through.
        $this->create(['title' => 'Fixed', 'description' => null]);
        self::assertResponseStatusCodeSame(201);
        self::assertResponseHeaderSame('Idempotent-Replayed', 'false');
    }

    private function todoCount(): int
    {
        $items = $this->json('GET', '/api/todos')['body']['items'];
        self::assertIsArray($items);

        return \count($items);
    }

    /**
     * @param array<string, mixed> $body
     *
     * @return array{status: int, body: array<mixed>}
     */
    private function create(array $body): array
    {
        return $this->json('POST', '/api/todos', $body, headers: ['Idempotency-Key' => self::KEY]);
    }
}
