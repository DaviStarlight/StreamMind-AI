import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  'packages/shared-types',
  'packages/llm-adapter',
  'packages/catalog-core',
  'packages/recommendation-core',
  'apps/api',
]);