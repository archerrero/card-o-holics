import { defineConfig } from 'steiger';
import fsd from '@feature-sliced/steiger-plugin';

export default defineConfig([
  ...fsd.configs.recommended,
  {
    files: ['./src/features/**', './src/entities/**'],
    rules: {
      'fsd/no-layer-public-api': 'off',
      'fsd/insignificant-slice': 'off',
    },
  },
]);
