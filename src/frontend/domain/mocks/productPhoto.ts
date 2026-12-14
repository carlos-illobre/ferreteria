// The mockup has no real photos: each product is a small drawing (docs/ux/maqueta/fb.js «Fotos»),
// served as an image the way the backend will serve a photo.
const BACKGROUND =
  '<rect width="48" height="48" fill="#EFEBE5"/><ellipse cx="24" cy="41" rx="15" ry="3" fill="#000" opacity=".12"/>';

export const productPhoto = (drawing: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${BACKGROUND}${drawing}</svg>`,
  )}`;
