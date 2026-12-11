<?php

declare(strict_types=1);

namespace App\Tests\Api\Auth;

use App\Tests\Api\ApiTestCase;

final class MeApiTest extends ApiTestCase
{
    public function test_me_without_session_returns_401_problem(): void
    {
        $result = $this->json('GET', '/api/auth/me');

        self::assertSame(401, $result['status']);
        self::assertSame('/problems/unauthenticated', $result['body']['type']);
        self::assertSame('application/problem+json', $this->client->getResponse()->headers->get('Content-Type'));
    }
}
