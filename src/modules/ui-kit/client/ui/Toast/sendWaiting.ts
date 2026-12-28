// RNF-08 ADR-0027 §3: every operation still waiting for its «Deshacer» goes now; it settles once all answered, those
// already on their way too (a failure is already in its notice with «Reintentar», RF-GE-05).
import { sendingNow, waitingSends } from "./waitingSends";

export const sendWaiting = async (): Promise<void> => {
  const onTheirWay = [...sendingNow].map(({ settled }) => settled);
  await Promise.all([...onTheirWay, ...[...waitingSends].map(({ send }) => send())]);
};
