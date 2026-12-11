<?php

declare(strict_types=1);

namespace App\Tests\Unit\Shared;

use App\Shared\Problem\ApiExceptionListener;
use App\Shared\Problem\ProblemResponseFactory;
use App\Shared\Problem\ProblemType;
use App\Tests\Fixtures\TestConflict;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;
use Symfony\Component\HttpKernel\Exception\UnsupportedMediaTypeHttpException;
use Symfony\Component\HttpKernel\HttpKernelInterface;
use Symfony\Component\Messenger\Envelope;
use Symfony\Component\Messenger\Exception\HandlerFailedException;
use Symfony\Component\Validator\ConstraintViolation;
use Symfony\Component\Validator\ConstraintViolationList;
use Symfony\Component\Validator\Exception\ValidationFailedException;

final class ApiExceptionListenerTest extends TestCase
{
    public function test_problem_exception_maps_to_its_status_and_type(): void
    {
        $response = $this->handle(new TestConflict('Already there'));

        self::assertSame(409, $response->getStatusCode());
        self::assertSame('application/problem+json', $response->headers->get('Content-Type'));
        $body = $this->body($response);
        self::assertSame(ProblemType::UsernameTaken->value, $body['type']);
        self::assertSame('Test conflict', $body['title']);
        self::assertSame(409, $body['status']);
    }

    public function test_handler_failed_exception_is_unwrapped_recursively(): void
    {
        $envelope = new Envelope(new \stdClass());
        $inner = new HandlerFailedException($envelope, [new TestConflict()]);
        $outer = new HandlerFailedException($envelope, [$inner]);

        $response = $this->handle($outer);

        self::assertSame(409, $response->getStatusCode());
        self::assertSame(ProblemType::UsernameTaken->value, $this->body($response)['type']);
    }

    public function test_handler_failure_is_unwrapped_before_logging(): void
    {
        $conflict = new TestConflict();
        $event = $this->event(new HandlerFailedException(new Envelope(new \stdClass()), [$conflict]), '/api/x');

        (new ApiExceptionListener(new ProblemResponseFactory(), false))->unwrapHandlerFailure($event);

        self::assertSame($conflict, $event->getThrowable());
    }

    public function test_not_found_http_exception_maps_to_not_found(): void
    {
        $response = $this->handle(new NotFoundHttpException('No route found'));

        self::assertSame(404, $response->getStatusCode());
        self::assertSame('/problems/not-found', $this->body($response)['type']);
    }

    public function test_method_not_allowed_maps_to_405(): void
    {
        $response = $this->handle(new MethodNotAllowedHttpException(['POST']));

        self::assertSame(405, $response->getStatusCode());
        self::assertSame('/problems/method-not-allowed', $this->body($response)['type']);
        self::assertSame('POST', $response->headers->get('Allow'));
    }

    public function test_unsupported_media_type_maps_to_415(): void
    {
        $response = $this->handle(new UnsupportedMediaTypeHttpException());

        self::assertSame(415, $response->getStatusCode());
        self::assertSame('/problems/unsupported-media-type', $this->body($response)['type']);
    }

    public function test_access_denied_maps_to_forbidden(): void
    {
        $response = $this->handle(new AccessDeniedHttpException('Access Denied.'));

        self::assertSame(403, $response->getStatusCode());
        self::assertSame('/problems/forbidden', $this->body($response)['type']);
    }

    public function test_a_generic_429_is_not_reported_as_a_login_problem(): void
    {
        $response = $this->handle(new TooManyRequestsHttpException(60));

        self::assertSame(429, $response->getStatusCode());
        self::assertSame('/problems/too-many-requests', $this->body($response)['type']);
        self::assertSame('60', $response->headers->get('Retry-After'));
    }

    public function test_any_other_http_exception_keeps_its_status(): void
    {
        $response = $this->handle(new ConflictHttpException('Taken'));

        self::assertSame(409, $response->getStatusCode());
        $body = $this->body($response);
        self::assertSame('/problems/http-error', $body['type']);
        self::assertSame('Conflict', $body['title']);
    }

    public function test_bad_request_maps_to_malformed_request(): void
    {
        $response = $this->handle(new BadRequestHttpException('Syntax error'));

        self::assertSame(400, $response->getStatusCode());
        self::assertSame('/problems/malformed-request', $this->body($response)['type']);
    }

    public function test_validation_failure_maps_to_422_with_violations(): void
    {
        $violations = new ConstraintViolationList([
            new ConstraintViolation('This value should not be blank.', null, [], null, 'title', ''),
        ]);
        $exception = new HttpException(422, 'Validation failed', new ValidationFailedException(null, $violations));

        $response = $this->handle($exception);

        self::assertSame(422, $response->getStatusCode());
        $body = $this->body($response);
        self::assertSame('/problems/validation-failed', $body['type']);
        self::assertSame([['field' => 'title', 'message' => 'This value should not be blank.']], $body['violations']);
    }

    public function test_unknown_exception_in_prod_hides_details(): void
    {
        $response = $this->handle(new \LogicException('secret internals'), debug: false);

        self::assertSame(500, $response->getStatusCode());
        $body = $this->body($response);
        self::assertSame('/problems/internal-error', $body['type']);
        self::assertArrayNotHasKey('detail', $body);
        self::assertStringNotContainsString('secret internals', (string) $response->getContent());
    }

    public function test_unknown_exception_in_debug_shows_detail(): void
    {
        $response = $this->handle(new \LogicException('visible in dev'), debug: true);

        self::assertSame('visible in dev', $this->body($response)['detail']);
    }

    public function test_non_api_path_is_ignored(): void
    {
        $event = $this->event(new \LogicException('x'), '/');

        (new ApiExceptionListener(new ProblemResponseFactory(), false))($event);

        self::assertNull($event->getResponse());
    }

    private function handle(\Throwable $exception, bool $debug = false): Response
    {
        $event = $this->event($exception, '/api/x');
        (new ApiExceptionListener(new ProblemResponseFactory(), $debug))($event);
        $response = $event->getResponse();
        self::assertNotNull($response);

        return $response;
    }

    private function event(\Throwable $exception, string $path): ExceptionEvent
    {
        return new ExceptionEvent(
            self::createStub(HttpKernelInterface::class),
            Request::create($path),
            HttpKernelInterface::MAIN_REQUEST,
            $exception,
        );
    }

    /**
     * @return array<mixed>
     */
    private function body(Response $response): array
    {
        $body = json_decode((string) $response->getContent(), true, flags: \JSON_THROW_ON_ERROR);
        self::assertIsArray($body);

        return $body;
    }
}
