# ADR-0041 — CI/CD y versiones: despliegue de `main`, migraciones al arrancar y número de API

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-GE-04; RNF-17, RNF-18, RNF-27; ADR-0011, ADR-0015, ADR-0016, ADR-0021,
  ADR-0032, ADR-0036

## Contexto
Cada PR pasa la revisión automática (ADR-0011) y cada rama se publica en GitHub Pages (ADR-0015). `main`
se despliega en la VPS (ADR-0032): hoy una sola instancia, con un corte corto (ambiente de pruebas,
RNF-17). Hay que correr las migraciones y convivir con dispositivos que todavía tienen abierta la versión
anterior (se actualizan al abrir, ADR-0036).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Migraciones | **Al arrancar la instancia nueva**, antes de atender | Un solo paso; en producción, la vieja sigue sirviendo mientras tanto | En producción, la vieja corre sobre el esquema nuevo (por eso solo aditivas en la ventana, ADR-0021) |
| | Paso aparte del workflow | Visible en el registro | Un paso más que puede quedar a medias |
| Cliente viejo | **Número de API compatible hacia atrás una versión** | Los cambios aditivos no molestan; solo un cambio que rompe obliga a recargar | Hay que acordarse de subir el número |
| | Recargar siempre que cambie el build | Simple | Recargas sin necesidad, a veces en medio de una venta |
| Versiones | **El commit desplegado, y a la vista `v0.<número>`** (el número cuenta los commits de `main`, RF-GE-12) | Nada que mantener; se ve de un vistazo qué versión tiene cada página | El número dice el orden, no qué cambió: para eso, el commit |
| Qué llega a producción | **La versión que corre en pruebas, cuando el responsable la aprueba en GitHub** (ambiente con revisor) | La misma imagen probada; ve qué trae antes de aprobar; GitHub no corre nada sin él | Dos toques por versión |
| | Cada merge, como pruebas | Nada que hacer | Lo descartó el responsable |
| | Por SSH | Sin GitHub | Pide terminal para algo de todas las semanas. Queda como salida si GitHub no anda |
| Volver a una versión que no conoce la base | **Con la copia de antes del cambio, a pedido y avisando qué se pierde** | Siempre anda; nada se pierde sin decirlo | Lo cargado después se pierde |
| | Que el código viejo ignore las migraciones que no conoce | Sin perder datos | Correría sobre una base que no entiende: con una migración que no solo agrega, escribiría mal en silencio |
| | Versiones semánticas con *releases* | Conocido | Trabajo sin usuarios externos que lo pidan |

