import { sentReports, type SentReport } from "./sentReports";

let nextId = 1;

// Publishes a report just sent, so a screen that is open (Sugerencias) shows it at once.
export const addSentReport = (report: Omit<SentReport, "id" | "at">): SentReport => {
  const sent = { ...report, id: `sent-${nextId++}`, at: new Date() };
  sentReports.value = [sent, ...sentReports.value];
  return sent;
};
