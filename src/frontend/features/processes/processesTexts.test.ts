// What Procesos says (CU-22 RF-PN-01 RF-PN-03 RF-PN-07 RF-PN-11 RF-PN-13 RF-PN-20): who changed a diagram and when,
// the version going back to, why a file is not brought in and what bringing it changed, «Agregar» and the canvas's
// words.
import { describe, expect, it } from "vitest";
import { readBpmn } from "@modules/bpmn/shared/readBpmn";
import { processLimits } from "@shared/processes/processLimits";
import { addChoices } from "./addChoices";
import { canvasWords } from "./canvasWords";
import { changedText } from "./changedText";
import { editorStops } from "./components/editorStops";
import { fileNoticeText } from "./fileNoticeText";
import { fileRefusalText, serverRefusalText } from "./fileRefusalText";
import { mockDiagrams } from "./mocks/processesMockData";
import { versionWhenText } from "./versionWhenText";

describe("dates and people", () => {
  it("RF-PN-01: who changed it last and when", () => {
    expect(changedText({ updatedBy: "Usuario de prueba B", updatedWhen: "Ayer, 17:25" })).toBe(
      "Cambiado por Usuario de prueba B, ayer 17:25",
    );
    expect(changedText({ updatedBy: "Usuario de prueba C", updatedWhen: "09/12, 18:05" })).toBe(
      "Cambiado por Usuario de prueba C el 09/12, 18:05",
    );
    expect(changedText({ updatedBy: "Usuario de prueba B", updatedWhen: "Hoy" })).toBe(
      "Cambiado por Usuario de prueba B, hoy",
    );
  });

  it("RF-PN-07: the version going back to", () => {
    expect(versionWhenText("12/03, 10:15")).toBe("del 12/03, 10:15");
    expect(versionWhenText("Ayer, 17:25")).toBe("de ayer, 17:25");
  });
});

describe("files", () => {
  it("RF-PN-11: why a file is not brought in, each refusal in plain words", () => {
    const say = (code: Parameters<typeof fileRefusalText>[0]["code"], more = {}): string =>
      fileRefusalText({ code, message: code, ...more });
    expect(say("not_bpmn")).toBe("Ese archivo no es un diagrama BPMN.");
    expect(say("doctype_not_allowed")).toBe("Ese archivo no es un diagrama BPMN.");
    expect(say("unsupported_elements", { elements: [{ element: "subProcess", count: 2 }] })).toMatch(
      /^El archivo tiene elementos que este editor no dibuja: .+\. Sacalos en el otro programa y volvé a traerlo\.$/,
    );
    expect(say("unsupported_elements")).toContain("no dibuja");
    expect(say("too_many_participants")).toBe("El archivo tiene más de un participante.");
    expect(say("nested_lanes")).toBe("El archivo tiene carriles dentro de carriles.");
    expect(say("no_diagram_drawing")).toContain("no trae el dibujo");
    expect(say("broken_diagram")).toBe("El archivo tiene errores y no se puede abrir.");
    expect(say("too_many_elements", { limit: 300 })).toBe(
      "El diagrama es demasiado grande: tiene más de 300 elementos.",
    );
    expect(say("too_many_elements")).toContain("más de 0");
    expect(say("diagram_too_large", { limit: 512 * 1024 })).toBe(
      "El diagrama es demasiado grande: pesa más de 512 KB.",
    );
    expect(say("diagram_too_large")).toContain("0 KB");
    // S6 SRV-1: a participant past the lanes allowed.
    expect(say("too_many_lanes", { limit: 50 })).toBe(
      "El diagrama tiene más de 50 carriles, el máximo. Sacá algunos para guardarlo.",
    );
    expect(say("too_many_lanes")).toContain("más de 0");
    expect(serverRefusalText("too_many_lanes", "")).toContain("Sacá algunos para guardarlo.");
  });

  it("RF-PN-11: what bringing it changed", () => {
    expect(fileNoticeText({ code: "tasks_converted", count: 1 })).toBe(
      "Se trajo 1 tarea de otro tipo como tarea común.",
    );
    expect(fileNoticeText({ code: "tasks_converted", count: 3 })).toBe(
      "Se trajeron 3 tareas de otro tipo como tareas comunes.",
    );
    expect(fileNoticeText({ code: "foreign_data_removed" })).toBe(
      "Se quitaron datos de otro programa que acá no se usan.",
    );
  });
});

describe("the editor", () => {
  it("RF-PN-03: «Agregar» offers each element with its name, and the lane last", () => {
    expect(addChoices.map(({ name }) => name)).toEqual([
      "Tarea",
      "Compuerta exclusiva",
      "Compuerta paralela",
      "Evento de inicio",
      "Evento de fin",
      "Anotación de texto",
      "Agregar carril",
    ]);
    for (const { kind, name } of addChoices.slice(0, -1)) expect(canvasWords.kinds[kind]).toBe(name);
  });

  it("RF-PN-20: the canvas speaks Spanish, with the names of RF-PN-03", () => {
    expect(canvasWords.kinds.task).toBe("Tarea");
    expect(canvasWords.named).toContain("{name}");
    expect(canvasWords.changes.undone).toBe("Se deshizo el último cambio");
  });

  it("RF-GE-14: a button that can do nothing says why", () => {
    expect(Object.values(editorStops)).toEqual([
      "No hay nada para deshacer.",
      "No hay nada para rehacer.",
      "No hay cambios para guardar.",
    ]);
  });

  it("CU-22: the invented diagrams open without warnings", () => {
    for (const { xml, versions } of mockDiagrams())
      for (const one of [xml, ...versions.map((version) => version.xml)]) {
        const read = readBpmn(one, processLimits(10));
        expect("code" in read ? read.code : read.notices).toEqual([]);
      }
  });
});
