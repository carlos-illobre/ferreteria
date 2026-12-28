// ADR-0058 §3: whether a new key is awaited, when the shortcuts are off. Apart from captureKey, so a page that only uses the
// shortcuts does not load what checks a new key.
let waiting: AbortController | null = null;

export const isCapturing = (): boolean => waiting !== null;

// One at a time: the one before ends.
export const startWait = (): { signal: AbortSignal; end: () => void } => {
  waiting?.abort();
  const own = new AbortController();
  waiting = own;
  const end = (): void => {
    own.abort();
    if (waiting === own) waiting = null;
  };
  return { signal: own.signal, end };
};
