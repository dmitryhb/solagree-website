import { createJiti } from 'jiti'

const jiti = createJiti(import.meta.url)
const { resourceContentEntries } = jiti('../shared/data/resource-content/entries.ts')
const { validateResourceContentEntries } = jiti('../shared/resource-content-validation.ts')

validateResourceContentEntries(resourceContentEntries)
