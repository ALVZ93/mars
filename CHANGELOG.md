# Changelog

Todos los cambios relevantes se documentarán aquí. El proyecto sigue [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- MARS resuelve las rutas equivalentes de los directorios temporales al descartar una ejecución aislada y al iniciar servidores MCP dentro de la copia de trabajo.
- Se actualiza la versión mínima de Zod a 4.6.6.

### Added

- Laboratorio de revisión con 100 variantes de JavaScript, pruebas locales y mediciones reproducibles de consumo.

- Cuando el contexto cubre todos los cambios, MARS pide al revisor que evite lecturas y pruebas repetidas y compruebe que su propuesta conserva los casos válidos.

- Los reintentos de edición estructurada acotan las reparaciones de sintaxis de JavaScript a los archivos fuente modificados antes de activar el respaldo.

- `--auto-edits` elige localmente entre borrador y parches en revisión cruzada y registra la elección en el recibo y el informe.

- `--patch-edits` permite proponer reemplazos exactos en archivos aislados, también durante las correcciones de revisión cruzada.

- Presupuesto estimado por tarea con `--budget-cost` y `--prices`. Los turnos de motores externos cuentan para los límites de peticiones y tokens.
- `--fallback-implementer` permite una reparación adicional tras fallos de verificación. `--reuse-verified` carga un procedimiento aprobado por ID en la implementación inicial.
- Revisión adaptativa opcional con `--light-reviewer`, consumo por agente en `engineUsage` y borradores de aprendizaje de revisiones aprobadas.
- `node evals/score.mjs` calcula tokens y coste estimado por acierto. Dos tareas multifichero cubren veredictos y costes.

- `openai-codex` lanza el binario de Codex con `--ignore-user-config`: plugins, servidores MCP y hooks del usuario no se cargan (turnos de ~4 min a ~7 s en una configuración de escritorio típica); la autenticación sigue gestionada por Codex en `CODEX_HOME`. La cancelación termina todo el árbol de procesos.
- `bugfix` con prueba rojo→verde: fase `reproduce` con `declare_reproduction`, test que debe fallar antes y pasar después, y archivos de reproducción protegidos (ADR 008).
- Contrato de tarea `contract.protect`: escrituras denegadas y detección por hash antes de cada verificación, sin reparación.
- Recibos Markdown `--receipt FILE.md` / SDK `renderReceipt` con veredicto, prueba, contrato, checks y cambios.
- Presupuesto global de tarea (`budget.*`, `--budget-time/-requests/-tokens`) compartido por fases, reparaciones, reintentos y checks; `BudgetExceededError` y `RunReport.budget`.
- Ejecuciones aisladas `--isolate` en `git worktree` con base exacta del árbol actual, diff atribuido al agente y comandos `mars runs list|diff|apply|discard`; `RunReport.isolation`.
- Memoria y procedimientos revisados por proyecto, con propuestas del agente, revisión CLI/interactiva, procedencia, lock de escritura y carga por relevancia.
- Captura local `mars learn SESSION_ID` / SDK `learnFrom` desde sesiones verificadas, sin enviar historiales ni llamar al modelo.
- Recibos mínimos de verificación en sesiones y comandos de gestión local independientes del backend de credenciales.
- Reparación opt-in de workflows tras checks fallidos, acotada a 0–3 intentos y sin escalada de permisos.
- Informes SDK `lastRun` / `RunReport` y exportación CLI `--report` con resultados de checks, métricas observadas y uso comunicado por proveedores.
- Documento de ventajas del harness frente a uso directo del modelo, con capacidades actuales, límites y prioridades pendientes.
- Agent runtime multi-provider, CLI interactiva, tools de workspace, sesiones y SDK.
- Routing determinista, workflows, skills, evidencia local, MCP stdio y sandbox Docker opt-in.
- Empaquetado npm con la CLI `mars`.

### Changed

- En revisiones sucesivas con la misma sesión, MARS omite los parches idénticos y reutiliza las instrucciones de la primera ronda.

- `cross-review` exige una aprobación explícita sin hallazgos. Antes, `changes` sin hallazgos contaba como aprobación. Las respuestas contradictorias ahora fallan y un informe sin revisión ya no puede desbloquear dependencias en `mars next`.

- La API pública adopta `createMars`, `MarsError`, `MarsOptions` y `MarsHook`; se elimina la nomenclatura provisional anterior.
- Core, SDK y CLI se dividen en módulos con dependencias explícitas; el SDK expone únicamente su superficie pública deliberada.
- El paquete publica exclusivamente el binario `mars`.
- Los checks de proyecto usan el mismo executor, permisos y sandbox que el shell del agente.
- Las sesiones compactan turnos antiguos completos al alcanzar el límite local de contexto.
- OpenAI Codex usa el SDK/runtime oficial para acceder mediante suscripción de ChatGPT; Kimi subscription auth queda experimental y desactivado por defecto.

### Security

- Búsqueda y diffs Git excluyen rutas sensibles; Git de inspección desactiva helpers ejecutables.
- Las fases de lectura restringen sus herramientas en runtime y shell respeta las políticas Git reconocibles.
- El adapter Anthropic bloquea OAuth y elimina el client ID heredado; Kimi exige opt-in también al usar credenciales guardadas.
- Anthropic browser auth queda desactivado para cumplir su política de integraciones de terceros.
- La verificación requiere al menos un check real con exit code cero.

### Fixed

- La compactación de conversaciones largas conserva un solo aviso de MARS aunque el historial ya contenga avisos repetidos.

- Gemini envía `systemInstruction`, usa IDs de herramientas únicos y rechaza streams incompletos; Gemini y Anthropic procesan SSE con CRLF y límites de tamaño.
- Codex reinicia el hilo cuando cambian el modelo, herramientas o historial; OpenAI permite esquemas MCP con propiedades opcionales sin exigir strict incompatible.
- Workflows y checks mantienen exclusión de sesión, propagan cancelación y persisten fallos; `check --json` devuelve código de error cuando corresponde.
- MCP drena stderr, descubre páginas de herramientas, acota respuestas y permite reconectar tras cerrar.
- Configuración y sesiones tienen versiones; los fallos de persistencia no provocan rechazos asíncronos sin manejar.
- La CLI rechaza resume sin terminal y conserva la conversación si falla el cambio de modelo; logout Gemini con API key no requiere un cliente OAuth.
