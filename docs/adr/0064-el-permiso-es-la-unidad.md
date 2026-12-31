# ADR-0064 — El permiso es la unidad: roles de fábrica, y dos roles protegidos con permisos

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-31
- **Requerimientos relacionados:** RF-US-15 a RF-US-20, RF-US-29, RF-US-32, RF-US-37, RF-US-38, RF-RS-45, RF-AN-04, CU-19,
  [permisos.md](../requerimientos/permisos.md). Reemplaza partes de [ADR-0047](0047-roles-y-permisos.md) (§2, §5 y §6)

## Decisión
1. **El permiso es la unidad.** Un rol es solo un nombre para un grupo de permisos que tiene sentido que alguien tenga
   juntos. Una persona es un grupo de roles, y puede hacer y ver **exactamente la suma** de sus permisos: ninguno resta.
   - Ninguna pantalla, ruta, aviso ni texto pregunta qué rol tiene alguien; pregunta «¿tiene este permiso?» (`allow`, `canDo`).
     Un chequeo (`tools/checks/roleIds.mjs`) falla si se compara o se busca el id o el nombre de un rol, o se importa
     `protectedRoles`, fuera de las carpetas de los roles.
   - **La única excepción** que tiene la identidad de un rol: Administrador y SuperAdministrador están protegidos. Y se
     expresa también con permisos (`fixed.giveAdmin`, `fixed.giveSuperAdmin`, `fixed.editAdmin`, `fixed.removeAccount`),
     exclusivos del SuperAdministrador y con la huella. Un solo archivo lo sabe: `src/shared/roles/protectedRoles.ts`.
2. **SuperAdministrador:** todo lo que trae Administrador y, además, los permisos exclusivos (la infraestructura: claves de
   servicios, Drive, Gmail del negocio, copias, actividad, seguridad). Sale del código (`alwaysGrants`), sin filas: nadie lo
   edita, y un permiso exclusivo nuevo ya es suyo. Si alguien le saca un permiso al rol Administrador, él lo conserva.
3. **Quien administra da cualquier otro rol**, a cualquiera y a sí mismo, también con permisos que no tiene.
   - Dar o quitar un rol pide solo «Dar roles» (a otros) o «Darse roles» (a uno). Desaparece «Roles de un Administrador».
   - Armar un rol pide «Roles». Poner en él un permiso que uno **no tiene** pide además «Dar roles» y «Darse roles»
     (`canDelegate`, 403 `not_own_permission`): lo que se pone en un rol le llega a quien lo tiene, que puede ser uno mismo.
     Sin eso, «Roles» solo alcanzaría para darse todo.
   - Un permiso exclusivo no entra en ningún rol, lo pida quien lo pida (400 `exclusive_permission`).
   - **Quién administra lo decide un SuperAdministrador.** Los permisos para administrar personas y roles (`users.manage`,
     `users.roles`, `users.rolesSelf`, `roles.manage`) llevan la marca `guarded` en el catálogo. Ponerlos o sacarlos de un rol, y
     cambiar, renombrar, borrar, dar o quitar un rol que tiene alguno, pide lo mismo que Administrador (`fixed.editAdmin`,
     `fixed.giveAdmin`), y quitar la cuenta de quien lo tiene, `fixed.removeAccount`. Es una marca del permiso: el módulo mira
     qué da el rol, dentro de la transacción que escribe, no qué rol es. Un rol que ya los tenía los conserva.
   - Los permisos de sueldos dejan de ser «reservados»: van con RRHH y Contador, y los da quien da roles (RF-RS-45).
     Llevan la marca `provenGiving`: dar un rol que tiene alguno, o sumárselo a un rol que alguien ya tiene, pide la huella
     justo antes (403 `confirm_needed`, en el servidor); quitarlos, no.
4. **Roles de fábrica (RF-US-37):** la instalación trae Encargado, Gerente, Contador y RRHH (`src/shared/roles/factoryRoles.ts`).
   Una migración los crea **una vez**, con un id cualquiera: desde ahí son de la gente, y el código no los vuelve a reconocer.
   - Uno borrado no vuelve al arrancar. Uno cuyo nombre ya usa otro rol no se crea, y el que estaba queda como estaba.
   - **Quien ya estaba no pierde nada:** la migración solo agrega filas. Quien tenía «Parámetros» recibe los dos en que se
     partió; el Administrador que ya existía suma las anomalías del negocio y las sugerencias.
