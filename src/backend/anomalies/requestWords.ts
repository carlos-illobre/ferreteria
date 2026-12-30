// CU-03, RF-AN-05, RF-AU-11: what a request or a task does, in plain words, from its declared route or its name
// («POST /api/sell/charge» → «cobrar una venta»): where an unexpected error failed («Al cobrar una venta») and what a
// suspicious request asked for. requestWords.test.ts walks every route: a new action or feature needs its line here.
import { requestActions } from "./requestActions";

// What reading anything of a feature is; signing in is all one, also its actions.
const screens: Record<string, string> = {
  admin: "abrir Administración",
  anomalies: "abrir Anomalías",
  audit: "abrir Actividad",
  backup: "abrir las copias de seguridad",
  catalog: "traer los productos",
  count: "abrir Inventario",
  customers: "abrir Clientes",
  events: "recibir los avisos en el momento",
  expenses: "abrir Costos fijos",
  feedback: "abrir Sugerencias",
  files: "abrir una foto o un archivo",
  invoices: "abrir Facturas",
  lists: "abrir Planillas",
  mail: "ver el Gmail del negocio",
  login: "entrar o confirmar quién es",
  offline: "preparar la compu para seguir sin internet",
  orders: "abrir Pedidos",
  payslips: "abrir Recibos de sueldo",
  "price-history": "abrir el Historial de precios",
  privacy: "abrir Privacidad",
  processes: "abrir Procesos",
  product: "abrir la ficha de un producto",
  reading: "ver una foto de ejemplo",
  receive: "abrir Recepción",
  reports: "abrir Reportes",
  roles: "abrir Roles",
  sales: "abrir Ventas del día",
  secrets: "abrir Claves de servicios",
  sell: "abrir Vender",
  settings: "abrir Configuración",
};

// What the server does by itself, by the name it has before its «:» (recordFailure).
const works: Record<string, string> = {
  "tarea del día": "hacer las tareas del día",
  "tarea al arrancar": "arrancar la aplicación",
  "lectura de documentos": "leer una foto",
  "copias de seguridad": "hacer una copia de seguridad",
  "canal de eventos": "avisar a las pantallas abiertas",
};

const routeWords = (where: string): string | undefined => {
  const [method, path = ""] = where.split(" /api/");
  const feature = String(path.split("/")[0]);
  return method === "GET" || feature === "login" ? screens[feature] : requestActions[path];
};

const workWords = (where: string): string | undefined => works[where.replace(/:.*$/, "")];

export const requestWords = (where: string): string =>
  routeWords(where) ?? workWords(where) ?? "hacer un pedido a la aplicación";
