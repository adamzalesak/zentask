<?php

declare(strict_types=1);

namespace App\Tests\Api\Todo;

use App\Tests\Api\ApiTestCase;

final class SetTodoCompletionApiTest extends ApiTestCase
{
    public function test_complete_and_reopen(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');

        $completed = $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => true]);
        self::assertSame(200, $completed['status']);
        self::assertTrue($completed['body']['completed']);
        self::assertIsString($completed['body']['completedAt']);

        $reopened = $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => false]);
        self::assertSame(200, $reopened['status']);
        self::assertFalse($reopened['body']['completed']);
        self::assertNull($reopened['body']['completedAt']);
    }

    public function test_completion_is_idempotent(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');

        $first = $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => true]);
        $second = $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => true]);

        self::assertSame(200, $second['status']);
        self::assertSame($first['body']['completedAt'], $second['body']['completedAt']);
    }

    public function test_body_is_validated(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');

        self::assertSame(422, $this->json('PUT', '/api/todos/ZEN00001/completion', [])['status']);
        self::assertSame(422, $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => 'yes'])['status']);
    }

    public function test_foreign_key_is_not_found_and_unchanged(): void
    {
        $this->registerAndLogin();
        $this->createTodo('A\'s todo');
        $this->json('POST', '/api/auth/logout');

        $this->registerAndLogin();
        $result = $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => true]);
        self::assertSame(404, $result['status']);
        self::assertSame('/problems/not-found', $result['body']['type']);
        self::assertSame(404, $this->json('DELETE', '/api/todos/ZEN00001')['status']);
        self::assertSame(['items' => []], $this->json('GET', '/api/todos')['body']);
    }

    public function test_foreign_todo_stays_unchanged_for_its_owner(): void
    {
        $owner = $this->registerAndLogin();
        $this->createTodo('A\'s todo');
        $this->json('POST', '/api/auth/logout');
        $this->registerAndLogin();
        $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => true]);
        $this->json('DELETE', '/api/todos/ZEN00001');
        $this->json('POST', '/api/auth/logout');

        $this->json('POST', '/api/auth/login', ['username' => $owner, 'password' => self::PASSWORD]);
        $items = $this->json('GET', '/api/todos')['body']['items'];

        self::assertIsArray($items);
        self::assertCount(1, $items);
        self::assertIsArray($items[0]);
        self::assertFalse($items[0]['completed']);
    }

    public function test_unknown_and_lowercase_keys_are_not_found(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');

        self::assertSame(404, $this->json('PUT', '/api/todos/ZEN99999/completion', ['completed' => true])['status']);
        self::assertSame(404, $this->json('PUT', '/api/todos/zen00001/completion', ['completed' => true])['status']);
        self::assertSame(404, $this->json('DELETE', '/api/todos/zen00001')['status']);
    }

    public function test_requires_session_and_csrf(): void
    {
        self::assertSame(401, $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => true])['status']);

        $this->registerAndLogin();
        $this->createTodo('Title');
        self::assertSame(403, $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => true], csrf: false)['status']);
    }
}
