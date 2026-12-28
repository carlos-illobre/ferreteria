// What comes and goes on the page, or changes its class. Returns how to stop watching.
export const watchPage = (handle: MutationCallback, attributeFilter?: string[]): (() => void) => {
  const observer = new MutationObserver(handle);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    ...(attributeFilter && { attributeFilter }),
  });
  return () => observer.disconnect();
};
