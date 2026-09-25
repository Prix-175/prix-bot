/* errors: bot aur dashboard dono me use hone wala common code. */
export class PrixError extends Error {
  constructor(message, {
    code = "PRIX_ERROR",
    statusCode = 500,
    details,
    cause
  } = {}) {
    super(message, {
      cause
    });
    this.name = "PrixError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}
export class ConflictError extends PrixError {
  constructor(message = "Settings changed in another session. Refresh and try again.") {
    super(message, {
      code: "VERSION_CONFLICT",
      statusCode: 409
    });
  }
}
export function publicError(error, requestId) {
  if (error instanceof PrixError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: error.message,
        code: error.code,
        requestId
      }
    };
  }
  return {
    statusCode: 500,
    body: {
      error: "Something went wrong.",
      code: "INTERNAL_ERROR",
      requestId
    }
  };
}
