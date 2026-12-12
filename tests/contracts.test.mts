import test from 'node:test'

import { checkContracts } from '../scripts/contracts.mjs'

test('shared contracts match their manifest and any peer checkout', () => {
  checkContracts()
})
