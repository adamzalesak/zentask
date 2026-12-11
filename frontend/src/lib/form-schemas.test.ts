import type {z} from 'zod';
import {
  createTodoBodyDescriptionMax,
  createTodoBodyTitleMax,
  registerBodyPasswordMin,
} from '@/api/generated/zentask.zod';
import {loginFormSchema, registerFormSchema, todoFormSchema, toTodoInput} from './form-schemas';

function errorOf(schema: z.ZodType, value: unknown, field: string): string | undefined {
  const result = schema.safeParse(value);
  if (result.success) {
    return undefined;
  }
  return result.error.issues.find((issue) => issue.path[0] === field)?.message;
}

const todo = (title: string, description = '') => ({title, description});
const register = (overrides: Partial<Record<string, string>> = {}) => ({
  firstName: 'Anette',
  lastName: 'Black',
  username: 'anette',
  password: 'correct-horse',
  ...overrides,
});

describe('todoFormSchema', () => {
  it('takes its limits from the generated schema, not from constants', () => {
    expect(createTodoBodyTitleMax).toBe(200);
    expect(todoFormSchema.safeParse(todo('a'.repeat(createTodoBodyTitleMax))).success).toBe(true);
    expect(errorOf(todoFormSchema, todo('a'.repeat(createTodoBodyTitleMax + 1)), 'title')).toBe(
      'Use at most 200 characters.'
    );
    expect(
      errorOf(
        todoFormSchema,
        todo('x', 'a'.repeat(createTodoBodyDescriptionMax + 1)),
        'description'
      )
    ).toBe('Use at most 5000 characters.');
  });

  it('applies limits to the trimmed value, like the server', () => {
    expect(todoFormSchema.safeParse(todo(' ' + 'a'.repeat(200) + ' ')).success).toBe(true);
  });

  it('counts code points, like Symfony Length', () => {
    expect(todoFormSchema.safeParse(todo('😀'.repeat(200))).success).toBe(true);
    expect(todoFormSchema.safeParse(todo('😀'.repeat(201))).success).toBe(false);
  });

  it('requires a title that is not blank after trimming', () => {
    expect(errorOf(todoFormSchema, todo('   '), 'title')).toBe('The field is mandatory');
    expect(todoFormSchema.safeParse(todo('Buy milk')).success).toBe(true);
  });
});

describe('toTodoInput', () => {
  it('sends values untrimmed and a blank description as null', () => {
    expect(toTodoInput({title: ' x ', description: '  '})).toEqual({
      title: ' x ',
      description: null,
    });
    expect(toTodoInput({title: 'x', description: ' y '})).toEqual({title: 'x', description: ' y '});
  });
});

describe('registerFormSchema', () => {
  it('accepts valid input', () => {
    expect(registerFormSchema.safeParse(register()).success).toBe(true);
  });

  it('requires every field', () => {
    const empty = {firstName: ' ', lastName: '', username: '', password: ''};
    for (const field of ['firstName', 'lastName', 'username', 'password']) {
      expect(errorOf(registerFormSchema, empty, field)).toBe('The field is mandatory');
    }
  });

  it('uses the anchored username pattern from the contract', () => {
    expect(errorOf(registerFormSchema, register({username: 'ab!cd'}), 'username')).toBe(
      'Use 3–32 characters: letters, digits, dots, underscores or hyphens.'
    );
    expect(registerFormSchema.safeParse(register({username: 'ab'})).success).toBe(false);
  });

  it('takes the password minimum from the contract', () => {
    expect(
      errorOf(
        registerFormSchema,
        register({password: 'a'.repeat(registerBodyPasswordMin - 1)}),
        'password'
      )
    ).toBe('Use at least 8 characters.');
  });

  it('limits names to the contract maximum', () => {
    expect(registerFormSchema.safeParse(register({firstName: 'a'.repeat(51)})).success).toBe(false);
  });
});

describe('loginFormSchema', () => {
  it('only requires both fields (accounts may predate current rules)', () => {
    expect(loginFormSchema.safeParse({username: 'x', password: 'y'}).success).toBe(true);
    expect(errorOf(loginFormSchema, {username: '', password: 'y'}, 'username')).toBe(
      'The field is mandatory'
    );
  });
});