5. **`params.edit` se parte en dos.** «Parámetros del negocio» (`params.business`: porcentajes, recargos, ventas, stock, compras,
   avisos, categorías de costos fijos y horario) y «Parámetros del sistema» (`params.edit`, con el mismo id: procesos y datos
   públicos). Cada parámetro declara el suyo por su grupo; el servidor manda y acepta solo los de los permisos que se tienen.
6. **Borrar un rol dice quién pierde qué,** persona por persona. La pantalla manda cuántos mostró (`people`) y quiénes (`holders`; vacío,
   nadie; `null`, quien no ve la lista de correos). Si ahora lo tiene otra gente, el servidor no lo borra (409 `role_changed`).
7. **Al actualizar,** el Administrador que ya existía recibe solo lo nuevo, no lo que un SuperAdministrador le sacó. Si hay roles armados
   que administran personas o roles, los SuperAdministradores ven un aviso en Usuarios con sus nombres (`guardedRoles`): con «Dar
   roles» o «Darse roles» ahora se da cualquier rol del negocio.
8. **«Qué puede hacer» (RF-US-38) no calcula nada propio.** `accessOf` (módulo `access`) usa las dos funciones con las que se decide cada pedido
   (`readGrants` y `grantedPermissions`), y le pregunta a la misma, rol por rol, qué da cada uno. Una prueba compara lo que muestra con lo
   que el servidor deja hacer, permiso por permiso, con cada rol de fábrica y con mezclas.
   - Pide `users.access`, exclusivo: sale del código, así que una instalación que ya andaba lo tiene sin migración.
   - `GET /api/admin/userAccess` se pide por el `id` de la cuenta (nunca por el correo: la dirección de un pedido puede quedar en un registro), que la
     lista de correos trae solo para quien tiene ese permiso. Manda solo el nombre, los roles y lo que puede; lo que no puede es el resto del catálogo, que la pantalla ya tiene.
   - El evento `userAccessChanged`, sin decir de quién, llega solo a quien puede mirar; la pantalla vuelve a pedir, y también al volver a verse (escondida no tiene canal).
   - Es una lectura: no pide la huella ni queda en Actividad ([ADR-0050](0050-auditoria.md), RF-AU-03).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Dar permisos que uno no tiene | **Con «Dar roles» y «Darse roles»** | Quien administra puede armar el rol que haga falta sin vender ni ver sueldos | Quien administra puede darse cualquier permiso del negocio: es lo decidido, y queda en Actividad |
| | Nadie da más de lo que tiene (lo de antes) | No hay forma de darse poder | Obligaba al Administrador a tener lo que solo quería repartir |
| Roles de fábrica | **Filas que crea una migración, con id cualquiera** | Son roles como los demás; nada en el código puede preguntar por ellos | Un cambio de fábrica no llega a quien ya instaló |
| | Roles fijos en el código | Se actualizan solos | No se podrían cambiar ni borrar |
| SuperAdministrador | **Lo de Administrador, por lista en el código** | No cambia aunque alguien edite el rol Administrador | Un permiso sumado a mano al rol Administrador no le llega (se lo puede dar) |

## Justificación
- **Seguridad (1):** la suma de permisos se lee en el servidor en cada pedido; los dos roles protegidos siguen pidiendo un
  permiso exclusivo y la huella; quién actúa se vuelve a leer dentro de la transacción que escribe.
- **Batería y datos (2):** sin pedidos nuevos.
- **Simpleza (5):** una sola pregunta en toda la aplicación, y tres reglas menos en el módulo.

## Consecuencias
- Una sesión robada de quien administra alcanza para darse un rol del negocio sin huella; no uno con sueldos, ni uno que
  administre personas o roles. Queda en Actividad.
- «Darse roles» solo, sin «Dar roles», alcanza para darse cualquier rol ya armado que no sea de los dos protegidos ni administre personas o roles, y uno con
  sueldos, con la huella.
- Quien administra no puede hacer a otro como él, ni con un rol propio: eso lo decide un SuperAdministrador.
- Volver a la versión de antes encuentra todas sus filas; los permisos nuevos se ignoran (`withNeeds`).

## Se revisa si
El responsable pide que otros permisos pidan la huella al darlos, o que haya permisos que resten.
