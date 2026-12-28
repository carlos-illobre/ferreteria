# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).
> Los IDs no se reutilizan (último usado: Q-132).

## Teclado ([requisitos](../requerimientos/teclado.md), [análisis](teclado.md))

- **Q-127** ¿Escribir y recorrer con las flechas son dos formas que se ven distintas, pero una sola a la vez? (Sí. Con dos
  a la vez, un Enter podría caer en el lugar equivocado y un lector de pantalla no vería el segundo. Se pierde poder
  escribir en una caja con el cursor esperando en otro botón.) RF-TE-03
- **Q-128** ¿Tab va de caja en caja y se detiene una vez en cada parte sin cajas, o solo en las cajas? (Con la parada por
  parte: hay pantallas sin ninguna caja, donde Tab no haría nada. No es exactamente lo pedido.) RF-TE-08
- **Q-129** ¿Los atajos son de cada persona o de todo el local? (De cada persona. Dos que usan la misma computadora pueden
  tener teclas distintas.) RF-TE-24
- **Q-130** ¿Los atajos son Alt y una letra, más F2, F4, F8 y F9, y dejan sin efecto «Sin atajos de teclado en el MVP» `[SI]`
  de los lineamientos? (Sí. Quedan unas once teclas por pantalla, y en algunas notebooks las F piden otra tecla.) RF-TE-21
- **Q-131** ¿El atajo de lo delicado (cobrar, borrar, anular) solo lleva al botón, y Enter lo hace? (Sí. Cobrar lleva dos
  teclas en lugar de una.) RF-TE-20
- **Q-132** ¿El teclado es una excepción a que el celular tenga todo lo de la computadora (RNF-06 `[SI]`)? (Sí: el celular
  no tiene teclado. Quien le conecte uno no tiene cursor ni atajos.) RF-TE-01
