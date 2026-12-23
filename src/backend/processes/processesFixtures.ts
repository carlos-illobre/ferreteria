// Tests only (ADR-0046): Procesos on testApp: a diagram created by the test's user, a file saved over a diagram or
// as a copy of one, and a drawing of its own for each number of tasks, as the editor writes it.
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { longProcess } from "@modules/bpmn/shared/modelFixtures";
import { writeBpmn } from "@modules/bpmn/shared/writeBpmn";
import type { DiagramRefAnswer } from "@shared/processes/types";

export const bpmnType = "application/vnd.bpmn+xml";

export const drawing = (tasks: number): string => writeBpmn(longProcess(tasks), "Ferrebress");

export const createDiagramNamed = async (app: TestApp, name: string): Promise<DiagramRefAnswer> => {
  const response = await app.request("/api/processes/create", postJson({ name, description: "" }));
  return (await response.json()) as DiagramRefAnswer;
};

// The address names the diagram and its version, or copyOf; headers add or override.
export const saveXml = (
  app: TestApp,
  query: Record<string, string | number>,
  { body, headers = {} }: { body: string | Uint8Array; headers?: Record<string, string> },
): Promise<Response> => {
  const search = new URLSearchParams(
    Object.entries(query).map(([key, value]): [string, string] => [key, String(value)]),
  );
  return app.request(`/api/processes/save?${search}`, {
    method: "POST",
    body,
    headers: { "Content-Type": bpmnType, ...headers },
  });
};
