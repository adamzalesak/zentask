import {defineConfig} from 'orval';

// openapi.json (generated from the backend, ADR 0006) → typed client + TanStack Query helpers,
// and Zod schemas for form validation (ADR 0017).
export default defineConfig({
  zentask: {
    input: '../openapi.json',
    output: {
      target: 'src/api/generated/zentask.ts',
      mode: 'single',
      // `/todos/..%2Fauth%2Fme` must not turn into a request for another endpoint.
      urlEncodeParameters: true,
      // Typed header parameters (the create's Idempotency-Key, ADR 0018).
      headers: true,
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      override: {
        mutator: {
          path: 'src/api/http.ts',
          name: 'customFetch',
        },
        fetch: {
          includeHttpResponseReturnType: false,
        },
      },
    },
  },
  // Same contract → Zod schemas of the request bodies for client-side form validation
  // (ADR 0017). The constraints (maxLength, minLength, pattern) come from the backend.
  zentaskZod: {
    input: '../openapi.json',
    output: {
      target: 'src/api/generated/zentask.zod.ts',
      mode: 'single',
      client: 'zod',
      fileExtension: '.zod.ts',
    },
  },
});
