import type {TodoView} from '@/api/generated/zentask';

/** A TodoView for tests; key-derived title unless overridden. */
export function todo(key: string, overrides: Partial<TodoView> = {}): TodoView {
  return {
    key,
    title: `Title ${key}`,
    description: null,
    completed: false,
    completedAt: null,
    createdAt: '2026-12-11T10:00:00+00:00',
    updatedAt: '2026-12-11T10:00:00+00:00',
    ...overrides,
  };
}
