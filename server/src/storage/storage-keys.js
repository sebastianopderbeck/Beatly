export const FILES_BASE_PATH = '/api/v1/public/files'

const PUBLIC_PREFIXES = ['previews/', 'covers/']
const UPLOADED_COVER = /^uploads\/[^/]+\/cover\.[^/]+$/

export const isValidKey = (key) =>
  typeof key === 'string' &&
  !key.includes('\\') &&
  !key.includes('\0') &&
  key.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..')

export const assertValidKey = (key) => {
  if (!isValidKey(key)) throw new Error(`Invalid storage key: ${key}`)
  return key
}

export const isPublicKey = (key) =>
  isValidKey(key) &&
  (PUBLIC_PREFIXES.some((prefix) => key.startsWith(prefix)) || UPLOADED_COVER.test(key))

export const toFileUrl = (key) =>
  `${FILES_BASE_PATH}/${assertValidKey(key).split('/').map(encodeURIComponent).join('/')}`
