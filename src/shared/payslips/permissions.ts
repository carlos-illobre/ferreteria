// Permissions of Recibos de sueldo (CU-26, RF-RS-45, RF-RS-46, RF-US-15, permisos.md). No role gets them by itself.
import type { PermissionDeclaration } from "@modules/access/shared/types";

const group = "Recibos de sueldo";

export const permissions: PermissionDeclaration[] = [
  {
    ...{ id: "payroll.review", group, name: "Revisar sueldos", needs: [] },
    explanation:
      "Ver los recibos, los comercios y los empleados, completar lo que falta, cargar la escala, corregir y aprobar.",
  },
  {
    ...{ id: "payroll.manage", group, name: "Recibos de sueldo", needs: ["payroll.review"] },
    explanation: "Cargar comercios y empleados, preparar los recibos y marcarlos firmados.",
  },
  {
    ...{ id: "payroll.issue", group, name: "Emitir recibos de sueldo", needs: ["payroll.manage"] },
    ...{ confirm: true, explanation: "Emitir, mandar y anular recibos, y cambiar el correo de un empleado." },
  },
];
