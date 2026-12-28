# Estado de GestiónEquipos Front

Actualizado: **21 de noviembre de 2026**.

El frontend ya tiene los catálogos principales, selección múltiple de equipos, recibos, consulta de movimientos, instalaciones en móviles y ABM de accesorios. Falta completar la integración con la máquina de estados del back y las operaciones generales de stock de accesorios, además de probar el circuito completo con datos de desarrollo.

Este estado corresponde al código local de React y a los contratos disponibles en el repositorio vecino `GestionEquipos`. “Implementado” significa que existe la pantalla y su llamada a la API; no significa que esté validado en producción. Incluye avances presentes en el código aunque se hayan realizado fuera de este chat.

## 1. Objetivo y decisiones del sistema

El sistema busca identificar cada equipo de comunicaciones, su propietario, quién lo tiene a cargo, su custodia, ubicación y disponibilidad, conservando qué ocurrió, cuándo y con qué respaldo. Esa trazabilidad es necesaria ante pérdidas, reposiciones y responsabilidades patrimoniales.

- Los handys se entregan a dependencias; las bases pueden estar en dependencias o instaladas en móviles asociados a una dependencia.
- Propietario, cargo y custodia son conceptos distintos. No se debe deducir uno a partir de otro en el front.
- Los recibos agrupan equipos; al completarse generan movimientos individuales e inmutables en el back.
- Los accesorios se administran por cantidades. Disponible representa el stock del centro de despacho (con varios centros, cada uno tiene el suyo); operativa representa unidades en uso. Los componentes instalados forman parte de las existencias operativas de su dependencia.
- La baja lógica de un registro y la baja de unidades del stock son operaciones diferentes.
- El ID lógico del equipo (`identiLogico`) es el identificador que necesita ver el operador. `idEquipo` sigue siendo la clave interna para consultas y operaciones.
- Las observaciones de las entidades se guardan como historial, con fecha y autor. Sus textos no se muestran en las cards de catálogo; se consultan desde la acción de observaciones o al editar, según la entidad.
- Eventos maneja días, sin horario. En móviles, el dato principal de la tarjeta es el RO.

## 2. Funcionalidades implementadas

### Acceso y administración

| Módulo | Qué está implementado | Acceso en el front |
| --- | --- | --- |
| Inicio de sesión | Legajo y contraseña contra la API, JWT, recordar sesión, cierre de sesión y tratamiento de expiración/401. | Login público; aplicación con sesión. |
| Usuarios | Alta vinculada a efectivo, edición de rol, cambio de contraseña, baja y reactivación desde Editar. | Admin. |
| Dependencias | Listado, búsqueda, formularios, baja/alta y observaciones. | Consulta con sesión; modificación Admin. |
| Efectivos | Listado, búsqueda, formularios y baja/alta. | Consulta con sesión; modificación Admin. |
| Localidades y eventos | Alta, edición y baja lógica, búsqueda y estado. Eventos muestra fechas sin hora. | Consulta con sesión; modificación Admin. |
| Modelos de móvil y equipo | Catálogos con alta, edición, baja lógica y acceso a observaciones. | Consulta con sesión; modificación Admin. |
| Móviles | Alta, edición, baja/alta, modelo y dependencia, RO como título y observaciones. Acceso a la instalación. | Consulta con sesión; modificación Admin. |

Las rutas usan `ProtectedRoute`; recibos, movimientos, usuarios, mantenimientos y seguridad agregan `RoleRoute` para Admin. Otras pantallas permiten consultar y restringen las acciones de escritura. Los permisos definitivos deben seguir siendo comprobados por la API.

La pantalla Seguridad muestra información de la sesión y sus claims. No es una auditoría de todas las acciones del sistema. No se implementó renovación automática del token.

### Equipos y selección múltiple

- ABM con serie, modelo, tipo de instalación, identificador lógico, alias, programación, propietario, cargo y custodia.
- Búsqueda y filtros de catálogo; estados y datos relacionados consultados desde la API.
- Baja lógica y botón de alta para reactivar.
- Búsqueda por serie exacta para lectora: si existe, muestra el equipo; si no existe, permite al administrador iniciar el alta con la serie cargada.
- Pantalla de selección múltiple con búsqueda por serie parcial, modelo y dependencia, paginación, selección por fila y selección de los disponibles de una página.
- Conservación de la selección entre filtros y páginas; se pierde al salir de la pantalla. La disponibilidad proviene del back.
- Preparación de un recibo a partir de los equipos seleccionados.
- Acceso al historial de móviles donde estuvo instalado cada equipo.

