// Tests only (ADR-0046): invented lines written to deceive the likeness, against the invented catalog and these products that differ in
// a letter, a pack, a weight or a «sin». In half of them what was asked for is not in the shop: none may be chosen in its place.
import type { LikenessProduct } from "./readProduct";

const product = (name: string, presentation: string | null = null): LikenessProduct => ({
  ...{ id: name, name, brand: null, presentation, isDiscontinued: false },
});

export const trickyProducts: LikenessProduct[] = [
  ...["Llave L 6", "Llave L 8", "Llave T 8", "Llave T 11 mm", "Llave Torx T 25"].map((name) => product(name)),
  ...["Perfil U 10", "Perfil U aluminio 15 mm", "Perfil C chapa 40 mm"].map((name) => product(name)),
  ...["Tee fusión H-M 20 mm", "Tee fusión H-H 25 mm", "Ramal T PVC 110 mm"].map((name) => product(name)),
  ...["Lámpara vintage G 27", "Lámpara vintage E 14", "Disyuntor superinmunizado clase A 2 x 63 A 30 mA"].map(
    (name) => product(name),
  ),
  ...["Tarugo Fischer 6 mm x 10 un", "Tarugo Fischer 8 mm (x 25)", "Remache pop 4 mm"].map((name) =>
    product(name, "Caja x 50"),
  ),
  ...['Clavo espiralado 2" x 1 kg', "Estaño en rollo 500 g", "Yeso París 5 kg"].map((name) => product(name)),
  ...["Cerradura doble paleta SIN manija", "Cerrojo CON manija 60 mm", "Picaporte s/ llave"].map((name) =>
    product(name),
  ),
  ...["SILIC. ALTA TEMP. 70 ML", "Silicona alta temperatura 70 ml"].map((name) => product(name)),
  ...["Cinta 3M eléctrica 18 mm", "Cable subterráneo 2 x 4 mm²", "Cable subterráneo 3 x 6 mm²"].map((name) =>
    product(name),
  ),
  ...['Colector de bronce 1/2"', "Guía interior 50 cm", "Ménsula reforzada 0,8 mm"].map((name) =>
    product(name),
  ),
  ...["Tapa de luz dos puntos", "Pico para manguera", "Taco Fisher 0,8 x 3 cm"].map((name) => product(name)),
];

// What was asked for is there: the product chosen, or null if it is only to be shown.
export const trickyPresent: [string, string | null][] = [
  ["llave T 8", "Llave T 8"],
  ["llave L 8", "Llave L 8"],
  ["LLAVE T 11", "Llave T 11 mm"],
  ["perfil U 10", "Perfil U 10"],
  ["perfil u alum. 15", "Perfil U aluminio 15 mm"],
  ["perfil C 40", "Perfil C chapa 40 mm"],
  ["tee fusion h-h 25", "Tee fusión H-H 25 mm"],
  ["tee fusion H/M 20mm", "Tee fusión H-M 20 mm"],
  ["ramal T pvc 110", "Ramal T PVC 110 mm"],
  ["lampara vintage E 14", "Lámpara vintage E 14"],
  ["lampara vintage G27", null],
  ["disyuntor clase A 2x63", "Disyuntor superinmunizado clase A 2 x 63 A 30 mA"],
  ["tarugo fischer 6", "Tarugo Fischer 6 mm x 10 un"],
  ["tarugos fischer 8 mm", "Tarugo Fischer 8 mm (x 25)"],
  ["remache pop 4", "Remache pop 4 mm"],
  ["remaches pop 4 x 50 un", "Remache pop 4 mm"],
  ['clavo espiralado 2"', 'Clavo espiralado 2" x 1 kg'],
  ["estaño 500 gr", "Estaño en rollo 500 g"],
  ["yeso paris 5", null],
  ["cerradura s/ manija", "Cerradura doble paleta SIN manija"],
  ["cerrojo c/ manija", "Cerrojo CON manija 60 mm"],
  ["silicona alta temp. 70 ml", null],
  ["silic. alta temperatura", null],
  ["cinta 3M electrica", "Cinta 3M eléctrica 18 mm"],
  ["cable subterraneo 2x4", "Cable subterráneo 2 x 4 mm²"],
  ["cable subterraneo 4 mm", null],
  ["mensula reforzada .8", "Ménsula reforzada 0,8 mm"],
  ["mensula reforzada ,8 mm", "Ménsula reforzada 0,8 mm"],
  ["taco fisher .8 x 3", "Taco Fisher 0,8 x 3 cm"],
  ["pico manguera", "Pico para manguera"],
];

// It is not there.
export const trickyMissing: string[] = [
  "llave T 6",
  "llave T 13",
  "llave L 11",
  "llave 10 L",
  "llave Y 8",
  "perfil L 10",
  "perfil C aluminio 15",
  "perfil T 40",
  "tee fusion H-H 20",
  "tee fusion M-M 25",
  "ramal Y 110",
  "ramal y pvc 110",
  "lampara vintage E 27",
  "disyuntor clase B 2x63",
  "disyuntor clase A 30",
  "tarugo fischer 10",
  "tarugo fischer 25",
  "remache pop 50",
  "clavo espiralado 1",
  "clavo espiralado 1 1/2",
  "estaño 500 ml",
  "cerradura doble paleta manija",
  "cerrojo sin manija",
  "picaporte c/ llave",
  "cinta 3M",
  "cable subterraneo 6 mm",
  "cable subterraneo 3",
  'conector bronce 1/2"',
  "guia inferior 50 cm",
  "tapa luz un punto",
  "pica manguera",
];
