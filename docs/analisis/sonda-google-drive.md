# Sonda de Google Drive: resultados con un cliente real

Resultado de la tarjeta C1 del plan ([construccion.md](../plan/construccion.md)), que prueba lo que
[ADR-0048](../adr/0048-copias-de-seguridad-en-google-drive.md) da por cierto sobre Google Drive (§13; RF-CF-05,
RF-CF-11). Los 17 puntos coinciden con el ADR: lo que depende de Google se construye sobre esto.

## Cómo se probó

- **Fecha:** 2026-12-21.
- **Dónde:** el servidor de pruebas (la VPS de Oracle), con la sonda [`tools/drive-probe/`](../../tools/drive-probe/README.md)
  corrida por el responsable desde su terminal por SSH, con el Node de la imagen de la aplicación.
- **Cuenta:** una cuenta personal de Google (la del responsable), la misma en los dos proyectos.
- **Primer proyecto:** el proyecto de Google Cloud de pruebas; su cliente es el del ingreso del ambiente de pruebas
  (A6), con `drive.file` en *Data Access*, «Google Drive API» habilitada y, solo para la prueba, una dirección de
  vuelta local. La guía de A6 ([deploy/oracle/README.md](../../deploy/oracle/README.md#5-ingreso-con-google-a6))
  lo deja publicado («In production»); la sonda no comprueba ese estado, así que no está confirmado que estuviera
  publicado ese día.
- **Segundo proyecto:** otro proyecto de Google Cloud, en «Testing», con el responsable como usuario de prueba,
  `drive.file` y «Google Drive API»; se borró después.
- **Cómo pidió el permiso:** solo `drive.file`, acceso `online` (sin token de refresco), con PKCE; revocado al
  terminar.
- **Archivo de prueba:** 40 MB al azar (no se comprime), subida reanudable en partes de 8 MiB.

## Resultado, tal como lo escribió la sonda

## Sonda de Google Drive (ADR-0048 §13), 2026-12-21

| # | Punto | Esperado (ADR-0048) | Resultado | ¿Coincide? |
|---|---|---|---|---|
| 1 | Crear la carpeta `sonda-drive` en Mi unidad | Se crea | Se creó | sí |
| 2 | Escribir la marca adentro | Se escribe | Se escribió | sí |
| 3 | El responsable la mueve: ¿la sonda la sigue viendo y lee la marca? | Sí: `drive.file` es por archivo, no por lugar (§3.4) | Se movió; la ve y lee la marca | sí |
| 4 | Subir 40 MB con subida reanudable | Sube; se mide cuánto tarda (supuesto: 5–10 s, 4–8 MB/s) | Subió 40 MB en 4.7 s (8.5 MB/s), en partes de 8 MiB | sí |
| 5 | `size` y `md5Checksum` de Drive contra los del archivo | Iguales (§9.3) | Iguales | sí |
| 6 | ¿Drive informa `sha256Checksum`? | «Si está disponible»: si lo informa, igual al del archivo | Lo informa y es igual | sí |
| 7 | `appProperties` guarda el `sha256` | Sí (§4) | Lo guarda | sí |
| 8 | Listar la carpeta | Están la marca y el archivo subido | Ve 2 archivo(s): la marca y el subido | sí |
| 9 | Bajar el archivo | Mismo SHA-256 | Bajó en 2.4 s; mismo SHA-256 | sí |
| 10 | Copia hecha con «Hacer una copia»: pedirla | No la ve (§11.6) | No la ve (HTTP 404) | sí |
| 11 | Esa copia, al listar la carpeta | No aparece | No aparece | sí |
| 12 | Esa copia, mandarla a la papelera | No puede | No puede (HTTP 404) | sí |
| 13 | Segundo proyecto: ¿entró la misma cuenta? | Sí | Sí | sí |
| 14 | Segundo proyecto: pedir la carpeta y la marca, y listar la carpeta | No ve nada (§2, capa 1) | Carpeta: HTTP 404; marca: HTTP 404; listar: 0 archivo(s) | sí |
| 15 | Mandar el archivo subido a la papelera | Queda en la papelera | Quedó en la papelera | sí |
| 16 | Borrarlo para siempre (con la carpeta ya movida), y la marca | Desaparecen | Borrar: HTTP 204 y 204; después, pedirlos: HTTP 404 y 404 | sí |
| 17 | Revocar el permiso al terminar | Revocado | 2 de 2 | sí |

Todo coincide con ADR-0048.

## Qué confirma cada punto

1. La aplicación crea su carpeta en Mi unidad con `drive.file` (§3.4).
2. Escribe la marca dentro de su carpeta (§2, capa 3).
3. Mover la carpeta no le quita el acceso a la carpeta ni a la marca: el paso a mano de mover sirve (§3.4).
4. La subida reanudable anda; 40 MB en 4,7 s, a 8,5 MB/s, en el borde alto del supuesto (Contexto, §9.3).
5. `size` y `md5Checksum` sirven para comprobar la subida (§9.3).
6. Drive informa `sha256Checksum` y coincide: se puede comparar también el SHA-256 (§9.3).
7. `appProperties` guarda el `sha256` de la copia (§4, §9.4).
8. Listar la carpeta devuelve lo que la aplicación creó (§9.4).
9. Bajar devuelve el mismo archivo; 40 MB en 2,4 s (§10, §12).
10. Una copia hecha a mano con «Hacer una copia» no se ve: pedirla da 404 (§11.6).
11. Esa copia no aparece al listar la carpeta, aunque esté adentro (§9.4, §11.6).
12. La aplicación no puede mandar esa copia a la papelera: 404 (§11.6).
13. El segundo proyecto entró con la misma cuenta, así que el punto 14 vale (§2, capa 1).
14. Otro proyecto con la misma cuenta no ve la carpeta ni la marca, y la lista sale vacía: el límite es por proyecto
    (§2, capa 1; RF-CF-11).
15. Mandar a la papelera anda con `drive.file` (§7, §11.6).
16. Borrar para siempre anda después de mover la carpeta: con el token se puede borrar lo creado (§11.6, el riesgo
    que queda).
17. Revocar el permiso anda (§3, «Desconectar»).

## Qué no se probó

Nadie debe darlo por probado:

- **Tokens de refresco:** la sonda pidió acceso `online`. No se probó `access_type=offline` con `prompt=consent`, ni
  que un cliente en «Testing» los vence a los 7 días, ni que uno publicado no.
- **El comportamiento de un cliente publicado:** no está confirmado que el primer cliente estuviera publicado (ver
  arriba); el segundo estaba en «Testing».
- **Una cuenta revocada o desconectada:** no se probó `invalid_grant` al quitar el acceso desde la cuenta de Google.
- **El correo del token de identidad** (`openid`, `email`, la comparación con `OWNER_EMAIL`): la sonda pidió solo
  `drive.file`.
- **Google Picker:** no se usó.
- **Cuotas y límites de pedidos** de la API: una sola corrida, sin carga.
- **Archivos de más de 40 MB**, otros tamaños de parte, y retomar una subida cortada a mitad (solo se usó el 308
  entre partes).
- **Los tiempos:** una sola medición; pueden variar con la hora y la red.
- **La copia a mano en `resguardo-<ambiente>/`:** la copia quedó dentro de la carpeta de la aplicación; no se probó
  en una carpeta hermana, ni qué pasa con ella si la aplicación borra su carpeta.
- **Producción:** no hay proyecto de producción todavía; no se probó con él.
- **El árbol real** (`copias-de-seguridad/<app>/<ambiente>/`) y la carpeta con nombre del ambiente: se usaron
  `prueba-sonda/sonda-drive`.
- **Leer `appProperties` desde otro proyecto:** el segundo proyecto no ve el archivo, así que tampoco sus
  propiedades, pero no se pidió aparte.

## Volver a correrla

El paso a paso está en [tools/drive-probe/README.md](../../tools/drive-probe/README.md): antes, durante y después.
Se vuelve a correr:

- si Google cambia `drive.file` (lo que deja ver, si pasa a sensible o restringido) o la API de Drive v3;
- antes de producción, con el proyecto y el cliente de producción;
- si una copia real falla en algo que esta tabla da por bueno (la marca, los checksums, la carpeta movida).

Si algo deja de coincidir, ADR-0048 vuelve al responsable («Se revisa si»).
