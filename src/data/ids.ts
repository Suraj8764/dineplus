const ID_PATTERN = /^(?:[0-9a-fA-F]{24}|[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;

/** True for a MongoDB ObjectId hex string or a Postgres UUID; the active provider decides which ones exist. */
export function isValidId(value: unknown): value is string {
  return typeof value === "string" && ID_PATTERN.test(value);
}

/** Returns the id when well-formed, otherwise undefined (useful for optional foreign keys such as audit actors). */
export function validIdOrUndefined(value: unknown): string | undefined {
  return isValidId(value) ? value : undefined;
}
