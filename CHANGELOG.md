# CHANGELOG — SGC Portal OOMAPASC de Cajeme

> Timeline append-only. Entradas nuevas **arriba**, nunca se borra ni reordena el historial.

## 2026-12-17 — Listas de AC y PM abren con el área del usuario
- Acciones correctivas: nuevo filtro de Área (Mejoras ya lo tenía).
- Ambas listas abren filtradas al área del usuario (auditores y encargados); el SGC (Super Admin y Admin) abre con todas. Se cambia o limpia el filtro cuando se quiera; si el área no tiene registros, un botón lleva a "todas las áreas". `areaFiltroInicial` en `constants/areas.js` (prueba).

## 2026-12-14 — Fases de AC/PM con fecha y responsable; evidencia adicional pedida por el auditor
- "Seguimiento y fechas" (AC y PM) con 5 fases: Apertura (aprobó) · Solicitud de cierre (solicitó) · Asignación de auditor (auditor y quién asignó) · Revisión del auditor (quién dictaminó y resultado, o "en revisión" con solicitudes) · Cierre (quién cerró). El dictamen ahora guarda `fecha_dictamen`, `dictaminado_por` y `cerrado_por`.
- Evidencia adicional: en revisión, el auditor asignado (o el SGC) escribe qué falta; el servidor lo registra en la AC/PM (`solicitudes_evidencia`) y avisa por correo al responsable del área, quien le ayuda y el equipo (destinatarios calculados en el servidor). Mientras está pendiente, el área puede agregar evidencia; con «Ya agregué la evidencia» se avisa al auditor. Todo queda en la bitácora. `POST /api/v1/notificaciones/evidencia`, lógica en `avisos_motor.aviso_evidencia` (prueba).

## 2026-12-14 — Riesgos y oportunidades más fáciles de capturar
- Matriz por área (SGC): tabla de unidades (riesgos, oportunidades, altos, por completar, situación) paginada; "Abrir matriz" la muestra a lo ancho con botón "Todas las unidades". Antes eran tarjetas desplegables con la matriz dentro.
- Matriz del área: una sola tabla de riesgos y oportunidades (columna Tipo, filtro Todos/Riesgos/Oportunidades, riesgos primero y del nivel más alto al más bajo); todo el renglón abre el detalle para desarrollarlo.
- Detalle: el plan de acción es una tabla (un renglón por actividad: qué, responsable, fecha, evidencia) en lugar de una tarjeta grande por actividad.

## 2026-12-11 — Evidencia en los resultados de indicadores
- Captura del resultado mensual: botón "Subir evidencia" a un lado del valor (`EvidenciaIndicador.jsx`). Acepta PDF, PowerPoint, Excel o foto (máx. 60 MB); se guarda en el resultado como `evidencia {archivo_id, nombre, kb}`.
- Si el resultado ya está cerrado para el área, puede agregar la evidencia que falte (no cambiarla); queda en la bitácora.
- Servidor (`archivos_service.convertir_a_pdf`): PowerPoint, Excel y Word antiguo se convierten a PDF con LibreOffice (perfil temporal por conversión, fuera del hilo principal) y pasan por el mismo antivirus, saneo y compresión. Imagen del contenedor con `libreoffice-impress-nogui`.

## 2026-12-11 — Interruptor por tema en Avisos por correo
- Configuración → Avisos por correo: interruptor por tema en la franja de color de cada sección (Plazos AC/PM: acciones, mejoras, aviso al auditor; Indicadores: indicadores, proyecto anual; Matriz). Solo Super Admin y la cuenta autorizada.
- Servidor: `avisos_calendario.normalizar` agrega `apagados`; la tarea diaria no envía ni resume los temas apagados (prueba). El interruptor anterior de la matriz queda unificado.

## 2026-12-11 — Bitácora completa de cambios de estado y fechas de seguimiento
- Causa: la solicitud de cierre, la asignación de auditor y los dictámenes cambiaban el estado de la AC/PM sin anotarlo en la bitácora (sí quedaba en el registro del servidor). Ahora todo cambio de estado de AC y PM se registra solo, con quién y el auditor asignado (`constants/movimientos.js`, prueba).
- Se guarda `auditor_asignado_por`; `recuperar_asignacion_auditor.py` lo recupera del registro del servidor para las ya asignadas y agrega el movimiento a la bitácora con su fecha real.
- Buscador de la bitácora: busca en todos los campos (folio, número, área, usuario, módulo), sin acentos y por palabras.
- "Seguimiento y fechas" (AC y PM): Apertura (quién aprobó) → Solicitud de cierre (quién) → Revisión del auditor (auditor y quién lo asignó) → Cierre (resultado). Sin "Creación" ni "Envío al SGC".
- Prueba de replanteo con fecha fija que caducó con el calendario: ahora usa una fecha lejana.

## 2026-12-04 — Módulos abren más rápido
- Causa: el servidor (0.1 s) no era el problema; cada módulo descargaba su código sin comprimir, sin caché y solo al hacer clic.
- `backend/main.py`: compresión gzip (≈70 % menos) y `/assets` (nombres con hash) en caché un año (`immutable`).
- `App.jsx`: al iniciar sesión, los 14 módulos se precargan en segundo plano (`requestIdleCallback`); si la precarga falla, el módulo se carga al abrirlo como antes.

## 2026-11-26 — Lista de acciones correctivas se adapta a la pantalla
- Tabla con anchos fijos (`table-fixed`): "No conformidad" toma el espacio restante (hasta 3 renglones); "Origen" del ancho de "Estado" y en letra menor; botón "Ver" solo con ícono. Ya no hay desplazamiento horizontal que esconda columnas.
- Con pantalla angosta o zoom (menos de 1280 px) la lista pasa a tarjetas (2 columnas en tableta) en lugar de cortar columnas; las tarjetas traen fecha de cierre y TODAS las opciones de la tabla (ver, cambiar fecha, correo, eliminar), para que nada quede escondido.
- Tabla de AC: los 4 botones (ver, cambiar fecha, correo, eliminar) en un cuadro de 2×2 dentro de "Acciones"; el de cambiar fecha sale de la columna de fecha.
- Lo mismo en Planes de Mejora: "Título" toma el resto del ancho (3 renglones), "Categoría" compacta.

## 2026-11-24 — Formatos de acciones correctivas importados al portal
- `backend/scripts/importar_formatos_ac.py`: pasa al portal los formatos OOMRSC-20 llenados en Excel (equipo, causas con la principal, contención, herramienta, actividades con replanteos y avance, revisión del auditor) y sus evidencias. Solo llena AC con formato pendiente; conserva folio, apertura, estado y fechas de seguimiento; bitácora del servidor con el registro anterior.
- Evidencias: antivirus + saneo/compresión de siempre; Excel/Word viejo/PowerPoint pasan a PDF. 16 folios, 85 archivos, 360 MB → 31 MB.
- Saneo de PDF: una `/OpenAction` que solo es un destino de página (la que escribe LibreOffice) se quita en vez de rechazar el PDF; las acciones reales siguen rechazándose (prueba nueva).
- `backend/scripts/cerrar_formato_ac.py`: AC#17/2025 (cerrada efectiva por el auditor) queda con formato completo y su actividad 4 como completada.
- AC#18/2026 cerrada EFECTIVA con el dictamen de Mariana Pérez Chávez (correo del 2026-11-19); `cerrar_formato_ac --dictamen` registra un dictamen emitido fuera del portal.
- Detalle de AC: sección **Expediente** (archivos con el folio, paginada) con opción de ligar un archivo a una actividad como evidencia.

## 2026-11-22T02:00Z · @claude-code · [UI] · Riesgos: pendientes operativos discretos en el Tablero (C23, parte 4)
- Línea plegada "Pendientes operativos" al inicio del Tablero (también cuando aún no hay nada aceptado): matrices del año sin enviar, en revisión SGC, planes de mejora vencidos o por vencer y riesgos por dictaminar. Se abre solo si se quiere ver el detalle; no se movieron pestañas ni contenido (pedido de @human: que no sea vistoso).
- Lógica pura `pendientesOperativos` (constants/riesgos.js) con prueba.
- Archivos: constants/riesgos.js, components/riesgos/PendientesOperativos.jsx, TableroRiesgos.jsx, RiesgosView.jsx
- Tareas STATE: C23 completa
- Deploy: SÍ

## 2026-11-22T01:00Z · @claude-code · [FEATURE] · Riesgos ligados a indicadores y acciones correctivas (C23, parte 3)
- Formulario del riesgo, sección 5 "Ligas (opcional)": indicadores del área que lo miden y acciones correctivas del área relacionadas (se eligen de catálogo; se quitan con un clic).
- La liga se ve del otro lado: en la captura mensual del indicador y en el detalle de la AC aparece "Riesgos y oportunidades ligados" con su nivel.
- Catálogo de indicadores extraído a `catalogoBase` (constants/catalogoIndicadores.js) para usarlo en Indicadores y Riesgos.
- Pruebas: riesgosArrastre.test.js (riesgosLigados). Probado en copia local de punta a punta.
- Archivos: constants/riesgos.js, constants/catalogoIndicadores.js, components/riesgos/FormRiesgo.jsx, components/riesgos/RiesgosLigados.jsx, components/acciones/AccionesDetalle.jsx, components/indicadores/IndicadoresView.jsx
- Tareas STATE: C23 (parte 3 de 4)
- Deploy: SÍ

## 2026-11-21T23:00Z · @claude-code · [FEATURE] · Riesgos: captura de la matriz en enero-febrero y solo las áreas la entregan
- Regla de @human: la matriz de cada año se captura en enero y febrero de ese año. Avisos automáticos: inicio (primer hábil de enero), recordatorios 15 y 5 días antes, día límite (último hábil de febrero) e incumplimiento (hábil siguiente). Fuera de ese periodo no sale nada. Se puede apagar y ajustar los recordatorios en Configuración → Avisos por correo.
- Solo las áreas entregan matriz (avisos, lista de matrices, cobertura del informe); la vista por dirección y organismo se arma con las de sus áreas. Una dirección con riesgos ya capturados (Dir. General, 2) sigue visible.
- Matriz del área: "Fecha límite de entrega" calculada (último hábil de febrero del año de la matriz).
- Pruebas: test_avisos_calendario.py, test_avisos_motor.py, constants/__tests__/unidades.test.js.
- Tareas STATE: C23 (parte 2 de 4)
- Deploy: SÍ

## 2026-11-21T21:00Z · @claude-code · [FEATURE] · Riesgos: fecha límite de entrega de la matriz y sus avisos (C23, parte 2)
- Configuración → Avisos por correo: sección "Entrega de la matriz de riesgos y oportunidades" (año, fecha límite, recordatorios N días antes). Sin fecha no se avisa nada (no se supone una fecha).
- Tarea diaria: tipo MATRIZ a las unidades (direcciones, subdirecciones y áreas) que no han enviado su matriz del año: recordatorios, día límite y aviso de incumplimiento (con copia a quien lo tenga activado). El mensaje invita a usar "Traer de AAAA".
- Matriz del área: etiqueta "Fecha límite de entrega: dd/mm/aaaa · faltan N días".
- Pruebas: test_avisos_calendario.py y test_avisos_motor.py.
- Archivos: backend/services/avisos_calendario.py, avisos_motor.py, backend/tareas/avisos_diarios.py, frontend/src/components/settings/AvisosCorreoPanel.jsx, riesgos/MatrizArea.jsx, buzon/AvisosAutomaticos.jsx
- Tareas STATE: C23 (parte 2 de 4)
- Deploy: SÍ

## 2026-11-21T19:00Z · @claude-code · [FEATURE] · Riesgos: traer los registros del año anterior con reevaluación anual (C23, parte 1)
- En la matriz del año nuevo (en captura), botón "Traer de AAAA (N)": ventana con los riesgos y oportunidades del año anterior del área (nivel, estado, plan); los cerrados como eficaces vienen sin marcar.
- La copia lleva descripción, causa, consecuencia, controles, proceso y contexto; la evaluación se rehace (ISO 9001 §6.1) y la anterior queda como referencia en el formulario. Ligada al original (origen_id) y no se trae dos veces.
- Pruebas: constants/__tests__/riesgosArrastre.test.js. Probado en copia local.
- Archivos: frontend/src/constants/riesgos.js, components/riesgos/MatrizArea.jsx, components/riesgos/FormRiesgo.jsx
- Tareas STATE: C23 (parte 1 de 4)
- Deploy: SÍ

## 2026-11-21T16:00Z · @claude-code · [UI] · Paginación en todas las listas que crecen
- Nuevo `usePaginado(lista)` en common/Paginacion.jsx (25 por página; vuelve a la página 1 al filtrar).
- Paginadas: listas de AC y PM (tabla y tarjetas móviles), Reportes de corrección, Aprobaciones, Buzón, Avisos automáticos, Configuración (usuarios y catálogo de áreas), Hallazgos de auditoría y Seguimiento de riesgos. Ya lo estaban: Indicadores, Control documental, Bitácora y Registro del servidor.
- Avisos automáticos: nombres de las etapas nuevas (aviso al auditor, recordatorios agregados, proyecto anual) y referencia "vence" también para PM.
- Sin paginar a propósito: tablas fijas o chicas (detalle de un registro, matrices, direcciones y procesos).
- Deploy: SÍ

## 2026-11-20T22:00Z · @claude-code · [FIX] · Bitácora: cada equipo devuelve los movimientos que el servidor perdió
- Lo registrado después del último respaldo (23:25) no estaba en ningún respaldo. Al iniciar sesión, el portal une la bitácora del servidor con la copia y los respaldos locales del navegador (`respaldo:sgc-bitacora-movimientos:*`) y sube lo que falte; el servidor solo agrega.
- Prueba: services/__tests__/unirPorId.test.js; probado de punta a punta en copia local.
- Archivos: frontend/src/services/estadoService.js
- Deploy: SÍ

## 2026-11-20T21:00Z · @claude-code · [FIX] · Bitácora de movimientos: ya no se pierden registros; recuperados 89 de los respaldos
- Causa: el movimiento de "inicio/cierre de sesión" se anotaba sobre la copia vieja del navegador antes de cargar la del servidor; al guardar, la fusión a 3 vías tomaba lo que faltaba como borrado. La bitácora se recortó varias veces (p. ej. 95 → 26 → 17).
- Servidor: la bitácora es evidencia y solo se le agregan registros (`solo_agregar`, CLAVES_SOLO_AGREGAR en routers/estado.py); nada se modifica ni se borra aunque llegue una copia recortada. Pruebas en test_fusion_estado.py y test_estado.py.
- Recuperación: backend/scripts/recuperar_bitacora.py une los movimientos de los respaldos diarios (11 al 20 de noviembre) sin borrar nada.
- Pantalla: al abrir otro día ya no se cierra y regresa al de hoy (se reiniciaba con cada actualización de usuarios en línea).
- Archivos: backend/services/fusion_estado.py, backend/routers/estado.py, backend/scripts/recuperar_bitacora.py, frontend/src/components/bitacora/PeriodosBitacora.jsx
- Deploy: SÍ

## 2026-11-20T18:00Z · @claude-code · [UI] · Bitácora de movimientos en Configuración, apilada por día/mes/año
- La Bitácora de Movimientos pasa de Control Documental a Configuración → "Bitácora" (Super Admin y Admin).
- Ya no es una lista de miles de renglones: se apila en días del mes en curso, meses cerrados del año y años anteriores; cada periodo se abre con 25 movimientos por página y la lista de periodos también se pagina. Filtros, indicadores, exportación CSV/PDF y detalle se conservan.
- Agrupación pura en `constants/periodos.js` (+test), componente `bitacora/PeriodosBitacora.jsx`.
- Archivos: frontend/src/components/bitacora/BitacoraView.jsx, PeriodosBitacora.jsx, settings/SettingsView.jsx, documentos/DocumentosView.jsx, constants/periodos.js
- Deploy: SÍ

## 2026-11-20T17:00Z · @claude-code · [UI] · Registro del servidor pasa a Configuración
- Nueva pestaña Configuración → "Registro del servidor" (solo Super Admin). Se quitó de la Bitácora de Control Documental, que sigue para todos los administradores.
- Archivos: frontend/src/components/settings/SettingsView.jsx, frontend/src/components/bitacora/BitacoraView.jsx
- Deploy: SÍ

## 2026-11-20T16:00Z · @claude-code · [UI] · Registro del servidor apilado por día/mes/año, paginado y solo para el Super Admin
- El registro del servidor (cambios de datos) solo lo ve el Super Admin (pantalla y servidor: `SOLO_SUPER_ADMIN`). La bitácora de movimientos sigue para todos los administradores.
- Se apila: días del mes en curso; los meses cerrados del año se juntan por mes; los años anteriores, por año. Cada periodo muestra sus totales y al abrirlo trae sus cambios en páginas de 25.
- Nuevo componente común `Paginacion` (regla del portal: tablas grandes siempre paginadas, sin scroll infinito).
- Servidor: GET /api/v1/estado/bitacora/servidor/grupos y /bitacora/servidor?grupo=&pagina=&por_pagina= ({total, filas}).
- Archivos: backend/services/bitacora_grupos.py (+test), backend/routers/estado.py, frontend/src/components/bitacora/BitacoraServidor.jsx, BitacoraView.jsx, components/common/Paginacion.jsx (+test)
- Deploy: SÍ

