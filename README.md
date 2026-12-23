# MARS

```text
███    ███  █████  ██████  ███████
████  ████ ██   ██ ██   ██ ██
██ ████ ██ ███████ ██████  ███████
██  ██  ██ ██   ██ ██   ██      ██
██      ██ ██   ██ ██   ██ ███████
```

[![CI](https://github.com/ALVZ93/mars/actions/workflows/ci.yml/badge.svg)](https://github.com/ALVZ93/mars/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-EF4137.svg)](LICENSE)
[![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-303030.svg)](https://nodejs.org/en/download)
[![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-EF4137.svg)](#instalación)

MARS es un harness local para trabajar con IA sobre repositorios y carpetas de trabajo desde la terminal. Conecta el modelo que elijas, mantiene sesiones y memoria revisada por proyecto y ofrece herramientas de lectura, escritura, búsqueda, Git, shell, verificación, skills, workflows y servidores MCP.

**El modelo propone; MARS ejecuta, limita y comprueba.** Una tarea no termina en un mensaje del modelo, sino en un recibo con lo que de verdad pasó:

```sh
mars run "La página 1 muestra los elementos de la página 2" --workflow bugfix --isolate --receipt recibo.md
```

- **Prueba de arreglo.** El agente escribe un test que reproduce el bug. MARS exige que falle antes del arreglo, que el fallo venga de ese test y que pase después. El test queda protegido para que no se pueda «arreglar» debilitándolo.
- **Con la CLI que ya usas.** `--engine claude` o `--engine codex` deja que Claude Code o Codex escriban el test y el arreglo; MARS sigue exigiendo y comprobando la prueba. Claude Code se usa solo con `ANTHROPIC_API_KEY`, nunca con el login de una suscripción de Claude.
- **Un modelo hace, otro revisa.** `--workflow cross-review --implementer codex --reviewer claude`: un agente implementa, otro de otro proveedor revisa el diff en solo lectura y sus hallazgos vuelven al implementador. Los agentes se declaran en `.mars/agents/*.md` (motor, modelo, permisos, instrucciones); `mars agents` los lista. Ver [ADR 010](docs/decisions/010-agents-and-cross-review.md).
- **Revisión adaptativa opcional.** Añade `--light-reviewer AGENTE` a `cross-review` o `mars next` para delegar la primera revisión de cambios pequeños. El revisor principal se ocupa de los cambios complejos y de las correcciones. [Criterios y límites](docs/decisions/010-agents-and-cross-review.md#revisión-adaptativa).
- **Features con estado verificado.** `.mars/features.json` lista qué construir (escenarios de aceptación, spec, dependencias). `mars next --allow-shell` coge la siguiente, la pasa por `cross-review` y la marca `accepted` solo si los checks pasan y el revisor aprueba; con hallazgos abiertos queda `passing` y, agotados los intentos, `blocked`. El estado lo escribe MARS, nunca el modelo. Ver [ADR 011](docs/decisions/011-feature-loop.md).
- **Una política para todos los motores.** `contract.protect` (ficheros que no se tocan) y `contract.denyCommands` (comandos prohibidos) se aplican a Claude Code como reglas de denegación y a Codex como auditoría de MARS tras cada turno; cada comando ejecutado queda en el recibo. Ver [ADR 012](docs/decisions/012-one-policy-every-engine.md).
- **Tu árbol intacto.** `--isolate` trabaja en una copia aparte. `mars runs diff|apply|discard` deciden qué llega a tu proyecto.
- **Presupuesto** de tiempo, peticiones y tokens para toda la tarea.
- **Recibo Markdown** listo para un PR, sin texto del modelo y con las credenciales redactadas.

### Controlar el coste por tarea

El 23 de diciembre repetimos [diez tareas en serie](evals/RESULTS.md) con la prueba LRU ampliada. MARS con Luna consumió 6,14 créditos estimados frente a 39,56 de Sol directo, un ahorro del 84,48 %. Fue más rápido en cinco tareas y tardó 77,63 segundos de media frente a 58,79 de Sol.

Ambos pasaron las pruebas de las diez tareas. MARS obtuvo ocho aprobaciones y dejó dos revisiones abiertas. Las 20 ejecuciones terminaron sin errores HTTP 429 registrados. Los [resultados anteriores](evals/RESULTS.md) incluyen la tanda afectada por esos errores.

Al repetir solo las cinco tareas que requirieron correcciones, MARS con parches de Luna bajó de 114,89 a 79,66 segundos de media. Sol directo había tardado 62,37 segundos en esas mismas tareas. La [comparación de las cinco tareas](evals/RESULTS.md) incluye las nuevas pruebas de precisión en SemVer y fechas.

El [laboratorio sintético](evals/synthetic/README.md) compara Luna y Terra sobre las mismas 100 soluciones. Ambos detectaron los 50 fallos introducidos. Luna consumió 5,60 créditos estimados y Terra 46,51 en la fase de revisión. Las [comparaciones de coste y tiempo](evals/RESULTS.md) detallan las limitaciones de cada muestra.

Para dar al implementador un intento de reparación antes de recurrir al agente de respaldo, usa `--repair-attempts 1`. El valor predeterminado sigue siendo cero.

```sh
mars run "Corrige el cálculo" --workflow cross-review --implementer luna --reviewer terra --fallback-implementer sol --isolate --draft-edits --context-file src/calc.js --context-file test/calc.test.js --repair-attempts 1 --allow-shell
```

En borradores, parches y selección automática, si los checks detectan un error de sintaxis de JavaScript reconocido, MARS pide reemplazos exactos en una sesión de solo lectura. Limita la edición a los archivos `.js`, `.mjs` y `.cjs` que modificó mediante propuestas estructuradas, excluye los tests y repite los checks. Otros fallos usan el intento de reparación habitual. Cada intento comparte el presupuesto de la tarea.

Con `--auto-edits`, MARS elige el formato de edición antes de consultar al modelo. Si entre los archivos de contexto hay un único archivo que no sea de pruebas y ocupa al menos 1 KiB en UTF-8, usa parches. En los demás casos usa un borrador completo. El recibo y `agents.autoEdits` en el informe registran la elección.

```sh
mars run "Corrige el cálculo" --workflow cross-review --implementer luna --reviewer terra --isolate --auto-edits --context-file src/calc.js --context-file test/calc.test.js --allow-shell
```

La regla es experimental y requiere archivos de código y pruebas. Un README adicional cuenta como otro archivo y hace que MARS elija el borrador. Las correcciones del implementador inicial usan parches en ambos casos. Si fallan los checks y se activa el agente de respaldo, este conserva su flujo habitual. Elige solo una de las tres opciones de edición. Sin ellas se mantiene el flujo habitual.

El modo experimental `--patch-edits` requiere al menos un archivo fuente y uno de pruebas indicados con `--context-file`.

```sh
mars run "Corrige el cálculo" --workflow cross-review --implementer luna --reviewer terra --isolate --patch-edits --context-file src/calc.js --context-file test/calc.test.js --allow-shell
```

MARS entrega los archivos al implementador en una sesión de solo lectura y aplica sus reemplazos literales en orden en la copia aislada. Cada fragmento debe coincidir una sola vez. MARS valida la propuesta completa antes de escribir. El esquema separa las rutas de código y las de pruebas. En los archivos de pruebas solo se puede añadir contenido al final. Si el revisor pide cambios, el implementador recibe los archivos actualizados y vuelve a proponer fragmentos. Tras cada corrección se repiten los checks y la revisión. Un agente de respaldo configurado con `--fallback-implementer` conserva su flujo habitual de edición si fallan los checks.

Elige una sola modalidad por ejecución. Las dos requieren aislamiento y al menos un archivo de pruebas existente.

Para correcciones pequeñas con archivos conocidos, `--draft-edits` pide una primera propuesta en una sola respuesta de solo lectura. MARS aplica los cambios en una copia aislada, ejecuta las comprobaciones y pide una revisión independiente.

```sh
mars run "Corrige el cálculo" --workflow cross-review --implementer luna --reviewer terra --light-reviewer luna --isolate --draft-edits --context-file src/calc.js --context-file test/calc.test.js --allow-shell
```

Este ejemplo requiere agentes configurados en el proyecto. Elige únicamente archivos de texto que puedas compartir con los modelos y modificar. El borrador inicial puede sustituir archivos fuente indicados y debe añadir pruebas a un archivo de tests existente. Se conservan las pruebas anteriores. Los límites son 24 KiB de entrada y 24 KiB de archivos resultantes modificados. Las correcciones posteriores usan el flujo habitual en la copia aislada.

Si has definido agentes `luna` y `sol`, puedes empezar con el económico y reservar el más potente para fallos de verificación y revisiones complejas.

```sh
mars run "Corrige el redondeo" --workflow cross-review --implementer luna --fallback-implementer sol --reviewer sol --light-reviewer luna --budget-cost 0.50 --prices rates.json --allow-shell --isolate --receipt recibo.md
```

- Define `rates.json` con [tarifas por millón de tokens](evals/README.md#cost-per-correct-result) para cada modelo. El límite usa la misma moneda. MARS consulta el consumo antes de cada turno. El último turno puede superar el límite y una CLI externa puede ejecutar varias peticiones dentro del turno. Si faltan datos de consumo, se bloquea el turno siguiente.
- Si los checks fallan después de los reintentos configurados, `--fallback-implementer` habilita una reparación adicional en el mismo árbol. El revisor principal comprueba el resultado en una sesión independiente. Si los checks pasan a la primera, el agente de respaldo no interviene como implementador.
- Con `--reuse-verified ID`, el implementador inicial recibe un procedimiento aprendido y aprobado. Elige el ID de una propuesta de `mars learn` que hayas aprobado con `mars skills approve ID`.
- En `mars next` el presupuesto se reinicia por feature. Para evaluar el ahorro frente al modelo de referencia usa [la comparación por acierto](evals/README.md#cost-per-correct-result).

Empieza por la [guía rápida](docs/guia-rapida.md). Para el funcionamiento interno, lee la [arquitectura](docs/arquitectura.md). La [evaluación](evals/RESULTS.md) mide si MARS aporta algo frente a usar el modelo sin MARS, fallos incluidos.

La [dirección de producto y guía de memoria](docs/direccion-producto.md) explica cómo proponer notas, aprobar procedimientos y reutilizar trabajo verificado. `mars learn SESSION_ID` captura un borrador local sin llamadas al modelo (en revisiones aprobadas incluye las rutas del diff y el número de rondas); `mars memory` y `mars skills pending` permiten revisarlo antes de activarlo.

Consulta [qué aporta el harness frente a usar un modelo directamente](docs/ventajas-del-harness.md): ventajas comprobables, límites y mejoras pendientes. Los workflows `bugfix` y `feature` admiten reparación opt-in de checks fallidos (`--repair-attempts 1`); `--report reports/tarea-001.json` exporta los resultados de una tarea, incluso si falla.

- Funciona en Windows, macOS y Linux.
- Las credenciales se guardan en Credential Manager, Keychain o Secret Service.
- No requiere una cuenta de MARS, backend central ni telemetría remota.
- Cada usuario conecta su suscripción de ChatGPT/Codex o aporta sus propias credenciales de proveedor.

Licencia [Apache 2.0](LICENSE) · [Repositorio](https://github.com/ALVZ93/mars) · [Incidencias](https://github.com/ALVZ93/mars/issues) · [Seguridad](SECURITY.md)

## Requisitos

- Node.js 24 o posterior.
- npm, incluido con Node.js.
- Una terminal: PowerShell en Windows; Terminal, bash o zsh en macOS/Linux.
- Opcional: Docker para aislar la ejecución de shell.

Descarga Node.js desde [nodejs.org/download](https://nodejs.org/en/download). Después abre una terminal nueva y comprueba:

```sh
node --version
npm --version
```

`node --version` debe mostrar `v24` o una versión posterior.

## Instalación

El comando es el mismo en los tres sistemas.

### Windows — PowerShell

```powershell
npm install --global @alvz93/mars
mars --version
```

### macOS — Terminal

```sh
npm install --global @alvz93/mars
mars --version
```

### Linux — bash o zsh

```sh
npm install --global @alvz93/mars
mars --version
```

Para probar MARS sin instalarlo globalmente:

```sh
npx @alvz93/mars@latest --version
npx @alvz93/mars@latest "Responde con: MARS funciona" --model fake:scripted --no-save
```

Si macOS o Linux devuelve `EACCES` durante la instalación global, usa un gestor de versiones de Node o ejecuta MARS mediante `npx`; no hace falta instalarlo con `sudo`. Consulta la [guía oficial de permisos de npm](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally/).

Para actualizar o desinstalar:

```sh
npm install --global @alvz93/mars@latest
npm uninstall --global @alvz93/mars
```

## Prueba sin cuenta ni API key

`fake:scripted` es un proveedor local determinista para comprobar la instalación. No usa red ni consume tokens.

```sh
mkdir mars-test
cd mars-test
mars init
mars doctor
mars "Responde con: instalación correcta" --model fake:scripted --no-save
```

Puedes borrar la carpeta `mars-test` al terminar.

## OpenAI con tu suscripción de ChatGPT

MARS incluye el runtime oficial de Codex y puede usar los límites incluidos en una suscripción de ChatGPT compatible. Codex gestiona el navegador, los tokens y su renovación; MARS no los lee ni los guarda.

```sh
mars login openai-codex
mars auth status
mars config set model.default openai-codex:gpt-5.6-sol
mars "Analiza este repositorio y explícame cómo está organizado"
```

En un servidor sin navegador usa el flujo de código de dispositivo:

```sh
mars login openai-codex --device
```

Este acceso consume la cuota de Codex de tu plan de ChatGPT. La disponibilidad de modelos y los límites dependen de la cuenta y del workspace elegidos.

## OpenAI con API key

MARS admite OpenAI mediante una API key. El comando abre una entrada oculta y guarda la clave en el almacén seguro del sistema:

```sh
mars login openai --api-key
mars auth status
mars config set model.default openai:gpt-4o-mini
mars "Analiza este repositorio y explícame cómo está organizado"
```

El modelo debe estar habilitado en tu cuenta de OpenAI API y puede sustituirse por cualquier ID compatible mostrado por `mars models`. La API de OpenAI se factura por separado de ChatGPT. MARS no lee cookies ni reutiliza sesiones del navegador.

## Conectar un proveedor

La forma recomendada para una persona es el login interactivo: MARS solicita la API key sin mostrarla y la guarda en el almacén seguro del sistema.

```sh
mars auth providers
mars login openai --api-key
mars auth status
mars models
```

También están disponibles:

```sh
mars login anthropic --api-key
mars login kimi-code --api-key
mars login gemini --api-key
mars login qwen --api-key
mars login openrouter --api-key
```

Selecciona después un identificador mostrado por `mars models`:

```sh
mars config set model.default openai:gpt-4o-mini
mars
```

| Proveedor | Identificador | Autenticación estable |
| --- | --- | --- |
| OpenAI / Codex | `openai-codex:MODELO` | Suscripción de ChatGPT mediante el runtime oficial de Codex |
| OpenAI API | `openai:MODELO` | API key con facturación por consumo |
| Anthropic API | `anthropic:MODELO` | API key |
| Kimi Code | `kimi-code:MODELO` | API key |
| Google Gemini API | `gemini:MODELO` | API key u OAuth con cliente propio |
| Qwen / Model Studio | `qwen:MODELO` | API key |
| OpenRouter | `openrouter:MODELO` | API key |
| Ollama local | `ollama:MODELO` | No requiere login |

El acceso por suscripción de OpenAI usa exclusivamente el runtime oficial de Codex. Kimi subscription auth permanece experimental y desactivado por defecto; el login de claude.ai no se ofrece a aplicaciones de terceros sin aprobación. Consulta la [matriz de proveedores](docs/auth/provider-matrix.md).

### Variables de entorno para automatización

El login interactivo evita dejar secretos en el historial de la terminal. Para CI o automatización puedes usar variables de entorno gestionadas por tu plataforma.

PowerShell:

```powershell
$env:OPENAI_API_KEY = "tu-clave"
mars "Revisa este proyecto" --model openai:MODELO --no-save
```

Símbolo del sistema de Windows:

```bat
set OPENAI_API_KEY=tu-clave
mars "Revisa este proyecto" --model openai:MODELO --no-save
```

macOS/Linux:

```sh
export OPENAI_API_KEY="tu-clave"
mars "Revisa este proyecto" --model openai:MODELO --no-save
```

MARS reconoce también `ANTHROPIC_API_KEY`, `KIMI_API_KEY`, `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `DASHSCOPE_API_KEY`, `QWEN_API_KEY` y `OPENROUTER_API_KEY`.

## Usarlo en un proyecto

Abre una terminal dentro de cualquier repositorio:

```sh
cd ruta/al/proyecto
mars init
mars doctor
mars
```

MARS usa el directorio actual como workspace. `--workspace RUTA` permite seleccionar otro. Dentro del modo interactivo:

- Enter envía la tarea.
- Tab abre el selector de modelos.
- Ctrl+P muestra los comandos.
- Esc o Ctrl+C interrumpe la tarea activa.
- `/permissions` revisa el acceso a shell.
- `/new` crea una sesión y `/resume ID` retoma otra.
- `/model`, `/models`, `/check`, `/skills`, `/workflows` y `/help` muestran las funciones principales.

También puedes ejecutar una tarea sin abrir la interfaz:

```sh
mars "Explica la arquitectura de este repositorio"
mars "Corrige los tests que fallan" --verify
mars "Revisa el diff actual" --workflow review --route
mars run "El total no suma los céntimos" --workflow bugfix --isolate --receipt reports/total.md --budget-time 900000
```

## Comandos principales

| Comando | Función |
| --- | --- |
| `mars` | Abre una sesión interactiva |
| `mars "TAREA"` | Ejecuta una tarea y termina |
| `mars features` / `mars next` | Estado de `.mars/features.json`; construir la siguiente feature con implementador y revisor |
| `mars init [--ci]` | Crea `.mars/config.json` con el gate (los checks detectados como `verification.commands`) y, si el proyecto no tiene mapa, un esqueleto corto de `AGENTS.md`. Con `--ci`, `.mars/gate.mjs` y un workflow de GitHub que ejecuta el mismo gate en cada PR |
| `mars doctor` | Diagnostica Node, Git, configuración, credenciales y sandbox |
| `mars login PROVEEDOR --api-key` | Guarda una API key de forma interactiva |
| `mars login openai-codex` | Conecta una suscripción de ChatGPT mediante Codex |
| `mars auth status` | Muestra proveedores conectados |
| `mars auth logout PROVEEDOR` | Elimina una credencial |
| `mars auth migrate` | Migra el antiguo archivo de credenciales al llavero nativo |
| `mars models` | Lista modelos conocidos y su estado de autenticación |
| `mars sessions` | Lista sesiones del proyecto |
| `mars resume ID` | Retoma una sesión |
| `mars check` | Ejecuta la verificación del proyecto |
| `mars runs` | Lista ejecuciones aisladas (`--isolate`) |
| `mars runs diff ID` / `apply ID` / `discard ID` | Revisa, aplica o descarta el diff de una ejecución aislada |
| `mars skills` | Lista skills personales y del proyecto |
| `mars workflows` | Lista workflows disponibles |
| `mars health` | Muestra el último estado observado de los proveedores |
| `mars --help` | Muestra todas las opciones |

## Configuración

La configuración del proyecto vive en `.mars/config.json`. La configuración personal se guarda en:

| Sistema | Ruta |
| --- | --- |
| Windows | `%APPDATA%\\mars\\config.json` |
| macOS/Linux | `${XDG_CONFIG_HOME:-~/.config}/mars/config.json` |

La precedencia es: flags, entorno, proyecto, usuario y valores predeterminados.

```sh
mars config show
mars config path
mars config set permissions.shell ask
mars config set limits.maxTurns 32
mars config set verification.commands '["npm test","npm run lint"]'
```

En PowerShell, si las comillas del JSON se modifican al copiar el último comando, edita `.mars/config.json` directamente:

```json
{
  "verification": {
    "commands": ["npm test", "npm run lint"]
  }
}
```

Sin `verification.commands`, MARS detecta los scripts `typecheck`, `test`, `lint` y `build` de `package.json`. Los checks configurados permiten verificar proyectos Python, Rust, Go u otros stacks y atraviesan los mismos permisos y sandbox que la shell.

La referencia completa de configuración, routing, roles, permisos, skills y MCP está en [docs/configuration.md](docs/configuration.md).

## Credenciales y datos locales

Por defecto, MARS exige el almacén nativo del sistema. Si `mars doctor` indica que no está disponible, comprueba que la dependencia opcional se instaló y que Linux dispone de un servicio de secretos compatible.

`MARS_CREDENTIAL_STORE=file` habilita un JSON local únicamente para desarrollo. `mars auth migrate` copia ese archivo al llavero, verifica cada entrada y solo entonces elimina el original.

Las sesiones, evidencia y eventos permanecen dentro de `.mars/` en cada workspace. Los eventos no guardan el texto del modelo ni el contenido de las tareas. Consulta las rutas y comandos de limpieza en [docs/configuration.md](docs/configuration.md).

## Permisos y aislamiento

La shell pide permiso por defecto. En Windows ejecuta PowerShell; en macOS y Linux ejecuta bash. `--allow-shell` permite shell durante ese proceso y debe usarse solo con tareas de confianza.

```sh
mars "Ejecuta los tests y corrige los fallos" --allow-shell
mars "Ejecuta los tests y corrige los fallos" --sandbox docker
```

El modo host corre con los permisos de tu usuario. `--sandbox docker` usa un contenedor efímero, monta el workspace, desactiva la red y limita CPU y memoria; requiere Docker y una imagen que contenga las herramientas del proyecto.

Las herramientas de archivos bloquean escapes del workspace, rutas sensibles y enlaces peligrosos. Los servidores MCP configurados por el usuario son procesos externos y deben tratarse como código de confianza.

## Estado y compatibilidad

La CI prueba Node.js 24 en Windows, macOS y Linux. Instala el tarball en un directorio limpio y valida instalación local/global, `npx`, `pnpm dlx`, CLI, exports del SDK y carga del backend nativo. Los tests offline no validan permisos ni disponibilidad de cuentas reales de proveedores.

Para informar de un fallo, abre una [issue](https://github.com/ALVZ93/mars/issues) con sistema operativo, versión de Node, salida de `mars doctor` y pasos de reproducción, sin incluir claves ni tokens. Las vulnerabilidades deben enviarse mediante el [reporte privado](https://github.com/ALVZ93/mars/security/advisories/new).

## Desarrollo

Las instrucciones para clonar, compilar, probar y contribuir viven en [CONTRIBUTING.md](CONTRIBUTING.md). El proceso de release está en [docs/releasing.md](docs/releasing.md).
