// RF-GE-14: what a box says when what is in it cannot be used: always what to do.
export const wrongTexts = {
  cuil: "Ese CUIL no existe: revisá los números.",
  cuit: "Ese CUIT no existe: revisá los números.",
  day: "Esa fecha no se entiende: escribila 12/12/2026.",
  month: "Ese mes no se entiende: escribilo 12/2026.",
  email: "Ese correo no se entiende: escribilo como nombre@gmail.com.",
  money: "Ese importe no se entiende: escribilo 1.765,50.",
  percent: "Escribí un porcentaje de 0 a 100, por ejemplo 1,6.",
  count: "Escribí un número entero, por ejemplo 12.",
  hours: "Escribí las horas así: 24 o 24,5.",
  text: "Tiene un signo que acá no se puede usar: sacalo.",
} as const;
