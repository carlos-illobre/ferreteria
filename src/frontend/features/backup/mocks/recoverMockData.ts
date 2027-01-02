// The invented data of «Recuperar una copia» (RF-CF-33) for the mock backend.
import type { RecoverCopy, RecoverPlan } from "@shared/backup/types";

const MB = 1_000_000;
const copy = (id: string, when: string, rest: Partial<RecoverCopy> = {}): RecoverCopy => ({
  ...{ id, when, kind: "diaria", isIncremental: false, sizeBytes: 12.8 * MB, drives: [1, 2] },
  ...rest,
});

export const recoverMockCopies: RecoverCopy[] = [
  copy("c1", "Ayer, 17:15", { drives: [1] }),
  copy("c2", "Ayer, 15:00", { kind: "frecuente", drives: [1] }),
  copy("c3", "Ayer, 11:00", { kind: "frecuente" }),
  copy("c4", "Martes, 17:15"),
  copy("c5", "30/11, 17:15", { kind: "mensual", sizeBytes: 11.9 * MB }),
  copy("c6", "31/10, 17:15", { kind: "mensual", sizeBytes: 11.1 * MB }),
  copy("c7", "30/09, 17:15", { kind: "mensual", sizeBytes: 10.4 * MB }),
  copy("c8", "31/12, 17:15", { kind: "anual", sizeBytes: 8.2 * MB }),
];

// The databases of before, kept on the server.
export const recoverMockBefores: RecoverCopy[] = [
  copy("b1", "04/12, 08:40", { kind: null, sizeBytes: 52 * MB, drives: [] }),
  copy("b2", "18/10, 09:05", { kind: null, sizeBytes: 47 * MB, drives: [] }),
];

export const recoverMockPlan: RecoverPlan = {
  id: "c4",
  when: "Martes, 17:15",
  kind: "diaria",
  lost: ["14 ventas por $ 186.400", "2 recepciones", "1 cliente nuevo"],
  notes: ["Usuario de prueba C deja de tener el rol «Mostrador»."],
  missingFiles: 2,
  hasChanged: false,
};
