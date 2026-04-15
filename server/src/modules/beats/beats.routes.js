import { Router } from 'express'
import multer from 'multer'
import { beatSchemas } from '@groovealo/shared'
import { validate } from '../../middleware/validate.js'
import { authenticateToken, authorizeRole } from '../../middleware/auth.js'
import {
  handleGetCatalog,
  handleGetBeatDetail,
  handleGetMyBeats,
  handleCreateBeat,
  handleUpdateBeat,
  handlePublishBeat,
  handleUnpublishBeat,
  handleDeleteBeat,
} from './beats.handlers.js'
import { handleUploadAudio, handleUploadCover } from './uploads.handlers.js'

const upload = multer({ storage: multer.memoryStorage() })

// Public routes
export const publicBeatsRouter = Router()
publicBeatsRouter.get('/catalog', validate(beatSchemas.catalogQuery, 'query'), handleGetCatalog)
publicBeatsRouter.get('/beats/:beatmakerSlug/:beatSlug', handleGetBeatDetail)

// Beatmaker routes
export const beatmakerBeatsRouter = Router()
beatmakerBeatsRouter.use(authenticateToken, authorizeRole('beatmaker'))
beatmakerBeatsRouter.get('/beats', handleGetMyBeats)
beatmakerBeatsRouter.post('/beats', validate(beatSchemas.createBeatBody), handleCreateBeat)

// Upload routes — defined before :id params to avoid route collision
beatmakerBeatsRouter.post('/beats/uploads/audio', upload.single('file'), handleUploadAudio)
beatmakerBeatsRouter.post('/beats/uploads/cover', upload.single('file'), handleUploadCover)

beatmakerBeatsRouter.patch('/beats/:id', validate(beatSchemas.updateBeatBody), handleUpdateBeat)
beatmakerBeatsRouter.post('/beats/:id/publish', handlePublishBeat)
beatmakerBeatsRouter.post('/beats/:id/unpublish', handleUnpublishBeat)
beatmakerBeatsRouter.delete('/beats/:id', handleDeleteBeat)
