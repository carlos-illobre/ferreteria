// ADR-0034 §9: the invented AI writes a photo's answer piece by piece as its test asks for them (a key with «paso» in it, server.mjs): what is
// seen halfway lasts until the next one, however slow the machine.
import { expect } from "@playwright/test";
import { e2eAiPacePort } from "./e2eSession";

// Once the AI is looking at the photo: «Mirando…».
export const letAiWrite = async (pieces = 1): Promise<void> => {
  for (let piece = 0; piece < pieces; piece += 1)
    expect((await fetch(`http://127.0.0.1:${e2eAiPacePort}`, { method: "POST" })).ok).toBe(true);
};
