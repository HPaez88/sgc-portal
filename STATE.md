# STATE — Tablero de tareas del SGC Portal

> Fuente de verdad del avance. El tracker interno del agente no cuenta: **lo que está en disco es lo que vale**.
> Regla de 3 archivos: cada tarea tocada actualiza el código + `STATE.md` + `CHANGELOG.md`.

**Última actualización:** 2026-12-17 · @claude-code

---

## Formatos de AC importados — 2026-11-24

- [x] AC#28/2026 fusionada en AC#22/2026 (`fusionar_ac`), contador AC 2026 en 27
- [x] 16 formatos OOMRSC-20 + 85 evidencias importados (`importar_formatos_ac`); Expediente en el detalle de AC
- [ ] AC#10/2025 y AC#10/2026: el Excel de la carpeta no corresponde a la AC del portal — esperar confirmación de @human
- [ ] Sin acción de contención en el Excel: AC#3, 4, 5/2026, AC#14, 20/2025 — las áreas la capturan (AC#17/2025 cerrada, formato dado por completo)
- [ ] AC#15/2025: @human revisa el encabezado del Excel (folio 8 / Auditoría Externa)
- [ ] Sin carpeta: AVM-07 y AC#19/2026
- [x] AC#18/2026 cerrada efectiva (dictamen de Mariana Pérez)
- [x] AC/PM: filtro de área; cada usuario entra con su área (SGC con todas)
- [x] AC/PM: 5 fases con fecha y quién; auditor solicita evidencia adicional con aviso al área
- [x] Riesgos: matriz por área en tabla, matriz del área en una tabla, plan de acción en tabla
- [x] Bitácora: cambios de estado de AC/PM automáticos + buscador en todos los campos; fechas de seguimiento con quién
- [x] Avisos por correo: interruptor por tema (Super Admin y Gladys)
- [x] Indicadores: subir evidencia PDF/PowerPoint comprimida junto al resultado
- [x] Velocidad: gzip + caché de /assets + precarga de módulos
- [x] Listas de AC y PM adaptables a pantalla/zoom (anchos fijos, tarjetas < 1280 px con todas las opciones)

## Riesgos, Indicadores, AC/PM y harness v0.17 — 2026-11-17

- [x] R1 — Riesgos: aceptación directa del SGC ("Aceptar y generar planes"), `aceptacionDe` compartida, regla de servidor para ACEPTADA directa
- [x] R2 — Riesgos: ajuste por el SGC con sincronía al PM (`pmSincronizado`); con plan de mejora solo Super Admin y gescobar@ (pantalla + `flujo_reglas.py`)
- [x] R3 — Riesgos: Seguimiento con avance de actividades y ventana "Ver actividades"; sin registros en blanco; matriz en lista plana y tablas
- [x] R4 — Datos: 3 riesgos en blanco quitados en producción (`backend/scripts/quitar_riesgos_vacios.py`, respaldo en bitácora)
- [x] I1 — Indicadores: ficha del proyecto con selector de fichas, datos del indicador bloqueados, catálogos en listas
- [x] I2 — Indicadores: ventana del indicador por temas/subtemas, leyenda Lista/Texto/Bloqueado, sentido e impacto como botones, CREMAA con conteo real
- [x] I3 — Proyecto: descargas en tabla, actividades separadas, firmas y titular ligados al catálogo, presupuesto con formato de moneda
- [x] A1 — AC y PM: actividades en bloques (`common/ActividadesPlan.jsx`), sugerencia de responsable del catálogo, sin mutación
- [x] H1 — hpaez-harness v0.17 instalado (`skills/`, `AGENT-SURFACES.md`); la carpeta `hpaez-harness/` (v0.7) queda por retirar con visto bueno de @human
- [x] H2 — Auditoría con el harness: `security-audit` run-1 (0 confirmados, 17 por validar, 2 descartados; detalle fuera del repo) y `prelaunch-guard` 2026-11-18
- [x] S1 — Auditoría run-1 cerrada: 16 de 17 corregidos con prueba; buzón queda como riesgo aceptado mientras BUZON_MODO=aprobacion
- [x] S2 — Cabeceras de seguridad (CSP sin violaciones en prueba local), sin /docs en producción, límite de intentos fallidos en /login
- [x] H3 — Revisión de diseño con hp-design-harness (design-review-gate): gate aprobado, promedio 8 (docs/design/review.md)
- [x] F1 — AC/PM vigentes: el SGC edita por sección y completa los precargados del Control 6 (pendientes no bloquean)
- [x] F2 — Solicitud de cambio del área (agregar/corregir/quitar actividad) con aprobación del SGC en la bandeja
- [x] F3 — Regla en servidor: contenido de AC/PM aprobada solo lo cambia el SGC o una solicitud aprobada; actividad con evidencia no se borra
- [x] U1 — Llevar el estilo de formularios (`common/estilosCampos.jsx`) a Auditorías, Revisión por la Dirección y Configuración

