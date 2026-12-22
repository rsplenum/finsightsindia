import { defineConfig } from 'vitest/config';
// Only the maths is tested here: the engines and the calculators built on them. The old site's process tests live in legacy/ and are not run.
export default defineConfig({ test: { include: ['tests/**/*.test.ts', 'engine/deep/tests/**/*.test.ts'] } });
