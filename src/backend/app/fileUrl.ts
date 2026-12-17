// ADR-0026 §6: a stored image by its address (GET /api/files/<hash>.webp); null without one.
export const fileUrl = (hash: string | null): string | null =>
  hash === null ? null : `/api/files/${hash}.webp`;
