# 0016 — Domain events, recorded by aggregates, handled synchronously

- Status: Accepted
- Date: 2026-12-11

## Context

Some use cases cause reactions in another module. The first one: when a user registers,
the Todo module needs a key sequence for them (ADR 0005). Calling the Todo module from
the User module's `RegisterHandler` would couple User to a Todo concern. Interview
extensions are likely to add more reactions (welcome e-mail, activity log, statistics).

The application is a single monolith with one database. There is no requirement for
eventual consistency, and no reason to accept its costs (retries, idempotent consumers,
users seeing stale state).

## Considered options

1. **Domain events recorded by aggregates, published by the command handler to a
   synchronous `event.bus`, handled inside the command's transaction**
2. Direct cross-module call from the command handler
3. Asynchronous events (Messenger transport + worker)
4. Automatic publishing (Doctrine `postFlush` listener / Messenger middleware collecting
   events from all changed entities)

## Decision

**Option 1.**

- **Where events originate — the domain.** An aggregate records what happened as part of
  its behaviour: `User::register(...)` records `UserRegistered($userId)`. Aggregates use
  a small `RecordsDomainEvents` trait (`recordThat(object $event)`,
  `releaseEvents(): list<object>`). Events are plain immutable PHP objects in the
  emitting module's `Domain/` folder, named in past tense, carrying IDs and primitive
  values only.
- **Who publishes — the command handler.** After it has changed the aggregate, the
  handler dispatches `releaseEvents()` to `event.bus`. Aggregates never publish
  themselves: entities have no access to services, and the domain must not depend on
  the bus.
- **How they are handled — synchronously, in the same transaction.** `event.bus` has no
  transport, so handlers run immediately, inside the `command.bus`
  `doctrine_transaction` (ADR 0007). The command and all its reactions commit or roll
  back together. Reactions live in the reacting module, e.g.
  `Todo/Features/OnUserRegistered/StartKeySequence`.
- `event.bus` allows zero handlers per event (an event with no reaction is not an
  error).
- **Only emit events that have a consumer.** The mechanism exists; `TodoCreated`,
  `TodoCompleted` etc. are added when something reacts to them (YAGNI).

### Future: asynchronous events

Switching an event (or one of its handlers) to asynchronous is configuration: route the
event class to a Messenger transport and run a worker. With the **Doctrine transport**
the message is stored in the same database transaction as the command's changes — a
transactional outbox for free. Reactions with side effects outside the database (e-mail,
HTTP calls) must go this way; reactions that change our own data stay synchronous.
Handlers must then be idempotent, because transports deliver at least once.

## Rejected

- **Direct cross-module call** — simplest, but the User module would depend on Todo
  internals; every new reaction edits the registration code.
- **Asynchronous now** — eventual consistency, a worker process in compose, retries and
  idempotency, for no current benefit.
- **Automatic publishing** — removes one line per handler but hides when events fire
  (flush timing, nested flushes); harder to debug and to explain. Can be introduced
  later without changing aggregates.

## Consequences

- A failing reaction fails the whole command (atomicity is the point).
- Messenger wraps handler exceptions in `HandlerFailedException` at every bus level; the
  exception listener unwraps them recursively (ADR 0013).
- Reactions are visible with `bin/console debug:messenger`.
