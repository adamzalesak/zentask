import {cloneElement, type ReactElement} from 'react';
import {Label} from '@/components/ui/label';

type ControlProps = {
  id?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  'aria-required'?: boolean;
};

type FormFieldProps = {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  /** A single form control; it receives `aria-invalid` / `aria-describedby`. */
  children: ReactElement<ControlProps>;
};

/** Label (with the mandatory `*`), control and error text — prototype `.field`. */
export function FormField({label, htmlFor, required, error, children}: FormFieldProps) {
  const errorId = `${htmlFor}-error`;

  return (
    <div className="mb-4">
      <Label htmlFor={htmlFor}>
        {required && (
          <span aria-hidden="true" className="text-text-danger">
            *{' '}
          </span>
        )}
        {label}
      </Label>
      {cloneElement(children, {
        id: htmlFor,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? errorId : undefined,
        // The `*` is decorative; assistive tech learns "required" from this.
        'aria-required': required || undefined,
      })}
      {error && (
        <p id={errorId} className="mt-1 text-xs text-text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
