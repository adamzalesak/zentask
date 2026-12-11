<?php

declare(strict_types=1);

namespace App\Tests\Api;

use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Cache\Adapter\AdapterInterface;

/**
 * Base for API tests: a browser that keeps cookies (the session) between requests,
 * JSON helpers and the CSRF handshake (ADR 0004).
 */
abstract class ApiTestCase extends WebTestCase
{
    protected KernelBrowser $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->client = static::createClient();

        $container = static::getContainer();
        if ($container->has('cache.rate_limiter')) {
            $pool = $container->get('cache.rate_limiter');
            if ($pool instanceof AdapterInterface) {
                $pool->clear();
            }
        }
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
     * @return array<mixed>
     */
    protected function decode(string $json): array
    {
        $decoded = json_decode($json, true, flags: \JSON_THROW_ON_ERROR);
        self::assertIsArray($decoded);

        return $decoded;
    }
}
