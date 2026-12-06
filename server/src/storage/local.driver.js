import { copyFile, mkdir, rename, rm, stat, writeFile } from 'fs/promises'
import { dirname, resolve, sep } from 'path'
import { assertValidKey, toFileUrl } from './storage-keys.js'

const MISSING_FILE_CODES = ['ENOENT', 'ENOTDIR']

export const createLocalDriver = ({ root }) => {
  const rootDir = resolve(root)

  const resolvePath = (key) => {
    const path = resolve(rootDir, assertValidKey(key))
    if (!path.startsWith(rootDir + sep)) throw new Error(`Invalid storage key: ${key}`)
    return path
  }

  const prepareTarget = async (key) => {
    const path = resolvePath(key)
    await mkdir(dirname(path), { recursive: true })
    return path
  }

  const put = async (key, data) => {
    await writeFile(await prepareTarget(key), data)
    return { url: toFileUrl(key) }
  }

  const exists = async (key) => {
    try {
      const stats = await stat(resolvePath(key))
      return stats.isFile()
    } catch (err) {
      if (MISSING_FILE_CODES.includes(err.code)) return false
      throw err
    }
  }

  const move = async (fromKey, toKey) => {
    const fromPath = resolvePath(fromKey)
    await rename(fromPath, await prepareTarget(toKey))
    return { url: toFileUrl(toKey) }
  }

  const copy = async (fromKey, toKey) => {
    const fromPath = resolvePath(fromKey)
    await copyFile(fromPath, await prepareTarget(toKey))
    return { url: toFileUrl(toKey) }
  }

  const remove = async (key) => {
    await rm(resolvePath(key), { force: true })
  }

  return { root: rootDir, put, exists, move, copy, delete: remove }
}
