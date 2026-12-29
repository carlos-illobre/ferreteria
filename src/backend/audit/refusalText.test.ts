// RF-AU-10 RF-AU-19 (S4 UI-2): an action that was not done always reads «No se hizo», whatever its code, and says
// why in words. Every refusal code the server can answer has its words: the test reads them out of the server's own
// files, so a new code fails here until it gets them. Only those the activity never records (ADR-0050 §5: the ones the
// screens never cause, which go to Anomalías; a confirmation still to give; no session) are left out.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { globSync } from "node:fs";
import { guardCodes } from "@modules/request-guard/shared/protocol";
import { suspiciousCodes } from "@backend/app/suspiciousCodes";
import { refusalText } from "./refusalText";

const root = new URL("../../", import.meta.url).pathname;

const patterns = [
  /Error\(\s*\d{3},\s*"([a-z_]+)"/g,
  /Error\(\s*\d{3},\s*\{\s*code:\s*"([a-z_]+)"/g,
  /rejected:\s*"([a-z_]+)"/g,
];
// The maps of codes a file names («const codes = { otherAccount: "other_account" }»).
const mapEntry = /\b\w+:\s*"([a-z]+_[a-z_]+)"/g;
// The BPMN module's refusals, by their keys (the processes' routes answer them as their code).
const bpmnKey = /^\s+([a-z]+_[a-z_]+):\s*"/gm;

const isMapFile = (file: string): boolean => /([Rr]efusal|[Cc]odes|driveConnect|mailConnect)/.test(file);

const matches = (source: string, pattern: RegExp): string[] =>
  [...source.matchAll(pattern)].map(([, code]) => code ?? "");

const codesIn = (file: string): string[] => {
  const source = readFileSync(`${root}${file}`, "utf8");
  if (file.endsWith("bpmnRefusal.ts")) return matches(source, bpmnKey);
  return [...patterns, ...(isMapFile(file) ? [mapEntry] : [])].flatMap((pattern) => matches(source, pattern));
};

const serverCodes = (): string[] => {
  const files = globSync(
    ["backend/**/*.ts", "modules/*/server/**/*.ts", "modules/bpmn/shared/bpmnRefusal.ts"],
    {
      cwd: root,
    },
  ).filter((file) => !/\.test\.ts$|[Ff]ixtures\.ts$/.test(file));
  return [...new Set(files.flatMap(codesIn))].sort();
};

// Never in the activity: a session that is not there, a confirmation still to give, and the refusals of
// suspiciousCodes (Anomalías, «Pedido que la pantalla no ofrece»).
const unrecorded = new Set<string>([
  ...suspiciousCodes,
  "confirm_needed",
  // A return from Google with no connection started (app/audit.ts skips it: nothing was asked).
  "drive_not_started",
  "mail_not_started",
  "session_expired",
  "account_removed",
  "signed_out",
]);

describe("refusalText", () => {
  it("S4 UI-2 RF-AU-10: every refusal the server can answer says why in words", () => {
    const codes = serverCodes().filter((code) => !unrecorded.has(code));
    expect(codes.length).toBeGreaterThan(80);
    expect(codes.filter((code) => refusalText("rejected", code) === null)).toEqual([]);
  });

  it("S5 SRV-1 SRV-11: what a person typed wrong and a file too big, which accuse nobody, say why too", () => {
    for (const code of [guardCodes.invalidValue, guardCodes.bodyTooLarge])
      expect(refusalText("rejected", code)).not.toBeNull();
  });

  it("S4 UI-2: a code with no words has no reason (the screen still says «No se hizo»); what was done has none", () => {
    expect(refusalText("rejected", "made_up_code")).toBeNull();
    expect(refusalText("rejected", null)).toBeNull();
    expect(refusalText("rejected", "own_email")).toBe("Era su propio acceso: nadie se lo saca a sí mismo.");
    expect(refusalText("done", "own_email")).toBeNull();
  });
});
