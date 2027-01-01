// RF-GE-09, ADR-0034 §9: a photo sent and seen while it is read. If the first try is still running (its connection was cut and
// the person pressed «Reintentar»), it waits for its answer instead of failing: the photo is paid only once. Nobody reading it any
// more (the server died meanwhile), it fails at once. Apart from the
// first load (readPhoto.ts imports it with the first photo).
import type { Send } from "@lib/http/send";
import { sendLive } from "@lib/http/sendLive";
import { guardCodes } from "@modules/request-guard/shared/protocol";
import { liveReadingWaits } from "@shared/reading/liveReadingWaits";
import type { ReadingStage } from "@shared/reading/types";

// Until past the longest reading the server lets be (ADR-0034 §5, 90 s), few times: each one sends the photo again.
const waitsMs = [5000, 10_000, 25_000, 55_000];

const { silenceMs } = liveReadingWaits;

const isStillRunning = async (answer: Response): Promise<boolean> => {
  if (answer.status !== 409) return false;
  const { code } = (await answer.clone().json()) as { code: string };
  return code === guardCodes.idempotencyInProgress;
};

export const liveReading =
  (onStage: (stage: ReadingStage<unknown>) => void): Send =>
  async (path, init) => {
    const onTold = (told: unknown): void => onStage(told as ReadingStage<unknown>);
    const onSent = (sent: number, total: number): void => onStage({ stage: "sending", sent, total });
    let answer = await sendLive({ onSent, onTold, silenceMs })(path, init);
    for (const ms of waitsMs) {
      if (!(await isStillRunning(answer))) return answer;
      onStage({ stage: "looking" });
      await new Promise((resolve) => setTimeout(resolve, ms));
      answer = await sendLive({ onSent: () => undefined, onTold, silenceMs })(path, init);
    }
    return answer;
  };