### Recibos

- Listado paginado con filtros de estado y tipo, y detalle del comprobante.
- Creación desde la selección de equipos, con tipo, dependencias origen/destino, efectivo de entrega opcional y número externo opcional.
- Número interno generado por el back; React no lo calcula.
- Estados visibles: **Pendiente**, **EnProceso** y **Completado**.
- Botón de entrega que exige seleccionar quién entrega; botón de completar que exige quién recibe.
- Búsqueda de efectivos por legajo y selección explícita del resultado.
- Agregar o quitar líneas mientras esté Pendiente o EnProceso. Completado no admite edición desde la pantalla.
- Detalle e impresión con serie, marca, modelo, alias e ID lógico. Si faltan datos en el recibo, se consulta el equipo para completarlos; un error de esa consulta no oculta todo el recibo.
- Impresión en cualquier estado, con aviso cuando todavía no hay movimientos aplicados. El recibo manual/número externo se imprime únicamente si tiene contenido.
- Acceso al listado de movimientos filtrado por el recibo.
- **Reparaciones** (Operaciones): lista los equipos que están en Técnica, Radiomóvil o Laboratorio LP, con los días que llevan, y permite abrirles una **ficha**: falla informada, técnico, diagnóstico, trabajo realizado y repuestos. Al cerrarla se indica el resultado; se puede imprimir y volver a abrir la última. La ficha **no cambia el estado del equipo**: las salidas de reparación siguen pendientes de la respuesta de Patrimonial. La modifica un administrador; el resto la consulta.
- **Categorías de bienes** (Catálogos, administrador): cada modelo pertenece a una. Mientras haya una sola, Equipos y Modelos se ven igual que antes; con más de una agregan columna, filtro y selector. En las categorías sin datos de radio no se piden alias, ID lógico, programación ni tipo de instalación.
- **Responsable persona**: en las categorías que lo llevan, la ficha del equipo muestra quién lo tiene a su nombre, con historial, y Personal policial muestra los bienes de cada efectivo. Las radios no lo llevan.
- **Talleres** (Administración): indica qué dependencia es Radiomóvil y cuál recibe lo del Laboratorio LP (Suministros). Son áreas del Ministerio, únicas para todos los centros; el recibo propone ese destino. La cambia quien ve todos los centros. Requiere la API con `20261228_talleres_y_estados_sin_ciudad.sql`.
- **Centros de despacho** (Administración): muestra los centros con sus cantidades, convierte una dependencia en centro y pasa dependencias de un centro a otro, de a varias. Antes de confirmar avisa qué equipos y accesorios tienen en uso: esos siguen siendo del centro que los entregó. Sólo lo modifica quien ve todos los centros. Con más de un centro, el listado de equipos permite filtrar por centro y elegirlo en el alta.
- **Transferencia entre centros** (tipo 32), con equipos y accesorios. Se inicia desde la selección de equipos o con «Enviar a otro centro» en un accesorio. La prepara y entrega el centro de origen; el de destino la ve marcada «Para recibir» y confirma. Requiere la API con `20261228_transferencia_entre_centros.sql`; con un solo centro no aparece.

**Integración pendiente:** el flujo de completar todavía envía solamente `idEfectivoRecibe`. No consulta `opciones-completado` ni permite elegir estados de destino por equipo. Por eso no debe considerarse terminado frente al contrato actual del back.

### Movimientos de equipos

- Listado paginado de solo lectura, con filtros por serie, código de tipo y fechas.
- Consulta de los movimientos de un recibo desde su detalle.
- Detalle con equipo, fecha, tipo, observaciones, documentos asociados y número/fecha Asset cuando existen.
- Enlace al recibo de origen, si corresponde.

Todavía no hay formulario para registrar un movimiento sin recibo, elegir su estado de destino ni cargar posteriormente el número Asset. Los estados origen/destino/retorno nuevos del back tampoco están incorporados en los tipos y vistas actuales del front.

### Instalaciones en móviles

- Consulta del estado de instalación: sin instalar, parcial o completa, con componentes faltantes.
- Instalación y retiro de equipos; selección entre los disponibles que informa la API.
- Configuración de cantidades obligatorias e instalación de componentes.
- Retiro de componentes al centro como disponibles o QRT.
- Desinstalación total indicando las cantidades QRT.
- Selección de documento de respaldo y observaciones de la operación; el documento se exige al retirar componentes.
- Historial de equipos del móvil y operaciones registradas.
- Aviso para instalaciones anteriores pendientes de conciliación.
- Plantillas de componentes obligatorios por modelo de móvil, edición y aplicación explícita a un móvil. Aplicar la plantilla cambia requisitos, no instala piezas ni mueve stock.

