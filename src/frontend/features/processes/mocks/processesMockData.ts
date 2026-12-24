// CU-22: the invented diagrams of Procesos (ADR-0046), processes of a hardware store drawn as the editor draws them.
// Each one shows a state of P-24 when it is used (mocks/api.ts): «Venta en el mostrador» was saved by someone else,
// «Pedido a un proveedor» is saved and «Devolución de un producto» deleted by someone else while open, «Cierre de
// caja» fails the first save and has no earlier versions, and «Inventario de fin de año» finds the room full.
import type { BpmnModel } from "@modules/bpmn/shared/types";
import { writeBpmn } from "@modules/bpmn/shared/writeBpmn";
import type { DiagramRow, VersionRow } from "@shared/processes/types";
import { earlierModel, mockModel, node } from "./mockModel";

const sale = mockModel({
  participant: {
    id: "Participant_local",
    name: "Ferretería",
    bounds: { x: 40, y: 40, width: 1160, height: 520 },
    lanes: [
      { id: "Lane_counter", name: "Mostrador", height: 220 },
      { id: "Lane_cash", name: "Caja", height: 150 },
      { id: "Lane_depot", name: "Depósito", height: 150 },
    ],
  },
  nodes: [
    node("Start_customer", "start", ["Llega un cliente", 120, 150]),
    node("Task_find", "task", ["Buscar el producto", 230, 150]),
    node("Gateway_stock", "exclusive", ["¿Hay stock?", 370, 150]),
    node("Task_sale", "task", ["Armar la venta", 490, 110]),
    node("End_nostock", "end", ["Sin stock", 490, 205]),
    node("Task_charge", "task", ["Cobrar", 640, 335]),
    node("Split_deliver", "parallel", ["", 780, 335]),
    node("Task_invoice", "task", ["Dar la factura", 910, 335]),
    node("Task_pack", "task", ["Preparar el pedido", 910, 485]),
    node("Join_deliver", "parallel", ["", 1040, 335]),
    node("End_sold", "end", ["Vendido", 1130, 335]),
  ],
  flows: [
    ["Start_customer", "Task_find"],
    ["Task_find", "Gateway_stock"],
    ["Gateway_stock", "Task_sale", "Sí"],
    ["Gateway_stock", "End_nostock", "No"],
    ["Task_sale", "Task_charge"],
    ["Task_charge", "Split_deliver"],
    ["Split_deliver", "Task_invoice"],
    ["Split_deliver", "Task_pack"],
    ["Task_invoice", "Join_deliver"],
    ["Task_pack", "Join_deliver"],
    ["Join_deliver", "End_sold"],
  ],
  note: {
    id: "Note_similar",
    text: "Si no hay, se ofrece uno parecido",
    centre: [290, 230],
    width: 160,
    on: "Gateway_stock",
  },
});

const receive = mockModel({
  participant: {
    id: "Participant_local",
    name: "Ferretería",
    bounds: { x: 40, y: 40, width: 1080, height: 380 },
    lanes: [
      { id: "Lane_depot", name: "Depósito", height: 220 },
      { id: "Lane_office", name: "Administración", height: 160 },
    ],
  },
  nodes: [
    node("Start_truck", "start", ["Llega el camión", 120, 150]),
    node("Task_note", "task", ["Revisar el remito", 240, 150]),
    node("Split_check", "parallel", ["", 380, 150]),
    node("Task_count", "task", ["Contar la mercadería", 510, 150]),
    node("Task_bill", "task", ["Cargar la factura", 510, 340]),
    node("Join_check", "parallel", ["", 640, 150]),
    node("Gateway_ok", "exclusive", ["¿Está todo bien?", 750, 150]),
    node("Task_store", "task", ["Guardar en el depósito", 880, 110]),
    node("Task_claim", "task", ["Avisar al proveedor", 880, 340]),
    node("End_stored", "end", ["Mercadería guardada", 1030, 110]),
    node("End_claimed", "end", ["Reclamo hecho", 1030, 340]),
  ],
  flows: [
    ["Start_truck", "Task_note"],
    ["Task_note", "Split_check"],
    ["Split_check", "Task_count"],
    ["Split_check", "Task_bill"],
    ["Task_count", "Join_check"],
    ["Task_bill", "Join_check"],
    ["Join_check", "Gateway_ok"],
    ["Gateway_ok", "Task_store", "Sí"],
    ["Gateway_ok", "Task_claim", "No"],
    ["Task_store", "End_stored"],
    ["Task_claim", "End_claimed"],
  ],
});

const order = mockModel({
  nodes: [
    node("Start_missing", "start", ["Falta mercadería", 80, 170]),
    node("Task_build", "task", ["Armar el pedido", 200, 170]),
    node("Task_send", "task", ["Mandar el pedido", 350, 170]),
    node("Task_get", "task", ["Recibir la mercadería", 500, 170]),
    node("Gateway_all", "exclusive", ["¿Llegó todo?", 640, 170]),
    node("End_done", "end", ["Pedido completo", 770, 170]),
    node("Task_claim", "task", ["Reclamar lo que falta", 640, 320]),
  ],
  flows: [
    ["Start_missing", "Task_build"],
    ["Task_build", "Task_send"],
    ["Task_send", "Task_get"],
    ["Task_get", "Gateway_all"],
    ["Gateway_all", "End_done", "Sí"],
    ["Gateway_all", "Task_claim", "No"],
    ["Task_claim", "Task_get"],
  ],
  note: {
    id: "Note_suggested",
    text: "Los sugeridos salen del stock mínimo",
    centre: [260, 50],
    width: 180,
    on: "Task_build",
  },
});

