import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Keep tests isolated: unmount React trees and clear any persisted client state
// (e.g. the guest cart in localStorage) between test cases.
afterEach(() => {
  cleanup()
  // Guarded: node-environment test files have no localStorage.
  if (typeof localStorage !== 'undefined') localStorage.clear()
})