Las consultas están disponibles con sesión; las acciones de modificación se presentan a Admin. Falta la prueba completa de estas pantallas con stock, documentos y móviles reales de desarrollo.

### Accesorios y documentos

- ABM de accesorios con tipo, marca, modelo y detalle.
- Búsqueda y filtros por tipo y estado.
- Cantidades visibles: total, operativa, disponible, QRT, sumariado y baja. El formulario del catálogo no las modifica.
- Baja lógica del catálogo; los accesorios inactivos no se editan ni reactivan con el contrato actual.
- Resolución de QRT: reparación a disponible o baja definitiva, indicando cantidad y documento de respaldo.
- Selector reutilizable de documentos existentes, con búsqueda y datos para distinguir recibos similares.

El selector de documentos no constituye un ABM documental. No hay pantalla de creación o carga de archivos adjuntos.

## 3. Qué falta, en orden de prioridad

### Prioridad 1 — Alinear el circuito central con el back

| Pendiente | Trabajo necesario en React | Dependencia |
| --- | --- | --- |
| Completar recibos con estados | Consultar `GET /api/Recibos/{id}/opciones-completado`, mostrar opciones por equipo y enviar `estadosDestino` cuando corresponda. Ante un 409, refrescar opciones y pedir revisar la elección. | Contrato disponible; reglas finales aún en revisión en el back. |
| Movimientos sin recibo | Consultar `GET /api/Movimientos/opciones` y registrar con `POST /api/Movimientos`, documentos y destino permitido. | Matriz funcional validada; no inventar transiciones desde React. |
| Mostrar trazabilidad de estados | Incorporar origen, destino y retorno en detalle de movimientos y recibos. | Campos documentados por el back. |
| Tipo de instalación opcional | Adaptar tipos TypeScript, formulario y validaciones: el back acepta `IdTipoInstalacion` nulo, pero el front aún lo exige. | Diferencia confirmada en el código actual. |
| Edición de cargo/custodia | Acordar cuándo se permite editar directamente y cuándo debe exigirse recibo/movimiento. El formulario actual permite cambiar esos campos. | Decisión de negocio y validación del back para preservar historial. |

El [estado del backend](../../GestionEquipos/docs/estado-proyecto.md), actualizado también el 21/11/2026, indica que falta consolidar la matriz de estados: destinos múltiples, entradas/salidas de Radiomóvil y efectos de cada acción sobre cargo, custodia, propietario y disponibilidad. No conviene fijar esas reglas en el front antes de cerrar la definición.

También falta precisar el circuito de préstamos temporales a eventos y su período de vigencia. Tener un ABM de eventos no significa que esa asignación temporal esté integrada.

### Prioridad 2 — Completar stock de accesorios

Desde el detalle de un accesorio, un administrador puede **ingresar unidades**, **entregarlas a una dependencia** (permanente o temporal) y **devolverlas al centro**. Las tres piden un documento de respaldo, que también se puede cargar ahí mismo (`POST /api/Documentos`). La devolución ofrece sólo las dependencias que tienen unidades y cuántas están libres (`GET /api/Accesorios/{id}/dependencias`). Estos dos endpoints son nuevos: hay que instalar la API antes que la web. Quien ve todos los centros elige primero uno en «Stock de».

En **Accesorios → Historial** (`GET /api/MovimientosAccesorios`) están todas las operaciones de stock, con filtros por accesorio, dependencia, operación y fecha. En **Dependencias**, el botón «Accesorios» muestra lo que tiene cada una (`GET /api/Dependencias/{id}/accesorios`).

Las unidades instaladas se retiran mediante el circuito de instalaciones. Las solicitudes de stock confirmadas generan operaciones nuevas; ante una respuesta incierta, no se debe reenviar automáticamente el POST, porque el contrato de accesorios indica que todavía no hay claves de idempotencia.

### Prioridad 3 — Consultas y experiencia del operador

