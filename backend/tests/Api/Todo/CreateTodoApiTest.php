<?php

declare(strict_types=1);

namespace App\Tests\Api\Todo;

use App\Tests\Api\ApiTestCase;
use App\Todo\Domain\TodoRepository;
use App\User\Domain\UserRepository;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\Attributes\DataProvider;

final class CreateTodoApiTest extends ApiTestCase
{
    public function test_first_todo_gets_first_key(): void
    {
        $this->registerAndLogin();

        $result = $this->json('POST', '/api/todos', ['title' => 'Buy milk', 'description' => 'Two litres']);

        self::assertResponseStatusCodeSame(201);
        self::assertSame('ZEN00001', $result['body']['key']);
        self::assertSame('Buy milk', $result['body']['title']);
        self::assertSame('Two litres', $result['body']['description']);
        self::assertFalse($result['body']['completed']);
        self::assertNull($result['body']['completedAt']);
        self::assertResponseHeaderSame('Location', '/api/todos/ZEN00001');
    }

    public function test_keys_are_sequential_per_user(): void
    {
        $this->registerAndLogin();
        $this->createTodo('First');
        self::assertSame('ZEN00002', $this->createTodo('Second')['key']);

        $this->json('POST', '/api/auth/logout');
        $this->registerAndLogin();

        self::assertSame('ZEN00001', $this->createTodo('Other user first')['key']);
    }

    public function test_deleted_number_is_not_reused(): void
    {
        $username = $this->registerAndLogin();
        $this->createTodo('One');
        $this->createTodo('Two');

        $container = static::getContainer();
        $owner = $container->get(UserRepository::class)->findByUsername($username);
        self::assertNotNull($owner);
        $todos = $container->get(TodoRepository::class);
        $todos->remove($todos->getByOwnerAndKey($owner->getId(), 'ZEN00002'));
        $container->get(EntityManagerInterface::class)->flush();

        self::assertSame('ZEN00003', $this->createTodo('Three')['key']);
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function invalidTitles(): iterable
    {
        yield 'empty' => [''];
        yield 'blank' => ['   '];
        yield 'over 200 characters' => [str_repeat('a', 201)];
    }

    #[DataProvider('invalidTitles')]
    public function test_title_validation(string $title): void
    {
        $this->registerAndLogin();

        $result = $this->json('POST', '/api/todos', ['title' => $title]);

        self::assertResponseStatusCodeSame(422);
        self::assertIsArray($result['body']['violations']);
        self::assertIsArray($result['body']['violations'][0]);
        self::assertSame('title', $result['body']['violations'][0]['field']);
    }

    public function test_description_is_trimmed_and_blank_becomes_null(): void
    {
        $this->registerAndLogin();

        self::assertNull($this->createTodo('Title', "  \n ")['description']);
        self::assertSame('Text', $this->createTodo('Title', ' Text ')['description']);
        self::assertSame(422, $this->json('POST', '/api/todos', ['title' => 'x', 'description' => str_repeat('d', 5001)])['status']);
    }

    public function test_requires_session_and_csrf(): void
    {
        self::assertSame(401, $this->json('POST', '/api/todos', ['title' => 'x'])['status']);

        $this->registerAndLogin();
        self::assertSame(403, $this->json('POST', '/api/todos', ['title' => 'x'], csrf: false)['status']);
    }

    public function test_response_has_no_internal_id(): void
    {
        $this->registerAndLogin();

        $todo = $this->createTodo('Title');

        self::assertSame(['key', 'title', 'description', 'completed', 'completedAt', 'createdAt', 'updatedAt'], array_keys($todo));
    }
}
