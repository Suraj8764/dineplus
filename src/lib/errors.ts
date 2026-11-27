export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export class RateLimitError extends HttpError {
  readonly retryAfterSec: number;
  constructor(retryAfterSec: number) {
    super(429, "Too many requests. Please try again shortly.");
    this.name = "RateLimitError";
    this.retryAfterSec = retryAfterSec;
  }
}
