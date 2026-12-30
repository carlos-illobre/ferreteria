// RF-AN-05: what the server does by itself, in plain words, from the name of its failure (requestWords).
// By the name it has before its «:» (recordFailure).
const works: Record<string, string> = {
  "tarea del día": "hacer las tareas del día",
  "tarea al arrancar": "arrancar la aplicación",
  "lectura de documentos": "leer una foto",
  "copias de seguridad": "hacer una copia de seguridad",
  "canal de eventos": "avisar a las pantallas abiertas",
};

export const workWords = (where: string): string | undefined => works[where.replace(/:.*$/, "")];
