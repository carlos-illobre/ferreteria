// ADR-0030 §2: a photo as an event of the server carries it (WebP, base64), back as an image.
export const webpFromBase64 = (text: string): Blob => {
  const bytes = Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: "image/webp" });
};
