// RF-EM-02: the reports sent in this visit, newest first, as the backend answered them: the frame's dialog
// adds, Sugerencias shows them at once if it is open.
import { signal } from "@preact/signals";
import type { Report } from "@shared/feedback/types";

export const sentReports = signal<Report[]>([]);
