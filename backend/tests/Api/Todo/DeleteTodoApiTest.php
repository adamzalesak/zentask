<?php

declare(strict_types=1);

namespace App\Tests\Api\Todo;

use App\Tests\Api\ApiTestCase;

final class DeleteTodoApiTest extends ApiTestCase
{
    public function test_delete_removes_todo(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');

        $result = $this->json('DELETE', '/api/todos/ZEN00001');

        self::assertSame(204, $result['status']);
        self::assertSame('', $this->client->getResponse()->getContent());
        self::assertSame(['items' => []], $this->json('GET', '/api/todos')['body']);
        self::assertSame(404, $this->json('DELETE', '/api/todos/ZEN00001')['status']);
    }

    public function test_deleted_key_is_not_reused(): void
    {
        $this->registerAndLogin();
        $this->createTodo('One');
        $this->createTodo('Two');

        $this->json('DELETE', '/api/todos/ZEN00002');

        self::assertSame('ZEN00003', $this->createTodo('Three')['key']);
    }

    public function test_requires_session_and_csrf(): void
    {
        self::assertSame(401, $this->json('DELETE', '/api/todos/ZEN00001')['status']);

        $this->registerAndLogin();
        $this->createTodo('Title');
        self::assertSame(403, $this->json('DELETE', '/api/todos/ZEN00001', csrf: false)['status']);
    }
}
