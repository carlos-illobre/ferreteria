# CU-18 — Comportamiento común: errores, conexión, versiones, cámara y lectura con IA

**Objetivo:** que un error, un corte o una versión nueva nunca hagan perder lo cargado.
**Actores:** cualquier usuario.
**Requisitos:** RF-GE-01 a RF-GE-11, RF-GE-19.
**Dependencias:** ninguna dura; CU-01 (blanda: sesión).
**Entrega para otros CU:** los estados de error, el aviso de versión nueva, el aviso de la cámara que no se
puede usar y las reglas de lectura de fotos que usan CU-10, CU-13 y CU-15.

## Errores y conexión
- **No se pudo cargar:** la pantalla lo dice y ofrece «Reintentar»; no hay reintentos solos.
- **No se pudo guardar:** lo cargado queda en pantalla, con el aviso y «Reintentar».
- **Sin conexión:** aviso fijo arriba; la venta armada queda y se cobra cuando vuelve la conexión. Si no
  vuelve, se vende en papel (CU-10).
- **Acción con Deshacer que no se pudo guardar:** aviso que no se cierra solo, con «Reintentar», aunque
  el usuario esté en otra tarea; lo pendiente queda en memoria mientras la aplicación esté abierta.

## Versión nueva
El servidor no acepta la versión del dispositivo: aviso «Hay una versión nueva» con «Actualizar». La
venta armada se conserva al recargar.

## Cámara bloqueada, sin cámara o en uso
La ventana de la cámara dice por qué no se puede usar, con «Reintentar» (RF-GE-06): «La cámara está
bloqueada» con los pasos para habilitarla en Chrome, «No encontramos una cámara» o «La cámara la está
usando otra aplicación»; en la laptop ofrece además «Usar el celular».

## Lectura de fotos con IA
1. Al 80 % del tope de gasto del mes, el recuadro de la foto lo avisa; al 100 %, dice que este mes las
   fotos no se leen y abre el formulario para cargar a mano.
2. Si la lectura no responde en 30 s o falla: «No se pudo leer la foto», con «Reintentar» (no se paga
   dos veces) y «Cargar a mano». Si se ve en vivo y se corta a la mitad, lo leído queda y dice que está incompleto.
3. Salir sin confirmar descarta la lectura. La foto se borra al confirmar o descartar; las abandonadas,
   a los 7 días, sin aviso.
4. Mientras no hay modelo de IA elegido, la foto no se lee: la pantalla abre su formulario a mano con la foto a
   la vista y el aviso «Las fotos todavía no se leen solas: cargá los datos mirando la foto.». Al confirmar, la foto
   queda como ejemplo para comparar modelos (RF-GE-10). Con el modelo elegido pero sin su clave es igual, sin guardar
   ejemplos (RF-GE-11).
5. Si el servicio está saturado, el servidor prueba una vez más solo, en los primeros 15 s. Cada intento queda contado en
   «Claves de servicios» (RF-CF-29).

## Parámetros
Tope de gasto mensual en IA.
