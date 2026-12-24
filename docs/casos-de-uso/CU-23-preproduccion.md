# CU-23 — Preproducción

**Objetivo:** probar con los datos de producción sin mezclarlos con los de pruebas, y probar una versión nueva contra
los datos reales antes de que llegue a producción.
**Actores:** el responsable, por SSH (instalar, poner una versión, traer una copia, descartar los datos); las
personas que el responsable autoriza, en la aplicación de preproducción.
**Requisitos:** RF-CF-21, RF-CF-22, RF-CF-23, RF-CF-24, RF-CF-25, RF-CF-26; RNF-18, RNF-32; diseño en
[ADR-0057](../adr/0057-preproduccion.md).
**Dependencias:** CU-20 (dura: la restauración por SSH y la regla del ambiente de cada copia); el servidor de
producción instalado (dura, fuera de la aplicación).

## Antes, una sola vez (el responsable, fuera de la aplicación)
1. Un subdominio propio para preproducción.
2. Un proyecto de Google Cloud propio, con su cliente del ingreso publicado, la vuelta de ese subdominio y sin la API
   de Drive.
3. En la máquina de producción, un segundo clon del repositorio y el instalador con `--ambiente preproduccion` y el
   commit que corre producción. Después carga en su `env` el cliente de Google, el correo del responsable y el de
   Privacidad, como en cualquier instalación.

## Flujo principal — probar con los datos de producción (el responsable, por SSH)
1. En la instalación de producción, elige una copia de la lista y la baja a una carpeta suya de la máquina: el sistema
   la baja de Drive, comprueba su suma de control y anota en su `.json` a quiénes se sacó y qué roles y permisos hay en
   producción en ese momento.
2. En la instalación de preproducción, nombrándola, restaura esa copia: el sistema comprueba que sea de producción, que
   esté sana, que tenga sus filas y que se ponga al día con la versión de preproducción, y que quede lugar en el disco.
   Si algo falla, dice qué y no toca nada. Las cuentas que se sacaron en producción después de la copia quedan sacadas,
   y la terminal lista los cambios de roles y permisos hechos en producción después de ella. Si pasa, deja la base de
   antes al lado (solo la última) y arranca con la copia.
3. Borra de su carpeta los dos archivos de la copia.
4. Si después de bajar la copia se saca a alguien en producción, lo saca también en preproducción (o trae otra copia, o
   vacía los datos): hasta entonces todavía entra ahí. Revisa los pedidos de supresión de datos llegados después de la
   fecha de la copia y vuelve a borrar a esas personas, como en producción.
5. Las personas autorizadas entran a la dirección de preproducción con Google, como en producción, y vuelven a
   registrar el celular. Ven los datos de la copia, sin fotos, y en todas las pantallas la franja «Preproducción».
6. Sin claves de IA ni token de GitHub, salvo que la prueba los necesite: lo que los usa dice que no pudo.
7. Al terminar la prueba, vacía los datos de preproducción con los pasos de la guía.
- **Una copia de pruebas, o de otra aplicación:** «La copia `<nombre>` no es de `<app>` en produccion: no se usa.» No
  se toca nada.
- **Una copia que no dice a quiénes se sacó** (traída de Drive a mano, o bajada con una versión anterior de
  producción): no se prueba ni se restaura; dice que se baje con `bajar`. No se toca nada.
- **Una copia más nueva que la versión de preproducción:** se rechaza; primero se pone una versión que la conozca.
- **Sin lugar en el disco:** se rechaza sin tocar nada y dice cuánto falta.
- **El nombre de la instalación no coincide** (la orden se corrió desde el clon equivocado): frena sin tocar nada.
- **En el servidor de pruebas,** la misma copia se rechaza siempre.

## Flujo — probar una versión nueva antes de producción (el responsable, por SSH)
1. Elige el commit de `main` que quiere probar y lo pone en preproducción. El sistema acepta solo una versión firmada
   desde `main`.
2. Al arrancar, la versión pone al día la base con sus migraciones, sobre los datos reales.
3. Si no arranca, vuelve sola a la versión anterior con su base, y lo dice.
4. Si arranca, las personas autorizadas la prueban. Si conviene, se restaura otra copia de producción y se repite.
5. Probada, la misma versión pasa a producción por el paso del dueño (RNF-18).

## Flujo — las copias en Administración (preproducción)
1. Quien tiene «Copias de seguridad» abre Administración: la parte «Copias de seguridad» dice «Este ambiente no hace
   copias: sus datos se descartan.», sin «Conectar Google Drive» ni «Hacer una copia ahora».
2. No hay copias, ni pruebas de restauración, ni sus anomalías ni sus avisos, salvo el aviso «Se restauró la copia…»
   después de cada restauración.

## Flujo — descartar los datos (el responsable, por SSH)
Al terminar cada prueba, con los pasos de la guía de operación (sin una orden nueva); también se reemplazan
restaurando otra copia de producción. Para sacar la instalación entera, la guía de operación tiene su
paso a paso, como para cualquier aplicación de la máquina.
