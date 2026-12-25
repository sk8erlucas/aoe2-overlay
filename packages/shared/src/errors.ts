/**
 * Códigos de error de la API. Cada respuesta de error trae `{ error, code }`:
 * `error` es el mensaje en español (para quien lee la API a mano) y `code` es
 * fijo, para que la web y el overlay muestren el mensaje en su idioma.
 */
export const API_ERROR_CODES = [
  "INVALID_DATA",
  "LOGIN_REQUIRED",
  "MODERATORS_ONLY",
  "NOT_STRATEGY_OWNER",
  "NOT_COMMENT_OWNER",
  "STRATEGY_NOT_FOUND",
  "COMMENT_NOT_FOUND",
  "REPORT_NOT_FOUND",
  "RATE_LIMITED",
  "BAD_REQUEST",
  "INTERNAL",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const isApiErrorCode = (code: unknown): code is ApiErrorCode =>
  typeof code === "string" && (API_ERROR_CODES as readonly string[]).includes(code);

/**
 * Un problema de validación de un campo. `code` es el de zod (too_small,
 * invalid_type…) y los límites vienen cuando aplican.
 */
export interface ValidationIssue {
  path: string;
  message: string;
  code?: string;
  origin?: string;
  minimum?: number;
  maximum?: number;
  inclusive?: boolean;
}
