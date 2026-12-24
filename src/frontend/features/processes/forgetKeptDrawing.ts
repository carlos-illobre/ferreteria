// RNF-29: where the unsaved drawing of Procesos is kept in this tab (keptDrawing), and forgetting it: «Salir», an
// account taken away or another one signing in, or the permission to change diagrams lost. Apart, so the session
// forgets it without loading the editor's reader.
import { personValue } from "@domain/KeptForPerson/personValue";

export const keptDrawingKey = "ferrebress-diagram";

export const forgetKeptDrawing = (): void => personValue.write(keptDrawingKey, null);
