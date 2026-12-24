// ADR-0027 §3: the operations of sendWithUndo still waiting for their 5 s, each by what sends it at once. The
// frame sends them all when the page is hidden (it may be closing).
export const waitingSends = new Set<() => void>();
