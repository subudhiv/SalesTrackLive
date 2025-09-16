export interface AppError {
  code: string;
  message: string;
  details?: string;
  timestamp: Date;
  context?: string;
}

export class CustomError extends Error {
  public code: string;
  public details?: string;
  public context?: string;

  constructor(code: string, message: string, details?: string, context?: string) {
    super(message);
    this.name = 'CustomError';
    this.code = code;
    this.details = details;
    this.context = context;
  }
}

export const ErrorCodes = {
  // Authentication errors
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  
  // Database errors
  DB_CONNECTION_FAILED: 'DB_CONNECTION_FAILED',
  DB_QUERY_FAILED: 'DB_QUERY_FAILED',
  DB_CONSTRAINT_VIOLATION: 'DB_CONSTRAINT_VIOLATION',
  
  // Validation errors
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  REQUIRED_FIELD_MISSING: 'REQUIRED_FIELD_MISSING',
  INVALID_FORMAT: 'INVALID_FORMAT',
  
  // File upload errors
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  UPLOAD_FAILED: 'UPLOAD_FAILED',
  
  // Business logic errors
  INSUFFICIENT_PERMISSIONS: 'INSUFFICIENT_PERMISSIONS',
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
  
  // Network errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  SERVER_ERROR: 'SERVER_ERROR',
  
  // Unknown errors
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
} as const;

export const ErrorMessages = {
  [ErrorCodes.AUTH_REQUIRED]: 'Please log in to continue',
  [ErrorCodes.INVALID_CREDENTIALS]: 'Invalid email or password',
  [ErrorCodes.SESSION_EXPIRED]: 'Your session has expired. Please log in again',
  [ErrorCodes.DB_CONNECTION_FAILED]: 'Unable to connect to database',
  [ErrorCodes.DB_QUERY_FAILED]: 'Database operation failed',
  [ErrorCodes.DB_CONSTRAINT_VIOLATION]: 'Data validation failed',
  [ErrorCodes.VALIDATION_FAILED]: 'Please check your input and try again',
  [ErrorCodes.REQUIRED_FIELD_MISSING]: 'Please fill in all required fields',
  [ErrorCodes.INVALID_FORMAT]: 'Invalid data format',
  [ErrorCodes.FILE_TOO_LARGE]: 'File size exceeds the limit',
  [ErrorCodes.INVALID_FILE_TYPE]: 'File type not supported',
  [ErrorCodes.UPLOAD_FAILED]: 'File upload failed',
  [ErrorCodes.INSUFFICIENT_PERMISSIONS]: 'You don\'t have permission to perform this action',
  [ErrorCodes.RESOURCE_NOT_FOUND]: 'The requested resource was not found',
  [ErrorCodes.DUPLICATE_ENTRY]: 'This record already exists',
  [ErrorCodes.NETWORK_ERROR]: 'Network connection error',
  [ErrorCodes.TIMEOUT]: 'Request timed out',
  [ErrorCodes.SERVER_ERROR]: 'Server error occurred',
  [ErrorCodes.UNKNOWN_ERROR]: 'An unexpected error occurred'
} as const;

export function createError(
  code: keyof typeof ErrorCodes,
  details?: string,
  context?: string
): CustomError {
  const message = ErrorMessages[code];
  return new CustomError(code, message, details, context);
}

export function handleError(error: unknown, context?: string): AppError {
  console.error(`Error in ${context || 'unknown context'}:`, error);

  if (error instanceof CustomError) {
    return {
      code: error.code,
      message: error.message,
      details: error.details,
      context: error.context || context,
      timestamp: new Date()
    };
  }

  if (error instanceof Error) {
    return {
      code: ErrorCodes.UNKNOWN_ERROR,
      message: error.message,
      details: error.stack,
      context,
      timestamp: new Date()
    };
  }

  return {
    code: ErrorCodes.UNKNOWN_ERROR,
    message: 'An unexpected error occurred',
    details: String(error),
    context,
    timestamp: new Date()
  };
}

export function isNetworkError(error: unknown): boolean {
  if (error instanceof CustomError) {
    return [ErrorCodes.NETWORK_ERROR, ErrorCodes.TIMEOUT, ErrorCodes.SERVER_ERROR].includes(error.code as any);
  }
  return false;
}

export function isAuthError(error: unknown): boolean {
  if (error instanceof CustomError) {
    return [ErrorCodes.AUTH_REQUIRED, ErrorCodes.INVALID_CREDENTIALS, ErrorCodes.SESSION_EXPIRED].includes(error.code as any);
  }
  return false;
}

export function isValidationError(error: unknown): boolean {
  if (error instanceof CustomError) {
    return [ErrorCodes.VALIDATION_FAILED, ErrorCodes.REQUIRED_FIELD_MISSING, ErrorCodes.INVALID_FORMAT].includes(error.code as any);
  }
  return false;
}

// Toast notification helper
export function showErrorToast(error: AppError) {
  // This would integrate with your toast system
  console.error('Error Toast:', error.message);
}

// Retry logic for network errors
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (!isNetworkError(error) || i === maxRetries - 1) {
        throw lastError;
      }

      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
    }
  }

  throw lastError!;
} 