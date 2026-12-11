<?php

declare(strict_types=1);

namespace App\Tests\Api\Todo;

use App\Tests\Api\ApiTestCase;

final class GetTodoApiTest extends ApiTestCase
{
    public function test_get_by_key(): void
    {
        $this->registerAndLogin();
        $created = $this->createTodo('Title', "Line one\nLine two");

        $result = $this->json('GET', '/api/todos/ZEN00001');

        self::assertResponseStatusCodeSame(200);
        self::assertSame($created, $result['body']);
        self::assertSame("Line one\nLine two", $result['body']['description']);
    }

    public function test_key_lookup_is_case_sensitive(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');

        $result = $this->json('GET', '/api/todos/zen00001');

        self::assertResponseStatusCodeSame(404);
        self::assertSame('/problems/not-found', $result['body']['type']);
    }

    public function test_unknown_key_is_not_found(): void
    {
        $this->registerAndLogin();

        self::assertSame(404, $this->json('GET', '/api/todos/ZEN99999')['status']);
    }

    public function test_requires_session(): void
    {
        self::assertSame(401, $this->json('GET', '/api/todos/ZEN00001')['status']);
    }

    public function test_foreign_key_is_not_found_and_unchanged(): void
    {
        $owner = $this->registerAndLogin();
        $this->createTodo('Secret of A');
        $this->client->getCookieJar()->clear();
        $this->registerAndLogin();

        $this->json('GET', '/api/todos/ZEN00001');
        self::assertResponseStatusCodeSame(404);

        $this->client->getCookieJar()->clear();
        $this->client->loginUser($this->user($owner));
        $result = $this->json('GET', '/api/todos/ZEN00001');
        self::assertResponseStatusCodeSame(200);
        self::assertSame('Secret of A', $result['body']['title']);
    }
}
