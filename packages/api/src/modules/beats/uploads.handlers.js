import { randomUUID } from 'crypto'
import { extname } from 'path'
import { parseFilename } from './filename-parser.js'
import * as categoriesRepo from '../categories/categories.repository.js'
import { storage } from '../../storage/index.js'
import { AppError } from '../../middleware/error-handler.js'

const AUDIO_MIMES = ['audio/mpeg', 'audio/wav', 'audio/wave', 'audio/x-wav']
const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_AUDIO_SIZE = 50 * 1024 * 1024 // 50 MB
const MAX_IMAGE_SIZE = 5 * 1024 * 1024 // 5 MB

export const handleUploadAudio = async (req, res, next) => {
  try {
    const file = req.file
    if (!file) throw new AppError('no_file', 'No se recibió archivo de audio', 400)

    if (!AUDIO_MIMES.includes(file.mimetype)) {
      throw new AppError('invalid_mime', 'Formato no soportado. Usá MP3 o WAV.', 422)
    }

    if (file.size > MAX_AUDIO_SIZE) {
      throw new AppError('file_too_large', 'El archivo supera los 50 MB.', 422)
    }

    const uploadId = randomUUID()
    const ext = extname(file.originalname).toLowerCase()
    const key = `uploads/${uploadId}/original${ext}`

    await storage.put(key, file.buffer, file.mimetype)

    const categories = await categoriesRepo.findAllActive()
    const validSlugs = categories.map((c) => c.slug)
    const parsed = parseFilename(file.originalname, validSlugs)

    res.status(201).json({
      upload_id: uploadId,
      storage_key: key,
      parsed_filename: parsed,
    })
  } catch (err) {
    next(err)
  }
}

export const handleUploadCover = async (req, res, next) => {
  try {
    const file = req.file
    if (!file) throw new AppError('no_file', 'No se recibió imagen de tapa', 400)

    if (!IMAGE_MIMES.includes(file.mimetype)) {
      throw new AppError('invalid_mime', 'Formato no soportado. Usá JPG, PNG o WebP.', 422)
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new AppError('file_too_large', 'La imagen supera los 5 MB.', 422)
    }

    const uploadId = randomUUID()
    // For v1, store as-is. Later: resize with sharp to 800x800, 400x400, 200x200 webp
    const ext = extname(file.originalname).toLowerCase() || '.jpg'
    const key = `uploads/${uploadId}/cover${ext}`

    const { url } = await storage.put(key, file.buffer, file.mimetype)

    res.status(201).json({
      upload_id: uploadId,
      storage_key: key,
      url,
    })
  } catch (err) {
    next(err)
  }
}
