export class AppError extends Error {
  constructor(code, message, statusCode = 400, field = null) {
    super(message)
    this.code = code
    this.statusCode = statusCode
    this.field = field
  }
}

export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.field && { field: err.field }),
      },
    })
  }

  // Zod validation errors
  if (err.name === 'ZodError') {
    const firstIssue = err.issues[0]
    return res.status(400).json({
      error: {
        code: 'validation_error',
        message: firstIssue.message,
        field: firstIssue.path.join('.'),
      },
    })
  }

  console.error('Unhandled error:', err)
  return res.status(500).json({
    error: {
      code: 'internal_error',
      message: 'Ocurrió un error interno. Intentá de nuevo.',
    },
  })
}
