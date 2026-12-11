<?php

declare(strict_types=1);

namespace App\Tests\Api\Todo;

use App\Tests\Api\ApiTestCase;

final class ListTodosApiTest extends ApiTestCase
{
    public function test_list_returns_only_own_todos_ordered_by_number(): void
    {
        $this->registerAndLogin();
        $this->createTodo('A1');
        $this->createTodo('A2');
        $this->json('POST', '/api/auth/logout');

        $this->registerAndLogin();
        $this->createTodo('B1');
        $this->createTodo('B2');
        $this->createTodo('B3');

        $result = $this->json('GET', '/api/todos');

        self::assertSame(200, $result['status']);
        self::assertIsArray($result['body']['items']);
        self::assertSame(
            [['ZEN00001', 'B1'], ['ZEN00002', 'B2'], ['ZEN00003', 'B3']],
            array_map(static fn (mixed $t): array => \is_array($t) ? [$t['key'], $t['title']] : [], $result['body']['items']),
        );
    }

    public function test_list_is_empty_for_a_new_user(): void
    {
        $this->registerAndLogin();

        self::assertSame(['items' => []], $this->json('GET', '/api/todos')['body']);
    }

    public function test_requires_session(): void
    {
        self::assertSame(401, $this->json('GET', '/api/todos')['status']);
    }
}