## Módulo Manual de la Calidad (consulta) 2026-10-13

- [x] M1 — `scripts/extraer_manual.py`: Manual OOMLSC-01 a 64 secciones por cláusula + anexos xlsx a tablas → `backend/knowledge/manual/manual.json`
- [x] M2 — API `/api/v1/manual` y descarga de originales
- [x] M3 — `ManualCalidadView`: índice por cláusula con búsqueda, pestaña por anexo (A18, A19, A20, A21 como tablas filtrables; A11 PDF embebido)
- [ ] M4 — A10 y A15 pendientes: @human los guarda como .xlsx/.docx y se re-ejecuta el script
- [x] D-M1 — Modelos `documentos` y `documento_revisiones` (Markdown por sección, hash, estados)
- [x] D-M2 — Router `/api/v1/documentos`: borrador, edición, envío con motivo, revisión (Admin ≠ autor), publicación (Director), rechazo, historial, diff
- [x] D-M3 — Semilla del Manual y anexos desde manual.json como Rev. 75 publicada
- [x] D-M4 — Vista Manual: lectura amplia Markdown, editor por sección con vista previa, barra de flujo, modales de revisión/aprobación, historial con diff
- [ ] M5 — Matrices derivadas (fase 4) → ver spec control-documental

## Feature control-documental — spec en `specs/control-documental/` (aprobada por @human 2026-10-13)

### Phase 0 — identidad mínima
- [x] `T0.1` @claude-code — Tabla usuarios + migración con hash bcrypt
- [x] `T0.2` @claude-code — Login API + dependencia usuario_actual
- [x] `T0.3` @claude-code — Frontend login contra API, sin contraseña visible
### Phase 1 — modelo y API
- [ ] `T1.1` @claude-code — Modelos de documentos, secciones, revisiones, relaciones
- [x] `T1.2` @claude-code — Archivos a B2 con validación y antivirus (evidencias de AC/PM ya usan el pipeline; bucket SGC-Portal conectado 2026-10-14)
- [ ] `T1.3` @claude-code — Extracción de texto a secciones (docx/xlsx/pdf)
- [ ] `T1.4` @claude-code — Router documentos con permisos y flujo de aprobación
### Phase 2 — semilla y limpieza
- [ ] `T2.1` @claude-code — Seed con los 8 documentos reales
- [ ] `T2.2` @claude-code — Eliminar catálogo y conocimiento ficticios
### Phase 3 — UI
- [ ] `T3.1` @claude-code — Catálogo
- [ ] `T3.2` @claude-code — Ficha + visor
- [ ] `T3.3` @claude-code — Editor de borrador y asignación de proceso
- [ ] `T3.4` @claude-code — Bandeja de aprobación e historial
### Phase 4 — matrices derivadas
- [ ] `T4.1` @claude-code — Tablas A19/A20/A18/A10
- [ ] `T4.2` @claude-code — Matriz de procesos A21 derivada + alerta sin proceso
- [ ] `T4.3` @claude-code — Exportación Excel oficial
### Phase 5 — RAG
- [ ] `T5.1` @claude-code — Asesor ISO sobre documentos reales

## Backlog (planeado, NO implementar hasta indicación de @human)

- [ ] Multiempresa — plan en `specs/multiempresa/` (fases 0–6: fugas y pruebas de aislamiento, configuración por organismo, catálogos, marca y nomenclatura, módulos activables con indicadores ligeros para empresas, manual/Asesor, alta de empresa, integraciones)

