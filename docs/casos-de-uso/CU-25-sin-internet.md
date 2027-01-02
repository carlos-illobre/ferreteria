# CU-25 — Seguir vendiendo sin internet

**Objetivo:** que un corte no frene el mostrador, y que al volver todo quede como si no hubiera pasado.
**Actores:** vendedor; quien revisa las anomalías. **Requisitos:** RF-SC-01 a RF-SC-35
([sin-internet.md](../requerimientos/sin-internet.md)). **Dependencias:**
- **Dura:** CU-06 (catálogo en el dispositivo), CU-09, CU-03. Por etapa: CU-10, CU-14, CU-11, CU-12, CU-13.
- **Blanda:** CU-02 (el interruptor), CU-21 (Actividad), CU-18 (avisos de conexión).

## Antes
La computadora tiene la función activada, la sesión abierta y el catálogo bajado. No hay que preparar nada más.

## Flujo principal — un corte de 4 horas
1. A las 10:42 se corta internet. La venta que se estaba armando sigue igual. Arriba dice «Sin internet: seguí
   vendiendo».
2. El vendedor busca o escanea con la cámara de la compu, arma la venta y toca «Cobrar». La venta queda escrita en la
   computadora y dice «Cobrado», con «Deshacer». El aviso cuenta: «1 venta guardada en esta compu».
3. Sigue vendiendo. Puede recargar la página o cambiar de pantalla.
4. A las 14:40 vuelve internet. Las ventas salen solas, de a una y en orden.
5. El servidor registra cada una con su hora, su precio y quién la cobró (RF-VE-19), descuenta el stock y contesta. La computadora la borra.
6. Aparece «Se guardaron 24 ventas por $ 412.000», y el catálogo se pone al día.

## Variantes durante el corte
- **La respuesta se perdió:** la venta llegó pero la contestación no. Sigue guardada, se vuelve a mandar y el servidor
  contesta lo mismo sin repetirla.
- **Internet va y viene, o tarda mucho:** pasados unos segundos sin respuesta, la venta queda guardada y se sigue.
- **La computadora está apagada cuando empieza el corte, o se apaga en el medio:** se comparten los datos del celular,
  se entra, y
  cuando dice «Listo: podés seguir sin internet» se cortan. Sin señal, papel.
- **La cámara no lee el código:** «Buscar por nombre», ahí mismo.
- **No queda lugar o el disco falla:** «No se pudo guardar: anotala en papel».
- **Se llega al tope de horas:** avisa una hora antes; después no cobra hasta un contacto (los datos del celular un minuto) o papel.
- **Se abre otra pestaña, o alguien entra en otra:** la que quedó sin su llave no cobra: «No se pudo guardar: anotala en papel».
- **Código desconocido:** se busca por nombre; no se asocia.
- **Toca algo que necesita internet:** está apagado y lo dice.

## Flujo — llega el cierre y no volvió internet
1. El aviso sigue diciendo cuántas ventas están guardadas y que no se pierden al apagar.
2. Si quiere, el vendedor comparte los datos del celular un minuto y salen. Si no, cuenta la plata, anota y apaga.
3. Al otro día la entrada dice «Hay ventas de ayer sin mandar en esta compu». El vendedor entra.
4. Las ventas de ayer salen primero, con su día y su hora. Aparece «Se guardaron 24 ventas de ayer».
5. Cierra la caja de ayer, con todo adentro, y abre la de hoy.
- **Entra otra persona:** las ventas siguen esperando a quien las hizo. Las que no se van a registrar nunca (dañadas, o de una
  cuenta quitada) las ve y las saca quien tiene «Resolver anomalías del negocio».
- **La respuesta de una venta se había perdido ayer:** el servidor la reconoce aunque haya pasado un día y no la repite.
- **A la mañana sigue sin haber internet:** se entra con los datos del celular; en ese minuto salen las de ayer.

## Variantes al volver
- **La sesión venció:** pide entrar encima de la pantalla; después sale todo.
- **El precio cambió durante el corte:** queda al precio cobrado, con anomalía.
- **La persona ya no tiene el permiso, o el producto no existe:** queda para revisar. Las que siguen salen igual.
- **Una operación guardada está dañada:** se aparta, se avisa «1 operación no se pudo leer; fue a las 11:20» y las demás
  salen.
- **Hay una versión nueva:** primero sale lo guardado; después ofrece «Actualizar».
- **La caja de ese día ya estaba cerrada:** la venta entra en su día y el cierre muestra «Llegaron después 2 ventas por
  $ 18.000: $ 8.000 en efectivo y $ 10.000 en Mercado Pago» (sin las anuladas ese mismo
  día ni las de cuenta corriente).

## Flujo — «Salir» con algo guardado
1. Con internet: manda y después sale.
2. Sin internet: pregunta. Si sale, lo guardado queda cifrado; la copia del catálogo se borra, así que hasta que vuelva
   internet no se vende con el sistema en esa compu.

## Flujo — revisar lo que no se pudo registrar
1. En Anomalías, «Hecho sin internet, para revisar» muestra quién, cuándo, qué y por qué.
2. «Registrar igual» la registra con su hora y a nombre de quien la hizo. «No registrar» la descarta y dice qué deja sin coincidir (stock y caja).
   El comentario es opcional.

## Celular
Igual, con la función activada a mano (RF-SC-02). La caja no se abre ni se cierra ahí durante un corte (RF-SC-28).

## Anomalías que genera
Precio distinto en una venta hecha sin internet · operación para revisar · hora que no se pudo saber · operación hecha
pasado el tope. Ventas que entran en un día
anterior o en una caja ya cerrada (una sola, con todas) · falta una operación en el orden. Una venta del mismo día que
pasa bien **no** genera anomalía.

## Parámetros
Horas que se puede trabajar sin internet (Administración).
