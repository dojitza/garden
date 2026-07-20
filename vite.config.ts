import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/garden/',
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
})
