<?php

declare(strict_types=1);

namespace App\Tests\Api\Todo;

use App\Tests\Api\ApiTestCase;

final class UpdateTodoApiTest extends ApiTestCase
{
    public function test_update_replaces_title_and_description(): void
    {
        $this->registerAndLogin();
        $created = $this->createTodo('Old', 'Old description');
        $this->json('PUT', '/api/todos/ZEN00001/completion', ['completed' => true]);
        sleep(1); // timestamps have second precision

        $result = $this->json('PUT', '/api/todos/ZEN00001', ['title' => ' New ', 'description' => 'New description']);

        self::assertSame(200, $result['status']);
        $fetched = $this->json('GET', '/api/todos/ZEN00001')['body'];
        self::assertSame('New', $fetched['title']);
        self::assertSame('New description', $fetched['description']);
        self::assertTrue($fetched['completed'], 'completion is untouched by PUT');
        self::assertIsString($fetched['updatedAt']);
        self::assertIsString($created['updatedAt']);
        self::assertGreaterThan(new \DateTimeImmutable($created['updatedAt']), new \DateTimeImmutable($fetched['updatedAt']));
        self::assertSame($created['createdAt'], $fetched['createdAt']);
    }

    public function test_update_with_null_or_blank_description_clears_it(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title', 'Description');

        self::assertNull($this->json('PUT', '/api/todos/ZEN00001', ['title' => 'Title', 'description' => null])['body']['description']);
        $this->json('PUT', '/api/todos/ZEN00001', ['title' => 'Title', 'description' => 'Again']);
        self::assertNull($this->json('PUT', '/api/todos/ZEN00001', ['title' => 'Title', 'description' => "  \n"])['body']['description']);
        $this->json('PUT', '/api/todos/ZEN00001', ['title' => 'Title', 'description' => 'Again']);
        self::assertNull($this->json('PUT', '/api/todos/ZEN00001', ['title' => 'Title'])['body']['description']);
    }

    public function test_update_validation(): void
    {
        $this->registerAndLogin();
        $this->createTodo('Title');

        $result = $this->json('PUT', '/api/todos/ZEN00001', ['title' => '  ']);

        self::assertSame(422, $result['status']);
        self::assertIsArray($result['body']['violations']);
        self::assertIsArray($result['body']['violations'][0]);
        self::assertSame('title', $result['body']['violations'][0]['field']);
        self::assertSame('Title', $this->json('GET', '/api/todos/ZEN00001')['body']['title']);
    }

    public function test_foreign_key_is_not_found(): void
    {
        $owner = $this->registerAndLogin();
        $this->createTodo('Secret');
        $this->json('POST', '/api/auth/logout');

        $this->registerAndLogin();
        self::assertSame(404, $this->json('GET', '/api/todos/ZEN00001')['status']);
        self::assertSame(404, $this->json('PUT', '/api/todos/ZEN00001', ['title' => 'Hacked'])['status']);
        $this->json('POST', '/api/auth/logout');

        $this->json('POST', '/api/auth/login', ['username' => $owner, 'password' => self::PASSWORD]);
        self::assertSame('Secret', $this->json('GET', '/api/todos/ZEN00001')['body']['title']);
    }

    public function test_requires_session_and_csrf(): void
    {
        self::assertSame(401, $this->json('PUT', '/api/todos/ZEN00001', ['title' => 'x'])['status']);

        $this->registerAndLogin();
        $this->createTodo('Title');
        self::assertSame(403, $this->json('PUT', '/api/todos/ZEN00001', ['title' => 'x'], csrf: false)['status']);
    }
}
