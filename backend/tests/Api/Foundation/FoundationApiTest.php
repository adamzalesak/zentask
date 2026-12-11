<?php

declare(strict_types=1);

namespace App\Tests\Api\Foundation;

use App\Tests\Api\ApiTestCase;
use Symfony\Component\HttpFoundation\Cookie;

final class FoundationApiTest extends ApiTestCase
{
    public function test_csrf_endpoint_returns_token_and_starts_session(): void
    {
        $this->client->request('GET', '/api/auth/csrf');
        $response = $this->client->getResponse();

        self::assertSame(200, $response->getStatusCode());
        $body = $this->decode((string) $response->getContent());
        self::assertIsString($body['token']);
        self::assertNotSame('', $body['token']);

        // The test env uses mock session storage (cookie MOCKSESSID): assert flags, not the name.
        $cookies = $response->headers->getCookies();
        self::assertCount(1, $cookies);
        $cookie = $cookies[0];
        self::assertTrue($cookie->isHttpOnly());
        self::assertSame(Cookie::SAMESITE_LAX, $cookie->getSameSite());
    }

    public function test_unsafe_request_without_token_is_rejected(): void
    {
        $result = $this->json('POST', '/api/does-not-exist', ['x' => 1], csrf: false);

        self::assertSame(403, $result['status']);
        self::assertSame('/problems/csrf-token-invalid', $result['body']['type']);
    }

    public function test_unsafe_request_with_wrong_token_is_rejected(): void
    {
        $this->csrfToken();
        $this->client->request('POST', '/api/does-not-exist', server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_CSRF_TOKEN' => 'nope',
        ], content: '{}');

        self::assertSame(403, $this->client->getResponse()->getStatusCode());
        $body = $this->decode((string) $this->client->getResponse()->getContent());
        self::assertSame('/problems/csrf-token-invalid', $body['type']);
    }

    public function test_get_does_not_require_token(): void
    {
        $result = $this->json('GET', '/api/auth/csrf', csrf: false);

        self::assertSame(200, $result['status']);
    }

    public function test_unknown_api_route_returns_problem(): void
    {
        $result = $this->json('GET', '/api/nope');

        self::assertSame(404, $result['status']);
        self::assertSame('/problems/not-found', $result['body']['type']);
        self::assertSame('application/problem+json', $this->client->getResponse()->headers->get('Content-Type'));
    }

    public function test_valid_token_passes_the_csrf_check(): void
    {
        // With a valid token the request reaches routing: unknown route → 404, not 403.
        $result = $this->json('POST', '/api/does-not-exist', ['x' => 1]);

        self::assertSame(404, $result['status']);
    }

    public function test_openapi_document_declares_security_schemes(): void
    {
        $result = $this->json('GET', '/api/doc.json');

        self::assertSame(200, $result['status']);
        $doc = $result['body'];
        self::assertIsArray($doc['info']);
        self::assertSame('Zentask API', $doc['info']['title']);
        self::assertIsArray($doc['components']);
        self::assertIsArray($doc['components']['securitySchemes']);
        self::assertArrayHasKey('session', $doc['components']['securitySchemes']);
        self::assertArrayHasKey('csrf', $doc['components']['securitySchemes']);
        self::assertIsArray($doc['components']['schemas']);
        self::assertArrayHasKey('Problem', $doc['components']['schemas']);
    }
}
