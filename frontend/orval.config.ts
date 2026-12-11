import {defineConfig} from 'orval';

// openapi.json (generated from the backend, ADR 0006) → typed client + TanStack Query helpers.
export default defineConfig({
  zentask: {
    input: '../openapi.json',
    output: {
      target: 'src/api/generated/zentask.ts',
      mode: 'single',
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
        query: {
          useQuery: true,
          useSuspenseQuery: false,
          queryOptions: true,
        },
      },
    },
  },
});
