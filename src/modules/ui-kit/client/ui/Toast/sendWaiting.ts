// RNF-08 ADR-0027 §3: every operation still waiting for its «Deshacer» goes now; it settles once all answered (a
// failure is already in its notice with «Reintentar», RF-GE-05).
import { waitingSends } from "./waitingSends";

export const sendWaiting = async (): Promise<void> => {
  await Promise.all([...waitingSends].map(({ send }) => send()));
};
