// RF-CF-29: how often the reading of photos fails, for whoever decides on using a model: every attempt counts, also the
// one the server repeats by itself. Shown in Claves de servicios, next to the model.

// How an attempt ended. read: the answer is what the document needs; saturated: the service said it had too much demand
// (429, 503); planLimit: it said the account's own limit was reached; timeout: no answer in 30 s; cut: its answer began and
// did not get to its end; unreadable: it answered something that is not the document (also blocked content); error: anything else.
export type ReadingOutcome = "read" | "saturated" | "planLimit" | "timeout" | "cut" | "unreadable" | "error";

export type ReadingFailure = Exclude<ReadingOutcome, "read">;

// Fewer attempts than these say little: ten more or less change the percentage a lot.
export const enoughAttempts = 100;

export interface AiPeriod {
  attempts: number;
  failed: number;
  // Only those that happened, the most frequent first.
  failures: { outcome: ReadingFailure; count: number }[];
  photos: number;
  // The photos no attempt could read, and those a person tried again.
  unread: number;
  retried: number;
  // The read ones a person saved, and how many of them they had to correct.
  saved: number;
  corrected: number;
}

// An hour of the day in Argentina, 0 to 23.
export interface AiHour {
  hour: number;
  attempts: number;
  failed: number;
}

export interface AiFigures {
  week: AiPeriod;
  month: AiPeriod;
  // The last 30 days, from the first hour with attempts to the last one.
  hours: AiHour[];
}
