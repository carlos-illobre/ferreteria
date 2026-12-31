// Permissions of Recibos de sueldo (CU-26, RF-RS-45, RF-RS-46, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

// provenGiving: who sees the salaries is a decision of who proves who they are (RF-US-29, RF-RS-45).
const common = { group: "Recibos de sueldo", provenGiving: true } as const;

export const permissions: PermissionDeclaration[] = [
  {
    ...{ id: "payroll.review", ...common, name: "Revisar sueldos", needs: [] },
    explanation:
      "Ver los recibos, los comercios y los empleados, completar lo que falta, cargar la escala, corregir y aprobar.",
  },
  {
    ...{ id: "payroll.manage", ...common, name: "Recibos de sueldo", needs: ["payroll.review"] },
    explanation: "Cargar comercios y empleados, preparar los recibos y marcarlos firmados.",
  },
  {
    ...{ id: "payroll.issue", ...common, name: "Emitir recibos de sueldo", needs: ["payroll.manage"] },
    confirm: true,
    explanation: "Emitir, mandar y anular recibos, cambiar el correo de un empleado y vincular su celular.",
  },
];
