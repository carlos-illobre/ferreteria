// RF-SC-36 (CU-25): the sales nobody can read, as the list, the question before taking them out and «Salir» say it: of one, and of
// several.
export interface UnreadableTexts {
  // On the list.
  count: string;
  name: string;
  detail: string;
  damaged: string;
  ifKnown: string;
  needs: string;
  // Taking them out.
  take: string;
  leave: string;
  ask: string;
  gone: [string, string];
  when: string;
  audit: string;
  failed: string;
  done: string;
  // «Salir».
  title: string;
  lost: [string, string];
  ifKnownShort: string;
  besides: string;
}

const one: UnreadableTexts = {
  count: "1 no se puede leer",
  name: "1 venta que no se puede leer",
  detail: "No sabemos cuál es ni por cuánto",
  damaged: "Se dañó en esta compu y no se va a registrar.",
  ifKnown: "Si sabés qué venta era, cargala en papel en «Ventas del día».",
  needs: "Para sacarla de la lista hace falta el permiso «Resolver anomalías».",
  take: "Sacarla",
  leave: "Dejarla",
  ask: "¿Sacar la venta que no se puede leer?",
  gone: ["Se borra de esta compu y", "no se puede recuperar"],
  when: "Sacala si ya la cargaste en papel o si nadie sabe cuál era.",
  audit: "Queda en Actividad quién la sacó.",
  failed: "No se pudo sacar la venta",
  done: "Se sacó la venta",
  title: "Hay 1 venta que no se puede leer",
  lost: ["Se dañó en esta compu y", "no se va a registrar"],
  ifKnownShort: "Si sabés qué venta era, cargala en papel.",
  besides: "Además, 1 venta no se puede leer: no se va a registrar.",
};

const several = (count: number): UnreadableTexts => ({
  count: `${count} no se pueden leer`,
  name: `${count} ventas que no se pueden leer`,
  detail: "No sabemos cuáles son ni por cuánto",
  damaged: "Se dañaron en esta compu y no se van a registrar.",
  ifKnown: "Si sabés qué ventas eran, cargalas en papel en «Ventas del día».",
  needs: "Para sacarlas de la lista hace falta el permiso «Resolver anomalías».",
  take: "Sacarlas",
  leave: "Dejarlas",
  ask: `¿Sacar las ${count} ventas que no se pueden leer?`,
  gone: ["Se borran de esta compu y", "no se pueden recuperar"],
  when: "Sacalas si ya las cargaste en papel o si nadie sabe cuáles eran.",
  audit: "Queda en Actividad quién las sacó.",
  failed: "No se pudieron sacar las ventas",
  done: "Se sacaron las ventas",
  title: `Hay ${count} ventas que no se pueden leer`,
  lost: ["Se dañaron en esta compu y", "no se van a registrar"],
  ifKnownShort: "Si sabés qué ventas eran, cargalas en papel.",
  besides: `Además, ${count} ventas no se pueden leer: no se van a registrar.`,
});

export const unreadableTexts = (count: number): UnreadableTexts => (count === 1 ? one : several(count));
