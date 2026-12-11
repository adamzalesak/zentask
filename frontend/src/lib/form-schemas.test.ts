import type {z} from 'zod';
import * as contract from '@/api/generated/zentask.zod';
import {
  createTodoBodyDescriptionMax,
  createTodoBodyTitleMax,
  registerBodyPasswordMin,
  registerBodyUsernameRegExp,
} from '@/api/generated/zentask.zod';
import {
  loginFormSchema,
  phpTrim,
  registerFormSchema,
  todoFormSchema,
  toTodoInput,
} from './form-schemas';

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

describe('contract coverage', () => {
  // Adding a constraint on the backend generates a new constant here. This test fails until
  // form-schemas.ts uses it (ADR 0017), so a new rule cannot be silently ignored.
  it('uses every generated body constraint', () => {
    const constraints = Object.keys(contract)
      .filter((name) =>
        /^(createTodo|updateTodo|register|login)Body\w+(Min|Max|RegExp)$/.test(name)
      )
      .sort();

    expect(constraints).toEqual([
      'createTodoBodyDescriptionMax',
      'createTodoBodyTitleMax',
      'registerBodyFirstNameMax',
      'registerBodyLastNameMax',
      'registerBodyPasswordMax',
      'registerBodyPasswordMin',
      'registerBodyUsernameRegExp',
      'updateTodoBodyDescriptionMax',
      'updateTodoBodyTitleMax',
    ]);
  });

  it('create and update share the limits the todo form uses', () => {
    expect(contract.updateTodoBodyTitleMax).toBe(contract.createTodoBodyTitleMax);
    expect(contract.updateTodoBodyDescriptionMax).toBe(contract.createTodoBodyDescriptionMax);
  });
});

describe('phpTrim', () => {
  it('strips only what PHP trim() strips', () => {
    expect(phpTrim(' \t\n x \r\0\x0B')).toBe('x');
    expect(phpTrim('\u00a0x\u00a0')).toBe('\u00a0x\u00a0');
  });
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

  it('is not stricter than the server: a non-breaking space is not blank there', () => {
    expect(todoFormSchema.safeParse(todo('\u00a0')).success).toBe(true);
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
    expect(registerBodyUsernameRegExp.source).toBe('^[A-Za-z0-9._-]{3,32}$');
    // Both contain a valid run, so an unanchored pattern would accept them.
    for (const username of ['anette!', 'bad name']) {
      expect(errorOf(registerFormSchema, register({username}), 'username')).toBe(
        'Use 3–32 characters: letters, digits, dots, underscores or hyphens.'
      );
    }
    expect(registerFormSchema.safeParse(register({username: 'ab'})).success).toBe(false);
  });

  it('does not trim the password, like the server', () => {
    expect(registerFormSchema.safeParse(register({password: ' '.repeat(8)})).success).toBe(true);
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
