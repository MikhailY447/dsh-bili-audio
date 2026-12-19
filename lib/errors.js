export class AppError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
  }
}

const STATUS_BY_CODE = {
  'bad-input': 400,
  'bad-format': 400,
  'bad-request': 400,
  'bad-output': 400,
  'bad-cookie': 400,
  'cookie-file': 400,
  busy: 409,
  cancelled: 409,
  'not-found': 404,
  'no-desktop': 501,
  'auth-required': 422,
  'cookie-read': 422,
  'rate-limited': 429,
  unavailable: 422,
  network: 502,
  'missing-output': 500,
  'setup-failed': 500,
  'python-missing': 503,
  'python-deps': 503,
  'python-version': 500,
  unknown: 500,
};

export function statusForCode(code) {
  return STATUS_BY_CODE[code] ?? 500;
}

export function asAppError(error) {
  if (error instanceof AppError) return error;
  if (error && typeof error === 'object' && typeof error.code === 'string') {
    return new AppError(error.code, String(error.message ?? error), statusForCode(error.code));
  }
  return new AppError('unknown', error instanceof Error ? error.message : String(error), 500);
}
