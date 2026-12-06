import { mkdtemp, readFile, rm, stat } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createLocalDriver } from './local.driver.js'

describe('createLocalDriver', () => {
  let root
  let storage

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'beatly-storage-'))
    storage = createLocalDriver({ root })
  })

  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
  })

  it('writes a file under the root and returns its public url', async () => {
    const result = await storage.put('uploads/abc/original.mp3', Buffer.from('audio'), 'audio/mpeg')

    expect(result).toEqual({ url: '/api/v1/public/files/uploads/abc/original.mp3' })
    expect(await readFile(join(root, 'uploads/abc/original.mp3'), 'utf8')).toBe('audio')
  })

  it('tells whether a file exists', async () => {
    await storage.put('uploads/abc/cover.png', Buffer.from('png'), 'image/png')

    expect(await storage.exists('uploads/abc/cover.png')).toBe(true)
    expect(await storage.exists('uploads/abc/cover.jpg')).toBe(false)
    expect(await storage.exists('uploads/abc')).toBe(false)
    expect(await storage.exists('uploads/abc/cover.png/child')).toBe(false)
  })

  it('moves a file and returns the url of the new key', async () => {
    await storage.put('uploads/abc/original.mp3', Buffer.from('audio'), 'audio/mpeg')

    const result = await storage.move('uploads/abc/original.mp3', 'masters/bm/beat/master.mp3')

    expect(result).toEqual({ url: '/api/v1/public/files/masters/bm/beat/master.mp3' })
    expect(await storage.exists('uploads/abc/original.mp3')).toBe(false)
    expect(await readFile(join(root, 'masters/bm/beat/master.mp3'), 'utf8')).toBe('audio')
  })

  it('copies a file and keeps the source', async () => {
    await storage.put('masters/bm/beat/master.mp3', Buffer.from('audio'), 'audio/mpeg')

    const result = await storage.copy('masters/bm/beat/master.mp3', 'previews/bm/beat/preview.mp3')

    expect(result).toEqual({ url: '/api/v1/public/files/previews/bm/beat/preview.mp3' })
    expect(await storage.exists('masters/bm/beat/master.mp3')).toBe(true)
    expect(await readFile(join(root, 'previews/bm/beat/preview.mp3'), 'utf8')).toBe('audio')
  })

  it('deletes a file', async () => {
    await storage.put('covers/bm/beat/cover.png', Buffer.from('png'), 'image/png')

    await storage.delete('covers/bm/beat/cover.png')

    expect(await storage.exists('covers/bm/beat/cover.png')).toBe(false)
  })

  it('ignores deleting a file that does not exist', async () => {
    await expect(storage.delete('covers/bm/beat/missing.png')).resolves.toBeUndefined()
  })

  it('rejects when moving a file that does not exist', async () => {
    await expect(
      storage.move('uploads/none/original.mp3', 'masters/a/b/master.mp3'),
    ).rejects.toThrow()
  })

  it('refuses keys that leave the root', async () => {
    await expect(storage.put('../outside.txt', Buffer.from('x'), 'text/plain')).rejects.toThrow(
      'Invalid storage key',
    )
    await expect(storage.exists('/etc/hosts')).rejects.toThrow('Invalid storage key')
    await expect(stat(join(root, '..', 'outside.txt'))).rejects.toThrow()
  })

  it('exposes the resolved root folder', () => {
    expect(storage.root).toBe(root)
  })
})
