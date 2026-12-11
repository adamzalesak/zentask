<?php

declare(strict_types=1);

namespace App\Tests\Api\Auth;

use App\Tests\Api\ApiTestCase;

final class LoginLogoutApiTest extends ApiTestCase
{
    public function test_login_with_any_username_casing(): void
    {
        $username = $this->registerAndLogin('anette');
        $this->json('POST', '/api/auth/logout');

        $result = $this->json('POST', '/api/auth/login', ['username' => 'ANETTE', 'password' => self::PASSWORD]);

        self::assertResponseStatusCodeSame(200);
        self::assertSame(['username' => $username, 'firstName' => 'Anette', 'lastName' => 'Black'], $result['body']);
        self::assertSame(200, $this->json('GET', '/api/auth/me')['status']);
    }

    public function test_wrong_password_and_unknown_user_look_identical(): void
    {
        $this->registerAndLogin('anette');
        $this->json('POST', '/api/auth/logout');

        $wrongPassword = $this->json('POST', '/api/auth/login', ['username' => 'anette', 'password' => 'wrong password']);
        $unknownUser = $this->json('POST', '/api/auth/login', ['username' => 'nobody', 'password' => 'wrong password']);

        self::assertResponseStatusCodeSame(401);
        self::assertSame('/problems/invalid-credentials', $wrongPassword['body']['type']);
        self::assertSame($wrongPassword, $unknownUser);
    }

    public function test_login_without_password_is_400(): void
    {
        $result = $this->json('POST', '/api/auth/login', ['username' => 'anette']);

        self::assertResponseStatusCodeSame(400);
        self::assertSame('/problems/malformed-request', $result['body']['type']);
    }

    public function test_form_encoded_login_is_415(): void
    {
        $token = $this->csrfToken();
        $this->client->request('POST', '/api/auth/login', ['username' => 'anette', 'password' => 'x'], server: [
            'CONTENT_TYPE' => 'application/x-www-form-urlencoded',
            'HTTP_X_CSRF_TOKEN' => $token,
        ]);

        self::assertSame(415, $this->client->getResponse()->getStatusCode());
        $body = $this->decode((string) $this->client->getResponse()->getContent());
        self::assertSame('/problems/unsupported-media-type', $body['type']);
    }

    public function test_sixth_attempt_within_a_minute_is_throttled(): void
    {
        $this->registerAndLogin('anette');
        $this->json('POST', '/api/auth/logout');

        for ($i = 1; $i <= 5; ++$i) {
            $this->json('POST', '/api/auth/login', ['username' => 'anette', 'password' => 'wrong password']);
            self::assertResponseStatusCodeSame(401);
        }
        $sixth = $this->json('POST', '/api/auth/login', ['username' => 'anette', 'password' => self::PASSWORD]);

        self::assertResponseStatusCodeSame(429);
        self::assertSame('/problems/too-many-login-attempts', $sixth['body']['type']);
        self::assertResponseHeaderSame('Retry-After', '60');
    }

    public function test_old_csrf_token_is_rejected_after_login(): void
    {
        $this->registerAndLogin('anette');
        $this->json('POST', '/api/auth/logout');
        $oldToken = $this->csrfToken();

        $this->client->request('POST', '/api/auth/login', server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_CSRF_TOKEN' => $oldToken,
        ], content: json_encode(['username' => 'anette', 'password' => self::PASSWORD], \JSON_THROW_ON_ERROR));
        self::assertSame(200, $this->client->getResponse()->getStatusCode());

        $this->client->request('POST', '/api/auth/logout', server: ['HTTP_X_CSRF_TOKEN' => $oldToken]);

        self::assertSame(403, $this->client->getResponse()->getStatusCode());
    }

    public function test_logout_destroys_session(): void
    {
        $this->registerAndLogin();

        $this->json('POST', '/api/auth/logout');

        self::assertResponseStatusCodeSame(204);
        self::assertSame(401, $this->json('GET', '/api/auth/me')['status']);
    }

    public function test_logout_without_session_returns_204(): void
    {
        self::assertSame(204, $this->json('POST', '/api/auth/logout')['status']);
    }

    public function test_logout_requires_csrf_token(): void
    {
        $this->registerAndLogin();

        self::assertSame(403, $this->json('POST', '/api/auth/logout', csrf: false)['status']);
        self::assertSame(200, $this->json('GET', '/api/auth/me')['status']);
    }

    public function test_logout_via_get_is_405_and_keeps_session(): void
    {
        $this->registerAndLogin();

        $result = $this->json('GET', '/api/auth/logout');

        self::assertResponseStatusCodeSame(405);
        self::assertSame('/problems/method-not-allowed', $result['body']['type']);
        self::assertSame(200, $this->json('GET', '/api/auth/me')['status']);
    }
}
