import { Router } from 'express'
import { handleGetFile } from './files.handlers.js'

export const filesRouter = Router()
filesRouter.get('/*', handleGetFile)