- **Dashboard:** usa datos de la API, pero conserva equivalencias fijas de estados (`idEstado` 1–4) y el campo anterior `tipoInst`. Debe adaptarse a `idTipoInstalacion` y al catálogo vigente; sus indicadores no están validados contra la nueva máquina de estados. También quedan textos fijos sobre marcas/modelos.
- **Búsqueda por legajo:** la interfaz ya existe, pero descarga efectivos y filtra localmente. Para muchos efectivos debe consumir una búsqueda del servidor. El alta de usuarios todavía usa un desplegable de efectivos.
- **ID lógico e historial:** el detalle del recibo aún no declara `identiLogico` en el DTO del back revisado. Se resuelve consultando el equipo actual. Definir si los recibos impresos deben conservar una fotografía histórica de esos datos.
- **Instalaciones:** algunas filas de operaciones todavía muestran IDs de equipo, documento y responsable. Mejorar con serie/ID lógico, nombre y enlaces cuando el contrato lo permita.
- **Filtros de movimientos:** desde la tarjeta del equipo se llega a todos sus movimientos (`/movimientos?idEquipo=`).
- **Asset:** el detalle permite consultarlo, no registrarlo ni listar cargas pendientes. Confirmar el contrato de escritura antes de conectar esa operación.
- **Documentos:** decidir el alcance de la gestión independiente de documentos y adjuntos; actualmente solo se seleccionan existentes.
- **Mantenimientos:** la ruta existe, pero muestra que el módulo no está integrado con la API.
- **Fotos de móviles:** idea futura, sin implementación actual.

### Prioridad 4 — Validación y preparación de entrega

- Ejecutar la pasada manual de la sección siguiente con Admin y User.
- Agregar pruebas de integración y de navegador para los circuitos importantes, especialmente estados, instalaciones y stock. Las pruebas actuales no los recorren completos.
- Revisar doble envío, cancelación de diálogos durante operaciones y resultados inciertos en las nuevas pantallas de QRT/instalaciones.
- Resolver las advertencias actuales del analizador de código.
- Validar impresión de recibos largos y visualización en pantallas pequeñas.
- Validar el despliegue: existen Dockerfile, Compose y Nginx, pero su presencia no acredita una publicación funcionando. La URL de la API se incorpora al compilar; revisar URL, HTTPS y CORS del entorno destino.
- Ordenar y versionar los cambios: la carpeta local tiene numerosos archivos modificados y nuevos. Este estado no acredita que estén confirmados en Git, publicados o desplegados.

## 4. Verificaciones del 21/11/2026

| Verificación | Resultado | Alcance |
| --- | --- | --- |
| `npm run build` | Correcta. | Compilación TypeScript y generación de producción con Vite. |
| `node --test tests/accesorios.test.mjs tests/recibos.test.mjs` | 17 pruebas aprobadas. | Reglas de recibos y contratos de servicios con respuestas simuladas; ABM de accesorios sin enviar stock. |
| `npm run lint` | Finaliza con 9 advertencias. | Principalmente actualizaciones de estado en efectos y exportaciones mezcladas de componentes/utilidades. |
| Circuito autenticado contra API y base | Pendiente en esta revisión. | No se probaron entregas, movimientos de stock ni escrituras reales para elaborar esta documentación. |
| Impresión, Docker y despliegue | Pendiente de validación específica. | No cubiertos por la compilación ni por las 17 pruebas. |

Los tests usan respuestas simuladas deliberadamente para verificar contratos. Eso no significa que las pantallas operativas carguen registros de demostración. Las consultas revisadas consumen la API; los módulos no integrados se indican como pendientes.

## 5. Pasada manual sugerida

Usar una base de desarrollo y datos identificables de prueba. Marcar cada punto al verificarlo; los siguientes ítems no están dados por aprobados.

- [ ] Entrar como Admin y User; abrir rutas restringidas directamente, cerrar sesión y comprobar token vencido.
- [ ] Crear/editar datos base; probar baja y alta solamente en las entidades que la admiten; comprobar filtros y errores de validación.
- [ ] Crear una entidad con observación y agregar otra; comprobar autor/fecha e historial sin texto de observaciones en las cards.
- [ ] Buscar una serie existente con lectora y una inexistente; comprobar que un fallo de red no se interpreta como “no existe”.
- [ ] Seleccionar equipos en distintas páginas, cambiar filtros y quitar seleccionados; comprobar duplicados y motivos de no asignabilidad.
- [ ] Crear recibo Pendiente, agregar/quitar equipos y registrar entrega por legajo. Completar después de integrar las opciones de estado; comprobar bloqueo de edición y movimientos por línea.
- [ ] Revisar cargo, custodia y estado luego de cada operación, de acuerdo con la matriz aprobada. No tomar solo el mensaje de éxito como prueba del resultado patrimonial.
- [ ] Imprimir recibos en los tres estados, con/sin número externo, ID lógico distinto al ID de tabla y suficientes equipos para ocupar varias páginas.
- [ ] Abrir movimientos desde un recibo, probar filtros, paginación, documentos y datos Asset existentes.
- [ ] Configurar una plantilla, aplicarla a un móvil, instalar y retirar equipo/componentes; revisar faltantes e historial.
- [ ] Probar retiro QRT, desinstalación total y resolución de QRT con documento; verificar existencias después de cada operación.
- [ ] Al integrar stock: ingresar 10 accesorios, asignar 3 y devolver 2; comprobar total 10, disponible 9 y operativo 1, con historial. Probar cantidad insuficiente sin cambios parciales.
- [ ] Comprobar respuestas 400/401/403/404/409, API caída y reintentos sin duplicar operaciones.

