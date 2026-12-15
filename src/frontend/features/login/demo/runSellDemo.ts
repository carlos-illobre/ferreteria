import { sellDemoSteps } from "./sellDemoSteps";

type DemoStep = (typeof sellDemoSteps.first)[number];

const sleep = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    const stop = (): void => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener("abort", stop, { once: true });
  });

const runRound = async (frame: HTMLIFrameElement, steps: DemoStep[], signal: AbortSignal): Promise<void> => {
  for (const step of steps) {
    await sleep(step.wait, signal);
    const doc = frame.contentDocument;
    if (signal.aborted || !doc) return;
    step.act(doc);
  }
};

// Plays the sample sale in the frame, round after round, until the signal aborts it.
export const runSellDemo = async (frame: HTMLIFrameElement, signal: AbortSignal): Promise<void> => {
  await runRound(frame, sellDemoSteps.first, signal);
  for (let round = 0; !signal.aborted; round = (round + 1) % sellDemoSteps.next.length) {
    await sleep(sellDemoSteps.pause, signal);
    await runRound(frame, sellDemoSteps.next[round] ?? [], signal);
  }
};
