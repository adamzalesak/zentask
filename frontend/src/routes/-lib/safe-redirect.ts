/**
 * Only in-app paths may be used as a post-login redirect (no open redirect): must start
 * with a single `/`, not `//` or `/\` (protocol-relative), and contain no control
 * characters. Anything else falls back to `/`.
 */
export function safeRedirect(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    /^\/[/\\]/.test(value) ||
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return '/';
  }
  return value;
}
