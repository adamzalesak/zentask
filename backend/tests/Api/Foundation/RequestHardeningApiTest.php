<?php

declare(strict_types=1);

namespace App\Tests\Api\Foundation;

use App\Tests\Api\ApiTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\RouterInterface;

/**
 * Cross-cutting guarantees of the API surface: JSON-only bodies, deny-by-default access,
 * session and CSRF token rotation on authentication (ADR 0003, 0004).
 */
final class RequestHardeningApiTest extends ApiTestCase
{
    public function test_a_form_encoded_body_is_rejected(): void
    {
        $this->registerAndLogin();
        $this->client->request('POST', '/api/todos', ['title' => 'x'], server: [
            'HTTP_X_CSRF_TOKEN' => $this->csrfToken(),
        ]);

        self::assertSame(415, $this->client->getResponse()->getStatusCode());
        self::assertSame('/problems/unsupported-media-type', $this->decode((string) $this->client->getResponse()->getContent())['type']);
    }

    public function test_malformed_json_is_a_400(): void
    {
        $this->registerAndLogin();
        $this->client->request('POST', '/api/todos', server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_CSRF_TOKEN' => $this->csrfToken(),
        ], content: '{"title":');

        self::assertSame(400, $this->client->getResponse()->getStatusCode());
        self::assertSame('/problems/malformed-request', $this->decode((string) $this->client->getResponse()->getContent())['type']);
    }

    /** Every /api route outside the public allowlist needs a session — including future ones. */
    public function test_every_api_route_denies_anonymous_access_unless_public(): void
    {
        $public = ['api_auth_csrf', 'api_auth_login', 'api_auth_logout', 'api_auth_register'];
        $router = static::getContainer()->get(RouterInterface::class);
        $checked = 0;
        foreach ($router->getRouteCollection() as $name => $route) {
            if (!str_starts_with($route->getPath(), '/api') || str_starts_with($route->getPath(), '/api/doc') || \in_array($name, $public, true)) {
                continue;
            }
            $path = str_replace('{key}', 'ZEN00001', $route->getPath());
            $methods = [] === $route->getMethods() ? ['GET'] : $route->getMethods();
            foreach ($methods as $method) {
                $this->client->getCookieJar()->clear();
                $result = $this->json($method, $path, 'GET' === $method ? null : []);
                self::assertSame(401, $result['status'], "$method $path ($name)");
                ++$checked;
            }
        }
        self::assertGreaterThanOrEqual(6, $checked);
    }

    public function test_documentation_rule_does_not_make_lookalike_paths_public(): void
    {
        $accessMap = static::getContainer()->get('security.access_map');

        // Only the two documentation URLs are public; a future /api/documents route is not.
        self::assertSame(['PUBLIC_ACCESS'], $accessMap->getPatterns(Request::create('/api/doc'))[0]);
        self::assertSame(['PUBLIC_ACCESS'], $accessMap->getPatterns(Request::create('/api/doc.json'))[0]);
        self::assertSame(['IS_AUTHENTICATED'], $accessMap->getPatterns(Request::create('/api/documents'))[0]);
    }

    public function test_session_id_changes_on_register_and_on_login(): void
    {
        $this->csrfToken();
        $anonymous = $this->sessionId();

        $username = $this->registerAndLogin();
        $registered = $this->sessionId();
        self::assertNotSame($anonymous, $registered);

        $this->json('POST', '/api/auth/logout');
        $this->csrfToken();
        $beforeLogin = $this->sessionId();
        $login = $this->json('POST', '/api/auth/login', ['username' => $username, 'password' => self::PASSWORD]);
        self::assertSame(200, $login['status']);
        self::assertNotSame($beforeLogin, $this->sessionId());
    }

    public function test_csrf_token_rotates_on_register(): void
    {
        $before = $this->csrfToken();
        $this->registerAndLogin();

        $this->client->request('POST', '/api/todos', server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_CSRF_TOKEN' => $before,
        ], content: '{"title":"x"}');

        self::assertSame(403, $this->client->getResponse()->getStatusCode());
    }

    private function sessionId(): string
    {
        foreach ($this->client->getCookieJar()->all() as $cookie) {
            if (\in_array($cookie->getName(), ['MOCKSESSID', 'ZENTASK_SESSID'], true)) {
                return $cookie->getValue();
            }
        }
        self::fail('No session cookie.');
    }
}
