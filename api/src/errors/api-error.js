class ApiError extends Error {
  constructor(statusCode, message, metadata = {}) {
    super(message);
    this.statusCode = statusCode;
    this.metadata = metadata;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export default ApiError;
