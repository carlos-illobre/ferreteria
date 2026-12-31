// Tests only (ADR-0046): an invented hardware shop's catalog of a few hundred products, written as the suppliers' lists write them:
// families that differ in one measure, one color or one word, some in capitals and cut short. Invented brands.
import type { LikenessProduct } from "./readProduct";

type Family = [name: (each: string) => string, brand: string, each: string, presentation?: string];

// each: the variants, apart with «|».
const families: Family[] = [
  [
    (m) => `Tornillo autoperforante ${m} punta mecha galvanizado`,
    "Fijamax",
    '6 x 1"|8 x 1/2"|8 x 1"|8 x 1 1/2"|10 x 2"|14 x 3"',
    "Caja x 100",
  ],
  [
    (m) => `Tornillo para madera ${m} mm bicromatado`,
    "Fijamax",
    "3,5 x 16|3,5 x 25|4 x 40|5 x 50|8 x 40|8 x 50|8 x 60",
    "Unidad",
  ],
  [(m) => `TORN. T2 PTA. AGUJA ${m}`, "Secofix", '6X1"|6X1.1/4"|6X1.1/2"', "CAJA X 1000"],
  [
    (m) => `Bulón hexagonal ${m} con tuerca`,
    "Tuerquita",
    "M6 x 30|M8 x 30|M8 x 50|M10 x 50|M10 x 80|M12 x 80",
  ],
  [(m) => `Tuerca hexagonal ${m} zincada`, "Tuerquita", "M6|M8|M10|M12"],
  [(m) => `Arandela plana ${m}`, "Tuerquita", 'M6|M8|M10|1/4"|3/8"|1/2"'],
  [(m) => `Tarugo de nylon N° ${m} con tope`, "Fijamax", "5|6|8|10|12", "Bolsa x 100"],
  [(m) => `Clavo punta París ${m}"`, "Puntera", "1|1 1/2|2|2 1/2|3", "Por kilo"],
  [(m) => `Lija al agua N° ${m}`, "Raspex", "80|100|120|150|180|220|400|600"],
  [(m) => `Tela esmeril N° ${m}`, "Raspex", "40|60|80|100|120"],
  [(m) => `Lija para madera grano ${m}`, "Pulimax", "60|80|100"],
  [(m) => `Disco de corte ${m} mm metal`, "Abradur", "115 x 1|115 x 1,6|180 x 1,6|230 x 2"],
  [(m) => `Disco flap 115 mm grano ${m}`, "Abradur", "40|60|80"],
  [(m) => `Disco diamantado ${m} mm segmentado`, "Abradur", "115|180|230"],
  [(m) => `Mecha widia ${m} mm`, "Perforex", "5|6|8|10|12"],
  [(m) => `Mecha de acero rápido ${m} mm`, "Perforex", "2|3|4|5|6|8|10|13"],
  [(m) => `Mecha copa ${m} mm para madera`, "Perforex", "25|35"],
  [
    (m) => `Cable unipolar ${m}`,
    "Conducel",
    "1 mm² celeste|1 mm² marrón|1,5 mm² celeste|1,5 mm² marrón|1,5 mm² negro|2,5 mm² celeste|2,5 mm² marrón|2,5 mm² verde/amarillo|4 mm² celeste|4 mm² marrón|6 mm² rojo",
    "Por metro",
  ],
  [(m) => `Cable tipo taller ${m} mm²`, "Conducel", "2 x 1|2 x 1,5|2 x 2,5|3 x 1,5|3 x 2,5", "Por metro"],
  [(m) => `Cinta aisladora ${m}`, "Pegotín", "negra 10 m|negra 20 m|blanca 20 m|azul 20 m"],
  [(m) => `Cinta de papel ${m} mm x 40 m`, "Pegotín", "18|24|36|48"],
  [(m) => `Cinta métrica ${m} m`, "Medirol", "3|5|8"],
  [(m) => `Cinta de teflón ${m} x 10 m`, "Selladur", '1/2"|3/4"'],
  [(m) => `Cinta doble faz ${m}`, "Pegotín", "18 mm x 10 m"],
  [(m) => `Caño PVC ${m} mm x 4 m`, "Tubonor", "40|50|63|110"],
  [(m) => `Caño termofusión ${m} mm`, "Fusionar", "20|25|32", "Tira 4 m"],
  [(m) => `Codo PVC 90° ${m} mm`, "Tubonor", "40|50|63|110"],
  [(m) => `Codo PVC 45° ${m} mm`, "Tubonor", "40|50|63|110"],
  [(m) => `Codo termofusión ${m} mm a 90°`, "Fusionar", "20|25|32"],
  [(m) => `Cupla galvanizada ${m}"`, "Roscanor", "1/2|3/4|1"],
  [(m) => `Niple galvanizado ${m}`, "Roscanor", '1/2" x 5 cm|1/2" x 10 cm|3/4" x 10 cm'],
  [(m) => `Llave esférica ${m}" bronce`, "Aguasur", "1/2|3/4|1"],
  [(m) => `Llave de paso ${m}" bronce`, "Aguasur", "1/2|3/4"],
  [(m) => `Llave ajustable ${m}"`, "Forzudo", "6|8|10|12"],
  [(m) => `Llave combinada ${m} mm`, "Forzudo", "8|10|11|13|17"],
  [(m) => `Llave térmica ${m} A`, "Voltium", "2 x 10|2 x 16|2 x 20|2 x 25|2 x 32"],
  [(m) => `Disyuntor diferencial ${m} A`, "Voltium", "2 x 25|2 x 40"],
  [(m) => `Llave de luz ${m}`, "Voltium", "un punto|combinada"],
  [(m) => `Tomacorriente ${m} A`, "Voltium", "10|20"],
  [(m) => `Ficha macho ${m} A`, "Voltium", "10|20"],
  [(m) => `Ficha hembra ${m} A`, "Voltium", "10|20"],
  [(m) => `Flexible mallado 1/2" x ${m} cm`, "Aguasur", "20|30|40|50"],
  [(m) => `Canilla ${m}`, "Aguasur", 'de pared 1/2" bronce|para lavatorio cromada|para jardín 1/2" con pico'],
  [(m) => `Candado de bronce ${m} mm`, "Cerrox", "20|30|40|50|60"],
  [
    (m) => `Silicona ${m} 280 ml`,
    "Selladur",
    "neutra transparente|acética transparente|acética blanca|acética negra",
    "Cartucho 280 ml",
  ],
  [(m) => `Pincel ${m}" cerda blanca`, "Pintalín", "1/2|1|1 1/2|2|2 1/2|3"],
  [(m) => `Pinceleta ${m}" cerda blanca`, "Pintalín", "3|4"],
  [(m) => `Rodillo de lana ${m} cm`, "Pintalín", "10|17|22"],
  [
    (m) => `Pintura látex ${m} l`,
    "Colorín",
    "interior 1|interior 4|interior 10|interior 20|exterior 4|exterior 10|exterior 20",
  ],
  [(m) => `Esmalte sintético ${m} l`, "Colorín", "blanco 1/2|blanco 1|blanco 4|negro 1/2|negro 1|negro 4"],
  [(m) => `Aguarrás ${m}`, "Solvex", "1 l|500 ml"],
  [(m) => `Lámpara led ${m}`, "Lumina", "7 W fría|9 W fría|9 W cálida|12 W fría|12 W cálida|15 W fría"],
  [(m) => `Tubo led ${m} fría`, "Lumina", "9 W 60 cm|18 W 120 cm"],
  [(m) => `Manguera de riego 1/2" x ${m} m`, "Regadera", "15|25|50"],
  [(m) => `Martillo galponero ${m}`, "Forzudo", "25 mm|27 mm"],
  [(m) => `Destornillador philips ${m} mm`, "Forzudo", "3 x 75|5 x 100|6 x 150"],
  [(m) => `Destornillador plano ${m} mm`, "Forzudo", "3 x 75|5 x 100|6 x 150"],
  [(m) => `Pinza ${m}`, "Forzudo", 'universal 7"|universal 8"|pico de loro 10"|de punta 6"'],
  [(m) => `Bisagra ficha ${m} mm`, "Cerrox", "80|100|120"],
  [(m) => `Cemento de contacto ${m} cc`, "Pegotín", "250|500|1000"],
  [(m) => `Membrana líquida ${m} kg`, "Colorín", "4|10|20"],
  [(m) => `Alambre galvanizado N° ${m}`, "Puntera", "14|16|18", "Por kilo"],
  [(m) => `Broca ${m}`, "Perforex", "SDS plus 8 x 160 mm|SDS plus 10 x 160 mm"],
  [
    (m) => m,
    "Surtex",
    'Cemento Portland 50 kg|Cal hidratada 25 kg|Sellarosca 25 g|Aflojatodo en aerosol 300 ml|Guante moteado talle único|Barbijo descartable|Balde de albañil 10 l|Cuchara de albañil N° 7|Nivel de aluminio 40 cm|Carretilla reforzada|Sopapa de goma|Flotante para tanque 1/2"|Boya para tanque|Repuesto para canilla 1/2"|Tanza para bordeadora 2 mm x 15 m|Lijadora orbital 200 W|Portalámpara de bakelita|Caja de luz plástica 5 x 10 cm|Precinto plástico 200 x 4,8 mm|Escalera de aluminio 6 escalones|Kit de tornillos surtidos con tarugos|Candado sin llave a combinación 50 mm|Barra de silicona 11 mm|Garrafa 10 kg|Soga de nylon 8 mm|Cadena galvanizada 6 mm|Trincheta 18 mm|Repuesto trincheta 18 mm|ADHES. EPOXI TRANSP. 25 G',
  ],
];

export const discontinuedName = "Tanza para bordeadora 2 mm x 15 m";

export const likenessCatalog: LikenessProduct[] = families.flatMap(([name, brand, each, presentation]) =>
  each.split("|").map((variant) => ({
    ...{ id: name(variant), name: name(variant), brand, presentation: presentation ?? null },
    isDiscontinued: name(variant) === discontinuedName,
  })),
);
