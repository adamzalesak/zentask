<?php

declare(strict_types=1);

namespace App\Shared\Problem;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Messenger\Exception\HandlerFailedException;
use Symfony\Component\Validator\Exception\ValidationFailedException;

/**
 * Turns every exception under /api into Problem Details (ADR 0013).
 *
 * Runs after the security exception listener (priority 1, which turns authentication
 * failures into the entry point's 401) and after error logging (priority 0), and stops
 * propagation so Symfony's HTML error renderer (priority -128) never runs for /api.
 */
#[AsEventListener(event: KernelEvents::EXCEPTION, priority: -64)]
#[AsEventListener(event: KernelEvents::EXCEPTION, method: 'unwrapHandlerFailure', priority: 64)]
final readonly class ApiExceptionListener
{
    /** @var array<int, array{string, string}> status => [slug, title] */
    private const HTTP_PROBLEMS = [
        400 => ['malformed-request', 'Malformed request'],
        401 => ['unauthenticated', 'Authentication required'],
        404 => ['not-found', 'Not found'],
        405 => ['method-not-allowed', 'Method not allowed'],
        415 => ['unsupported-media-type', 'Unsupported media type'],
        422 => ['validation-failed', 'Validation failed'],
        429 => ['too-many-login-attempts', 'Too many attempts'],
    ];

    public function __construct(
        private ProblemResponseFactory $problems,
        #[Autowire('%kernel.debug%')]
        private bool $debug,
    ) {
    }

    public function __invoke(ExceptionEvent $event): void
    {
        if (!str_starts_with($event->getRequest()->getPathInfo(), '/api')) {
            return;
        }

        $event->setResponse($this->toResponse(self::unwrap($event->getThrowable())));
        $event->stopPropagation();
    }

    /**
     * Runs before error logging (priority 0): a domain exception thrown in a handler is
     * logged as itself (e.g. a 404 at info level), not as a critical HandlerFailedException.
     */
    public function unwrapHandlerFailure(ExceptionEvent $event): void
    {
        $event->setThrowable(self::unwrap($event->getThrowable()));
    }

    private function toResponse(\Throwable $exception): Response
    {
        if ($exception instanceof ProblemException) {
            return $this->problems->create(
                $exception->slug(),
                $exception->status(),
                $exception->title(),
                $exception->getMessage(),
                $exception->violations(),
            );
        }

        if ($exception instanceof HttpExceptionInterface && isset(self::HTTP_PROBLEMS[$exception->getStatusCode()])) {
            $status = $exception->getStatusCode();
            [$slug, $title] = self::HTTP_PROBLEMS[$status];
            $response = $this->problems->create(
                $slug,
                $status,
                $title,
                $this->debug ? $exception->getMessage() : null,
                self::violations($exception),
            );
            $response->headers->add($exception->getHeaders());

            return $response;
        }

        return $this->problems->create(
            'internal-error',
            Response::HTTP_INTERNAL_SERVER_ERROR,
            'Internal server error',
            $this->debug ? $exception->getMessage() : null,
        );
    }

    /**
     * Messenger wraps handler exceptions at every bus level (ADR 0007, 0016).
     */
    private static function unwrap(\Throwable $exception): \Throwable
    {
        while ($exception instanceof HandlerFailedException) {
            $wrapped = $exception->getWrappedExceptions();
            $first = reset($wrapped);
            if (false === $first) {
                break;
            }
            $exception = $first;
        }

        return $exception;
    }

    /**
     * @return list<array{field: string, message: string}>
     */
    private static function violations(\Throwable $exception): array
    {
        $previous = $exception->getPrevious();
        if (!$previous instanceof ValidationFailedException) {
            return [];
        }

        $violations = [];
        foreach ($previous->getViolations() as $violation) {
            $violations[] = [
                'field' => $violation->getPropertyPath(),
                'message' => (string) $violation->getMessage(),
            ];
        }

        return $violations;
    }
}
