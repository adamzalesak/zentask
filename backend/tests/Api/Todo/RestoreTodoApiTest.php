<?php

declare(strict_types=1);

namespace App\Tests\Api\Todo;

use App\Tests\Api\ApiTestCase;

/** ADR 0019: a deleted todo goes to the trash and can be restored with its key. */
final class RestoreTodoApiTest extends ApiTestCase
{
    public function test_a_deleted_todo_is_gone_for_every_operation(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');
        $this->json('DELETE', '/api/todos/ZEN00001');

        self::assertSame(['items' => []], $this->json('GET', '/api/todos')['body']);
        self::assertSame(404, $this->json('GET', '/api/todos/ZEN00001')['status']);
        self::assertSame(404, $this->json('PUT', '/api/todos/ZEN00001', ['title' => 'x'])['status']);
        self::assertSame(404, $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => true])['status']);
        self::assertSame(404, $this->json('DELETE', '/api/todos/ZEN00001')['status']);
    }

    public function test_restore_brings_the_todo_back_with_its_key_and_state(): void
    {
        $this->registerAndLogin();
        $this->createTodo('First');
        $this->createTodo('Second', 'Details');
        $this->json('PUT', '/api/todos/ZEN00002/completion', ['completed' => true]);
        $this->json('DELETE', '/api/todos/ZEN00002');

        $result = $this->json('POST', '/api/todos/ZEN00002/restore');

        self::assertResponseStatusCodeSame(200);
        self::assertSame('ZEN00002', $result['body']['key']);
        self::assertSame('Details', $result['body']['description']);
        self::assertTrue($result['body']['completed']);
        self::assertSame(200, $this->json('GET', '/api/todos/ZEN00002')['status']);
        $items = $this->json('GET', '/api/todos')['body']['items'];
        self::assertIsArray($items);
        self::assertSame(['ZEN00001', 'ZEN00002'], array_column($items, 'key'));
        // The sequence went on meanwhile: a restore never makes a key collide.
        self::assertSame('ZEN00003', $this->createTodo('Third')['key']);
    }

    public function test_restoring_a_todo_that_is_not_deleted_is_a_no_op(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');

        $result = $this->json('POST', '/api/todos/ZEN00001/restore');

        self::assertResponseStatusCodeSame(200);
        self::assertSame('Title', $result['body']['title']);
    }

    public function test_unknown_or_foreign_todos_cannot_be_restored(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Of user A');
        $this->json('DELETE', '/api/todos/ZEN00001');
        $this->json('POST', '/api/auth/logout');
        $this->registerAndLogin();

        self::assertSame(404, $this->json('POST', '/api/todos/ZEN00001/restore')['status']);
        self::assertSame(404, $this->json('POST', '/api/todos/ZEN00009/restore')['status']);
    }

    public function test_requires_session_and_csrf(): void
    {
        self::assertSame(401, $this->json('POST', '/api/todos/ZEN00001/restore')['status']);

        $this->registerAndLogin();
        $this->createTodo('Title');
        $this->json('DELETE', '/api/todos/ZEN00001');

        self::assertSame(403, $this->json('POST', '/api/todos/ZEN00001/restore', csrf: false)['status']);
    }
}