## AC y PM reales desde Control 6 — 2026-10-23

- [x] C1 — `scripts/importar_control6.py`: AC y PM abiertos del Control 6 → formatos OOMRSC-20/21 EN_SEGUIMIENTO (área, dirección, proceso, responsable de hoja Datos, fechas y replanteos)
- [x] C2 — Datos de ejemplo de AC/PM eliminados del código; servidor reemplazado con 21 AC + 6 PM (respaldo previo)
- [x] C3 — Botón "Editar formato (SGC)" en AC y PM en seguimiento: el SGC corrige contenido sin cambiar estado ni folio, queda en bitácora
- [x] C6 — Folios consecutivos por año con nomenclatura del Control 6 (AC#25/2026, OM#10/2026), contador en servidor sembrado con el último emitido; reinicio anual
- [x] C7 — Portal instalable como app (manifest, íconos, service worker sin caché de datos)
- [x] C8 — Indicador de sincronización sin parpadeo (presencia local, no se reenvían valores sin cambios)
- [x] C9 — Aviso "Actualizar portal" cuando el servidor tiene versión nueva (revisa cada 5 min y al volver a la pestaña; espera a guardar pendientes)
- [x] C10 — Regla: sin evidencia en todas las actividades no se solicita cierre (AC y PM)
- [x] C11 — Cierre no efectivo: el auditor elige "seguimiento con nueva acción" (borrador ligado) o "solo cerrar"; ambos quedan CERRADO_NO_EFECTIVO
- [x] C12 — Pestaña "Por abrir" en AC y PM (hallazgos, riesgos, indicadores, documentos, cierres no efectivos) con aviso al responsable por correo (mailto) y registro de avisos
- [x] C13a — Integración Resend lista (servicio, endpoint con roles y límite por hora, plantilla HTML, fallback mailto)
- [ ] C13b — Activar Resend: dominio propio verificado + RESEND_API_KEY y MAIL_FROM en el .env del VPS (@human)
- [x] C14 — Fecha final de AC/PM calculada: actividad más tardía + 2 semanas, recorrida a día hábil; botones para agregar causas y actividades a mano (antes solo las llenaba la IA)
- [x] C15 — Decidido por @human (2026-11-06): 2 replanteos por actividad; el seguimiento y semáforo van por la fecha final, no actividad por actividad. Sin cambios de código.
- [x] C16 — Lista AC: No conformidad + origen con número; AC/RC por indicador en el cuadro de control; correo libre para admins. Ligadas 2026-11-13: AC#14/2025→24, AC#1/2026→41. Pendiente confirmar AC#10/2026 (#51 o #29) y AC#17/2025 (cerrada; sin indicador "eficiencia física" en catálogo).
- [x] C17 — Encargados del SGC (varios) por área y dirección desde Configuración; subdirecciones en el catálogo de direcciones (nombre, encargado, correo) y el área elige la suya. Pendiente: un mismo encargado de alcance limitado en 2+ áreas solo ve su área principal.
- [x] C18 — Replanteo de fecha final para registros sin actividades (Admin, máx 2 incl. Control 6). Decidido @human: sin replanteos y vencida → dictamen no eficaz + nueva acción (botón en el panel). Fecha de seguimiento fija al aprobar (2026-11-10); el panel aplica con o sin actividades.
- [x] C19 — Riesgos y oportunidades etapa 1 (matriz por área, tablero con mapas de calor, seguimiento con PM ligado, revisión SGC y dictamen de eficacia).
- [x] C20 — Riesgos etapa 2: IA que sugiere riesgos/oportunidades con el propósito del área (probado en real 2026-11-14).
- [x] C21 — Riesgos etapa 3: informes por área, dirección y organismo, comparativo anual, hallazgos y PDF (2026-11-14).
- [x] C22 — Riesgos: auditoría del módulo y corrección de errores (2026-11-14).
- [x] C23 — Riesgos, siguiente vuelta (2026-11-21/22): traer del año anterior con reevaluación, captura enero-febrero con avisos (solo áreas), ligas con indicadores y AC, pendientes operativos discretos en el Tablero.
- [ ] C4 — Completar causas, equipo y actividades de cada folio con los Excel individuales (@human los envía)
- [ ] C5 — Revisar en Control 6: AC#20/2026 replanteo #3 con fecha anterior; AC#24/2026 sin fecha de cierre; responsable de AC#1/2026; proceso de Jurídico (OM#5, OM#9)

## Persistencia central 2026-10-15

- [x] P1 — Tabla `estado_portal` + API `/api/v1/estado` (JSON por clave y organismo, quién/cuándo)
- [x] P2 — `useLocalStorage` sincronizado con el servidor (caché local, debounce, reintento, migración inicial de lo capturado en cada navegador)
- [x] P3 — Usos directos de localStorage (indicadores, revisión por la dirección, banner, presupuesto) pasan por estadoService
- [x] P4 — App espera el estado del organismo tras iniciar sesión; badge del header refleja la sincronización real
- [ ] P5 — Migrar clave por clave a tablas propias (AC y PM ya tienen tablas en backend) → spec

## Diseño y despliegue 2026-10-08

- [x] D1 — Dirección visual registrada (`docs/design/direction.md`, harness design-direction): Swiss/International, escala base 15px fija
- [x] D2 — Corregir tipografía gigante en laptops grandes: root 16.5–18px → 15px fijo, escala Tailwind estándar, mínimos en px
- [x] D3 — Asesor Normativo ISO: chat ocupa la altura disponible, barra operativa fusionada en la fila de filtros, hero de cláusulas compacto
- [x] D4 — Header: campana de notificaciones sin función eliminada; chat del Asesor se recalcula al desaparecer el banner de captura
- [x] D0 — Despliegue en VPS Hostinger (Docker + Traefik, Postgres propio, respaldo diario cifrado a B2) — ver CHANGELOG 2026-10-05

## Fase IA & Gobernanza 2026-10-02

- [x] I1 — Integración de Bitácora de Movimientos como 3ra pestaña en Control Documental (Catálogo | Matriz | Bitácora)
- [x] I2 — Base de conocimiento oficial ISO estructurada (`backend/knowledge/isos/`: ISO 9001:2015, ISO 14001:2015, ISO 45001:2018, ISO 19011:2018) y carpeta `custom/`
- [x] I3 — Motor RAG estricto y servicio de IA normativo (`iso_rag_service.py` y router `/api/v1/iso`)
- [x] I4 — Interfaz visual completa del Asesor Normativo ISO (`AgenteISOView.jsx`) con explorador interactivo de cláusulas y consultas fundamentadas
- [x] I5 — Actualización de navegación en Sidebar y Header (acceso directo a Asesor Normativo ISO)
- [x] I6 — Migración de modales (`ModalInactividad`, `BitacoraView`, `AuditoriasView`) a renderizado de portal en body (`createPortal`)
- [x] I7 — Sincronización bidireccional espejo entre directorios locales (`CodeGPT\sgc-portal` y `Documents\ChatGPT Proyectos\SGC Portal`) y verificación con GitHub
- [x] I8 — Validación completa de build y tests (1800 módulos OK, 64/64 tests aprobados en ambos proyectos)
- [x] I9 — Guía y base de conocimiento de transición ISO 9001:2015 a ISO 9001:2026 (`transicion_iso_9001_2015_a_2026.md`) con renderizado de tablas comparativas
- [x] I10 — Rediseño del Asesor Normativo ISO a pantalla completa (100% width) con navegación modular por pestañas (Chat, Consultas Frecuentes, Base Indexada, Explorador de Cláusulas)
- [x] I11 — Integración y Groundedness estricto de Documentación Interna SGC (`documentacion_interna_sgc_oomapasc.md`), Procedimientos (PR-CAL-01, PR-MEJ-01, PR-POT-01, PR-AUD-01), Registros/Formatos (OOMRSC-20, OOMRSC-21, REG-CLORO-01), Mapa de Procesos y Matriz de Trazabilidad dinámicos en el Asesor IA
- [x] I12 — Sistema de exportación y descarga de dictámenes normativos en PDF (`jsPDF`/`autoTable`) y Markdown (.md) para respuestas individuales y sesiones consolidadas (`isoExporter.js`)
- [x] I13 — Torre de Control Estratégica y Panel de Revisión por la Dirección (ISO 9001:2015 / 2026 § 9.3) con filtros por Ejercicio/Cuatrimestre/Dirección, 6 KPIs ejecutivos, semáforo institucional de 86 indicadores con levantamiento de AC con 1-click, radar de salud por dirección, diagnóstico ejecutivo con IA y exportación formal en PDF (`dashboardExporter.js`)

## Auditoría completa 2026-09-27

- [x] A0.1 — Consolidar directorios duplicados del proyecto (28 archivos exclusivos de `CodeGPT\sgc-portal`; 23 divergentes, todos más nuevos aquí)
- [x] A0.2 — Respaldo completo de ambos directorios antes de consolidar
- [x] A0.3 — Instalar disciplina del harness: `CONSTITUTION.md`
- [x] A0.4 — Instalar disciplina del harness: `STATE.md`, `CHANGELOG.md`, `SKILLS.md`
- [x] A0.5 — Extraer y leer reglas de `hpaez-harness` (protocol-sync, scope-boundaries, verify-loop, self-correction, silent-failure-hunter)
- [x] A1.1 — Auditoría: cazador de fallos silenciosos — **1 CRÍTICO** (clave Groq expuesta) + fetch crudo + descargas inseguras + diálogos nativos
- [ ] A1.2 — Auditoría: verificar que todo modal use `ModalBase` (17 modales con el patrón antiguo; 3 migrados)
- [x] A1.3 — Auditoría: verificar que toda llamada HTTP use `apiClient` — 4 migradas, 0 restantes fuera de apiClient
- [x] A1.4 — Auditoría: verificar que no queden `alert()` ni `confirm()` nativos — 0 restantes
- [x] A1.5 — Auditoría: cobertura de pruebas de la lógica crítica — 4 suites, 64 pruebas
- [x] A2.1 — Verificación final: build 1798 módulos OK + 64/64 tests + evidencia física

### Pendiente crítico para el @human

- [ ] **Revocar la clave de Groq expuesta** en la consola de Groq y emitir una nueva.
      El bundle de producción la sirvió públicamente hasta este cambio.

## Trabajo previo (Fases 0-5, sesión anterior)

- [x] F0 — Cimientos: `apiClient.js`, `Toast.jsx`, `ModalBase.jsx`, `validacion.js`
- [x] F1 — Persistencia: `syncService.js` con debounce y resolución de conflictos
- [x] F2 — Trazabilidad documental: impacto con citas fuertes vs menciones débiles
- [x] F3 — Puentes inter-módulos: `flujoService.js` (Indicador→AC, Auditoría→AC, Riesgo→PM, Documento→AC)
- [x] F4 — Backend como fuente de verdad: `/api/v1/catalogos/workflow`
- [x] F5 — Errores y calidad: 40+ `alert()` → toasts, 4 suites de pruebas

## Rediseño del módulo de Riesgos

- [x] R1 — Dashboard de vigilancia anual por área con aprobación
- [x] R2 — Pestaña Matriz con filtro obligatorio de área
- [x] R3 — `CampoPlanAccion` con auto-crecimiento (ResizeObserver)
- [x] R4 — Responsividad total: tarjetas en móvil, tabla en escritorio, cero scroll horizontal
- [x] R5 — Ejercicio siguiente (2027) disponible para planeación
- [x] R6 — Corrección del modal en portal (containing block por `transform`)

---

## Fuera de la auditoría

> Hallazgos detectados pero NO corregidos por estar fuera del alcance de la tarea actual.
> Se registran aquí; no se arreglan en línea.

- (vacío por ahora)

---

## Pendientes conocidos (backlog)

- [ ] Migrar los 14 modales restantes a `ModalBase` (los 3 de Riesgos/AC/PM ya están)
- [ ] Rotar la clave de Groq expuesta (acción del @human)
- [ ] Añadir campo explícito `ejercicio` a los registros de riesgo (hoy se deriva de `fecha_termino`)
- [ ] Mover los scripts `qa-*.mjs` a una carpeta `qa/` o eliminarlos del proyecto
- [ ] Conectar `DashboardView` al endpoint `/api/v1/dashboard` del backend para métricas reales
- [ ] Sustituir el login simulado por autenticación real
- [ ] Reemplazar `localStorage` como base de datos por persistencia exclusiva en Supabase