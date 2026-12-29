// RF-RS-49: the addresses of the pictures of a sheet, held while its screen is open. Drawing them takes a while: the ones that arrive once it
// was left are not kept.
export interface PageHold {
  keep: (pictures: readonly Blob[]) => string[];
  release: () => void;
}

export const createPageHold = (): PageHold => {
  let pages: string[] = [];
  let isLeft = false;
  const drop = (): void => {
    for (const page of pages) URL.revokeObjectURL(page);
    pages = [];
  };
  return {
    keep: (pictures) => {
      drop();
      if (isLeft) return pages;
      pages = pictures.map((picture) => URL.createObjectURL(picture));
      return pages;
    },
    release: () => {
      isLeft = true;
      drop();
    },
  };
};
