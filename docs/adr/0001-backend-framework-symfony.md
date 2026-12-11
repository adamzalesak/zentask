# 0001 — Backend framework: Symfony 7.4 LTS

- Status: Accepted
- Date: 2026-12-11

## Context

The assignment requires a from-scratch REST API, strongly advising PHP (Symfony
welcome); Node/TypeScript is acceptable. The code is written largely by AI agents
and must be reviewed by humans — the company's developers work in PHP/Symfony.
The author's background is ASP.NET Core, NestJS, Express/Elysia; no prior PHP.

## Considered options

1. **Symfony 7.4 LTS (full stack: Doctrine, Security, Validator, Messenger, NelmioApiDoc)**
2. Lightweight PHP (Slim or plain PHP + PDO)
3. Node (NestJS / Elysia)

## Decision

**Symfony 7.4 LTS** (PHP 8.4 runtime).

- It is the company's stack: reviewers (human, and humans reviewing AI output)
  read idiomatic Symfony fluently. This is the dominant argument.
- Concepts map 1:1 to what the author knows, so the learning cost is syntax and
  conventions, not new ideas:

  | Known                                  | Symfony                                        |
  | -------------------------------------- | ---------------------------------------------- |
  | DI container, constructor injection    | Service container with autowiring              |
  | `[HttpGet]` / `@Get()`                 | `#[Route(..., methods: ['GET'])]`              |
  | EF Core entities, migrations           | Doctrine ORM + Doctrine Migrations             |
  | ASP.NET Identity cookie auth / guards  | Security bundle: firewall, authenticators      |
  | DataAnnotations / class-validator DTOs | `#[MapRequestPayload]` + Validator constraints |
  | Swashbuckle / `@nestjs/swagger`        | NelmioApiDocBundle                             |
  | MediatR + pipeline behaviors           | Messenger + middleware                         |

- Sessions, CSRF, password hashing, validation and OpenAPI are built-in or
  first-party — nothing security-relevant is hand-rolled.
- **7.4 LTS over 8.x**: long-term support is what a production team runs; 8.x
  brings nothing this app needs.

## Consequences

- More framework configuration ("magic") than Slim; mitigated by keeping config
  minimal and documented, and by PHPStan at max level (ADR 0014).
- Node rejected: fastest for the author, but goes against the stated preference
  and would make review by the team harder.
- Slim/plain PHP rejected: every security primitive would be re-implemented.
