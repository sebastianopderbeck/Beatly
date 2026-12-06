import { describe, expect, it } from 'vitest'
import { assertValidKey, isPublicKey, isValidKey, toFileUrl } from './storage-keys.js'

describe('isValidKey', () => {
  it.each([
    'uploads/abc/original.mp3',
    'masters/bm-1/beat-1/master.mp3',
    'previews/bm-1/beat-1/preview.mp3',
  ])('accepts %s', (key) => {
    expect(isValidKey(key)).toBe(true)
  })

  it.each([
    ['an empty key', ''],
    ['an absolute key', '/etc/passwd'],
    ['a parent segment', 'previews/../masters/x.mp3'],
    ['a current segment', 'previews/./x.mp3'],
    ['an empty segment', 'previews//x.mp3'],
    ['a trailing slash', 'previews/x/'],
    ['a backslash', 'previews\\..\\x.mp3'],
    ['a null byte', 'previews/x\0.mp3'],
    ['a non string', undefined],
  ])('rejects %s', (_label, key) => {
    expect(isValidKey(key)).toBe(false)
  })
})

describe('assertValidKey', () => {
  it('returns a valid key', () => {
    expect(assertValidKey('covers/a/b/cover.png')).toBe('covers/a/b/cover.png')
  })

  it('throws on an invalid key', () => {
    expect(() => assertValidKey('../outside.txt')).toThrow('Invalid storage key')
  })
})

describe('isPublicKey', () => {
  it.each([
    'previews/bm-1/beat-1/preview.mp3',
    'covers/bm-1/beat-1/cover.webp',
    'uploads/abc/cover.png',
  ])('serves %s', (key) => {
    expect(isPublicKey(key)).toBe(true)
  })

  it.each([
    'masters/bm-1/beat-1/master.mp3',
    'uploads/abc/original.mp3',
    'uploads/abc/nested/cover.png',
    'previews/../masters/bm-1/beat-1/master.mp3',
    'avatars/bm-1/avatar.webp',
  ])('does not serve %s', (key) => {
    expect(isPublicKey(key)).toBe(false)
  })
})

describe('toFileUrl', () => {
  it('builds the public files path for a key', () => {
    expect(toFileUrl('previews/bm-1/beat-1/preview.mp3')).toBe(
      '/api/v1/public/files/previews/bm-1/beat-1/preview.mp3',
    )
  })

  it('encodes each segment', () => {
    expect(toFileUrl('uploads/abc/cover my#1.png')).toBe(
      '/api/v1/public/files/uploads/abc/cover%20my%231.png',
    )
  })

  it('throws on an invalid key', () => {
    expect(() => toFileUrl('previews/../x.mp3')).toThrow('Invalid storage key')
  })
})
