import { expect, afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Check if jest-dom is available before importing matchers
// This prevents the whole test suite from failing if subpaths are not resolvable in the environment
try {
  // Try different import patterns for compatibility
  const matchers = require('@testing-library/jest-dom/matchers')
  if (matchers) {
    expect.extend(matchers.default || matchers)
  }
} catch (e) {
  console.warn('Could not load @testing-library/jest-dom matchers. Standard matchers will still work.')
}

afterEach(() => {
  cleanup()
})
