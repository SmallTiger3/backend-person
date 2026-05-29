export type HttpError = Error & { status: number };

/**
 * 创建带 HTTP 状态码的错误,交由 error-handler 中间件统一处理。
 * status >= 400 且 < 500 时,message 会回传给客户端。
 */
export function createHttpError(status: number, message: string): HttpError {
  const error = new Error(message) as HttpError;
  error.status = status;
  return error;
}
