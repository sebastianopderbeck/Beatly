import express from 'express'
import { mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { errorHandler } from '../middleware/error-handler.js'

describe('filesRouter', () => {
  let root
  let server
  let baseUrl
  let storage

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'beatly-files-'))
    vi.stubEnv('STORAGE_DIR', root)
    ;({ storage } = await import('./index.js'))
    const { filesRouter } = await import('./files.routes.js')

    const app = express()
    app.use('/api/v1/public/files', filesRouter)
    app.use(errorHandler)

    await new Promise((done) => {
      server = app.listen(0, done)
    })
    baseUrl = `http://127.0.0.1:${server.address().port}`

    await storage.put('previews/bm/beat/preview.mp3', Buffer.from('preview-audio'), 'audio/mpeg')
    await storage.put('covers/bm/beat/cover.png', Buffer.from('cover-image'), 'image/png')
    await storage.put('uploads/up/cover.webp', Buffer.from('uploaded-cover'), 'image/webp')
    await storage.put('uploads/up/original.mp3', Buffer.from('uploaded-audio'), 'audio/mpeg')
    await storage.put('masters/bm/beat/master.mp3', Buffer.from('master-audio'), 'audio/mpeg')
  })

  afterAll(async () => {
    await new Promise((done) => server.close(done))
    vi.unstubAllEnvs()
    await rm(root, { recursive: true, force: true })
  })

  const get = (path, headers) => fetch(`${baseUrl}${path}`, { headers })

  it('writes into the folder set in STORAGE_DIR', () => {
    expect(storage.root).toBe(root)
  })

  it('serves a preview with its content type', async () => {
    const res = await get('/api/v1/public/files/previews/bm/beat/preview.mp3')

    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('audio/mpeg')
    expect(await res.text()).toBe('preview-audio')
  })

  it('serves byte ranges so the player can seek', async () => {
    const res = await get('/api/v1/public/files/previews/bm/beat/preview.mp3', {
      Range: 'bytes=0-6',
    })

    expect(res.status).toBe(206)
    expect(await res.text()).toBe('preview')
  })

  it.each([
    ['a beat cover', '/api/v1/public/files/covers/bm/beat/cover.png', 'cover-image'],
    ['an uploaded cover', '/api/v1/public/files/uploads/up/cover.webp', 'uploaded-cover'],
  ])('serves %s', async (_label, path, body) => {
    const res = await get(path)

    expect(res.status).toBe(200)
    expect(await res.text()).toBe(body)
  })

  it.each([
    ['a master', '/api/v1/public/files/masters/bm/beat/master.mp3'],
    ['an uploaded master', '/api/v1/public/files/uploads/up/original.mp3'],
    ['a missing preview', '/api/v1/public/files/previews/bm/beat/missing.mp3'],
    ['a folder', '/api/v1/public/files/previews/bm/beat'],
    ['an encoded traversal', '/api/v1/public/files/previews/..%2Fmasters%2Fbm%2Fbeat%2Fmaster.mp3'],
  ])('answers 404 for %s', async (_label, path) => {
    const res = await get(path)

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({
      error: { code: 'file_not_found', message: 'Archivo no encontrado' },
    })
  })
})
