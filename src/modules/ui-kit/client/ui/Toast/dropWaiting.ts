// RF-US-10 RNF-29: the operations still waiting for their «Deshacer» go unsent: they were someone else's (another
// account came in, or the account was taken away), never sent in the next one's name.
import { waitingSends } from "./waitingSends";

export const dropWaiting = (): void => [...waitingSends].forEach(({ drop }) => drop());