## Decisión
1. **Workflows:** revisión, pruebas visuales y publicación de cada rama en GitHub Pages con los datos
   inventados del frontend (ADR-0011, ADR-0015, ADR-0016); la revisión incluye el backend. `deploy.yml`
   (punto 6) despliega y no sabe de proveedores. GitHub avisa por correo si uno falla.
   - **Permisos:** cada workflow declara los suyos, lo mínimo, y cada `actions/checkout` que no empuja lleva
     `persist-credentials: false`. Un trabajo que corre código de la rama (dependencias, plugins, build,
     pruebas) **nunca tiene permiso de escritura**: lo que haya que publicar o empujar (el sitio de GitHub
     Pages, las capturas aprobadas) pasa como artefacto a otro trabajo, sin código de la rama, que es el único
     con `contents: write`. Acciones fijadas por el SHA de su commit; imágenes de contenedor (la de
     Playwright), por su digest; `pnpm` por su hash en `packageManager`.
   - **Un cambio que es solo documentación no prueba ni despliega.** Lo decide `tools/ci/changes.mjs`
     (pruebas en `pnpm checks`) comparando dos commits: es documentación todo lo de `proceso-sdd/` y los
     `.md` fuera de `src/`, `tests/`, `tools/`, `deploy/` y `.github/`; todo lo demás es código (`docs/`
     no entero: las pruebas leen `docs/analisis/muestras`). Ante cualquier duda (sin commit base, un
     commit que no está por un *force push*, un patrón de `.dockerignore` que no sabe leer, un error de git)
     responde «código».
   - **Un PR nunca cambia `proceso-sdd/`** (se escribe solo directo en `main`): en `cambios`,
     `tools/ci/proceso-sdd.mjs` falla si los commits propios del PR la cambian respecto de la base común, y dice
     cómo volverla a la de `main`.
   - «Revisión» reparte `pnpm check` en trabajos que corren a la vez después de `cambios` (lint, tipos,
     formato, chequeos propios, secretos y dependencias, build y peso, las pruebas en dos partes y `velocidad`: las
     que miden el número de un requisito, `*Speed.test.ts`, sin cobertura, que hace lento el código varias veces),
     así que dura lo del más largo. Su trabajo final, `revisar`, es el que dice «la revisión pasó»: corre aunque otro
     falle, falla si alguno falló o se cortó, y junta los resultados y la cobertura de las dos partes de las
     pruebas para exigir el 100 % de `vitest.config.ts` sobre el total (cada parte sola no lo mide: no cubre
     todo). Termina siempre en éxito o error (sin `paths-ignore`: un chequeo obligatorio salteado dejaría el
     PR esperando, y el despliegue espera la revisión). Con solo documentación corren formato, `pnpm checks`
     (enlaces, cabeceras…) y secretos; se saltean lint, tipos, auditoría, pruebas, build y peso, y `revisar`
     acepta esos salteados. «Recorridos completos» reparte
     sus pruebas en cuatro partes, `recorrer (1)` a `recorrer (4)`, y con solo documentación saltea su trabajo
     `recorrer`. Un PR compara su base con el commit de merge; un push a `main` compara el `main`
     anterior y además el commit de la imagen `:main` (punto 6): un commit de documentación que sigue a uno
     de código todavía no desplegado corre la revisión completa. Cada push a `main` tiene su corrida, que
     no se cancela.
   - Las pruebas visuales y GitHub Pages ya filtran por carpetas (`src/`, `tests/`, `tools/`, configuración):
     la documentación no los dispara.
2. **Migraciones:** las corre la instancia nueva al arrancar, en una transacción, antes de pasar el
   chequeo de salud. Si fallan, `deploy/switch.sh` vuelve a arrancar la versión anterior con la copia de
   la base y el despliegue queda en rojo. En producción, las destructivas van fuera de la ventana (ADR-0021).
3. **Compatibilidad:** `src/shared/api-version.ts` tiene un número. El cliente lo manda en cada pedido
   (`X-Api-Version`); el servidor acepta el actual y el anterior. Con uno más viejo responde 426: el
   cliente muestra «Hay una versión nueva» con «Actualizar», guarda la venta en curso en
   `sessionStorage`, recarga y la recupera (RF-GE-04, ADR-0036). Regla de PR: un cambio que rompe el
   contrato sube el número, de a dos si la versión anterior no puede seguir andando; se prefiere agregar campos opcionales.
   Subirlo de a dos se despliega con el local cerrado: lo que una pantalla abierta de antes quiera guardar, se rechaza.
4. **Volver atrás:** el administrador corre `deploy/switch.sh --instalacion <nombre> --volver` por SSH (el aviso de despliegue
   nunca elige la versión, ADR-0032).
   - **Una versión no arranca con una base que tiene una migración que no conoce,** aunque solo agregue: Kysely se niega
     («corrupted migrations: previously executed migration … is missing») y `allowUnorderedMigrations` no lo cambia. Es lo que
     conviene: no escribe en una base que no entiende. Una versión vieja **que ya está corriendo** sí sigue andando sobre una
     migración aditiva, que es lo que usa el cambio sin corte de ADR-0021.
   - Por eso `--volver` compara la base de hoy con la copia que se hizo justo antes del cambio (§2). **Si ninguna
     migración corrió en el medio,** vuelve con los datos de ahora. **Si corrió,** frena, dice desde cuándo se perdería todo, y solo
     con `--con-copia` vuelve, con esa copia en lugar de la base; la de hoy queda guardada al lado.
   - `switch.sh --instalacion <nombre> <commit>` sigue sirviendo para cualquier versión; si no abre la base, vuelve sola a la que
     corría.
