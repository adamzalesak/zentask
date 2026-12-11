import type {ErrorComponentProps} from '@tanstack/react-router';
import {ProblemType, isApiError} from '@/api/api-error';
import {RouteErrorComponent} from '@/router';
import {TodoNotFound} from './TodoNotFound';

/** Detail/edit route errors: 404 → "Task not found", anything else → retry state. */
export function TodoErrorComponent(props: ErrorComponentProps) {
  if (isApiError(props.error) && props.error.type === ProblemType.notFound) {
    return <TodoNotFound />;
  }
  return <RouteErrorComponent {...props} />;
}
