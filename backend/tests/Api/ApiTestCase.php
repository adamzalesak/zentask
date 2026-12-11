<?php

declare(strict_types=1);

namespace App\Tests\Api;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Base for API tests: a browser that keeps cookies (the session) between requests,
 * JSON helpers and the CSRF handshake (ADR 0004).
 */
abstract class ApiTestCase extends WebTestCase
{
    protected const PASSWORD = 'correct horse battery';

    protected KernelBrowser $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->client = static::createClient();

        // Login throttling state must not leak between tests.
        static::getContainer()->get('cache.rate_limiter')->clear();
    }

    protected function csrfToken(): string
    {
        $this->client->request('GET', '/api/auth/csrf');
        $body = $this->decode((string) $this->client->getResponse()->getContent());
        self::assertIsString($body['token'] ?? null);

        return $body['token'];
    }

    /**
     * @param array<mixed>|null $body
     *
     * @return array{status: int, body: array<mixed>}
     */
    protected function json(string $method, string $uri, ?array $body = null, bool $csrf = true): array
    {
        $server = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'];
        if ($csrf && !\in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
            $server['HTTP_X_CSRF_TOKEN'] = $this->csrfToken();
        }

        $this->client->request(
            $method,
            $uri,
            server: $server,
            content: null === $body ? null : json_encode($body, \JSON_THROW_ON_ERROR),
        );
        $response = $this->client->getResponse();
        $content = (string) $response->getContent();

        return [
            'status' => $response->getStatusCode(),
            'body' => '' === $content ? [] : $this->decode($content),
        ];
    }

    /**
     * Registers a user (which also logs the browser in) and returns the username.
     */
    protected function registerAndLogin(?string $username = null): string
    {
        $username ??= 'user'.bin2hex(random_bytes(6));
        $result = $this->json('POST', '/api/auth/register', [
            'firstName' => 'Anette',
            'lastName' => 'Black',
            'username' => $username,
            'password' => self::PASSWORD,
        ]);
        self::assertSame(201, $result['status'], (string) json_encode($result['body']));

        return strtolower($username);
    }

    /**
     * Creates a todo as the logged-in user and returns the response body.
     *
     * @return array<mixed>
     */
    protected function createTodo(string $title, ?string $description = null): array
    {
        $result = $this->json('POST', '/api/todos', ['title' => $title, 'description' => $description]);
        self::assertSame(201, $result['status'], (string) json_encode($result['body']));

        return $result['body'];
    }

    /**
     * @return array<mixed>
     */
    protected function decode(string $json): array
    {
        $decoded = json_decode($json, true, flags: \JSON_THROW_ON_ERROR);
        self::assertIsArray($decoded);

        return $decoded;
    }
}