5. **Publicación:** en la VPS, el frontend de `main` lo sirve la instancia, detrás de Caddy (ADR-0032).
6. **Imagen y workflow de despliegue:**
   - `deploy/Dockerfile`: imagen base **la más chica que sirva** para Node LTS (se comparan al escribirlo;
     `image.bytes` ≤ 250 MB, medido en CI), **fijada por digest**; corre como `USER node`; recibe
     `VERSION=<commit>` al construir y `/api/health` la informa; `HEALTHCHECK` propio; incluye el build de
     Vite (frontend ya comprimido y backend en un archivo, ADR-0020).
     El commit va también en la etiqueta `org.opencontainers.image.revision`, la que leen el workflow y
     `switch.sh` sin correr la imagen; cuenta solo si la firma (abajo) nombra ese commit. La imagen final no
     trae con qué instalar programas (npm, npx, corepack, yarn, apk); `tini`, con su versión fijada.
   - **La versión a la vista** (RF-GE-12): `imagen.yml` cuenta los commits de `main` hasta el de la imagen sin
     entrar a las ramas mergeadas (`git rev-list --count --first-parent`, uno más por cada merge) y lo pasa como
     `BUILD_NUMBER` al lado de `VERSION`; el build del frontend lo guarda, y cada página dice `v0.<número>` en el
     título de la pestaña y en Configuración: la de esa página, no la del servidor. Sin número (en una computadora,
     la demo) dice `v0.dev`. El `0` es `majorVersion` en `src/shared/app-version.ts`: dice que todavía no hay
     producción, y al lanzarla se cambia a mano a `1`. Nadie mantiene el número.
   - **Archivos de la imagen:** los que entran al build según `.dockerignore` (su lista de permitidos con
     exclusiones), más `deploy/Dockerfile`, `.dockerignore`, `imagen.yml` y `deploy.yml`. `.dockerignore` es
     la única fuente de esa lista.
   - **Construir al lado de la revisión:** en cada push a `main`, «Revisión» llama a `imagen.yml`, que
     construye la imagen en un runner **ARM nativo** de GitHub mientras corren los demás trabajos, comprueba
     su peso y la deja en el artefacto `imagen` de esa corrida (se borra en un día), con el SHA-256 del archivo
     impreso en el registro de ese trabajo, en un paso propio. Solo lee: no publica, no firma ni avisa. Si esa construcción falla, la corrida de la revisión falla. Caché de build de GitHub
     Actions (`type=gha`).
   - `deploy.yml` corre con `workflow_run` **solo cuando toda la corrida de la revisión de `main` terminó
     bien** (también su trabajo `imagen`), en un runner **ARM nativo**; acciones de terceros **fijadas por el
     SHA de su commit**; permisos del `GITHUB_TOKEN` limitados a `contents: read`, `actions: read` (bajar el
     artefacto de esa corrida y el registro de su trabajo `imagen / construir`), `packages: write` e
     `id-token: write` (solo para firmar). Cualquier trabajo de la corrida podría reemplazar el artefacto (por
     ejemplo, una dependencia de desarrollo comprometida), pero ninguno escribe el registro de otro: publica la
     imagen solo si el SHA-256 del archivo bajado es el único que ese registro dice
     (`tools/ci/image-sha.mjs`, probado en `pnpm checks`). Que su etiqueta `org.opencontainers.image.revision`
     sea ese commit es una comprobación más, no una protección. Si la revisión falla, no corre: nada se publica
     ni se despliega.
   - **Firma:** cada imagen publicada se firma con **cosign sin claves** (Sigstore: un certificado de un solo
     uso para la identidad del workflow,
     `https://github.com/<dueño>/<repositorio>/.github/workflows/deploy.yml@refs/heads/main`, registrado en el
     registro público de Sigstore) con la anotación `commit=<commit>`, antes de mover `:main`; el workflow la
     comprueba enseguida como lo hará el servidor (`deploy/signature.sh`). Ningún secreto: el certificado sale
     del token OIDC de la corrida. El permiso de escribir en GHCR es de todo el repositorio, así que cualquier
     workflow de cualquier rama puede publicar y mover `:main`; solo `deploy.yml` en `main` firma, y el servidor
     solo despliega lo firmado (ADR-0032 §5). El mismo cosign, fijado por su SHA-256, en el workflow y en el
     servidor.
   - `deploy.yml` compara el commit con el de la imagen **`:main`** (la que corre el servidor; no con el
     `main` anterior, porque pueden venir varios commits de documentación después de uno de código), solo si
     `:main` tiene esa firma para ese commit (`tools/ci/main-image-commit.sh`); si no, la trata como si no
     existiera:
     - si cambió un archivo de la imagen (o no hay `:main`, o no se puede leer): publica en GHCR la del artefacto,
       `:<commit>`, mueve `:main` al **mismo digest** (copia exacta del manifiesto), avisa al servidor por
       su tema secreto de ntfy y espera que `/api/health` informe el commit (ADR-0032 §4);
     - si no cambió: no publica ni avisa; el resumen de la corrida dice en qué commit sigue el servidor;
     - si `:main` ya es ese commit, firmado (se volvió a correr): vuelve a avisar y a esperar, sin publicar;
     - si `:main` es un commit posterior: no hace nada (nunca mueve `:main` hacia atrás).
     En la VPS la baja Podman (ADR-0045).
   - **Sin GitHub Actions** nada de esto corre y no se publica ninguna imagen: el administrador construye la versión en el
     servidor con `deploy/build-here.sh` (ADR-0032 §11), con este mismo `Dockerfile` y los mismos argumentos
     (`VERSION`, `BUILD_NUMBER`, `PUBLIC_DEMO_URL`): si cambian en `imagen.yml`, cambian también ahí. Esa imagen no se
     publica ni se firma, y la regla de la firma no cambia para ninguna otra.
   - **Producción: el canal `:estable`** (`.github/workflows/publicar.yml`, «Pasar a producción»; RNF-18). Lo arranca el
     responsable a mano:
     1. toma la versión que **corre en pruebas en ese momento** (se la pregunta), comprueba su firma y escribe qué agrega a la última
        aprobada: los títulos de los cambios y si cambia la base;
     2. el ambiente `produccion` de GitHub espera la **aprobación de su revisor**. Sin ella no corre nada ni se entregan los
        secretos; si el ambiente no tiene revisor, o no se pudo armar el resumen, el paso 1 falla. Una corrida nueva cancela las que
        quedaron esperando;
     3. aprobada, firma **el mismo digest** con la identidad de este workflow en `main` (anotaciones `commit`, `canal=estable` y
        `orden`, la hora), mueve `:estable`, avisa a producción por su propio tema y espera su salud.
     No construye nada. El servidor exige **las dos firmas**, así que mover la etiqueta, o publicar desde otra rama, no alcanza; y
     que la aprobación sea **posterior al último cambio de versión hecho ahí**, así que ni un reinicio, ni un aviso repetido, ni una
     aprobación vieja mueven nada. Una versión aprobada que no arranca vuelve sola y no se reintenta: se aprueba de nuevo.
   - Las pruebas y dónde corre cada una: ADR-0046.

