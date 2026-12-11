<?php

declare(strict_types=1);

namespace App\Auth\Csrf;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Security\Csrf\CsrfToken;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

/**
 * Requires a valid `X-CSRF-Token` on every unsafe /api request (ADR 0004), including
 * login, register and logout. Priority 64: after the session listener (128), before
 * the router (32) and the firewall (8) — so even unknown routes answer 403.
 */
#[AsEventListener(event: KernelEvents::REQUEST, priority: 64)]
final readonly class CsrfTokenListener
{
    public const HEADER = 'X-CSRF-Token';
    private const UNSAFE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

    public function __construct(private CsrfTokenManagerInterface $tokens)
    {
    }

    public function __invoke(RequestEvent $event): void
    {
        $request = $event->getRequest();
        if (!$event->isMainRequest()
            || !str_starts_with($request->getPathInfo(), '/api/')
            || !\in_array($request->getMethod(), self::UNSAFE_METHODS, true)) {
            return;
        }

        $value = $request->headers->get(self::HEADER);
        if (null === $value || '' === $value
            || !$this->tokens->isTokenValid(new CsrfToken(GetCsrfTokenController::TOKEN_ID, $value))) {
            throw new CsrfTokenInvalid();
        }
    }
}
