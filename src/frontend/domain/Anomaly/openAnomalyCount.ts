// CU-03 RF-AN-01: how many anomalies are open: the menu's badge on Anomalías. app/menuCounts.ts asks the server;
// the Anomalías screen and Recepción keep it current.
import { signal } from "@preact/signals";

export const openAnomalyCount = signal(0);