## Justificación
- **Seguridad:** el workflow tiene los permisos justos y no ejecuta acciones que puedan cambiar sin aviso;
  la imagen no corre como root.
- **Disponibilidad (RNF-17):** una recarga obligada no pierde la venta en curso; sin corte desde producción.
- **Agentes:** un workflow nuevo con un solo propósito; una regla de versión en un archivo.
- **Disco (RNF-27):** la imagen base más chica que sirva.

## Lo que se pierde
- El proceso de actualización es complejo.
- Volver a antes de una migración pierde lo cargado desde entonces. La página de la aprobación lo avisa antes.
- **La firma de la aprobación no prueba que alguien aprobó.** Prueba que la hizo `publicar.yml` desde `main`; el certificado no dice
  que el ambiente `produccion` haya esperado a su revisor. Quien pueda escribir en `main` puede sacarle ese paso al archivo y firmar
  cualquier versión publicada. **Hoy `main` no está protegida,** así que eso incluye a toda cuenta, token o agente con permiso de
  escritura en el repositorio. Proteger `main` lo cierra; es una decisión pendiente del responsable
  ([análisis](../analisis/instalacion-facil.md), «El día, en orden»).
- Quien administra el repositorio puede aprobar, sacar el revisor o la protección: vale lo que vale esa cuenta, con su verificación en
  dos pasos.
- Un cambio que rompe el contrato y no sube el número se descubre en uso; lo cubre la revisión del PR.

## Se revisa si
Se termina el MVP (revisión a fondo del proceso de actualización, pedida por el responsable), o un
despliegue falla por una migración dos veces en un mes.
