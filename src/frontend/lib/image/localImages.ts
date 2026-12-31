// The images made on the device, by the address the page shows them with (blob:). An address is only to show the image:
// the site's Content-Security-Policy lets no request read it back (ADR-0043 §3), so whoever uploads it takes it from here.
const images = new Map<string, Blob>();

export const localImages = {
  add: (image: Blob): string => {
    const url = URL.createObjectURL(image);
    images.set(url, image);
    return url;
  },
  // Once nobody shows it nor uploads it.
  forget: (url: string): void => {
    if (images.delete(url)) URL.revokeObjectURL(url);
  },
  get: (url: string): Blob | undefined => images.get(url),
};
