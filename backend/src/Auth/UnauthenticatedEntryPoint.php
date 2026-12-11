<?php

declare(strict_types=1);

namespace App\Auth;

use App\Shared\Problem\ProblemResponseFactory;
use App\Shared\Problem\ProblemType;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Http\EntryPoint\AuthenticationEntryPointInterface;

/** Protected endpoints answer 401 Problem Details, never a redirect (ADR 0003). */
final readonly class UnauthenticatedEntryPoint implements AuthenticationEntryPointInterface
{
    public function __construct(private ProblemResponseFactory $problems)
    {
    }

    public function start(Request $request, ?AuthenticationException $authException = null): Response
    {
        return $this->problems->create(ProblemType::Unauthenticated, Response::HTTP_UNAUTHORIZED, 'Authentication required');
    }
}
