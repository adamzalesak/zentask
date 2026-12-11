import type {ParseKeys} from 'i18next';
import {z} from 'zod';
import type {TodoInput} from '@/api/generated/zentask';
import {
  createTodoBodyDescriptionMax,
  createTodoBodyTitleMax,
  registerBodyFirstNameMax,
  registerBodyLastNameMax,
  registerBodyPasswordMax,
  registerBodyPasswordMin,
  registerBodyUsernameRegExp,
} from '@/api/generated/zentask.zod';
import i18n from '@/i18n/i18n';

/**
 * Form schemas (ADR 0017). Every limit and pattern comes from `zentask.zod.ts`, which orval
 * generates from the backend's OpenAPI contract; this file only adds what OpenAPI cannot
 * express — "not blank", trimming where the server trims, code-point lengths (as Symfony's
 * `Length` counts them) and translated messages.
 */

/**
 * PHP's `trim()` (what Symfony's `normalizer: 'trim'` calls) strips only these characters;
 * JS `String#trim` also strips NBSP & co., which would make the client stricter than the
 * server.
 */
export function phpTrim(value: string): string {
  return value.replace(/^[ \t\n\r\0\x0B]+|[ \t\n\r\0\x0B]+$/g, '');
}

type TextRule = {
  /** The server normalises the value with `trim` before checking it. */
  trim?: boolean;
  required?: boolean;
  min?: number;
  max?: number;
} & ({pattern?: undefined} | {pattern: RegExp; patternMessageKey: ParseKeys});

function text(rule: TextRule) {
  const {trim = false, required = false, min, max} = rule;
  return z.string().superRefine((raw, ctx) => {
    const fail = (key: ParseKeys, options?: Record<string, unknown>) =>
      ctx.addIssue({code: 'custom', message: i18n.t(key, options)});

    // Blank means what it means on the server: after trimming where the server trims.
    const value = trim ? phpTrim(raw) : raw;
    if (required && value === '') {
      fail('common.mandatory');
      return;
    }
    const length = Array.from(value).length;
    if (min !== undefined && length < min) {
      fail('form.tooShort', {min});
    } else if (max !== undefined && length > max) {
      fail('form.tooLong', {max});
    }
    if (rule.pattern && value !== '' && !rule.pattern.test(value)) {
      fail(rule.patternMessageKey);
    }
  });
}

export const todoFormSchema = z.object({
  title: text({trim: true, required: true, max: createTodoBodyTitleMax}),
  description: text({trim: true, max: createTodoBodyDescriptionMax}),
});

export type TodoFormValues = z.infer<typeof todoFormSchema>;

/** Form values → request body: sent untrimmed (the server trims), blank description → null. */
export function toTodoInput(values: TodoFormValues): TodoInput {
  return {
    title: values.title,
    description: phpTrim(values.description) === '' ? null : values.description,
  };
}

export const registerFormSchema = z.object({
  firstName: text({trim: true, required: true, max: registerBodyFirstNameMax}),
  lastName: text({trim: true, required: true, max: registerBodyLastNameMax}),
  username: text({
    required: true,
    pattern: registerBodyUsernameRegExp,
    patternMessageKey: 'form.invalidUsername',
  }),
  password: text({required: true, min: registerBodyPasswordMin, max: registerBodyPasswordMax}),
});

/** Log in only checks presence: an account may predate the current registration rules. */
export const loginFormSchema = z.object({
  username: text({required: true}),
  password: text({required: true}),
});
