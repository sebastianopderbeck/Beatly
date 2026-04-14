import { LIMITS } from '@beat-maker/shared'

const capitalize = (str) =>
  str
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

/**
 * Parses a beat filename following convention: {category}-{name}-{bpm}.{ext}
 * Returns { category_slug, title, bpm } with nulls for unmatched parts.
 */
export const parseFilename = (filename, validCategorySlugs = []) => {
  // Remove extension
  const nameWithoutExt = filename.replace(/\.\w+$/, '')

  const parts = nameWithoutExt.split('-')

  let categorySlug = null
  let title = null
  let bpm = null

  if (parts.length >= 3) {
    // Try: category-name-bpm
    const candidateCategory = parts[0].toLowerCase().trim()
    const candidateBpm = parseInt(parts[parts.length - 1], 10)
    const candidateTitle = parts.slice(1, -1).join(' ')

    if (validCategorySlugs.includes(candidateCategory)) {
      categorySlug = candidateCategory
    }

    if (
      !isNaN(candidateBpm) &&
      candidateBpm >= LIMITS.MIN_BPM &&
      candidateBpm <= LIMITS.MAX_BPM
    ) {
      bpm = candidateBpm
    }

    title = capitalize(candidateTitle)
  } else if (parts.length === 2) {
    // Try: category-name or name-bpm
    const candidateCategory = parts[0].toLowerCase().trim()
    const candidateBpm = parseInt(parts[1], 10)

    if (validCategorySlugs.includes(candidateCategory)) {
      categorySlug = candidateCategory
      title = capitalize(parts[1])
    } else if (
      !isNaN(candidateBpm) &&
      candidateBpm >= LIMITS.MIN_BPM &&
      candidateBpm <= LIMITS.MAX_BPM
    ) {
      title = capitalize(parts[0])
      bpm = candidateBpm
    } else {
      title = capitalize(nameWithoutExt)
    }
  } else {
    // Single part: whole thing is title
    title = capitalize(nameWithoutExt)
  }

  return { category_slug: categorySlug, title, bpm }
}
