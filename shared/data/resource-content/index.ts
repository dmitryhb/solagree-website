import {
  getPublishedArticles,
  getPublishedNewsItems,
  validateResourceContentEntries
} from '../../resource-content-validation'
import { resourceContentEntries } from './entries'

export { resourceContentEntries }

validateResourceContentEntries(resourceContentEntries)

/** Public internal articles, intentionally excluding drafts from all consumers. */
export const publishedArticles = getPublishedArticles(resourceContentEntries)

/** Public external News & Press items, intentionally excluding drafts from all consumers. */
export const publishedNewsItems = getPublishedNewsItems(resourceContentEntries)
