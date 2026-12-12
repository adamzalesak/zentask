<?php

declare(strict_types=1);

namespace App\Tests\Api;

use App\Shared\Bus\CommandBus;
use App\User\Domain\User;
use App\User\Domain\UserRepository;
use App\User\Features\Register\RegisterCommand;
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
     * @param array<mixed>|null     $body
     * @param array<string, string> $headers extra request headers, e.g. ['Idempotency-Key' => …]
     *
     * @return array{status: int, body: array<mixed>}
     */
    protected function json(string $method, string $uri, ?array $body = null, bool $csrf = true, array $headers = []): array
    {
        $server = [];
        foreach ($headers as $name => $value) {
            $server['HTTP_'.strtoupper(str_replace('-', '_', $name))] = $value;
        }
        if ($csrf && !\in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
            $server['HTTP_X_CSRF_TOKEN'] = $this->csrfToken();
        }

        if (null === $body) {
            $this->client->request($method, $uri, server: $server + ['HTTP_ACCEPT' => 'application/json']);
        } else {
            $this->client->jsonRequest($method, $uri, $body, $server);
        }
        $response = $this->client->getResponse();
        $content = (string) $response->getContent();

        return [
            'status' => $response->getStatusCode(),
            'body' => '' === $content ? [] : $this->decode($content),
        ];
    }

    /**
     * Creates a user through the real registration command (so the key sequence exists)
     * and logs the browser in with KernelBrowser::loginUser(). Registration over HTTP is
     * covered by RegisterApiTest. Returns the username.
     */
    protected function registerAndLogin(?string $username = null): string
    {
        $username ??= 'user'.bin2hex(random_bytes(6));
        $user = static::getContainer()->get(CommandBus::class)->dispatch(
            new RegisterCommand('Anette', 'Black', $username, self::PASSWORD),
        );
        $this->client->loginUser($user);

        return $user->getUsername();
    }

    /** The persisted user with this username (to log in as them again). */
    protected function user(string $username): User
    {
        $user = static::getContainer()->get(UserRepository::class)->findByUsername($username);
        self::assertNotNull($user);

        return $user;
    }

    /**
     * Registers over HTTP (which logs the browser in), for tests about the endpoint's own
     * side effects. Returns the username.
     */
    protected function registerViaHttp(?string $username = null): string
    {
        $username ??= 'user'.bin2hex(random_bytes(6));
        $this->json('POST', '/api/auth/register', [
            'firstName' => 'Anette',
            'lastName' => 'Black',
            'username' => $username,
            'password' => self::PASSWORD,
        ]);
        self::assertResponseStatusCodeSame(201);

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
        self::assertResponseStatusCodeSame(201);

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
