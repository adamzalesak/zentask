<?php

declare(strict_types=1);

namespace App\Auth\Features\Logout;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Http\Event\LogoutEvent;

/** Logout answers 204 instead of the default redirect. */
#[AsEventListener(event: LogoutEvent::class, priority: 128)]
final class LogoutResponseListener
{
    public function __invoke(LogoutEvent $event): void
    {
        $event->setResponse(new Response(null, Response::HTTP_NO_CONTENT));
    }
}