const giveBack = mockModel({
  nodes: [
    node("Start_back", "start", ["Trae el producto", 80, 150]),
    node("Task_check", "task", ["Revisar el producto", 200, 150]),
    node("Gateway_sound", "exclusive", ["¿Está sano?", 340, 150]),
    node("Task_money", "task", ["Devolver el dinero", 470, 90]),
    node("End_back", "end", ["Devuelto", 610, 90]),
    node("End_kept", "end", ["Sin devolución", 470, 230]),
  ],
  flows: [
    ["Start_back", "Task_check"],
    ["Task_check", "Gateway_sound"],
    ["Gateway_sound", "Task_money", "Sí"],
    ["Gateway_sound", "End_kept", "No"],
    ["Task_money", "End_back"],
  ],
});

const line = (names: [string, string, string, string]): BpmnModel =>
  mockModel({
    nodes: [
      node("Start_1", "start", [names[0], 80, 150]),
      node("Task_1", "task", [names[1], 200, 150]),
      node("Task_2", "task", [names[2], 350, 150]),
      node("End_1", "end", [names[3], 480, 150]),
    ],
    flows: [
      ["Start_1", "Task_1"],
      ["Task_1", "Task_2"],
      ["Task_2", "End_1"],
    ],
  });

const yearCount = line([
  "Último día hábil",
  "Contar cada estante",
  "Revisar las diferencias",
  "Inventario listo",
]);

export interface MockDiagram {
  row: DiagramRow;
  xml: string;
  versions: (VersionRow & { xml: string })[];
}

const xmlOf = (model: BpmnModel): string => writeBpmn(model, "Ferrebress");

const row = (
  id: string,
  name: string,
  more: Omit<DiagramRow, "id" | "name" | "xmlBytes" | "elements">,
): DiagramRow => ({
  id,
  name,
  xmlBytes: 0,
  elements: 0,
  ...more,
});

const versions = (model: BpmnModel, list: [number, string, string][]): MockDiagram["versions"] =>
  list.map(([version, savedBy, savedWhen], index) => ({
    version,
    xmlBytes: 0,
    savedBy,
    savedWhen,
    xml: xmlOf(earlierModel(model, index + 1)),
  }));

export const mockDiagrams = (): MockDiagram[] => [
  {
    row: row("sale", "Venta en el mostrador", {
      description: "Desde que llega el cliente hasta que se lleva lo que compró",
      version: 4,
      updatedBy: "Usuario de prueba",
      updatedWhen: "Hoy, 09:12",
    }),
    xml: xmlOf(sale),
    versions: versions(sale, [
      [3, "Usuario de prueba B", "Ayer, 17:25"],
      [2, "Usuario de prueba", "09/12, 16:40"],
      [1, "Usuario de prueba", "02/12, 10:15"],
    ]),
  },
  {
    row: row("receive", "Recepción de mercadería", {
      description: "Del remito al stock, con quién hace cada paso",
      version: 3,
      updatedBy: "Usuario de prueba B",
      updatedWhen: "Ayer, 17:25",
    }),
    xml: xmlOf(receive),
    versions: versions(receive, [
      [2, "Usuario de prueba B", "10/12, 11:02"],
      [1, "Usuario de prueba C", "28/11, 09:30"],
    ]),
  },
  {
    row: row("order", "Pedido a un proveedor", {
      description: "Armar, mandar y recibir un pedido, con el reclamo si falta algo",
      version: 2,
      updatedBy: "Usuario de prueba C",
      updatedWhen: "09/12, 18:05",
    }),
    xml: xmlOf(order),
    versions: versions(order, [[1, "Usuario de prueba C", "01/12, 08:50"]]),
  },
  {
    row: row("giveBack", "Devolución de un producto", {
      description: "Cuándo se devuelve el dinero de algo que se vendió",
      version: 2,
      updatedBy: "Usuario de prueba",
      updatedWhen: "05/12, 12:20",
    }),
    xml: xmlOf(giveBack),
    versions: versions(giveBack, [[1, "Usuario de prueba", "04/12, 19:10"]]),
  },
  {
    row: row("close", "Cierre de caja", {
      description: "",
      version: 1,
      updatedBy: "Usuario de prueba B",
      updatedWhen: "03/12, 20:05",
    }),
    xml: xmlOf(line(["Fin del día", "Contar el efectivo", "Anotar la diferencia", "Caja cerrada"])),
    versions: [],
  },
  {
    row: row("count", "Inventario de fin de año", {
      description: "El conteo de todo el local, estante por estante",
      version: 2,
      updatedBy: "Usuario de prueba C",
      updatedWhen: "28/11, 17:45",
    }),
    xml: xmlOf(yearCount),
    versions: versions(yearCount, [[1, "Usuario de prueba C", "27/11, 09:00"]]),
  },
];