## 6. Cómo ejecutar y diagnosticar el entorno

Iniciar el back desde Visual Studio y comprobar el Swagger de esa ejecución. Luego, en una terminal del frontend:

```powershell
cd C:\Users\Usuario\source\repos\GestionEquipos-front
npm run dev -- --host localhost --port 3000 --strictPort
```

Abrir `http://localhost:3000/` y dejar esa terminal abierta. Se eligió 3000 porque en una sesión anterior 5173 pertenecía al proyecto de Quejas. No se asume que hoy haya un servidor levantado ni que esos puertos estén libres.

- Si indica **Port 3000 is already in use**, verificar qué aplicación está corriendo. Si es GestiónEquipos, usar esa instancia; no iniciar otra ni cerrar procesos de otros proyectos.
- También se puede usar 5173 cuando esté libre y permitido por CORS. `--strictPort` evita que Vite cambie silenciosamente a otro puerto.
- Si abre otro proyecto, comprobar carpeta de la terminal y URL que informa Vite.
- La variable local `VITE_API_BASE_URL` revisada apunta a `https://localhost:44334/api`. Debe coincidir con la ejecución real del back. El puerto de la API es distinto del puerto del frontend.
- `.env.example` todavía indica otro puerto como ejemplo. No copiarlo sobre `.env` sin ajustar la URL. Reiniciar Vite después de cambiar variables de entorno.
- Si falla el login por conexión, revisar API, certificado HTTPS y que CORS admita el origen exacto del front. `localhost` y `127.0.0.1` son orígenes distintos.
- El 405 que apareció en el listado de recibos se diagnosticó en una ejecución anterior cuyo Swagger tenía POST pero no GET para `/api/Recibos`, aunque el GET ya existía en el código. En ese caso corresponde recompilar/reiniciar la instancia correcta del back, no cambiar GET por POST en React.

## 7. Referencias para continuar

| Tema | Código / contrato |
| --- | --- |
| Rutas y permisos | [AppRouter](../src/routes/AppRouter.tsx), [ProtectedRoute](../src/routes/ProtectedRoute.tsx), [RoleRoute](../src/routes/RoleRoute.tsx). |
| Catálogos | [CatalogPage](../src/components/common/CatalogPage.tsx). |
| Recibos | [Servicio](../src/features/recibos/services/recibosService.ts), [contrato del back](../../GestionEquipos/docs/api-recibos.md). |
| Equipos y selección | [Servicio](../src/features/equipos/services/equiposService.ts), [contrato del back](../../GestionEquipos/docs/api-equipos.md). |
| Movimientos | [Servicio](../src/features/movimientos/movimientosService.ts), [contrato del back](../../GestionEquipos/docs/api-movimientos.md). |
| Accesorios | [Pantalla](../src/features/accesorios/AccesoriosList.tsx), [catálogo](../../GestionEquipos/docs/api-accesorios.md), [stock por dependencia](../../GestionEquipos/docs/api-accesorios-dependencias.md), [historial](../../GestionEquipos/docs/api-historial-accesorios.md). |
| Instalaciones | [Servicio](../src/features/instalaciones/instalacionesService.ts), [instalaciones](../../GestionEquipos/docs/api-instalaciones.md), [plantillas](../../GestionEquipos/docs/api-plantillas-instalacion.md). |
| Documentos | [Selector](../src/features/documentos/DocumentoSelector.tsx), [contrato](../../GestionEquipos/docs/api-documentos.md). |
| Reglas pendientes del back | [Estado del backend](../../GestionEquipos/docs/estado-proyecto.md). Su documento de máquina de estados se declara intermedio, no matriz final. |

Los enlaces al backend suponen ambas carpetas hermanas: `GestionEquipos-front` y `GestionEquipos`.
