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

        $this->json('DELETE', '/api/todos/ZEN00001');

        self::assertResponseStatusCodeSame(204);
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

    public function test_foreign_key_is_not_found_and_unchanged(): void
    {
        $owner = $this->registerAndLogin();
        $this->createTodo('Secret of A');
        $this->client->getCookieJar()->clear();
        $this->registerAndLogin();

        $this->json('DELETE', '/api/todos/ZEN00001');
        self::assertResponseStatusCodeSame(404);

        $this->client->getCookieJar()->clear();
        $this->client->loginUser($this->user($owner));
        $result = $this->json('GET', '/api/todos/ZEN00001');
        self::assertResponseStatusCodeSame(200);
        self::assertSame('Secret of A', $result['body']['title']);
    }
}
