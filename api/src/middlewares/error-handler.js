import logger from '../utils/logger.js';
import ApiError from '../errors/api-error.js';

const errorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = 'Internal server error';
  let metadata = {};

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    metadata = err.metadata;
  } else if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    message = 'Validation error';
    metadata = { errors: err.errors.map(e => e.message) };
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    message = 'Resource already exists';
    metadata = { errors: err.errors.map(e => e.message) };
  }

  logger.error({
    message: err.message,
    statusCode,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  res.status(statusCode).json({
    success: false,
    message,
    ...(Object.keys(metadata).length > 0 && { metadata })
  });
};

export default errorHandler;
