import { storage } from './index.js'
import { isPublicKey } from './storage-keys.js'
import { AppError } from '../middleware/error-handler.js'

export const handleGetFile = async (req, res, next) => {
  try {
    const key = req.params[0]
    if (!isPublicKey(key) || !(await storage.exists(key))) {
      throw new AppError('file_not_found', 'Archivo no encontrado', 404)
    }

    res.sendFile(key, { root: storage.root }, (err) => {
      if (err && !res.headersSent) next(err)
    })
  } catch (err) {
    next(err)
  }
}
