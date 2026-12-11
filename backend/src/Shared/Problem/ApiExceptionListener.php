<?php

declare(strict_types=1);

namespace App\Shared\Problem;

use App\Shared\Http\ApiPath;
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
    /** @var array<int, array{ProblemType, string}> status => [type, title] */
    private const HTTP_PROBLEMS = [
        400 => [ProblemType::MalformedRequest, 'Malformed request'],
        401 => [ProblemType::Unauthenticated, 'Authentication required'],
        403 => [ProblemType::Forbidden, 'Forbidden'],
        404 => [ProblemType::NotFound, 'Not found'],
        405 => [ProblemType::MethodNotAllowed, 'Method not allowed'],
        415 => [ProblemType::UnsupportedMediaType, 'Unsupported media type'],
        422 => [ProblemType::ValidationFailed, 'Validation failed'],
        429 => [ProblemType::TooManyRequests, 'Too many requests'],
    ];

    public function __construct(
        private ProblemResponseFactory $problems,
        #[Autowire('%kernel.debug%')]
        private bool $debug,
    ) {
    }

    public function __invoke(ExceptionEvent $event): void
    {
        if (!ApiPath::matches($event->getRequest()->getPathInfo())) {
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
                $exception->type(),
                $exception->status(),
                $exception->title(),
                $exception->getMessage(),
                $exception->violations(),
            );
        }

        // Any HTTP exception keeps its status; unknown ones get the generic type.
        if ($exception instanceof HttpExceptionInterface) {
            $status = $exception->getStatusCode();
            [$type, $title] = self::HTTP_PROBLEMS[$status]
                ?? [ProblemType::HttpError, Response::$statusTexts[$status] ?? 'HTTP error'];
            $response = $this->problems->create(
                $type,
                $status,
                $title,
                $this->debug ? $exception->getMessage() : null,
                self::violations($exception),
            );
            $response->headers->add($exception->getHeaders());

            return $response;
        }

        return $this->problems->create(
            ProblemType::InternalError,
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