## 2026-11-19T21:00Z · @claude-code · [FEATURE] · Avisos por correo: plazos editables y acceso solo Super Admin + cuenta autorizada
- Configuración → "Avisos por correo" solo la ven y la cambian el Super Admin y la cuenta autorizada (gescobar); el servidor rechaza cambios de cualquier otro (`CLAVES_AVISOS` en flujo_reglas).
- Nuevos parámetros editables (clave sgc-config-avisos-parametros), con los valores acordados como base:
  - AC/PM: recordatorios N días antes (se pueden agregar/quitar), aviso el día que vence (sí/no), días para aviso de incumplimiento y para oficio de exhorto.
  - Indicadores: día del mes del aviso, recordatorio, fecha límite, incumplimiento y oficio, más recordatorios adicionales.
  - Días feriados: no sale correo y los plazos se recorren.
- Valores inválidos vuelven al valor base (la tarea nunca se queda sin calendario). Pruebas en test_avisos_calendario.py y test_estado.py.
- Archivos: backend/services/avisos_calendario.py, avisos_motor.py, backend/tareas/avisos_diarios.py, backend/services/flujo_reglas.py, frontend/src/components/settings/AvisosCorreoPanel.jsx, SettingsView.jsx
- Deploy: SÍ

## 2026-11-19T19:00Z · @claude-code · [FEATURE] · Avisos por correo en producción: destinatarios completos, folio y descripción, auditor y temas por administrador
- Recordatorios de AC y ahora también PM (15, 10, 5 días, vence hoy, incumplimiento): llegan al responsable del área y a quien le ayuda (catálogo de áreas), al equipo de trabajo registrado (buscado por nombre en Usuarios) y a los correos del registro que existan en Usuarios.
- Cada aviso incluye folio y descripción (no conformidad de la AC, situación actual del PM).
- Nuevo aviso al auditor cuando se le asigna la verificación de eficacia (una vez por asignación); la AC#18/2026 recibe el suyo en la siguiente corrida.
- Configuración → "Avisos por correo": qué temas recibe cada administrador (resumen diario, copia de incumplimiento, confirmación del proyecto anual, buzón). Sin marcar = lo recibe.
- Tarea diaria con vista previa sin enviar: `python -m backend.tareas.avisos_diarios --vista-previa [fecha]`.
- AVISOS_MODO cambia de simulación a activo (pedido del dueño 2026-11-19).
- Archivos: backend/services/avisos_motor.py, backend/tareas/avisos_diarios.py, backend/routers/buzon.py, frontend/src/components/settings/AvisosCorreoPanel.jsx, SettingsView.jsx, pruebas en backend/tests/test_avisos_motor.py
- Deploy: SÍ

## 2026-11-19T16:30Z · @claude-code · [FIX] · Aprobaciones: cada pendiente tiene acción
- Las filas en solicitud de cierre y en revisión de auditor decían "Solo lectura" o "Asignar auditor en vista del módulo" sin botón: el contador las contaba pero no se podía hacer nada. Ahora tienen "Asignar auditor →" o "Dictaminar →", que abren el registro directo en su módulo.
- El folio de cada fila abre el registro completo (para revisarlo antes de aprobar).
- La etiqueta de una AC/PM en revisión de auditor decía "Aprobación de Folio"; ahora dice "Dictamen de Eficacia".
- Archivos: frontend/src/components/aprobaciones/GestorAprobacionesView.jsx, frontend/src/App.jsx
- Deploy: SÍ

## 2026-11-19T15:00Z · @claude-code · [UI] · Avisos de solicitudes de cambio en listas y contador de la bandeja
- Menú: "Aprobaciones" muestra cuántas cosas esperan decisión del SGC (folios, cierres, prórrogas y cambios); solo lo ve quien aprueba.
- Listas de AC y PM: etiqueta "Cambio pendiente", y "Cambio aprobado / rechazado" durante 15 días después de resolverse, para que el área se entere sin abrir el registro.
- La bandeja y el contador usan la misma regla (`requiereAtencionSGC`), con prueba.
- Sin correos: el aviso por correo queda a decisión del dueño (AVISOS_MODO en simulación).
- Archivos: frontend/src/constants/solicitudesCambio.js (+test), components/common/SolicitudCambio.jsx, layout/Sidebar.jsx, aprobaciones/GestorAprobacionesView.jsx, acciones/AccionesLista.jsx, planes/PlanesLista.jsx
- Deploy: SÍ

## 2026-11-19T04:00Z · @claude-code · [FEATURE] · Solicitudes de cambio del área (F2) y contenido protegido en el servidor (F3)
- F2: en una AC/PM aprobada, el área usa "Solicitar cambio" (agregar, corregir o quitar una actividad, con justificación). La solicitud llega a Aprobaciones como "Solicitud de Cambio"; el SGC la aprueba (se aplica a las actividades) o la rechaza con motivo. Todo queda en la bitácora y en el historial del registro.
- F3 (servidor): en AC/PM aprobadas solo el SGC cambia el contenido (descripción, equipo, causas, análisis y los datos de las actividades); el área sigue subiendo evidencia y pidiendo prórrogas. Las solicitudes de cambio solo las resuelve el SGC. Una actividad con evidencia no se puede quitar (ni el SGC).
- La comparación es por contenido, no por texto: verificado contra los 25 AC y 8 PM de producción (0 guardados normales rechazados).
- Pruebas: backend/tests/test_estado.py::test_contenido_de_ac_pm_vigente_solo_lo_cambia_el_sgc; frontend/src/constants/__tests__/solicitudesCambio.test.js. Flujo completo probado en copia local (Encargado solicita, Super Admin aprueba).
- Archivos: backend/services/flujo_reglas.py, frontend/src/constants/solicitudesCambio.js, components/common/SolicitudCambio.jsx, acciones/AccionesDetalle.jsx, planes/PlanesDetalle.jsx, aprobaciones/GestorAprobacionesView.jsx
- Tareas STATE: F2, F3
- Deploy: SÍ

## 2026-11-19T02:00Z · @claude-code · [FEATURE] · AC/PM vigentes: edición por sección y completar los precargados del Control 6
Causa: las 23 AC y 6 PM del Control 6 no traen equipo completo ni actividades, y el asistente de edición las validaba como registro nuevo (AC pedía 3 integrantes para llegar a actividades), así que no se podían completar.
- Al editar un formato vigente (no borrador), se entra directo a la sección elegida; lo que falta se muestra como "Pendiente por completar" y no bloquea; solo se valida que las actividades capturadas estén completas.
- El estado y folio se conservan (también si se usa la IA durante la edición, que antes regresaba el registro a BORRADOR).
- Botones por sección en el detalle: AC (Detección / Equipo / Análisis y actividades), PM (Diagnóstico / Plan y actividades). Se ocultan los botones de flujo mientras se edita.
- Aviso en el detalle de los precargados; la marca `pendiente_formato` se quita sola al completar el formato.
- Archivos: frontend/src/components/AccionCorrectivaView.jsx, PlanMejoraView.jsx, acciones/AccionesWizard.jsx, planes/PlanesForm.jsx
- Tareas STATE: F1 (F2 y F3 pendientes)
- Deploy: SÍ

## 2026-11-19T00:30Z · @claude-code · [REFACTOR] · Aprobaciones: lectura única de actividades y filtro con estilo de lista
- Las 8 copias que leían las actividades de AC/PM (y descartaban el error) ahora usan `leerActividades` de constants/workflow.js; un texto dañado da lista vacía en lugar de romper la bandeja.
- Prueba nueva: constants/__tests__/leerActividades.test.js (AC, PM como texto y como lista, texto dañado).
- Filtro por tipo con el estilo de lista; encabezados de tabla marcados para lectores de pantalla. Lint de Aprobaciones: 0 errores (antes 8).
- Archivos: frontend/src/components/aprobaciones/GestorAprobacionesView.jsx, frontend/src/constants/__tests__/leerActividades.test.js
- Deploy: SÍ

