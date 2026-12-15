// A report of an error or an improvement (CU-17, RF-EM-01..03).
export type ReportKind = "error" | "idea";
// Pending, done or discarded.
export type ReportState = "open" | "done" | "gone";

export interface Report {
  id: string;
  kind: ReportKind;
  state: ReportState;
  message: string;
  // The screen it was sent from (its title) and its app path, when it has one.
  from: string;
  fromPath: string | null;
  who: string;
  when: string;
  // The names of its captures: the screen's, then the ones the user added.
  shots: string[];
}
