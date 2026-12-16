# ADR-0045 — Contenedores sin demonio: Podman sin root con Quadlet en lugar de Docker sin root

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-27, RNF-16, RNF-20; ADR-0032, ADR-0041, ADR-0043, ADR-0044
- **Revisa:** ADR-0032 puntos 2, 3 y 5 (cómo corre el contenedor; el resto no cambia)

## Contexto
ADR-0032 eligió **Docker sin root por aplicación**, la convención de la máquina. Cada usuario con Docker
sin root tiene **sus propios procesos residentes** (el demonio, containerd y la red sin root): unos
100 MB por aplicación (**sin verificar**; se mide con `host.engineOverhead`). Es más que el propio proceso
de Ferrebress (60–70 MB medidos, ADR-0044), y se repite con cada aplicación nueva en la VPS (RNF-27).

## Alternativas consideradas
| Criterio (en orden) | Docker sin root por usuario (hoy) | **Podman sin root + Quadlet** | Node directo como servicio de systemd del usuario | Un Docker con root compartido |
|---|---|---|---|---|
| 1. Seguridad y disponibilidad | Sin root; un demonio con su socket por usuario | Sin root y **sin demonio ni socket** que atacar; systemd lo reinicia (`Restart=on-failure`) | Sin aislamiento de contenedor; se suple con el aislamiento de systemd (`ProtectSystem`, `NoNewPrivileges`…) | Un demonio con root para todas: un fallo compromete la máquina |
| 2–3. Batería, datos, velocidad | Igual | Igual | Igual | Igual |
| 4. Agentes | Un solo motor en la máquina; opciones de `docker run` en un script | Un archivo declarativo (`ferrebress.container`) que se lee entero; los mismos comandos que Docker; la misma imagen. **Dos motores en la máquina** mientras la otra aplicación siga con Docker | Una unidad de systemd; sin imagen: volver atrás es guardar dos versiones del build | Un motor; configuración compartida entre aplicaciones |
| 5. Disco | Imagen + almacenamiento de Docker del usuario | Igual (la misma imagen) | Sin imagen: el build y Node por usuario | Imágenes compartidas |
| 6. Memoria | ~100 MB por aplicación (sin verificar) | Solo un proceso chico por contenedor (`conmon`, ~1–2 MB, sin verificar) | Nada extra | Un demonio para todas |
| 7. CPU | El demonio despierta poco | Nada residente | Nada extra | Igual |

## Decisión
1. **Paso previo (lo hace el responsable):** medir `host.engineOverhead` con el comando de
   `deploy/oracle/README.md` sobre el usuario de la otra aplicación (la memoria de sus procesos de
   Docker). Si da ≤ 20 MB, se queda Docker y este ADR se retira.
2. Si da más: Ferrebress corre con **Podman sin root** (paquete de Ubuntu 24.04, sin verificar la
   versión; Quadlet necesita 4.4 o más) y un archivo **Quadlet** en
   `deploy/ferrebress.container`, que systemd convierte en un servicio del usuario `ferrebress`:
   - la misma imagen de GHCR fijada por digest; `Restart=on-failure`; `linger` para arrancar con la
     máquina;
   - las mismas protecciones y topes de ADR-0032: puerto solo en `127.0.0.1`, `NoNewPrivileges`,
     `DropCapability=ALL`, usuario `node`, 1 CPU y 768 MB; registros a journald (con el tope de la
     máquina);
   - **sin** la actualización automática de Podman (sería un temporizador): despliega `switch.sh`, que
     cambia el digest del archivo y reinicia el servicio.
3. El webhook firmado, `switch.sh`, la instalación y la restauración siguen como en ADR-0032, con
   `podman` en lugar de `docker`.
4. **Sugerencia al responsable** (no se decide acá): pasar también la otra aplicación a Podman, para
   volver a tener un solo motor en la máquina y ahorrar su demonio.

## Justificación
- **Seguridad:** sin demonio ni socket por usuario; systemd hace lo que hacía el demonio.
- **Memoria:** lo que el motor agrega por aplicación baja de ~100 MB a casi nada, y el ahorro crece con
  cada aplicación nueva.
- **Agentes:** el contenedor se describe en un archivo declarativo; los comandos y la imagen no cambian.

## Lo que se pierde
- Mientras la otra aplicación siga con Docker, la máquina tiene dos motores de contenedores.
- **Se revisa si** `host.engineOverhead` > 50 MB.