## 2026-11-18T23:00Z · @claude-code · [UI] · Indicadores: todos los formularios con el mismo estilo y por pasos
- Captura mensual en 4 pasos con franja de color: 1 Datos del indicador (bloqueados), 2 Resultado del mes, 3 Evaluación automática, 4 Observación (opcional, ya no escondida).
- Ratificación y justificación de cambio (SGC) con el mismo estilo.
- Reporte de Corrección: alta en 3 secciones; el responsable se toma del encargado del área en el catálogo. Gestión en 3 secciones; los campos del área se bloquean si no hay permiso y los de verificación solo los llena el SGC o un auditor.
- Recordatorio de atrasos en 2 pasos (elegir área / revisar y enviar).
- Filtros de todas las pestañas (y Auditorías) con el estilo de lista.
- Se quitó código muerto que intentaba guardar las fichas PMD en una sección aparte sin importar la función (fallaba en silencio; las fichas se guardan por indicadoresData).
- Archivos: frontend/src/components/indicadores/*, frontend/src/components/common/estilosCampos.jsx, frontend/src/components/auditorias/*
- Tareas STATE: U1 (extensión a Indicadores)
- Deploy: SÍ

## 2026-11-18T21:00Z · @claude-code · [PERF] · Informe PDF bajo demanda y contraste del Panel
- jsPDF se descarga solo al pedir el informe del Panel: el archivo inicial bajó de 263 KB a 113 KB comprimido. El PDF se sigue generando (verificado).
- Contraste: botón "Diagnóstico Ejecutivo IA" más oscuro (4.1 → 5.9) y cifras en ámbar más legibles (Panel y detalle de AC).
- Archivos: frontend/src/components/dashboard/DashboardView.jsx, frontend/src/components/acciones/AccionesDetalle.jsx, docs/design/review.md
- Tareas STATE: H3 (pendientes cerrados)
- Deploy: SÍ

## 2026-11-18T20:00Z · @claude-code · [UI] · U1: mismo estilo de formularios en Auditorías, Revisión y Configuración
- Listas en azul, texto en blanco y datos bloqueados en gris, con la leyenda "Cómo leer el formulario" en cada captura.
- Auditorías: cada bloque lleva su título en franja de color; las listas de opciones usan el estilo de lista.
- Revisión por la Dirección: la captura de formularios complementarios va en 2 secciones (datos bloqueados / información a capturar); la asignación de responsables usa listas marcadas.
- Configuración: en los modales de área, dirección, proceso y usuario las listas (dirección, subdirección, rol…) ya no se ven igual que el texto.
- Archivos: frontend/src/components/auditorias/*, revision/FormularioComplementarioModal.jsx, revision/AsignacionResponsablesModal.jsx, settings/SettingsView.jsx, settings/EncargadosSGC.jsx, settings/SubdireccionesEditor.jsx
- Tareas STATE: U1
- Deploy: SÍ

## 2026-11-18T18:00Z · @claude-code · [DESIGN] · Revisión de diseño H3: letra más legible y carga por módulo
- Letra base de 15px a 16px; ningún texto menor a 12px (antes había de 9 y 10px).
- Cada módulo se descarga al abrirlo: el archivo inicial bajó de 2.4 MB a 892 KB (263 KB comprimido).
- Se quitó la fuente Inter (solo quedan 2 familias).
- Gate de diseño aprobado: 8 categorías en 8, sin desborde en 1440/768/375. Pendientes: U1, separar librerías de PDF, contraste sobre degradados.
- Archivos: frontend/src/index.css, frontend/src/App.jsx, frontend/index.html, docs/design/review.md, docs/design/direction.md
- Tareas STATE: H3
- Deploy: SÍ

## 2026-11-18T15:00Z · @claude-code · [SECURITY] · Cierre de la auditoría run-1: avisos, dirección del portal y tope de claves
Prueba primero en los tres (fallaron antes, pasan después).
- Avisos diarios: los responsables escritos en una AC solo reciben aviso si están en el directorio de usuarios.
- Arranque en producción exige PORTAL_URL o DOMAIN (los enlaces de los correos nunca salen del encabezado Host).
- Almacén de estado: máximo 100 secciones por organismo (hoy ~17).
- Buzón: riesgo aceptado mientras BUZON_MODO=aprobacion (no pasar a automático sin verificar el remitente).
- Archivos: backend/tareas/avisos_diarios.py, backend/auth.py, backend/routers/estado.py, backend/tests/test_auth.py
- Tareas STATE: S1
- Deploy: SÍ

## 2026-11-18T12:00Z · @claude-code · [SECURITY] · Correcciones de la auditoría run-1 (bloques 1 a 3)
Cada corrección se hizo con prueba primero (falló antes, pasa después): 9 hallazgos quedaron confirmados y corregidos.
- Cuentas: el correo con permiso de restablecer solo lo asigna o cambia el Super Admin; el correo de otra cuenta solo lo cambian el Super Admin y la cuenta autorizada (`_validar_correo`).
- Almacén de estado: secciones con reglas exigen lista de registros con id único; catálogos `sgc-config-*` solo los cambia el SGC; borrar un riesgo propio ya no omite las demás reglas; un hallazgo nuevo exige ser el auditor de su lista de verificación.
- Archivos: borrar evidencias solo el SGC. Asesor ISO: agregar conocimiento solo el Super Admin, con tope de tamaño.
- Login: límite de intentos fallidos por correo e IP. Cabeceras de seguridad (CSP, HSTS, nosniff, anti-iframe) y sin `/docs` en producción.
- Documentos controlados: quien no edita ya no ve borradores en historial, detalle ni diferencias. DOCX: tope de tamaño descomprimido (bomba zip). Enlaces de evidencia: solo esquemas seguros (`utils/urlSegura.js`).
- Sesiones: el token lleva la huella de la contraseña; al cambiarla o restablecerla, las sesiones anteriores dejan de servir (quien la cambia recibe una nueva). Al desplegar, todos inician sesión una vez.
- Re-auditoría independiente: sin CRITICAL; se atendieron sus MEDIUM (IP del proxy, memoria del limitador, cuenta autorizada protegida de edición/baja por Admin) y LOW (catálogo nuevo nulo, comparación de área, bloqueo por correo+IP, pruebas aisladas).
- Archivos: backend/routers/auth.py, backend/routers/estado.py, backend/services/flujo_reglas.py, backend/routers/archivos.py, backend/routers/iso_agent.py, backend/routers/documentos.py, backend/services/archivos_service.py, backend/auth.py, backend/main.py, frontend/src/SGCContext.jsx, frontend/src/utils/urlSegura.js, frontend/src/components/acciones/AccionesDetalle.jsx, frontend/src/components/planes/PlanesDetalle.jsx, pruebas
- Tareas STATE: S1 (parcial), S2
- Deploy: SÍ

## 2026-11-18T09:00Z · @claude-code · [AUDIT] · Auditoría de seguridad con hpaez-harness (security-audit run-1) y prelaunch-guard
[SECURITY-AUDIT]: 0 confirmed, 17 needs_validation, 2 rejected. Perfil standard, 21 unidades, crítico final limpio. El detalle queda fuera del repositorio (carpeta local de la auditoría) hasta corregir.
- Archivos: docs/prelaunch/2026-11-18.md
- Tareas STATE: H2
- Deploy: NO

## 2026-11-17 — Acciones correctivas y planes de mejora: actividades en bloques

- Las actividades del asistente OOMRSC-20 y del formulario OOMRSC-21 dejan la tabla de 5–6 columnas y pasan a bloques (`common/ActividadesPlan.jsx`): número grande, "Actividad N de M", color alterno, campos rotulados y lo que falta marcado. El responsable sugiere el encargado del área (catálogo) y los responsables ya capturados.
- Cada cambio crea una copia de la actividad (antes se modificaba el objeto original).
- Los estilos de formulario pasan a `common/estilosCampos.jsx` para usarse en todo el portal.

## 2026-11-17 — Indicadores: formularios por temas, listas distinguibles, firmas del catálogo y moneda; riesgos con plan solo los ajustan Super Admin y gescobar@

A petición de @human (revisión de flujos de Indicadores):

- **Ventana del indicador (Cuadro de Control):** secciones con franja de color y subtemas (I Identificación: A el indicador, B responsable y proceso · II Medición y metas: A cómo se mide, B metas, C si no se cumple · III Cálculo · IV Ficha PMD: A alineación, B características, C fuentes, D consulta del cumplimiento mensual · V CREMAA con conteo real de atributos llenos). Sentido e impacto como botones de opción con contraste. Leyenda "Lista / Texto / Bloqueado"; las listas tienen fondo azul y borde marcado, los campos libres fondo blanco. Las descargas quedan solo en el pie.
- **Proyecto anual:** descargas en una tabla plegable (formato, contenido, Word/Excel/PDF con color propio); cada actividad con número grande, "Actividad N de M", más espacio y color alterno (igual en el plan de acción de riesgos); firmas y titular ligados al catálogo de direcciones y áreas (el proyecto nuevo nace con ellos y avisa cuando el catálogo cambia, con botón "Usar este"); presupuesto con formato de moneda (`CampoMoneda`, `estilosCampos.jsx`).
- **Riesgos:** un registro con plan de mejora solo lo ajustan el Super Admin y gescobar@ (mueve fechas del plan); regla también en el servidor.
- **Datos:** se quitaron 3 registros de riesgo en blanco de la matriz 2027 (`backend/scripts/quitar_riesgos_vacios.py`, con respaldo en la bitácora del servidor).

## 2026-11-17 — Indicadores: ficha del proyecto más clara, catálogos y datos del indicador bloqueados

A petición de @human (caso Informática, 3 fichas): no se distinguía qué ficha se estaba llenando ni qué datos ya estaban definidos.

- **Fichas técnicas (sección 3 del proyecto):** selector de fichas como pestañas grandes (la elegida dice "la que estás llenando" y cada una muestra cuántos campos lleva); bloque "Indicador de esta ficha" de solo lectura (indicador, actividad, unidad, meta, metas T1–T4, frecuencia) con acceso a la sección 2, donde se modifican; campos agrupados en bloques B2 a B4.
- **Catálogos:** tipo de indicador, dimensión, sentido, tipo de objetivo y unidad de medida ahora son listas (un valor ya capturado fuera de la lista se conserva).
- **Secciones 1 y 4:** datos del proyecto y PEMS/firmas separados en bloques con título de color.
- **Descargas:** los botones "Ficha N" de la cabecera indican que solo descargan y a dónde ir para llenar.
- **Cuadro de Control:** en un indicador que viene de un proyecto, nombre, unidad, periodicidad, metas, ficha PMD y CREMAA quedan bloqueados (antes se podían escribir y el cambio no se aplicaba).

## 2026-11-17 — Riesgos y oportunidades: seguimiento visible, aceptación directa del SGC y ajuste de registros

Revisión del módulo a petición de @human: el trabajo capturado no llegaba a plan de mejora y los registros no se podían corregir.

- **Aceptación directa:** cuando captura el SGC, el botón "Aceptar y generar planes" acepta la matriz en un solo paso (una confirmación) y genera los planes de mejora; el área sigue enviando al SGC. El servidor permite al SGC pasar una matriz a ACEPTADA sin el paso de envío (`flujo_reglas.py`). La lógica de aceptación quedó en `aceptacionDe` (compartida con Revisión SGC).
- **Ajuste por el SGC:** el SGC puede ajustar cualquier registro no dictaminado, también en revisión, aceptado o con plan de mejora; si ya tiene plan, el plan refleja el cambio y conserva evidencias (`pmSincronizado`). Con plan generado no se quitan actividades (se editan o se agregan). En Revisión SGC cada registro se abre y se ajusta en ventana.
- **Seguimiento:** columna de avance (actividades con evidencia) y ventana "Ver actividades" con responsable, fecha y estado de cada una; aviso de los registros que siguen en captura con acceso a la matriz.
- **Sin registros en blanco:** "+ Riesgo / + Oportunidad" ya no guarda nada hasta que se captura algo.
- **Legibilidad:** "Matriz por área" es una sola lista con buscador (sin pestañas de nivel ni grupos por dirección; empieza por las unidades con registros); los registros se muestran en tabla con títulos; el formulario tiene secciones de color y el plan de acción va en bloques por actividad, sin desplazamiento lateral; letra más grande.

## 2026-11-16 — Regla del portal: capturar y trabajar en ventana emergente

Las listas solo enlistan; todo lo que se captura o modifica abre en ventana (`ModalBase`) con cabecera informativa, campos rotulados y acciones en el pie.

- **Acciones correctivas y Planes de mejora:** el alta y la edición (asistente OOMRSC-20 y formulario OOMRSC-21) abren en ventana sobre la lista, que conserva sus filtros; no se cierra con Escape ni con clic fuera para no perder captura. Al cambiar de paso el cuerpo vuelve arriba (`reiniciarScroll` en `ModalBase`).
- **Acciones correctivas:** el cambio rápido de fecha de cierre (antes se editaba dentro de la celda).
- **Auditorías:** el programa de cada auditoría (áreas, equipo, plan) se gestiona en ventana sobre el programa anual; la evaluación del auditado (OOMRSC-19) y los puntos del bono por auditor (OOMRSC-34) se capturan en ventana, y la tabla del bono queda de solo lectura con botón "Capturar".
- **Indicadores · Proyecto anual:** el proyecto (datos, actividades, fichas, PEMS, avance, presupuesto) se trabaja en ventana sobre la lista de proyectos; pide confirmación si hay cambios sin guardar.
- **Riesgos · FODA y propósito, y Síntesis del informe:** la página queda de solo lectura y el botón "Editar" abre la captura en ventana; "Cancelar" descarta lo no guardado.
- **Revisión por la Dirección · Salidas 9.3.3:** la pestaña muestra lo capturado en a) a d) y "Capturar salidas" abre la ventana.
- **Riesgos · Revisión SGC:** revisar una matriz, devolverla con observaciones, aceptarla o reabrirla.
- **Configuración · Catálogos documentales:** agregar o renombrar tipo de documento y estado normativo (una sola ventana para los cuatro casos).
- Se quedan como pantalla propia de trabajo, por ser tareas largas: la lista de verificación del auditor y el editor del Manual de la Calidad.

## 2026-11-16 — Riesgos: "Matriz por área" ordenada por nivel

- La lista única de 40+ unidades se separa en pestañas **Direcciones**, **Subdirecciones** y **Áreas**. Las subdirecciones y áreas se agrupan por dirección; cada dirección se despliega y muestra su resumen (unidades, riesgos, oportunidades, sin iniciar). Al buscar o filtrar, los grupos se abren solos.
- **Cada riesgo u oportunidad se captura en ventana emergente** (antes se desplegaba dentro de la lista): cabecera con tipo, matriz y área; cuerpo con los bloques numerados; pie con "Quitar", lo pendiente y "Listo". La matriz queda solo como lista. Regla del portal: lo que se captura o trabaja se abre en ventana.
- También pasan a ventana emergente: dictamen de eficacia (Seguimiento de riesgos), replanteo o ajuste de fecha final (AC y PM) y leer/responder un mensaje del Buzón.
- Sin cambio para los encargados: siguen viendo solo "Mi matriz".

## 2026-11-16 — Histórico de auditorías internas (informes OOMRSC-16 de 2023 a 2026)

- **Pestaña "Histórico"** en Auditorías: resultado por año, informes con su PDF para ver o descargar, cumplimiento por proceso y año, no conformidades por capítulo, cláusulas y áreas reincidentes, informe PDF y análisis con IA (solo sugiere). La ven el SGC, los auditores y quien ve todas las áreas.
- **Clave nueva `sgc-auditorias-historico`**: solo la administra el SGC (`flujo_reglas.py`). Se carga con `backend/scripts/cargar_informes_auditoria.py`, que sube cada PDF al almacén de archivos (antivirus y saneado) y se puede repetir sin duplicar.
- **Áreas unificadas al catálogo**: las variantes que escribió cada auditor ("Gerencia de…", mayúsculas, abreviaturas) se guardan con el nombre del catálogo; el texto original queda en `area_original`. El rango se calcula con la regla vigente (menos de 80% es crítico), no con el que anotó cada informe. Un hallazgo compartido por dos áreas (`areas`) cuenta en cada una.
- **Portal ligado**: el Panel y la Revisión por la Dirección leen el resultado anual de estos informes, y el calendario (OOMRSC-12) toma el último informe histórico de cada área como antecedente para la frecuencia cuando aún no hay auditoría del área en el portal.

## 2026-11-16 — Módulo de Auditorías internas (ISO 9001:2015, procedimiento OOMPSC-08)

Se reemplaza el prototipo por el proceso completo dentro del portal.

- **Programa (OOMRSC-13) y calendario anual (OOMRSC-12):** auditorías por bimestre, cronograma del año y frecuencia por área según las no conformidades de la auditoría anterior (0 NC = 12 meses; 1 a 3 = 8; 4 a 8 = 6; 9 o más = 4).
- **Equipo auditor:** invitación por correo con botón de confirmar (`POST /api/v1/auditorias/{id}/invitar|confirmar|retirar`). El servidor registra el orden de confirmación; el equipo se propone en ese orden y nadie audita su área ni su dirección.
- **Plan (OOMRSC-14):** agenda por área, reuniones de apertura y de entrega del informe.
- **Lista de verificación (OOMRSC-15):** se genera al iniciar la auditoría con una pregunta por cláusula tomada del banco (33 cláusulas, 128 preguntas). El auditor puede cambiarla por otra del banco, agregar las suyas y adjuntar evidencia. Calificación vigente C / NC / OM; los puntos 0 a 10 quedan preparados (`USAR_PUNTOS`).
- **Hallazgos (OOMRSC-17):** se generan al entregar la lista. El área firma de enterado. Al emitir el informe, cada NC crea su acción correctiva en "Por abrir" con límite de 5 días hábiles y cada corrección menor su reporte de corrección.
- **Resultados (OOMRSC-16):** cumplimiento y rango por área y por capítulo, comparativo con auditorías anteriores, informes PDF institucionales y análisis con IA (solo sugiere).
- **Evaluaciones:** del auditado (OOMRSC-19) y de auditores para el bono (OOMRSC-34).
- **Portal ligado:** el Panel y la Revisión por la Dirección leen el resultado real de las auditorías (se retira el dato fijo de 92%).
- **Reglas en servidor** (`flujo_reglas.py`): solo el SGC administra el programa, una etapa a la vez, auditoría cerrada inmutable, listas solo de su auditor, hallazgo firmado inmutable.
- Pendiente: llenado de los formatos originales en Word, carga de auditorías históricas e ISO/IEC 17025.

## 2026-11-16 — Matriz de riesgos: cierre de pendientes menores
- Cobertura del informe cuenta todas las unidades que entregan matriz (áreas, direcciones y subdirecciones); el PDF indica cuántos registros siguen en captura y no se incluyen; "Dar de alta" respeta el permiso de edición; al replantear, el plan anterior queda en el historial del riesgo.
- Prueba de punta a punta contra el servidor (alta → envío → aceptación → PM ligado → dictamen) con las reglas nuevas.

## 2026-11-15 — Auditoría Matriz de Riesgos (OOMRSC-37), fase 1
- Servidor valida `sgc-matrices-riesgos` y `sgc-riesgos`: transiciones de la matriz (captura→enviada→aceptada/observada→reabrir), solo el SGC acepta/devuelve/reabre, el área no toca matrices enviadas/aceptadas ni riesgos con plan, escala oficial (prob 1–5, impacto 2–10), tratamiento del tipo, dictamen solo SGC con nota y PM cerrado, observaciones no se borran. PM ligados a riesgo: solo el SGC los crea y un riesgo no tiene dos activos (evita la aceptación doble).
- Eficacia del tablero e informe cuenta todos los dictámenes (incluidos los no eficaces replanteados); "por dictaminar" incluye PM no encontrado; la síntesis IA solo usa registros oficiales.
- `normalizarFoda` ya no borra números del texto ("30% de pérdidas") ni trunca en silencio; la síntesis IA pide confirmación antes de reemplazar lo capturado; Configuración no pisa propósito/FODA editados en Riesgos.
- Reenviar una matriz conserva observaciones e historial; aceptar revalida cada registro y marca lo aceptado como oficial; medio/alto con Aceptar/Posponer exige justificación; PM rechazado → estado "Plan rechazado" con Replantear; la IA no inventa evaluación ni tratamiento; el riesgo toma el folio real del PM al aprobarse.

## 2026-11-15 — Super Admin único e intocable; se elimina el rol "Director"
- El rol Super Admin es único: nadie (ni él mismo) lo asigna desde el portal; su ficha solo la edita él; no se puede degradar ni desactivar (servidor + pantalla). Gladys conserva únicamente el restablecimiento de su contraseña.
- Se retira el rol "Director" (nunca se acordó): roles válidos Super Admin, Admin, Auditor, Encargado, Usuario. El Manual lo publica el Super Admin. Los directores de dirección quedan como Encargados de su dirección (script `quitar_rol_director`).

## 2026-11-15 — Rotación de personal: al quitar un encargado se pregunta si se deshabilita su acceso
- Al editar o eliminar un área (encargado y apoyos SGC) o una dirección (director, subdirecciones y apoyos SGC), por cada correo que deja de estar asignado el portal pregunta si se deshabilita el usuario; si sigue asignado en otra área o dirección, lo informa y conserva el acceso. Queda en bitácora (SEGURIDAD · DESHABILITAR_ACCESO). Nunca aplica al propio usuario ni a administradores.
- Se dieron de alta en producción los 39 encargados/directores que ya estaban en el catálogo sin usuario.

## 2026-11-15 — Encargados del catálogo = usuarios del portal; buscador muestra encargados
- Al guardar un área o una dirección (con sus subdirecciones), el encargado/director se da de alta como usuario si no existe (`POST /api/v1/auth/usuarios/asegurar`, rol Encargado/Director, sin contraseña utilizable hasta que el Super Admin la genere). Script `backend.scripts.altas_encargados` para los que ya estaban en el catálogo.
- Buscador global: las áreas muestran encargado y correo, y se agregan las direcciones (director). Con varias palabras prefiere la frase exacta.

## 2026-11-15 — Auditoría fase 5: fechas locales, IA que solo sugiere, ortografía estricta
- `soloOrtografia` compara palabra por palabra (acentos, mayúsculas y puntuación); "Se cumple" ya no puede volverse "No se cumple".
- IA en AC y PM: solo llena campos vacíos, no reemplaza causas, actividades ni integrantes capturados, y no inventa valores por omisión (requiere_cambio_sgc/matriz en NO salvo que la IA lo proponga).
- Fechas de creación y sugeridas con hora local (AC/PM/RC, flujoService, aiClient); fechas dd/mm/aaaa en los PDF de actividades, en la bandeja de Aprobaciones y en los mensajes de replanteo.
- Avisos: `correos_responsables` guardado como texto ya no se expande letra por letra.

## 2026-11-15 — Auditoría fase 4: se retira la API REST vieja de AC/PM
- Eliminados `routers/acciones.py`, `routers/planes.py`, `_sgc_common.py`, `services/doc_service.py` y el `/api/v1/dashboard` sobre tablas SQL que el portal no usa (otro formato de folio, +180 días, cierre sin evidencia, sin roles). El estado compartido (`/api/v1/estado`) con sus reglas es la única fuente.
- `AREAS_DIRECCION` vive ahora en `routers/catalogo.py`. En el frontend se eliminan `GestorAprobaciones.jsx` (sin uso) y `workflowService.js`; `flujoService.pmDesdeRiesgo` obsoleto se retira (el vigente está en `constants/riesgos.js`); nueva prueba de `acDesdeReporteCorreccion`.

## 2026-11-15 — Auditoría fase 3: cierres, evidencia, bandeja y alcance en AC y PM
- Bandeja de Aprobaciones: solo aprueba (y asigna folio) lo que está EN_REVISION; una solicitud de cierre ya no recibe folio nuevo ni pierde la solicitud. "Devolver" desde cierre/auditor regresa a seguimiento con observaciones. Guardados con estado funcional.
- Guardado seguro en AC y PM: parte de la versión más reciente del registro; un cambio de flujo solo aplica sus campos (ya no revierte aprobaciones ni folios de otro usuario).
- Evidencia obligatoria también al asignar auditor y al dictaminar efectivo; congelada desde que se solicita el cierre (no se sube ni se retira).
- Admin aprueba/rechaza solo EN_REVISION (rechazo con motivo); ya no asigna auditor desde seguimiento. Reabrir: solo cierre NO efectivo sin seguimiento, limpia dictamen y auditor (cierre efectivo es definitivo). Dictamen solo auditor asignado o SGC.
- Alcance por área en las listas de AC y PM (área propia, correo o encargados SGC; SGC/auditor/Director ven todo). El wizard ya no reescribe el área de un registro ajeno.
- PM: módulo visible para Admin y Super Admin; no se elimina un plan ligado a un riesgo; el plan de seguimiento por cierre no efectivo hereda el riesgo y el riesgo apunta al nuevo plan (con historial). Un PM rechazado no cuenta como listo para dictamen. Abrir un PM con datos dañados ya no arrastra las actividades del anterior.

## 2026-11-15 — Auditoría fase 2: integridad de los Reportes de Corrección
- Una sola fuente (`useLocalStorage` de `sgc-reportes-correccion`) en Cuadro, Acciones y contador de pestaña; se quitan los datos de ejemplo como respaldo y la lectura de texto. Helpers únicos en constants/reportesCorreccion.js (estados normalizados, folio, permisos, fecha local).
- El RC se liga al mes de la fila o de la captura (ya no al último mes capturado) y no sobrescribe el resultado: si ya había valor solo se liga el folio. Desde "Por Procesos" solo se emite en la vista por mes.
- Folio único `RC#n/aaaa` asignado por el portal (campo de solo lectura); no se emite dos veces para el mismo indicador y periodo; valida impacto Bajo, resultado crítico y área.
- Dictamen solo SGC/auditor; "No efectivo" escala a Acción Correctiva en un paso, una sola vez, creando el borrador con la base oficial (aparece en Por abrir y ligado al indicador en el Cuadro). Formulario sin reinicios al escribir; fechas locales; sin emojis; tablas marcadas; alcance por área en la bitácora.
- Borradores de AC generados por el sistema ya no llevan folio oficial falso (`folio_codigo` = Pendiente de aprobación; referencia en `folio_provisional`).

## 2026-11-15 — Auditoría AC / RC / PM, fase 1: reglas en el servidor y folios atómicos
- `PUT /api/v1/estado` valida AC, PM y RC antes de guardar (services/flujo_reglas.py): transiciones del flujo, quién puede aprobar/asignar auditor/dictaminar/reabrir, alcance por área (área propia, correo o encargados SGC), evidencia obligatoria para solicitar cierre, revisión de auditor y cierre efectivo, folio oficial intocable, eliminación solo SGC; RC: folio único, dictamen solo SGC/auditor, sin regresar un RC cerrado. Rechazo = 409 con el motivo.
- Folios AC#/OM#: nuevo `POST /api/v1/folios/{AC|PM}` con bloqueo de fila (sin duplicados ni saltos); el navegador ya no escribe `sgc-config-folios` (el servidor lo rechaza).
- Cliente: un cambio rechazado por regla de negocio no se reintenta; se revierte a lo del servidor y se avisa con el motivo.
- Pendiente (fases 2–5): integridad de RC en pantalla, cierres/evidencia en UI, alcance por área en listas, API REST vieja, fechas locales, IA que no pisa textos, avisos para PM.

## 2026-11-14 — Aviso por correo de renovación anual del proyecto
- Tarea diaria de avisos: de octubre a diciembre, un correo al mes (aviso, recordatorio, urgente) a cada área con proyecto aceptado del año en curso que no ha confirmado el del siguiente. Va al correo del área y a sus encargados del SGC, con copia a los administradores. Respeta AVISOS_MODO.

## 2026-11-14 — Cuadro limpio y ciclo anual de proyectos
- Cuadro de Control: se quitan el selector de mes/año del encabezado, "Exportar OOMRSC-05", "+ Nuevo Indicador" (todo indicador nace en el proyecto) y las tarjetas de resumen. El año se elige junto a los meses.
- Proyecto anual: una vez aceptado se cierra para el área (solo captura avance trimestral); el SGC puede "Abrir para que el área modifique" y vuelve a pasar por aceptación.
- Renovación anual (octubre–diciembre): aviso por área con proyecto aceptado del año en curso y sin proyecto del siguiente: "Sigue igual" (copia y envía a aceptación) o "Actualizar" (copia editable). Conserva metas, fichas e indicador del Cuadro; limpia avances, folio y fechas.

## 2026-11-14 — Indicadores: el proyecto anual en la pestaña 2 e informes PDF
- Pestañas: 1 Cuadro Mensual, 2 Proyecto anual (fuente de indicadores y formatos), 3 Por Procesos, 4 Fichas PMD, 5 Reportes RC. Se oculta Evaluación Trimestral.
- Botón "Informe PDF" con diseño institucional en cada pestaña (Cuadro del mes + matriz anual, proyecto o proyectos del año, procesos, fichas PMD y bitácora de RC).
- Por Procesos: un proceso sin capturas ya no cuenta como crítico; queda "Sin captura" y no entra al promedio.
- Menú lateral: verde de la marca, flecha en el borde para plegarlo y logo reducido completo.

## 2026-11-14 — Indicadores: formatos por área y sin datos de ejemplo
- Descarga de formatos oficiales (proyecto, ficha, PEMS) limitada al área del proyecto, sus encargados SGC y los administradores (misma regla que la captura).
- Alta de indicador: se quitan los textos de ejemplo (eje, programa, CREMAA, supuestos, fuentes, titular, notas, meta 85 y T 20/20/20/25); la meta anual es obligatoria.

## 2026-11-14T23:00Z · @claude-code · [FIX+FEATURE] · Auditoría del módulo de Indicadores: conexión proyecto → Cuadro, sin recaptura, errores corregidos
Conexión: el proyecto APROBADO del año manda en nombre, unidad, meta, metas T1–T4, periodicidad, impacto y ficha de sus indicadores; el Cuadro, la evaluación trimestral, las fichas PMD y los avisos del servidor lo leen (constants/catalogoIndicadores.js). Al aprobar, las actividades sin indicador se dan de alta solas en el Cuadro y quedan ligadas. El modal de indicador avisa cuando el dato viene del proyecto. Editor: impacto por actividad (Bajo → RC, Alto → AC), metas T1–T4 se reparten solas desde la meta anual (95 → 24/24/24/23), ligar un indicador existente prellena nombre/unidad/meta, el avance trimestral muestra el promedio del Cuadro como referencia. Avisos del servidor con el catálogo vivo (altas, reasignaciones, periodicidad del proyecto), no solo la copia fija.
Errores corregidos: indicador descendente con meta 0 (accidentes) salía siempre verde; mes por omisión fijo en octubre y años fijos (ahora el mes que se reporta y años relativos al actual); RC registrado con el mes activo y no el capturado; folio de RC repetido (ahora incluye el mes); guardado de resultado que podía pisar capturas recientes; permisos de captura (solo administradores del SGC o el área del indicador, también desde Por Procesos); indicadores trimestrales/semestrales/anuales contados como "sin captura" y en recordatorios en meses que no reportan ("No reporta"); eficacia global inventada (92%) sin datos; fichas PMD personalizadas que no se mostraban al abrirlas desde el Cuadro; formulario de RC que se reiniciaba al escribir; CSV con posible inyección de fórmulas; descarga de ficha con indicador vacío (500). Legibilidad: tablas del Cuadro, matriz, evaluación trimestral y procesos con encabezados y filas marcadas; título con total sobre el Cuadro; sin emojis. Código muerto retirado. Pruebas: catalogoIndicadores.test.js, test_catalogo_vivo.
- Deploy: SI

## 2026-11-14T20:00Z · @claude-code · [FEATURE] · Indicadores: setup anual "Proyectos y fichas" con formatos oficiales
Se quita la pestaña "Presupuesto CONAC" (el presupuesto vive dentro del proyecto). Nueva pestaña "Proyectos y fichas": por año y área (uno o varios proyectos), una sola captura con datos del proyecto, actividades → indicador → unidad → meta anual y T1–T4, ponderado, clave y actividad pública (PEM-2), presupuesto por capítulo 1000–5000 por trimestre, alineación y campos de cada ficha técnica, datos del PEMS y firmas, y avance trimestral por actividad con justificación automática (editable) cuando no se cumple. Flujo: borrador → revisión SGC → aprobado (devolver con observaciones); si un encargado cambia un proyecto aprobado regresa a revisión (los avances no). Descarga de los formatos oficiales llenos por el servidor sobre las plantillas originales (backend/assets/plantillas): Formato de Presentación de Proyectos y Ficha técnica (.docx, conserva encabezado, logos y firmas) y PEMS PEM-1/PEM-2 (.xlsx); la fila "Cumplimiento" de la ficha se llena con los resultados del Cuadro de Control del indicador ligado. Piloto Informática 2027 precargable; comparado celda por celda contra los originales: solo difieren inconsistencias del original ("31 DICIEMBRE" sin "DE", tipo de objetivo OPERACIONES/OPERATIVO, acentos). Pruebas: backend test_formatos_indicadores, frontend proyectosIndicadores.test.js.
- Deploy: SI

## 2026-11-14T18:00Z · @claude-code · [FEATURE] · Avisos automáticos (recordatorios, incumplimientos, oficios) en simulación
Tarea diaria lunes a viernes 8:00 (Cajeme) vía cron del servidor (backend/tareas/avisos_diarios.py). Acciones correctivas EN_SEGUIMIENTO sin auditor asignado, con vencimiento desde el arranque: recordatorios 15/10/5 días (fin de semana → viernes antes), vence hoy, aviso de incumplimiento al día siguiente (copia administradores; advierte oficio de exhorto de Dirección General) y oficio de exhorto por emitir 5 días después. Indicadores: en el mes se pide el resultado del mes anterior según periodicidad; aviso día 1, recordatorio 5, vence 10 (fin de semana → viernes), incumplimiento 11 y oficio 16. Planes de mejora todavía no. No repite avisos; si se salta una etapa manda solo la más reciente. Modo simulación (AVISOS_MODO): no sale nada a responsables; resumen diario a administradores; registro en tabla avisos_automaticos, visible en Buzón SGC → Avisos automáticos (filtros: oficios por emitir, incumplimientos, acciones, indicadores). Catálogo de indicadores para el servidor en backend/assets/indicadores_catalogo.json con prueba de sincronía. Pruebas: test_avisos_calendario, test_avisos_motor, prueba de la tarea en simulación.
- Deploy: SI (simulación desde 16/11/2026)

## 2026-11-14T17:00Z · @claude-code · [FEATURE] · Buscador global del portal
El buscador del encabezado no hacía nada. Ahora busca (sin acentos, varias palabras) en módulos, acciones correctivas, planes de mejora, reportes de corrección, riesgos y oportunidades, indicadores, documentos y, para administradores, áreas y usuarios; resultados agrupados con total; Ctrl+K desde cualquier pantalla, flechas y Enter; abre directo la AC o el PM (o la pestaña de RC) y lleva al módulo en los demás casos; respeta el alcance por área; la búsqueda queda en la bitácora. Lógica en constants/busquedaGlobal.js con pruebas. Verificado en copia local (Ctrl+K → "mantenimiento" → Enter abre PM#5/2025).
- Deploy: SI

## 2026-11-14T16:30Z · @claude-code · [FEATURE] · Reportes de corrección en Acciones Correctivas, RC manual, recordatorios manuales y filtros
Pedidos de @human. (1) Acciones Correctivas tiene la pestaña "Reportes de corrección" (componente compartido con Indicadores: misma información). (2) "Nuevo reporte de corrección" manual (Admin, Super Admin, Auditor) con origen: Indicador (opcional cuál), Auditoría interna/externa, Proceso o producto no conforme (§ 8.7) u Otra detección; referencia opcional; folio consecutivo RC#n/año; fecha compromiso en día hábil; bitácora. (3) Revisión SGC: tarjetas de estado que filtran, búsqueda, dirección y tipo de unidad; botón "Recordar a pendientes" con asunto y mensaje editables y selección de unidades (endpoint /notificaciones/recordatorios, diseño institucional, respuestas al buzón). (4) Indicadores: la AC/RC ligada muestra su fecha de cierre y estado (en tiempo, por vencer, vencida); ya no aparece "NA" junto a ella. (5) Regla general de tablas y campos de captura bien definidos (index.css) documentada en docs/linea-diseno-institucional.md.
- Deploy: SI

## 2026-11-14T15:00Z · @claude-code · [FEATURE] · Matrices por dirección y subdirección, síntesis en informes, bitácora del servidor, textos que crecen
Pedidos de @human. (1) Unidades con matriz: direcciones, subdirecciones y áreas (constants/unidades.js); captura por su titular o encargados SGC; Matriz por área, Revisión SGC, alta e Informes las incluyen. (2) FODA solo por área, ahora como listas numeradas con el total en cada título. (3) Informes: sección "FODA consolidado, prioridades y plan" — por dirección y del organismo la IA propone (de los FODA y matrices) solo lo más importante: FODA consolidado, riesgos y oportunidades prioritarios de todos los niveles y plan con líneas de acción; editable, se guarda por año (direcciones: ficha de la dirección; organismo: sgc-sintesis-organismo) y sale en el PDF (preliminar si es borrador). (4) Bitácora del servidor: cada guardado de datos registra usuario, rol, sección y registros agregados/modificados/eliminados con sus campos (tabla bitacora_servidor; no se edita ni borra); se ve en Bitácora para administradores. Se registran también descargas de informes y síntesis. (5) Regla del portal: todo cuadro de texto crece solo (CSS field-sizing + respaldo utils/textoAutoCrece.js).
- Deploy: SI

## 2026-11-14T13:00Z · @claude-code · [FEATURE] · FODA por área (pestaña en Riesgos y en el catálogo) y la IA lo usa
Pedido de @human. Nueva pestaña "FODA y propósito" en Riesgos: propósito y análisis FODA (4 cuadrantes, un punto por renglón, campos que crecen) para revisarlos en reunión con cada área; casilla "Revisado con el área"; se guarda en la ficha del área del catálogo (también editable en Configuración → área). Las sugerencias de riesgos/oportunidades de la IA usan el FODA (debilidades/amenazas → riesgos; fortalezas/oportunidades → oportunidades). Borradores generados con IA para las 33 áreas (respaldo previo del catálogo en /root/areas_detalle_respaldo_*.json), marcados como borrador. Cálculo de avisos: etapa "vence hoy" y etapas aviso de incumplimiento / oficio de exhorto (Dirección General).
- Deploy: SI

## 2026-11-14T12:00Z · @claude-code · [FEATURE] · Correos activos (iso-sgi.com) y Buzón SGC con IA
Dominio iso-sgi.com (de @human, en Hostinger) verificado en Resend; DNS (DKIM, SPF por CNAME, DMARC) puesto por API. MAIL_FROM = "Portal SGC OOMAPAS de Cajeme <notificaciones@iso-sgi.com>": ya salen accesos, contraseñas temporales, masivo, recuperación y correo libre. Buzón SGC (decidido con @human): las respuestas de los usuarios llegan a un buzón del dominio, Resend avisa al portal (webhook firmado Svix, verificación HMAC propia), el portal lee el mensaje, quita lo citado, ignora respuestas automáticas y rebotes, limita 10 por remitente al día, y la IA (Groq) lo clasifica con una guía del portal: el texto del usuario es dato, nunca instrucciones; solo informa (no cambia fechas, ni contraseñas, ni aprueba); solicitudes y quejas siempre se escalan; remitentes fuera del directorio no se analizan. Modo inicial "aprobación": la IA solo propone y todos los Admin/Super Admin reciben aviso por correo; desde la nueva pantalla "Buzón SGC" (solo administradores) se edita y envía la respuesta en el mismo hilo o se archiva. Con BUZON_MODO=automatico respondería sola lo simple. Tabla buzon_mensajes. Pruebas: test_buzon_service.py y prueba de punta a punta en test_auth.py. Pendiente: activar recepción en Resend (MX), webhook y llave de recepción.
- Deploy: SI (buzón en espera de la configuración de Resend)

## 2026-11-14T10:30Z · @claude-code · [UX] · Destinatarios de correo con autollenado desde el directorio
Pedido de @human para evitar errores al escribir correos. El campo "Para" de "Mandar correo" busca en el directorio del portal (usuarios activos, titulares de área y de dirección, encargados del SGC) por nombre, correo, área o cargo, sin acentos y por varias palabras; cada destinatario queda como etiqueta con su nombre, se navega con flechas/Enter, los correos mal escritos no entran y los que no están en el directorio se marcan en ámbar. Lógica pura en constants/directorio.js con pruebas. Se aplica a todos los lugares que usan el modal (acciones correctivas, replanteos, usuarios).
- Deploy: SI

## 2026-11-14T09:40Z · @claude-code · [FEATURE] · Matriz por área en niveles y hoja de análisis del riesgo en el Plan de Mejora
Propuesta de @human. (1) Matriz por área (quien ve todas las áreas): lista de las áreas con su resumen (riesgos, oportunidades, altos, por completar, estado de la matriz), búsqueda y filtros (con registros, por revisar, con observaciones, aceptadas, sin iniciar); al desplegar un área se ven Riesgos y Oportunidades por separado, cada registro y su desarrollo completo. "Dar de alta" desde Seguimiento abre directo el área elegida. (2) Los Planes de Mejora que nacen de la matriz tienen una hoja extra "Análisis del riesgo / de la oportunidad (OOMRSC-37)" con todo el formato de identificación (contexto, resultado, proceso, descripción, causa, consecuencia, controles, evaluación, tratamiento, plan aprobado, dictamen e historial). Verificado en copia local (matriz → Ir al plan de mejora → hoja de análisis).
- Deploy: SI

## 2026-11-14T09:00Z · @claude-code · [UX] · Accesibilidad, sitio adaptable, logo integrado y títulos de usuarios
Pedidos de @human. (1) Configuración → Accesibilidad (primera pestaña, para todos): tamaño de letra Normal / Grande 115% / Muy grande 130% y tablas "Marcadas" (líneas en filas y columnas, encabezado fuerte); se guarda por usuario en el navegador. Todo el texto escala con la variable --escala-texto (Tailwind fontSize con calc e interlineado sin unidades; overrides de text-[Npx]) sin agrandar márgenes. (2) Sitio adaptable: la columna de contenido puede encogerse (min-w-0), el menú se compacta solo bajo 1280 px (zoom o pantalla chica), filtros y pestañas del Panel Principal y encabezado de Indicadores se acomodan; verificado sin desborde horizontal en los 12 módulos a 1024 px y 820 px con letra al 130%. (3) Logo integrado: versión blanca/verde sobre el azul profundo en el menú (gota sola con el menú compacto) y en el inicio de sesión, sin recuadro blanco; el servidor entrega los archivos nuevos. (4) Título profesional al registrar usuarios (Lic., Ing., Mtro., Dr., C.P., …): se guarda antes del nombre y las listas se ordenan por el nombre (constants/titulos.js con pruebas). (5) Correos: logo incrustado (cid) y centrado; sin la fila del enlace al portal.
- Deploy: SI

## 2026-11-14T08:00Z · @claude-code · [FEATURE] · Correos de accesos y recuperación autónoma de contraseña (Resend)
Diseño institucional único para todos los correos (logo, azul #005B86, franja verde, pie del organismo): correo_service.marco(); también los avisos de apertura y libres. Nuevo: (1) al crear un usuario, sus datos de acceso le llegan por correo (casilla, activada por omisión); (2) restablecer contraseña ofrece "Enviarla por correo al usuario" o "Solo mostrármela"; (3) envío masivo de accesos a los usuarios marcados en el catálogo (solo Super Admin y gescobar@): se envía primero y solo si salió el correo cambia la contraseña; (4) "¿Olvidaste tu contraseña?" en el inicio de sesión: enlace de un solo uso por 30 min (firmado con otra llave, no sirve como sesión, deja de valer al cambiar la contraseña), respuesta igual exista o no la cuenta, límite de solicitudes por IP y por correo; (5) botón de correo libre por usuario. Llave de Resend (solo envío) guardada en el .env del servidor. Pendiente: verificar el dominio oomapasc.gob.mx en Resend para poder enviar a todos (hoy solo llega a la cuenta dueña). Pruebas: test_auth.py (alta con correo, recuperación de un solo uso, masivo que no cambia la clave si falla el correo), plantillas.
- Deploy: SI (envío apagado hasta verificar el dominio)

## 2026-11-14T07:00Z · @claude-code · [UX] · Riesgos: dar de alta desde Seguimiento
Barra "Dar de alta en la matriz {año}" en Seguimiento con "+ Riesgo", "+ Oportunidad" y "Sugerir con IA" (el SGC elige el área ahí mismo; las áreas ven solo la suya). Cada botón lleva a la pestaña de la matriz, agrega el registro y lo deja abierto a la vista, o arranca la IA. Si la matriz ya se envió o se aceptó, avisa que el SGC debe reabrirla. Protección para no duplicar el alta.
- Deploy: SI

## 2026-11-14T06:30Z · @claude-code · [UX] · Riesgos: Seguimiento como primera pestaña y pestañas según el rol
Pedido de @human. Orden: Seguimiento (todos, primera y abierta por defecto) · Mi matriz / Matriz por área · Tablero (solo quien ve todas las áreas) · Informes (las áreas, solo el de su área) · Revisión SGC (administradores). Cada pestaña con ícono, contador de pendientes (en curso, por dictaminar, por revisar en rojo, estado de mi matriz) y una línea que explica para qué sirve. Selectores con etiqueta visible ("Área", "Año" / "Año de la matriz"). Seguimiento: filtros con su cantidad y se ocultan los vacíos; mensaje que explica cuándo aparecen registros; no se repite "Cerrado" en vencimiento.
- Deploy: SI

## 2026-11-14T06:00Z · @claude-code · [UX] · Formulario de riesgo/oportunidad más claro
A petición de @human (era confuso de llenar): 4 secciones numeradas con encabezado y estado "Completo / Por llenar" (Identificación, Descripción, Evaluación, Tratamiento y plan de acción); etiquetas legibles (no en mayúsculas pequeñas) con asterisco rojo en lo obligatorio y ayuda debajo; lo que falta se marca en ámbar; los campos de texto crecen solos conforme se escribe; el plan de acción es una tabla con encabezados (#, Actividad, Responsable, Fecha de término, Evidencia esperada) que se desplaza en pantallas angostas; colores institucionales. Se explica que, al aceptar la matriz, las actividades se convierten en el Plan de Mejora ya aprobado (no se recaptura) y, cuando existe, botón "Ir al plan de mejora" que abre el PM directo.
- Deploy: SI

## 2026-11-14T05:30Z · @claude-code · [FIX] · El logo no se veía en producción
El servidor solo entrega una lista fija de archivos de la raíz (manifest, sw.js, favicon); se agrega logo-oomapasc.png. Antes se mostraba la imagen rota en el menú y en el inicio de sesión.
- Deploy: SI

## 2026-11-14T05:00Z · @claude-code · [FIX] · Catálogos en orden alfabético y búsqueda sin acentos
@human no encontraba en Usuarios del Sistema a los encargados creados desde la ficha del área (Ada Liz Badillo, Arturo Valenzuela). Se verificó que sí existen en el servidor y que la API los devuelve. Cambios: la pestaña Usuarios recarga la lista del servidor al abrirse; búsqueda sin acentos ni mayúsculas y por varias palabras ("supervision" encuentra "Supervisión", "hector paez" encuentra "Héctor Manuel Páez"), también por dirección; catálogos de áreas, direcciones, procesos y usuarios en orden alfabético, igual que las listas para elegir área, dirección, subdirección y encargado.
- Deploy: SI

## 2026-11-14T04:00Z · @claude-code · [FIX] · Riesgos: correcciones de la auditoría del módulo
Auditoría independiente del módulo; se corrigen: ids únicos al crear varios PM en el mismo instante (antes podían chocar y ligar un riesgo al PM de otro); todo plan que genera PM exige actividad, responsable y fecha aunque el nivel sea bajo; permisos de captura y envío (solo el área, sus encargados del SGC o el SGC; directores y auditores consultan); Tablero e Informes cuentan solo lo aceptado por el SGC y avisan cuántos registros siguen en captura; el año siguiente solo aplica a la matriz y a la revisión (seguimiento e informes son del año en curso, con años desde 2025); Seguimiento muestra lo abierto de años anteriores y el folio abre el plan de mejora; aviso "Plan de mejora no encontrado" si se borró el PM (se puede dictaminar); doble aceptación bloqueada; "Reabrir" matriz aceptada y "Replantear" tras un dictamen no eficaz (el PM anterior queda en historial); los PM nacen con responsable y correos del área para los recordatorios; "Quitar" pide confirmación y queda en bitácora; los registros con PM no se editan en la matriz; declaración propia del SGC al aceptar y dictaminar; detalle de revisión en tabla con encabezados; nivel con texto (Alto/Medio/Bajo); historial de observaciones; pestañas con desplazamiento en celular. Pruebas nuevas en riesgos.test.js.
- Tareas STATE: C22; siguiente vuelta C23
- Deploy: SI

## 2026-11-14T03:00Z · @claude-code · [DESIGN] · Línea de diseño institucional (logo OOMAPAS)
A petición de @human se adoptan los colores del logo oficial: azul #0083C0, azul institucional oscuro #005B86 (títulos y tablas), verde #76BE44 (acentos). services/pdfMarca.js centraliza el encabezado con logo + barra azul/verde, estilo de tablas y pie; se aplica al informe de riesgos, informe ejecutivo del panel, dictamen y minuta del Asesor ISO y Revisión por la Dirección OOMRSC-04 (portada con logo). Plataforma: logo en el menú y en el inicio de sesión, franja azul-verde y acentos verdes; se conserva el azul profundo del menú. Regla documentada en docs/linea-diseno-institucional.md. Los formatos municipales (ficha técnica, CONAC) no cambian.
- Deploy: SI

## 2026-11-14T02:00Z · @claude-code · [FEATURE] · Riesgos etapa 3: informes por área, dirección y organismo
Nueva pestaña "Informes" en Riesgos y Oportunidades. El SGC elige el alcance (todo el organismo, una dirección o un área); las áreas solo ven el informe de su área. Secciones numeradas con títulos y tablas con encabezados: 1) Resumen (riesgos, altos, nivel promedio, oportunidades, con plan, vencidos, por dictaminar, eficacia), 2) Hallazgos para la toma de decisiones (planes vencidos, pendientes de dictamen, riesgos altos aceptados sin plan, subida o baja contra el año anterior, dónde se concentran los altos, eficacia, matrices aceptadas), 3) Comparativo con hasta 3 años anteriores (barras por nivel y tabla), 4) Mapas de calor, 5) Desglose por dirección / área / proceso según el alcance, 6) Riesgos altos con su tratamiento, plan de mejora, vencimiento y estado. Botón "Descargar PDF" (carta, encabezado institucional, mismas secciones, numeración de páginas). Lógica pura en constants/riesgosInforme.js con pruebas; prueba de construcción del PDF. Verificado en copia local con datos de prueba de 2025 y 2026.
- Tareas STATE: C21
- Deploy: SI

## 2026-11-14T00:30Z · @claude-code · [FEATURE+FIX] · Riesgos etapa 2: la IA sugiere riesgos y oportunidades
Botón "Sugerir con IA" en la matriz del área: arma el contexto con el propósito del área, sus procesos, sus indicadores del Cuadro de Control, sus no conformidades recientes, lo del año anterior y lo ya capturado (para no repetir). La respuesta se valida y corrige (constants/riesgosIA.js, con pruebas): contexto y proceso de las listas oficiales, impacto 2-10, probabilidad 1-5, tratamiento válido, máximo 8. El área elige cuáles agregar (nada se agrega solo); quedan marcadas sugerido_ia y se editan como cualquier registro; bitácora. Fix en el backend: las respuestas JSON de la IA se piden en modo json_object (la prueba real devolvió JSON con una coma faltante); si el modelo no lo soporta se reintenta sin él (test_ai_service.py). Prueba real en el servidor con Plantas Potabilizadoras: JSON válido en 6.8 s con sugerencias pertinentes; se reforzó el prompt para que siempre incluya oportunidades.
- Tareas STATE: C20
- Deploy: SI

## 2026-11-13T22:30Z · @claude-code · [FEATURE] · Riesgos con el formato oficial OOMRSC-37 Rev. 06
A petición de @human se integra lo que pide el formato OOMRSC-37 Rev. 06 (Master Web): hoja Identificación (contexto: objetivos del área, indicadores, análisis interno y externo, partes interesadas + resultado) y Matriz (contexto, proceso, riesgo/oportunidad, impacto, probabilidad, nivel, plan, responsable, evidencias al término, fecha de término). La escala pasa a la oficial: Impacto 2-4-6-8-10 (Marginal… Catastrófico; en oportunidades Bajo… Alto) × Probabilidad 1-5 (Baja… Alta) = nivel 2 a 50; Bajo 0-19, Medio 20-29, Alto 30-50, con la importancia de cada nivel según los Criterios del formato. Así los niveles se comparan con años anteriores. Contexto y proceso son obligatorios para enviar. Encabezados "Acción" en las tablas. Verificado en copia local.
- Deploy: SI

## 2026-11-13T21:30Z · @claude-code · [FEATURE] · Módulo de Riesgos y Oportunidades rediseñado (etapa 1)
Diseño acordado con @human (no se toma el control OOMRSC-51 anterior; se conservan las claves OOMRSC-37 matriz y OOMRSC-51 control). Escala 5×5 (riesgo: probabilidad × impacto; oportunidad: viabilidad × beneficio) con descripción de cada nivel; Bajo ≤7, Medio 8-14, Alto ≥15. Pestañas: Mi matriz (el área captura por año, evalúa con dos clics, tratamiento y plan; envía al SGC con confirmación de responsabilidad), Tablero (cifras, mapas de calor 5×5 de riesgos y oportunidades con filtro por celda, barras por dirección, comparación contra el año anterior), Seguimiento (plan de mejora ligado, vencimiento, estado) y Revisión SGC (bandeja por área: devolver con observaciones o aceptar con confirmación). Al aceptar, cada riesgo/oportunidad con plan genera su Plan de Mejora (origen "Matriz de riesgos y oportunidades") con folio, actividades y fecha de seguimiento fija, así que no nace vacío. Cuando el auditor cierra el PM, el riesgo queda "Por dictaminar" y el SGC dictamina la eficacia reevaluando el riesgo (segunda confirmación). Lógica pura en constants/riesgos.js con pruebas. Probado de punta a punta en copia local (captura → envío → aceptación → PM ligado → tablero). Se quitan los 2 riesgos de prueba y el módulo viejo (DashboardRiesgos, CampoPlanAccion, vigilanciaRiesgosService).
- Tareas STATE: C19 (etapa 1); pendiente etapa 2 (IA con propósito del área) y etapa 3 (informes por área/dirección y comparativo)
- Deploy: SI

## 2026-11-13T19:00Z · @claude-code · [FIX+FEATURE] · Responsable de indicadores según el Cuadro de Control; reasignación por admin; propósito de áreas
El catálogo ya coincidía 100% con el Cuadro de Control OOMRSC-05 Rev. 37, pero el portal forzaba todo a un área (Transparencia → Órgano de Control Interno, subdirecciones → áreas, direcciones → áreas). resolverResponsable() respeta área / subdirección / dirección / otra unidad (prueba contra los 100 indicadores: fuera de las 33 áreas solo #1,2,41,42,43,71,72,77,78,85,86). La ventana de configuración del indicador permite a Admin/Super Admin reasignar el responsable (áreas, subdirecciones, direcciones, otras unidades) y queda en bitácora. contactoResponsable(): los recordatorios de atraso se agrupan por responsable y van a su titular + sus encargados del SGC (antes usaban una lista fija de áreas con nombres de prueba y un enlace viejo de onrender). Campo "Propósito del área" en el catálogo de áreas; se cargan 33 borradores (Manual OOMLSC-01 + Matriz OOMLSC-A21) marcados como borrador hasta que el SGC los confirme.
- Deploy: SI

## 2026-11-13T16:00Z · @claude-code · [FIX+DATA] · Indicadores de dirección conservan su dirección; ligas AC-indicador
El catálogo trae 7 indicadores de DIRECCIÓN (no de área): #1 y #2 Dirección General, #41 ingresos, #42 y #43 eficiencia comercial (Dirección Comercial), #77 y #78 Dirección Administrativa. normalizarArea los convertía en "Sistema de Gestión de Calidad", "Control y Servicios" y "Contabilidad". Ahora conservan como área el nombre de su dirección (es_de_direccion=true; prueba en areas.test.js). Datos: AC#14/2025 → indicador #24 y AC#1/2026 → #41 (confirmado por @human que es de la Dirección Comercial).
- Deploy: SI

## 2026-11-12T16:00Z · @claude-code · [FEATURE] · La no conformidad se respeta tal cual (IA solo corrige ortografía)
Decidido por @human: no se modifica ni mejora la redacción de la no conformidad. El prompt de la IA ahora pide devolver el mismo texto solo con correcciones de ortografía, acentos, mayúsculas y puntuación; además soloOrtografia() descarta la propuesta si cambia el número de palabras (>1) o el largo (>10%) y conserva el original (umbrales en constantes, con pruebas). Sin IA ya no se agrega texto de plantilla ("Requisito ISO…"); se quitaron esas plantillas. En PM, el título del usuario ya no se reemplaza por el que propone la IA.
- Deploy: SI

## 2026-11-11T22:40Z · @claude-code · [FEATURE] · Fechas siempre dd/mm/aaaa (captura y vista)
Decidido por @human: la captura y la vista de fechas siempre es dd/mm/aaaa. El <input type="date"> del navegador usa el idioma de Windows (mm/dd/aaaa en equipos en inglés), así que los 15 campos de fecha del portal se reemplazaron por CampoFecha (texto con máscara dd/mm/aaaa + botón de calendario; guarda aaaa-mm-dd, mismo onChange). formatearFecha ahora rellena con ceros (13/01/2027). Lógica pura con pruebas (mascaraFecha, dmyAISO; rechaza fechas inexistentes como 31/02).
- Deploy: SI

## 2026-11-11T22:00Z · @claude-code · [FIX] · Tablero por dirección y permisos al recargar
Desempeño por Dirección comparaba "Técnica" contra "Dir. Técnica" del catálogo: todos los indicadores salían en 0 (igual el filtro "Área / Dir"). Ahora usa las 7 direcciones oficiales (antes faltaba Jurídica) con normalizarDireccion; AC abiertas excluye cerradas (antes contaba CERRADO_EFECTIVO como abierta) y se asignan por su dirección o la de su área (direccionDeRegistro, con prueba); "Rojos" → "Riesgos" (riesgos del registro o de sus áreas). Al recargar, el portal refresca los datos y permisos del usuario desde /auth/me (la sesión guardada no traía puede_restablecer y no aparecía el cambio rápido de fecha).
- Deploy: SI

## 2026-11-11T21:00Z · @claude-code · [FIX+FEATURE] · Fusión a 3 vías del estado (no más pérdidas por pestañas viejas); cerradas ocultas; cambio rápido de fecha
Incidente: a las 20:15Z un cierre de AC#17 hecho desde una pestaña cargada antes guardó la lista completa y borró AC#27 (restaurada). Causa raíz: PUT /api/v1/estado era "último en escribir gana" sobre la lista entera. Ahora el navegador manda su base y el servidor fusiona a 3 vías (backend/services/fusion_estado.py): solo aplica lo que cambió ese navegador, registro por registro y campo por campo; navegadores con la versión anterior (sin base) ya no pueden borrar registros ajenos. El servidor devuelve el valor fusionado y el navegador lo refleja. Pruebas: test_fusion_estado.py (caso AC#27) y test_estado. Listas de AC y PM arrancan en "Abiertos" (cerradas por filtro). Botón rápido de calendario en "Fecha de cierre" de la lista de AC para Super Admin y gescobar@ (ajuste que no cuenta como replanteo, bitácora).
- Deploy: SI

## 2026-11-11T20:20Z · @claude-code · [DATA] · Alta de AC#27/2026 desde formato Excel del área; baja de cuentas de prueba
AC#27/2026 (Control y Servicios, Auditoría Interna #9, apertura 09/11/2026): registro OOMRCS-19 usado en rev. 1 con rev. 2 en Master Web. Cargada completa desde el OOMRSC-20 del área: equipo (5, Luis Manuel Raya responsable, invitada externa de Atención Ciudadana), 4 causas por lluvia de ideas (principal: no se dio la orden de usar los registros modificados, 16 pts), acción contenedora, 3 actividades (30/10, 30/10, 20/11) y cambio en el SGC = SI. El Excel trae folio 26 pero @human decidió que es AC nueva → AC#27. Fecha de seguimiento 04/12/2026 (actividad más tardía + 2 semanas); el formato decía cierre 25/11/2026 (guardado en fecha_cierre_formato_area). Contador AC 2026 → 27. Desactivadas las cuentas Admin de prueba jlopez@ y csanchez@ (sin accesos registrados). Respaldo sgc-20261111-2013.dump.
- Deploy: NO (datos)

## 2026-11-11T18:00Z · @claude-code · [FEATURE] · PM solo para Super Admin; mover fechas solo Super Admin y gescobar
Decidido por @human: Planes de Mejora en construcción para todos menos el Super Admin. Mientras se carga la información solo existe "Ajustar fecha" (FECHAS_SOLO_AJUSTE=true) y solo para Super Admin y gescobar@ (puedeMoverFechas = puede_restablecer del backend); el replanteo formal de fecha final y la solicitud de replanteo de actividades quedan apagados hasta que arranque la operación con actividades.
- Deploy: SI

## 2026-11-11T17:00Z · @claude-code · [SECURITY+FEATURE] · Restablecer contraseñas solo Super Admin y gescobar; ajuste libre de fecha para Admin
Decidido por @human: solo el Super Admin y gescobar@oomapasc.gob.mx restablecen contraseñas (ella también la del Super Admin); los demás Admin ya no (backend 403 + botón oculto, campo puede_restablecer en /me; prueba en test_auth). Mientras se carga la información, Admin/Super Admin pueden "Ajustar fecha" de seguimiento en el panel Fecha final sin contar como replanteo (día hábil; nota opcional; historial_ajustes_fecha + bitácora); el semáforo recalcula los días.
- Deploy: SI

## 2026-11-11T16:00Z · @claude-code · [FEATURE] · Planes de Mejora "En construcción" para no administradores
A petición de @human (visita de auditores): el módulo Planes de Mejora muestra solo la leyenda "En construcción" a todos menos Admin/Super Admin, que siguen capturando. Interruptor PM_EN_CONSTRUCCION en PlanMejoraView.jsx (poner false para abrirlo).
- Deploy: SI

## 2026-11-10T00:15Z · @claude-code · [FEATURE] · Fecha de seguimiento fija del SGC
Decidido por @human: el SGC solo sigue la "fecha grande". Al aprobar (folio) se fija fecha_seguimiento = actividad más tardía + 2 semanas en día hábil; aunque el responsable cambie fechas de actividades (que siguen visibles para su control), el semáforo y las listas usan la fecha fija. Al vencer, el Admin pide replantear actividades (botón que abre el correo a responsables) y registra el replanteo de la fecha final, sugerido con las actividades nuevas (máx. 2 incl. Control 6); agotados y vencida → dictamen no eficaz. El panel ahora aparece en todo registro aprobado, con o sin actividades. Fix: leerActividades no leía las actividades de PM (texto JSON). Datos: fecha_seguimiento fijada a 23 AC y 6 PM con su fecha actual (respaldo sgc-20261110-0011.dump).
- Tareas STATE: C18
- Deploy: SI (fcf86a6)

## 2026-11-09T18:10Z · @claude-code · [FEATURE] · Sin replanteos y vencida → dictamen no eficaz y se rehace
Decidido por @human: cuando una AC/PM agota sus 2 replanteos y vence, el SGC la dictamina NO EFICAZ y se rehace con nuevo enfoque y actividades. El panel "Fecha final" muestra a Admin/Super Admin el botón "Dictaminar no eficaz y rehacer", que abre el dictamen existente con NO EFECTIVA + nueva acción ya elegidos y conclusión sugerida (editable); al confirmar se cierra como no efectiva y se abre el borrador ligado (origen "Cierre no eficaz") para nuevo análisis y folio nuevo.
- Tareas STATE: C18
- Deploy: SI

## 2026-11-09T17:30Z · @claude-code · [FEATURE] · Replanteo de la fecha final (registros sin actividades)
Los registros importados no tienen actividades, así que el replanteo por actividad no aplicaba y quedaban vencidos sin salida. En el detalle de AC y PM hay un panel "Fecha final" con el semáforo y los replanteos usados; un Admin/Super Admin registra el replanteo con nueva fecha (día hábil, posterior a hoy y a la fecha actual) y justificación ≥10. Límite 2 contando los del Control 6. Queda en historial_replanteos_final y en la bitácora. Con actividades capturadas el panel no aparece y el replanteo sigue por actividad. Lógica pura con pruebas (replanteosFinales, validarReplanteoFinal, aplicarReplanteoFinal).
- Tareas STATE: C18
- Deploy: SI

## 2026-11-09T16:40Z · @claude-code · [FEATURE] · Subdirecciones dentro del catálogo de direcciones
Decidido por @human: las subdirecciones viven en cada dirección (nombre, encargado, correo), editables en el modal de la dirección y listadas en la tabla de direcciones. El área elige su subdirección de la lista de su dirección (select en vez de texto libre); al cambiar la dirección del área se limpia la subdirección; si se renombra una subdirección, las áreas que la usaban toman el nombre nuevo.
- Tareas STATE: C17
- Deploy: SI

## 2026-11-09T16:00Z · @claude-code · [FEATURE] · Encargados del SGC por área y dirección + subdirecciones
En Configuración, el modal de cada área y dirección tiene "Encargados del SGC": varios usuarios del portal por área (agregar existente o crear nuevo desde ahí), guardados como encargados_sgc (correos) en el catálogo. El usuario conserva su rol (una auditora puede ser encargada de su área). Al guardar el área, quien tiene alcance limitado y no tenía área toma esa, y "Usuario" pasa a "Encargado" (regla pura cambioEncargado con prueba). El área tiene campo opcional Subdirección. Los avisos "Por abrir" van al correo del área + sus encargados SGC.
- Tareas STATE: C17
- Deploy: SI

## 2026-11-06T15:40Z · @claude-code · [FEATURE] · Lista AC con no conformidad, AC/RC en el cuadro de indicadores, correo para admins
Lista de AC: la columna Proceso se cambió por No conformidad; el origen muestra el número ("Auditoría Interna #9", "Indicador #39"). Con origen Indicador el formato pide elegir el indicador (origen_referencia) y el cuadro de control muestra junto a cada indicador los folios de AC y RC abiertas. Botón de correo libre solo para Admin/Super Admin (sale por Resend cuando esté configurado; mientras, abre Outlook). Corregido el botón RC de Evaluación trimestral (llamaba a una función inexistente). Datos: AC#2,3,4,5/2026 → indicadores 39,38,40,37; AC#22/2026 → 35; AC#6/2026 → 26 (respaldo sgc-20261106-1537.dump). Sin ligar por ambigüedad: AC#14/2025, AC#17/2025, AC#1/2026, AC#10/2026.
- Tareas STATE: C16
- Deploy: SI (06a6526)

> Formato: `## 2026-11-06T09:16Z · @claude-code · [DATA] · Alta de AC#25/2026 y AC#26/2026 (Auditoría #9)
Agregadas al control como En seguimiento, apertura 27/10/2026, fecha de cierre 22/12/2026 y 07/12/2026, mismas reglas que la importación del Control 6 (pendiente_formato). AC#24/2026 recibe su fecha de cierre 12/12/2026. Contador de folios AC 2026 → 26 (la siguiente será AC#27/2026). Respaldo previo sgc-20261106-0916.dump.
- Tareas STATE: C15
- Deploy: NO (datos)

## 2026-11-06T08:40Z · @claude-code · [FIX] · Fechas de actividades un día antes en el detalle de AC y PM
El detalle leía las fechas solo-día ("2026-11-20") con `new Date()`, que las toma como medianoche UTC: en México se mostraban un día antes y la actividad se marcaba "Vencida" un día antes de tiempo. Ahora usa `parseFecha`/`formatearFecha` (hora local), igual que las listas.
- Archivos: frontend/src/components/acciones/AccionesDetalle.jsx, frontend/src/components/planes/PlanesDetalle.jsx
- Deploy: SI

## 2026-11-06T08:15Z · @claude-code · [FEATURE] · Fecha final calculada y captura manual de causas y actividades
La fecha final (compromiso) de AC y PM ya no se toma de la primera fecha que exista: es la actividad más tardía + 14 días, recorrida al lunes si cae en fin de semana (`calcularFechaFinal` en workflow.js; sin festivos). Como el replanteo cambia la fecha de la actividad, la final se recalcula sola. Registros sin actividades con fecha (importados del Control 6) siguen usando su fecha original. Los formularios de AC y PM no tenían cómo agregar causas ni actividades a mano: solo las llenaba la IA; ahora hay "+ Agregar causa", "+ Agregar actividad" y "Quitar la última", más la fecha final visible bajo la tabla. Tests frontend 86/86.
- Archivos: frontend/src/constants/workflow.js, frontend/src/constants/__tests__/workflow.test.js, frontend/src/components/common/BarraActividades.jsx, frontend/src/components/acciones/AccionesWizard.jsx, frontend/src/components/planes/PlanesForm.jsx, STATE.md
- Tareas STATE: C14
- Deploy: SI

## YYYY-MM-DDTHH:MMZ · @autor · [TAG] · Título corto`

## 2026-10-23T10:26Z · @claude-code · [DOCS] · Plan multiempresa (solo plan, sin implementar)
Diagnóstico y plan para vender el portal a otras empresas: la capa de datos ya aísla por organismo (11 de 12 tablas, organismo desde el token, B2 por carpeta); falta mover a datos por organismo los catálogos, la marca, la nomenclatura, el manual y el conocimiento del Asesor, cerrar la lista global de organismos, correo único por organismo y alta de empresa con rol de plataforma. Decisión: una sola base con aislamiento por fila. Marcado como backlog: no se implementa hasta indicación de @human.
- Archivos: specs/multiempresa/proposal.md, specs/multiempresa/plan.md, specs/multiempresa/tasks.md, STATE.md
- Tareas STATE: Backlog multiempresa
- Deploy: NO

## 2026-10-23T10:11Z · @claude-code · [FEATURE] · Notificaciones por correo con Resend (listas, se activan con la llave)
`correo_service` envía por la API de Resend con plantilla HTML institucional y texto plano, valida y deduplica destinatarios (máx. 10), escapa el contenido y responde al correo de quien avisa. `POST /api/v1/notificaciones/apertura` (Super Admin, Admin, Auditor; 30 avisos por hora por usuario) y `GET /api/v1/notificaciones/estado`. Sin `RESEND_API_KEY` y `MAIL_FROM` queda apagado y el botón "Avisar al responsable" abre el correo del usuario como antes. Tests backend 30/30.
- Archivos: backend/services/correo_service.py, backend/routers/notificaciones.py, backend/main.py, backend/tests/test_correo.py, frontend/src/components/common/PorAbrirPanel.jsx, docker-compose.yml y .env.example (rama deploy)
- Tareas STATE: C13a
- Deploy: SÍ
- Notas: portalsgc.com está registrado por un tercero; disponibles portalsgc.mx, .com.mx, .app, .net.

## 2026-10-23T10:04Z · @claude-code · [FIX] · Botón para regresar a la lista en Acciones Correctivas y Planes de Mejora
La ficha y el formulario solo tenían "Volver a Lista" al final de la página y volver a pulsar el módulo en el menú no regresaba a la lista. Nueva `BarraRegreso` fija arriba en la ficha y en el formulario (con el folio en contexto), y cada clic en el menú remonta el módulo para abrirlo en su lista.
- Archivos: frontend/src/components/common/BarraRegreso.jsx, frontend/src/components/AccionCorrectivaView.jsx, frontend/src/components/PlanMejoraView.jsx, frontend/src/App.jsx
- Tareas STATE: C12 (ajuste)
- Deploy: SÍ

## 2026-10-23T10:01Z · @claude-code · [FEATURE] · Pestaña "Por abrir" en Acciones Correctivas y Planes de Mejora
Separa el control oficial (con folio) de lo detectado sin apertura: borradores generados por el sistema o el auditor (hallazgos de auditoría, indicadores fuera de meta, riesgos, documentos, cierres no efectivos) con origen, área, descripción, antigüedad (en rojo después de 15 días) y avisos enviados. "Avisar al responsable" abre el correo del usuario con destinatario (correos del registro o del catálogo de áreas), asunto y cuerpo listos, y registra el aviso en la ficha y en la bitácora. No cuentan en el control hasta que el SGC asigna folio. Tests frontend 82/82.
- Archivos: frontend/src/components/common/PorAbrirPanel.jsx, frontend/src/components/acciones/AccionesLista.jsx, frontend/src/components/planes/PlanesLista.jsx, frontend/src/components/AccionCorrectivaView.jsx, frontend/src/components/PlanMejoraView.jsx, frontend/src/constants/workflow.js, frontend/src/constants/__tests__/workflow.test.js
- Tareas STATE: C12
- Deploy: SÍ
- Notas: el envío automático desde el servidor queda como C13 (cuenta SMTP pendiente).

## 2026-10-23T09:58Z · @claude-code · [FEATURE] · Regla de evidencia para cierre y decisión del auditor ante cierre no efectivo
Solicitar cierre de una AC o PM exige al menos una actividad y evidencia en todas (`motivoBloqueoCierre`, con aviso que nombra las actividades faltantes). Dictamen NO EFECTIVO: ya no regresa a seguimiento; el auditor debe elegir "Dar seguimiento con una nueva acción" (se cierra como CERRADO_NO_EFECTIVO y se crea un borrador ligado con área, proceso, descripción y dictamen, origen "Cierre no eficaz", para análisis del área y aprobación con folio nuevo) o "Solo cerrar como no efectiva". Ambos casos quedan en bitácora e historial de dictámenes. Tests frontend 81/81.
- Archivos: frontend/src/constants/workflow.js, frontend/src/constants/__tests__/workflow.test.js, frontend/src/components/AccionCorrectivaView.jsx, frontend/src/components/PlanMejoraView.jsx
- Tareas STATE: C10, C11
- Deploy: SÍ

## 2026-10-23T09:54Z · @claude-code · [FIX] · Las evidencias y actividades no quedaban guardadas en la ficha de AC/PM
`guardarBorrador` reutilizaba el JSON de actividades ya guardado (`form.actividades_json || …`), así que "Guardar evidencia" y las ediciones de actividades en el asistente no se persistían en registros existentes: el archivo llegaba a Backblaze pero la ficha no lo referenciaba. Ahora se guardan siempre las actividades en pantalla (el override solo aplica cuando viene explícito, como en replanteos). Además, subir o retirar una evidencia guarda la ficha de inmediato, y ya no se incrusta la vista previa en base64 dentro del registro (cientos de KB por evidencia; la imagen se muestra desde el servidor).
- Archivos: frontend/src/components/AccionCorrectivaView.jsx, frontend/src/components/PlanMejoraView.jsx, frontend/src/components/acciones/AccionesDetalle.jsx, frontend/src/components/planes/PlanesDetalle.jsx, frontend/src/utils/fileSecurity.js
- Tareas STATE: C3 (corrección)
- Deploy: SÍ

## 2026-10-23T09:50Z · @claude-code · [FEATURE] · Aviso con botón "Actualizar portal" al publicarse una versión nueva
`AvisoActualizacion` compara el bundle en ejecución (assets/index-<hash>.js) con el que sirve el index.html del servidor; revisa cada 5 minutos y al volver a la pestaña. Si cambió, muestra un aviso con el botón "Actualizar portal", que espera a que se suban los cambios pendientes (máx. 10 s) y recarga. No recarga solo para no interrumpir capturas. El index.html se sirve con `Cache-Control: no-cache`.
- Archivos: frontend/src/components/common/AvisoActualizacion.jsx, frontend/src/main.jsx, backend/main.py, STATE.md
- Tareas STATE: C9
- Deploy: SÍ

## 2026-10-23T09:46Z · @claude-code · [FIX/FEATURE] · Folios AC#n/aaaa y OM#n/aaaa por año, portal instalable y sincronización estable
Folios: antes se calculaban contando registros (daba AC#22/26 y repetía folios). Ahora `siguienteFolio` toma el máximo entre los registros del año y el contador `sgc-config-folios` (último emitido, incluidas cerradas del Control 6: AC 24, OM 9 en 2026), usa la nomenclatura del Control 6 y reinicia cada año; aplica en AC, PM y el gestor de aprobaciones. App instalable: manifest, íconos 192/512/maskable/apple, service worker que no guarda datos en caché, favicon propio (antes apuntaba a un vite.svg inexistente); el backend sirve manifest, sw.js, favicon e íconos. El indicador "Sincronizado" parpadeaba porque cada 3 s de actividad del mouse subía la clave de presencia: ahora es local y no se reenvían valores idénticos al servidor. Tests frontend 78/78, backend 26/26.
- Archivos: frontend/src/constants/folio.js, frontend/src/constants/__tests__/folio.test.js, frontend/src/services/folioService.js, frontend/src/components/AccionCorrectivaView.jsx, frontend/src/components/PlanMejoraView.jsx, frontend/src/components/aprobaciones/GestorAprobacionesView.jsx, frontend/src/services/estadoService.js, frontend/public/(manifest.webmanifest, sw.js, favicon.svg, icons/), frontend/index.html, frontend/src/main.jsx, backend/main.py, scripts/importar_control6.py
- Tareas STATE: C6, C7, C8
- Deploy: SÍ

## 2026-10-23T09:37Z · @claude-code · [FIX] · Listas de AC y PM muestran la fecha de cierre vigente, sin desfase de un día
La columna "Fecha" mostraba la apertura; ahora es "Fecha de cierre" (cierre real si ya cerró, si no la fecha compromiso vigente con replanteos) y la apertura queda en el tooltip. Las fechas solo-día se interpretaban como medianoche UTC y en México se veían un día antes, lo que también restaba un día al semáforo de vencimiento: nuevo `parseFecha` en hora local usado por `getFechaCompromiso`, `diasRestantes` y la nueva `formatearFecha`. Tests frontend 73/73.
- Archivos: frontend/src/constants/workflow.js, frontend/src/constants/__tests__/workflow.test.js, frontend/src/components/acciones/AccionesLista.jsx, frontend/src/components/planes/PlanesLista.jsx
- Tareas STATE: C1 (ajuste)
- Deploy: SÍ

## 2026-10-23T09:03Z · @claude-code · [FEATURE] · AC y PM reales del Control 6 en el portal + edición por el SGC
Se eliminan las acciones y mejoras de ejemplo y se cargan las abiertas del Control 6 (21 AC, 6 PM) como formatos OOMRSC-20/OOMRSC-21 en estado EN_SEGUIMIENTO, con folio original, área, dirección y proceso del catálogo, responsable y correo de la hoja Datos, fecha de apertura, fecha de cierre original, replanteos y fecha vigente. Causas, equipo y actividades quedan pendientes (`pendiente_formato`) hasta recibir el Excel de cada folio. Los administradores del SGC tienen "Editar formato (SGC)" en registros en seguimiento: abre el asistente con el contenido actual y guarda sin cambiar estado ni folio, con registro en bitácora.
- Archivos: scripts/importar_control6.py, frontend/src/SGCContext.jsx, frontend/src/components/AccionCorrectivaView.jsx, frontend/src/components/PlanMejoraView.jsx, .gitignore
- Tareas STATE: C1, C2, C3
- Deploy: SÍ (código + datos en /api/v1/estado, respaldo previo)

## 2026-10-16T14:38Z · @claude-code · [FIX] · Regresión de la fase 0: Asesor ISO, exportaciones, PDF y evidencias respondían 401
Al exigir sesión en toda la API quedaron sin token las llamadas fetch() directas (Asesor ISO, diagnóstico IA del panel, exportación de fichas) y los recursos embebidos que el navegador pide sin cabeceras (<img> de evidencias, <iframe> del PDF, enlaces "Original"). Se agrega la sesión a todo fetch same-origin hacia /api y una cookie HttpOnly SameSite=Strict que el backend acepta solo en GET (lectura), por lo que no habilita escrituras ni CSRF. Nuevo /api/v1/auth/logout que borra la cookie. Tests backend 26/26.
- Archivos: backend/auth.py, backend/routers/auth.py, backend/tests/test_auth.py, frontend/src/services/apiClient.js, frontend/src/SGCContext.jsx
- Tareas STATE: T0.2, T0.3 (corrección)
- Deploy: SÍ
- Notas: detectado al revisar el portal contra el video "5 formas de que te demanden por una app".

## 2026-10-16T04:04Z · @claude-code · [FEATURE] · Persistencia central: lo capturado se guarda en Postgres y se ve en cualquier equipo
Las capturas operativas (acciones correctivas, planes de mejora, indicadores, riesgos, auditorías, catálogos, bitácora, revisión por la dirección, presupuesto…) vivían solo en el localStorage del navegador. Ahora el servidor es la fuente de verdad: tabla `estado_portal` (JSON por clave y organismo, con quién y cuándo) y API `/api/v1/estado`. El hook `useLocalStorage` conserva la caché local para arranque rápido y trabajo sin red, descarga el estado al iniciar sesión, sube una vez lo que este navegador tenía capturado (migración) y guarda cada cambio con debounce y reintento. El badge "Sincronizado" del header ahora refleja el servidor. Tests backend 25/25.
- Archivos: backend/models.py (EstadoPortal), backend/routers/estado.py, backend/main.py, backend/tests/test_estado.py, frontend/src/services/estadoService.js, frontend/src/hooks.js, frontend/src/hooks/useLocalStorage.js, frontend/src/SGCContext.jsx, frontend/src/App.jsx, BannerObligacionesCaptura.jsx, IndicadoresView.jsx, RevisionDireccionView.jsx, ControlPresupuestalAreasTab.jsx, ProyectosPresupuestoTab.jsx
- Tareas STATE: P1, P2, P3, P4
- Deploy: SÍ
- Notas: último en escribir gana por clave. Migración a tablas propias por módulo queda como P5.

## 2026-10-14T19:36Z · @claude-code · [FEATURE/SPEC-DELTA] · Manual de la Calidad editable con ruta de aprobación en dos pasos
Delta aprobado por @human (specs/control-documental/delta-manual-aprobacion.md). El Manual y anexos pasan a Postgres como documentos controlados con revisiones: contenido Markdown por sección, estados BORRADOR → EN_REVISION → REVISADO → PUBLICADO (o RECHAZADO), motivo obligatorio, hash SHA-256 al publicar, historial y diff por sección. Reglas: edita Admin/Super Admin; revisa otro administrador distinto del autor; publica el Director General (rol nuevo `Director`, Super Admin suple) distinto del revisor. Lectura ampliada: columna completa, tipografía mayor, tablas Markdown legibles. Semilla inicial Rev. 75 desde manual.json. Tests backend 22/22.
- Archivos: backend/models.py (Documento, DocumentoRevision), backend/routers/documentos.py, backend/seed_documentos.py, backend/auth.py (rol Director), backend/main.py, backend/tests/test_documentos.py, frontend/src/components/manual/ManualCalidadView.jsx, frontend/src/index.css (.prosa-sgc), frontend/src/constants/estados.js, frontend/src/constants/workflow.js, frontend/src/components/settings/SettingsView.jsx, frontend/package.json (marked, dompurify)
- Tareas STATE: D-M1, D-M2, D-M3, D-M4
- Deploy: SÍ
- Notas: el router /api/v1/manual queda solo para servir los archivos originales.

## 2026-10-14T15:00Z · @claude-code · [SECURITY] · Fase 0: identidad en servidor (usuarios, bcrypt, sesión con token)
Los usuarios dejan de vivir en el navegador con contraseñas en claro. Tabla `usuarios` en Postgres con hash bcrypt, login por correo y contraseña, token JWT de 8 h, toda la API protegida (401 sin sesión) y organismo tomado del token. Se eliminan la clave maestra `sgc2026`, la pista de contraseña en el login y el selector de "cambiar usuario" del header que permitía suplantar sin contraseña. Configuración gestiona usuarios contra la API: alta con contraseña temporal mostrada una sola vez, restablecer, baja lógica. Al primer arranque se siembran los 7 usuarios; solo el Super Admin recibe contraseña inicial (SEED_ADMIN_PASSWORD) y debe cambiarla al entrar. `subido_por` en archivos ahora sale de la sesión. Tests backend 18/18.
- Archivos: backend/auth.py, backend/routers/auth.py, backend/seed_usuarios.py, backend/models.py, backend/main.py, backend/tenant.py, backend/routers/archivos.py, backend/tests/test_auth.py, requirements.txt, frontend/src/services/apiClient.js, frontend/src/SGCContext.jsx, frontend/src/App.jsx, frontend/src/components/common/LoginView.jsx, frontend/src/components/layout/Header.jsx, frontend/src/components/settings/SettingsView.jsx, docker-compose.yml (rama deploy)
- Tareas STATE: T0.1, T0.2, T0.3
- Deploy: SÍ
- Notas: AUTH_SECRET obligatorio en producción. 2FA/SSO quedan en roadmap.

## 2026-10-14T08:04Z · @claude-code · [SECURITY] · Archivos: solo imagen/PDF/Word, validación estructural y compresión máxima
Tipos permitidos cerrados a JPG/PNG/WEBP, PDF y Word .docx (sin .doc, sin macros, sin objetos incrustados ni ActiveX; solo hipervínculos como referencia externa; se eliminan docProps). Imágenes a 1280 px WebP q72 sin transparencia ni EXIF. PDF: además de rechazar scripts, se reducen a 1400 px y re-codifican a JPEG las imágenes internas (escaneos), se eliminan metadatos XMP e Info y se re-comprimen los streams. Tests: 9/9.
- Archivos: backend/services/archivos_service.py, backend/tests/test_archivos_service.py, frontend/src/utils/fileSecurity.js
- Tareas STATE: T1.2
- Deploy: SÍ

## 2026-10-14T05:39Z · @claude-code · [FEATURE/SECURITY] · Pipeline de archivos: antivirus + saneado + Backblaze B2 (T1.2)
Las evidencias de AC y PM dejan de guardarse como base64/Supabase y pasan por el backend: tipo real por magic bytes, escaneo ClamAV (obligatorio en producción), imágenes re-codificadas a WebP ≤1600 px sin EXIF, PDF rechazado si trae JavaScript, OpenAction, Launch o archivos incrustados y re-guardado linealizado, deduplicación por SHA-256, binario en bucket privado B2 (org/entidad/uuid) y metadatos en tabla `archivos`. Lectura por enlace firmado que caduca en 15 min (`/api/v1/archivos/{id}/url`). Si la subida falla, la evidencia no se adjunta y se muestra el motivo (sin respaldo silencioso). ClamAV corre como servicio `sgc-clamav` en el compose.
- Archivos: backend/services/archivos_service.py, backend/routers/archivos.py, backend/models.py (Archivo), backend/main.py, backend/tests/test_archivos_service.py, requirements.txt, requirements-dev.txt, frontend/src/services/archivosService.js, frontend/src/utils/fileSecurity.js, frontend/src/components/acciones/AccionesDetalle.jsx, frontend/src/components/planes/PlanesDetalle.jsx, docker-compose.yml (rama deploy)
- Tareas STATE: T1.2 (control-documental)
- Deploy: SÍ
- Notas: pendiente fase 0 (usuarios en servidor) para que `subido_por` sea verificado y no declarado por el cliente.

## 2026-10-14T04:41Z · @claude-code · [FEATURE] · Módulo Manual de la Calidad y anexos (consulta)
Nuevo módulo en el menú Gobernanza: Manual OOMLSC-01 Rev 75 navegable por cláusula ISO (4.1 a 10.3) con índice y búsqueda, y una pestaña por anexo real: A18, A19 (7 direcciones), A20 y A21 como tablas filtrables; A11 organigrama como PDF embebido; A10 y A15 marcados como pendientes (formato Office 2003). Contenido generado desde los archivos oficiales de formatos/Docus Sistema con scripts/extraer_manual.py; originales descargables desde el portal. Solo lectura: la edición y el control de cambios quedan en la spec control-documental.
- Archivos: scripts/extraer_manual.py, backend/routers/manual.py, backend/main.py, backend/knowledge/manual/, frontend/src/components/manual/ManualCalidadView.jsx, frontend/src/App.jsx, frontend/src/components/layout/Sidebar.jsx
- Tareas STATE: M1, M2, M3
- Deploy: SÍ

## 2026-10-14T04:31Z · @claude-code · [DOCS] · Spec control-documental (proposal, plan, tasks)
Especificación del módulo de Control Documental real: documentos por organismo con secciones, flujo borrador → revisión SGC → publicado, historial con hash, relaciones proceso/cláusula/documento que derivan las matrices A10/A18/A19/A20/A21, archivos en B2, identidad mínima en servidor y RAG sobre documentos reales. Pendiente de aprobación de @human antes de codificar.
- Archivos: specs/control-documental/proposal.md, specs/control-documental/plan.md, specs/control-documental/tasks.md, STATE.md
- Tareas STATE: T0.1 a T5.1 (control-documental)
- Deploy: NO

## 2026-10-09T01:23Z · @claude-code · [CLEANUP] · Campana sin función fuera del header y chat ISO que se recalcula
La campana de notificaciones no tenía handler y mostraba un punto azul fijo: se elimina. El chat del Asesor observa el contenedor de <main> con ResizeObserver y recalcula su altura cuando el banner de captura aparece o desaparece.
- Archivos: frontend/src/components/layout/Header.jsx, frontend/src/components/iso/AgenteISOView.jsx
- Tareas STATE: D4
- Deploy: SÍ

## 2026-10-09T00:49Z · @claude-code · [FIX] · Escala tipográfica y densidad del Asesor ISO (harness design-direction)
El portal se veía con letras gigantes en laptops ≥1440px: el root crecía a 17.5/18px, la escala Tailwind estaba inflada (base 1.05rem) y los `text-[10px]` se forzaban a 0.8rem. Se fija root 15px, escala estándar y mínimos legibles en px. En el Asesor Normativo el chat mide en tiempo real el espacio que queda bajo su borde (banner de captura incluido) y la barra operativa se fusiona con los filtros de norma.
- Archivos: frontend/src/index.css, frontend/tailwind.config.js, frontend/src/components/iso/AgenteISOView.jsx, docs/design/direction.md, STATE.md
- Tareas STATE: D1, D2, D3
- Deploy: SÍ (VPS sgc.srv1787150.hstgr.cloud)

## 2026-10-05T06:30Z · @claude-code · [DEPLOY] · Despliegue en VPS Hostinger con Docker, Traefik y respaldo a Backblaze B2
Stack aislado en /opt/sgc: imagen única (Vite build + FastAPI/uvicorn), Postgres 16 propio, enrutado por Traefik en red `web`, respaldo diario pg_dump cifrado a B2 (`oprink-backups/sgc-portal`). GROQ_API_KEY solo en .env del servidor.
- Archivos: Dockerfile, .dockerignore, docker-compose.yml, .env.example, deploy/sgc-backup.sh
- Tareas STATE: D0
- Deploy: SÍ

## 2026-10-05T07:30Z · @antigravity · [FEATURE/GOVERNANCE] · Protocolo de Supervisión y Ratificación Humana (POL-TI-01 & ISO 9001/42001) e Interacción Operativa Bidireccional del Agente ISO

- **Gobernanza Human-in-the-Loop Obligatoria (`ModalConfirmacionResponsabilidadHumana.jsx`):**
  - Implementación de barrera de control en **Acciones Correctivas (OOMRSC-20)** y **Planes de Mejora (OOMRSC-21)** para evitar envíos automáticos o desatendidos asistidos por IA.
  - El usuario debe leer el resumen, suscribir la Declaración Jurada de Responsabilidad Operativa, marcar la casilla de verificación y escribir textualmente la palabra **`CONFIRMAR`** para habilitar el envío al SGC.
  - Persistencia de metadatos oficiales: `ratificacion_humana: true`, `ratificado_por`, `fecha_ratificacion_humana`, `declaracion_responsabilidad` e inyección de auditoría en `bitacora_movimientos` (`ENVIO_SGC_RATIFICADO_HUMANO`).
- **Asistente Normativo ISO Bidireccional (`AgenteISOView.jsx` + `ModalesAccionIA.jsx`):**
  - Diagnóstico ejecutivo en tiempo real por área (*"¿Qué tengo pendiente?"*).
  - Captura directa en el Cuadro de Control OOMRSC-05 (100 indicadores oficiales) con semáforo institucional en tiempo real.
  - Gestión y subida segura de evidencias a actividades de AC (archivos PDF/imágenes validados con `processEvidenceFile`).
  - Ratificación activa de procedimientos con >1 año sin revisión conforme a ISO 9001 § 7.5.3.
- **Auditoría Integral Hpaez Harness:**
  - 70/70 pruebas unitarias aprobadas en Vitest.
  - Cero diálogos nativos bloqueantes (`alert`/`confirm`) en frontend.
  - Compilación de producción en Vite en 1.42s sin errores.
  - Documentación técnica y operativa actualizada en `DOCUMENTACION.md` v5.0.0, `CONSTITUTION.md` y `AGENTS.md`.

## 2026-10-02T19:30Z · @antigravity · [FEATURE/DASHBOARD] · Torre de Control Estratégica y Panel de Revisión por la Dirección (ISO 9001 § 9.3)

- **Panel Ejecutivo de Dirección Completo (`DashboardView.jsx`):** Rediseño exhaustivo para la Alta Dirección y Consejo Directivo, integrando filtros multi-período por Ejercicio (2025, 2026, 2027), Corte Temporal (Acumulado Anual, Cuatrimestres C1/C2/C3, Trimestres T1-T4) y Ámbito por Dirección (General, Técnica, Comercial, Administrativa, Programas Sociales, Órgano de Control Interno).
- **6 KPIs Estratégicos Institucionales:** Cumplimiento de los 86 indicadores, Vigilancia de Riesgos (ISO § 6.1), Eficacia de Acciones Correctivas (OOMRSC-20 / ISO § 10.2), Presupuesto Ejercido vs Asignado de Planes de Mejora (OOMRSC-21 / ISO § 10.3), Avance del Programa Anual de Auditorías (ISO § 9.2) e Índice Ponderado de Salud Global del SGC (0-100% con clasificación por nivel cualitativo A/B/C).
- **Pestañas de Análisis en Profundidad:**
  1. `Resumen & Radar`: Evaluación de salud y metas por cada una de las 6 direcciones, alerta de focos rojos críticos y bitácora de incidentes recientes.
  2. `Indicadores (86)`: Semáforo dinámico (Verde/Amarillo/Rojo/Sin Captura), buscador en tiempo real y botón de acción rápida para levantar Acciones Correctivas automáticas.
  3. `Riesgos`: Clasificación por severidad (Extremo ≥15, Alto 10-14, Moderado 5-9) y porcentaje de planes de contingencia asignados.
  4. `Acciones Correctivas`: Resumen de ciclo de vida (Borrador, Aprobado, Seguimiento, Cerrado) y tasa de eficacia.
  5. `Planes de Mejora`: Control presupuestal ($ MXN) y balance de proyectos concluidos vs activos.
  6. `Auditorías`: Avance del calendario anual y hallazgos/no conformidades.
- **Diagnóstico Ejecutivo con IA:** Integración con el Asesor Normativo ISO para formular dictámenes estratégicos estructurados de Revisión por la Dirección en 1 clic.
- **Informe Institucional en PDF (`dashboardExporter.js`):** Descarga de reporte formal con encabezado OOMAPASC, matrices, foco rojo, síntesis ejecutiva de IA y bloque de 3 firmas de validación (Coordinador SGC, Director de Área, Director General).
- **Sincronización:** Espejo 100% sincronizado en ambos directorios y validación con 64/64 tests aprobados.

## 2026-10-02T19:20Z · @antigravity · [FEATURE/EXPORT] · Descarga de Dictámenes en PDF y Archivos Markdown (.md) desde el Asesor Normativo ISO

- **Generador de Dictámenes Técnicos en PDF (`isoExporter.js`):** Implementación de exportación formal institucional con `jsPDF` y `autoTable` (membrete oficial OOMAPASC, metadatos de emisión, tabla de cláusulas citadas, tablas comparativas estructuradas y pie de página con paginación automática).
- **Descarga Individual por Consulta:** Botones interactivos en cada respuesta del agente para **"Descargar PDF"** (Dictamen formal) y **"Descargar .MD"** (archivo Markdown nativo).
- **Exportación Consolidada de Sesión:** Botones en la cabecera del chat para **"Descargar Sesión (PDF)"** (minuta y bitácora completa) y **"Exportar .MD"** (historial consolidado).
- **Sincronización:** Espejo 100% actualizado en ambos directorios de trabajo.

## 2026-10-02T19:15Z · @antigravity · [FEATURE/AI] · Integración de Documentación Interna SGC y Catálogo Activo en Asesor Normativo

- **Base de Conocimiento de Documentación Interna:** Creación de `backend/knowledge/isos/documentacion_interna_sgc_oomapasc.md` documentando la pirámide documental completa (MC-01 Rev. 04, PR-CAL-01 Rev. 06, OOMRSC-20 Rev. 18, PR-MEJ-01 Rev. 03, OOMRSC-21 Rev. 02, PR-POT-01 Rev. 05, REG-CLORO-01 Rev. 02, PR-AUD-01 Rev. 04, Mapa de los 8 Procesos PR-DIR-01 al PR-MED-08 y 32 Áreas del organismo).
- **Inyección Dinámica de Catálogo Activo:** Endpoint `/api/v1/iso/consultar` y `AgenteISOView.jsx` integrados para enviar el catálogo activo en tiempo real (`documentos` y `procesosDetalle` desde `SGCContext`), permitiendo consultar documentos existentes y nuevos en el portal con 100% de consistencia.
- **Groundedness Estricto SGC:** El Asesor Normativo responde fundamentado estrictamente en la documentación real y vigente del portal, citando claves exactas, revisiones, citas fuertes/débiles, reglas de bloqueo de eliminación (§ 7.5.3) y puentes entre módulos (Auditorías→AC, Indicadores→AC, Riesgos→PM).
- **Optimización de Token Limits:** Ajuste de ventana de contexto en RAG para garantizar respuestas rápidas y fluidas sin superar límites de cuota TPM.

## 2026-10-02T19:10Z · @antigravity · [UI/REDESIGN] · Asesor Normativo ISO a Pantalla Completa con Pestañas Informativas y Transición 2026

- **Rediseño Completo a Pantalla Completa:** `AgenteISOView.jsx` ahora ofrece un área de interacción amplia al 100% de la pantalla para el chat con chips rápidos, visor de tablas Markdown enriquecidas y citas directas de cláusulas.
- **Pestañas Informativas Modulares:**
  1. `💬 Asesor Normativo (Pantalla Completa)`: Chat RAG con filtro por norma y chips de consulta inmediata.
  2. `❓ Consultas Frecuentes`: Banco categorizado de consultas de auditoría con ejecución directa en 1 clic.
  3. `📚 Base Indexada & Normas`: Panel informativo de documentos indexados, normas ISO y guías cargadas con badges grounded.
  4. `🔍 Explorador de Cláusulas`: Buscador interactivo de requisitos oficiales, interpretaciones OOMAPASC y evidencia de auditoría.
- **Base de Conocimiento de Transición ISO 9001:2015 a 2026:** Creación de `transicion_iso_9001_2015_a_2026.md` integrando enmiendas de Acción Climática (§4.1/4.2), Resiliencia (§6.1), Ciberseguridad/SCADA (§7.1.3), Trazabilidad Digital (§7.5) y Cadena de Suministro (§8.4).
- **Sincronización:** Espejo 100% actualizado en ambos directorios de trabajo.

## 2026-10-02T19:00Z · @antigravity · [SYNC/STABILITY] · Sincronización Espejo de Proyectos y Blindaje de Modales

- **Sincronización Total de Proyectos:** Alineación de `C:\Users\hmpl_\CodeGPT\sgc-portal` y `C:\Users\hmpl_\Documents\ChatGPT Proyectos\SGC Portal`. Ambas copias quedaron 100% idénticas en archivos de código, base de conocimiento RAG, pruebas y dependencias.
- **Blindaje de Modales (`createPortal`):** Migración de `ModalInactividad.jsx`, `BitacoraView.jsx` y `AuditoriasView.jsx` a renderizado directo en `document.body` mediante portales para evitar recortes y desplazamientos por transformaciones CSS.
- **Git & GitHub:** Verificación con `git fetch origin` contra `https://github.com/HPaez88/sgc-portal.git` (rama `main` sincronizada).
- **Verificación:** `npm run build` (1800 módulos OK), `npm test` (64/64 pruebas OK) ejecutado y verificado en ambos proyectos.

## 2026-10-02T18:45Z · @antigravity · [FEATURE/AI] · Asesor Normativo ISO con Base de Conocimiento y Bitácora como Pestaña

- **Control Documental:** Integración de la Bitácora de Movimientos y Auditoría como 3ra pestaña en `DocumentosView.jsx` (Catálogo | Matriz de Trazabilidad | Bitácora de Auditoría).
- **Asesor & Auditor Normativo ISO (IA):**
  - Creación del servicio RAG estricto en backend (`backend/services/iso_rag_service.py`) y endpoints `/api/v1/iso`.
  - Creación de base de conocimiento estructurada en `backend/knowledge/isos/` (ISO 9001:2015, ISO 14001:2015, ISO 45001:2018, ISO 19011:2018) y carpeta `custom/` para documentos personalizados.
  - Nuevo módulo frontend `AgenteISOView.jsx` con chat, explorador de cláusulas, preguntas frecuentes y citas de evidencias para auditorías.
  - Navegación actualizada en `Sidebar.jsx`, `Header.jsx` y `App.jsx`.
- **Verificación:** `npm run build` (1800 módulos OK), `npm test` (64/64 pruebas pasadas).

## 2026-09-27T23:55Z · @codegpt · [SECURITY] · Clave de Groq eliminada del frontend (CRÍTICA)

El bundle servido en producción contenía una clave de API de Groq en texto plano
(`gsk_...` en `aiClient.js:12`), expuesta a cualquier visitante del sitio. Se eliminó
la clave y la llamada directa a `api.groq.com` desde el cliente: la IA se consume
únicamente vía backend, que es donde vive `GROQ_API_KEY`.

**ACCIÓN REQUERIDA POR EL @human:** revocar la clave expuesta en la consola de Groq
y emitir una nueva. Cualquier clave que haya estado en un bundle público debe
considerarse comprometida, aunque se retire del código.

- Archivos: `frontend/src/services/aiClient.js`
- Tareas STATE: A1.1
- Deploy: SÍ (el bundle actual sigue exponiendo la clave)
- Notas: Verificado con `grep`: 0 ocurrencias de `gsk_` en `src/` y en `dist/assets/*.js`.

## 2026-09-27T23:50Z · @codegpt · [SECURITY] · Auditoría aplicada: fetch crudo, descargas y diálogos nativos

Se aplicaron los hallazgos de la auditoría del harness:

- **fetch crudo → apiClient:** 3 llamadas en `aiClient.js` y 1 en `agents.js` migradas.
  Ahora heredan timeout, extracción de `detail` de FastAPI y header de organismo.
- **Descargas inseguras:** 4 usos de `URL.revokeObjectURL` inmediato tras `click()`
  en `exporters.js` sustituidos por `descargarBlob`, que respeta el ciclo de vida
  del objectURL (en Safari/Firefox la descarga podía cancelarse).
- **Diálogos nativos:** 12 usos de `confirm()` y `prompt()` sustituidos por el nuevo
  componente `Dialogos` + hook `useDialogos`, que usa `ModalBase` (portal) y respeta
  el diseño visual. Ya no queda ningún `alert()`, `confirm()` ni `prompt()` nativo.

- Archivos: `frontend/src/services/aiClient.js`, `frontend/src/agents.js`, `frontend/src/exporters.js`, `frontend/src/components/common/Dialogos.jsx`, `frontend/src/components/AccionCorrectivaView.jsx`, `frontend/src/components/PlanMejoraView.jsx`, `frontend/src/components/acciones/AccionesDetalle.jsx`, `frontend/src/components/planes/PlanesDetalle.jsx`, `frontend/src/components/aprobaciones/GestorAprobacionesView.jsx`
- Tareas STATE: A1.1
- Deploy: NO
- Notas: verify-loop completo — build 1798 módulos OK, 64/64 tests pasando.

## 2026-09-27T23:30Z · @codegpt · [INFRA] · Consolidación de directorios duplicados del proyecto

Se detectaron dos copias del proyecto con 23 archivos divergentes. Se verificó hash y fecha
de cada archivo común: los 23 eran más recientes en `CodeGPT\sgc-portal` (sin excepción).
Se consolidó ahí y se trajo lo único que faltaba (el harness).

- Archivos: `hpaez-harness-full.zip`, `hpaez-harness/**`
- Tareas STATE: A0.1, A0.2
- Deploy: NO
- Notas: Respaldo completo de ambos directorios en `Documents\SGC-Backup-<timestamp>` antes de tocar nada. Copiar la copia equivocada habría destruido ~20 horas de trabajo.

## 2026-09-27T23:15Z · @codegpt · [DOCS] · Instalación de la disciplina del harness hpaez

Se extrajo y leyó el harness (30 skills). Se instalaron los archivos de disciplina que
faltaban en el proyecto, adaptados al stack real del SGC Portal.

- Archivos: `CONSTITUTION.md`, `STATE.md`, `CHANGELOG.md`, `SKILLS.md`
- Tareas STATE: A0.3, A0.4, A0.5
- Deploy: NO
- Notas: `AGENTS.md` ya existía con codificación rota (mojibake); se documentó como pendiente.

## 2026-09-27T22:50Z · @codegpt · [LESSON] · Los modales deben renderizarse en portal

`animate-fade-in-up` aplica `transform`, y un `transform` convierte al elemento en el
containing block de sus descendientes `position: fixed`. El modal se anclaba al contenedor
de la vista en lugar de a la ventana. Corrección: `createPortal` a `document.body`.

- Archivos: `frontend/src/components/common/ModalBase.jsx`, `frontend/src/components/riesgos/RiesgosView.jsx`
- Tareas STATE: R6
- Deploy: NO
- Notas: Verificado en navegador: modal cabe en viewport, Cancelar y Registrar visibles y clicables, Escape y backdrop funcionan.

## 2026-09-27T22:20Z · @codegpt · [FEATURE] · Ejercicio siguiente disponible en los selectores

Los selectores de ejercicio solo ofrecían el año en curso más los años con registros.
Se añadió el año siguiente con la etiqueta "(en planeación)", porque la norma exige
levantar la matriz antes de que inicie el periodo.

- Archivos: `frontend/src/services/vigilanciaRiesgosService.js`, `frontend/src/components/riesgos/DashboardRiesgos.jsx`, `frontend/src/components/riesgos/RiesgosView.jsx`
- Tareas STATE: R5
- Deploy: NO

## 2026-09-27T21:45Z · @codegpt · [FEATURE] · Dashboard de vigilancia anual y filtro por área en Riesgos

El módulo se rediseñó en dos pestañas: un dashboard de gestión para el titular (vigilancia
anual por área, aprobación de matrices) y la matriz de captura con filtro obligatorio de área.

- Archivos: `frontend/src/components/riesgos/DashboardRiesgos.jsx`, `frontend/src/services/vigilanciaRiesgosService.js`, `frontend/src/components/riesgos/RiesgosView.jsx`, `frontend/src/components/riesgos/CampoPlanAccion.jsx`
- Tareas STATE: R1, R2, R3, R4
- Deploy: NO
- Notas: La matriz no muestra datos hasta elegir área. En móvil se convierte en tarjetas: cero scroll horizontal verificado en 375/768/1440 px.

## 2026-09-27T19:00Z · @codegpt · [CLEANUP] · Fase 5 — Errores, permisos y calidad

Se eliminaron los 40+ `alert()` nativos del sistema, sustituidos por el sistema de toasts.
Permisos unificados a través de `puede()` del contexto. Se añadieron 4 suites de pruebas.

- Archivos: `frontend/src/components/settings/SettingsView.jsx`, `frontend/src/components/AccionCorrectivaView.jsx`, `frontend/src/components/PlanMejoraView.jsx`, `frontend/src/components/GestorAprobaciones.jsx`, `frontend/src/constants/__tests__/workflow.test.js`, `frontend/src/services/__tests__/*.test.js`
- Tareas STATE: F5
- Deploy: NO
- Notas: 64 pruebas pasando.

## 2026-09-27T18:00Z · @codegpt · [FEATURE] · Fases 0-4 — Cimientos, sincronización, trazabilidad y puentes

- **Fase 0:** `apiClient`, `Toast`, `ModalBase`, `validacion`
- **Fase 1:** `syncService` con debounce de 800 ms y resolución de conflictos por marca de tiempo
- **Fase 2:** trazabilidad documental con citas fuertes vs menciones débiles
- **Fase 3:** `flujoService` con los puentes ISO 9.1.3→10.2, 9.2→10.2, 6.1→10.3, 7.5.3→10.2
- **Fase 4:** endpoint `/api/v1/catalogos/workflow` como fuente única de verdad

- Archivos: `frontend/src/services/apiClient.js`, `frontend/src/services/syncService.js`, `frontend/src/services/flujoService.js`, `frontend/src/services/validacion.js`, `frontend/src/services/workflowService.js`, `frontend/src/components/common/Toast.jsx`, `frontend/src/components/common/ModalBase.jsx`, `backend/models.py`, `backend/routers/catalogo.py`
- Tareas STATE: F0-F4
- Deploy: NO

## 2026-09-27T16:30Z · @codegpt · [FIX] · Correcciones en backend y módulo de indicadores

- `crear_ac` estaba truncado (el decorador `@router.get` quedó dentro de la función)
- Restaurado el endpoint `GET /api/v1/acciones-correctivas` que faltaba
- `listar_pm` pasaba argumentos desordenados a `_listar_sgc`
- `_exportar_sgc_word` usaba funciones sin importar (NameError garantizado)
- Indicadores: paginación, búsqueda, selector de año, validación de captura

- Archivos: `backend/routers/acciones.py`, `backend/routers/planes.py`, `backend/routers/_sgc_common.py`, `frontend/src/components/indicadores/IndicadoresView.jsx`
- Tareas STATE: (sesión previa)
- Deploy: NO