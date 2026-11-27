export class DuplicateKeyError extends Error {
  constructor(message = "A record with these unique values already exists") {
    super(message);
    this.name = "DuplicateKeyError";
  }
}

export function isDuplicateKeyError(err: unknown): boolean {
  return err instanceof DuplicateKeyError;
}

export class InvalidIdError extends Error {
  constructor(message = "Invalid identifier") {
    super(message);
    this.name = "InvalidIdError";
  }
}
