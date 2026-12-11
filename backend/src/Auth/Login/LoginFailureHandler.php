<?php

declare(strict_types=1);

namespace App\Auth\Login;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemResponseFactory;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Core\Exception\TooManyLoginAttemptsAuthenticationException;
use Symfony\Component\Security\Http\Authentication\AuthenticationFailureHandlerInterface;

/** `json_login` failure: 429 when throttled, otherwise one indistinguishable 401. */
final readonly class LoginFailureHandler implements AuthenticationFailureHandlerInterface
{
    public function __construct(private ProblemResponseFactory $problems)
    {
    }

    public function onAuthenticationFailure(Request $request, AuthenticationException $exception): Response
    {
        if ($exception instanceof TooManyLoginAttemptsAuthenticationException) {
            $response = $this->toResponse(new TooManyLoginAttempts());
            $minutes = $exception->getMessageData()['%minutes%'] ?? 1;
            $response->headers->set('Retry-After', (string) (60 * (\is_int($minutes) ? $minutes : 1)));

            return $response;
        }

        return $this->toResponse(new InvalidCredentials());
    }

    private function toResponse(ProblemException $problem): Response
    {
        return $this->problems->create($problem->type(), $problem->status(), $problem->title());
    }
}
