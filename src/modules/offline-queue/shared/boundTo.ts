// What the seal is bound to besides its key (AES-GCM's additional data): the place of the entry.
export const boundTo = ({ keyId, position }: { keyId: string; position: number }): Uint8Array<ArrayBuffer> =>
  new TextEncoder().encode(`${keyId}|${position}`);
