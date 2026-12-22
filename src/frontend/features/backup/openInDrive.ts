// ADR-0048 §3.4 §11.6: a folder or a copy opens in Google Drive, in another tab.
export const openInDrive = (url: string): void => void window.open(url, "_blank", "noopener");
