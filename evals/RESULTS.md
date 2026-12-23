# Eval results

## 23 de diciembre de 2026 · Tres ajustes del primer borrador

**Ningún ajuste igualó el tiempo medio de Sol con un ahorro mínimo del 93,34 % por acierto.** En la primera comparación, MARS fue más rápido en seis tareas y pasó las diez. Las otras cuatro elevaron su media a 79,21 s frente a 69,50 s de Sol. Los dos modelos recibieron las pruebas ampliadas de fechas, SemVer y revisión.

| Variante | Aciertos | Revisiones abiertas | Media (s) | Créditos estimados | Ahorro total | Ahorro por acierto |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sol directo | 9/10 | — | 69,50 | 40,2376 | — | — |
| A · Aviso general | 10/10 | 2 | 79,21 | 4,3486 | 89,19 % | 90,27 % |
| [B · Aviso selectivo](results/2026-12-23T17-26-32-000Z-38316.jsonl) | 10/10 | 1 | 87,54 | 7,3480 | 81,74 % | 83,56 % |
| [C · Contexto actualizado](results/2026-12-23T17-43-05-342Z-8768.jsonl) y [reintentos](results/2026-12-23T19-29-06-968Z-10112.jsonl) | 9/10 | 2 | 79,49 | 5,0295 | 87,50 % | 87,50 % |

### Comparación inicial con controles nuevos

| Registro | A (s) | Sol (s) | Llamadas de A | Revisión de A | Pruebas Sol |
| --- | ---: | ---: | ---: | --- | --- |
| [lru-cache-recency](results/2026-12-23T16-59-25-415Z-38268.jsonl) | 44,19 | 46,72 | 2 | Aprobada | Pasa |
| [money-half-away](results/2026-12-23T17-01-03-783Z-28464.jsonl) | 51,76 | 58,60 | 2 | Aprobada | Pasa |
| [retry-async-rejection](results/2026-12-23T17-02-59-980Z-38304.jsonl) | 31,22 | 48,12 | 2 | Aprobada | Pasa |
| [monthly-month-end](results/2026-12-23T17-04-26-079Z-38844.jsonl) | 120,39 | 69,34 | 5 | Aprobada | Pasa |
| [duration-decimal](results/2026-12-23T17-07-46-829Z-13108.jsonl) | 125,06 | 90,79 | 5 | Abierta | Pasa |
| [interval-merge](results/2026-12-23T17-11-30-272Z-39232.jsonl) | 38,25 | 55,66 | 2 | Aprobada | Pasa |
| [mars-review-verdict](results/2026-12-23T17-13-09-891Z-10760.jsonl) | 76,39 | 101,53 | 2 | Aprobada | Pasa |
| [csv-quotes](results/2026-12-23T17-16-14-405Z-39716.jsonl) | 128,37 | 59,25 | 6 | Aprobada | Pasa |
| [semver-prerelease-order](results/2026-12-23T17-19-28-820Z-25988.jsonl) | 69,40 | 71,06 | 3 | Aprobada | Falla |
| [mars-eval-cost](results/2026-12-23T17-21-57-992Z-31192.jsonl) | 107,07 | 93,92 | 4 | Abierta | Pasa |

- **A** pidió limitar los cambios y comprobar comparaciones exactas, desbordamientos y valores ausentes. Sol falló la prueba de precisión de SemVer. MARS necesitó a Terra en CSV y dejó abiertas duraciones y cálculo de costes.
- **B** limitó el aviso numérico a fuentes JavaScript y TypeScript con conversiones o validaciones numéricas. Terra intervino en CSV y cálculo de costes. En esta última tarea su llamada consumió 200.995 tokens de entrada y tardó 111 s.
- **C** pidió revisar las excepciones documentadas y entregó al respaldo el contenido actual de los archivos de contexto. Terra intervino en cálculo de costes, con 84.212 tokens de entrada y 52 s en su llamada. MARS falló SemVer, dejó abiertas las revisiones de SemVer y redondeo, y modificó un README fuera de alcance en el proyecto temporal de revisión.

Se ejecutaron 43 intentos en serie sobre proyectos temporales de Windows. En A se alternó el orden de MARS y Sol por tarea. B y C reutilizaron los mismos diez controles. En C el límite de uso interrumpió CSV, SemVer y cálculo de costes. Se repitieron esas tres tareas tras la renovación. La tabla incluye los diez intentos completos de C. El gasto de sus trece intentos es desconocido por falta de medición completa de los tres interrumpidos.

La carga pudo variar y solo hay una observación completa por combinación. Se mantuvo la instrucción original del primer borrador. El cambio propuesto entrega los archivos actualizados al respaldo cuando hay contexto precargado. No se midió su efecto de forma aislada.

### Recalcular desde la raíz sin gastar cuota

Los dos primeros comandos comparan A y B con Sol. Devuelven 1 al incumplirse los objetivos. El tercero selecciona los siete intentos completados de C y los tres reintentos, sin filtrar por acierto.

```sh
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 93.34 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-23T16-59-25-415Z-38268.jsonl evals/results/2026-12-23T17-01-03-783Z-28464.jsonl evals/results/2026-12-23T17-02-59-980Z-38304.jsonl evals/results/2026-12-23T17-04-26-079Z-38844.jsonl evals/results/2026-12-23T17-07-46-829Z-13108.jsonl evals/results/2026-12-23T17-11-30-272Z-39232.jsonl evals/results/2026-12-23T17-13-09-891Z-10760.jsonl evals/results/2026-12-23T17-16-14-405Z-39716.jsonl evals/results/2026-12-23T17-19-28-820Z-25988.jsonl evals/results/2026-12-23T17-21-57-992Z-31192.jsonl
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 93.34 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json --baseline-from evals/results/2026-12-23T16-59-25-415Z-38268.jsonl --baseline-from evals/results/2026-12-23T17-01-03-783Z-28464.jsonl --baseline-from evals/results/2026-12-23T17-02-59-980Z-38304.jsonl --baseline-from evals/results/2026-12-23T17-04-26-079Z-38844.jsonl --baseline-from evals/results/2026-12-23T17-07-46-829Z-13108.jsonl --baseline-from evals/results/2026-12-23T17-11-30-272Z-39232.jsonl --baseline-from evals/results/2026-12-23T17-13-09-891Z-10760.jsonl --baseline-from evals/results/2026-12-23T17-16-14-405Z-39716.jsonl --baseline-from evals/results/2026-12-23T17-19-28-820Z-25988.jsonl --baseline-from evals/results/2026-12-23T17-21-57-992Z-31192.jsonl evals/results/2026-12-23T17-26-32-000Z-38316.jsonl
node --input-type=module -e "import fs from 'node:fs'; import {score} from './evals/score.mjs'; const prices=JSON.parse(fs.readFileSync('evals/codex-credits-2026-12-13.json')); const rows=process.argv.slice(1).flatMap((f,i)=>fs.readFileSync(f,'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x)).filter(r=>i<2?r.status==='completed':r.condition==='baseline')); console.table(score(rows,prices,{against:'openai-codex:gpt-5.6-sol',minSaving:93.34,maxSlowdown:0}));" evals/results/2026-12-23T17-43-05-342Z-8768.jsonl evals/results/2026-12-23T19-29-06-968Z-10112.jsonl evals/results/2026-12-23T16-59-25-415Z-38268.jsonl evals/results/2026-12-23T17-01-03-783Z-28464.jsonl evals/results/2026-12-23T17-02-59-980Z-38304.jsonl evals/results/2026-12-23T17-04-26-079Z-38844.jsonl evals/results/2026-12-23T17-07-46-829Z-13108.jsonl evals/results/2026-12-23T17-11-30-272Z-39232.jsonl evals/results/2026-12-23T17-13-09-891Z-10760.jsonl evals/results/2026-12-23T17-16-14-405Z-39716.jsonl evals/results/2026-12-23T17-19-28-820Z-25988.jsonl evals/results/2026-12-23T17-21-57-992Z-31192.jsonl
```

## 23 de diciembre de 2026 · Diez tareas en serie con parches de Luna

**MARS gastó un 92,86 % menos de créditos estimados que Sol directo y tardó un 17,15 % más de media.** El coste por acierto bajó un 93,57 %, por encima del objetivo del 93,34 %. El tiempo y la calidad siguen pendientes. MARS dejó dos revisiones abiertas y en una de ellas modificó un archivo fuera del alcance previsto.

| Métrica de la ejecución original | MARS | Sol directo |
| --- | ---: | ---: |
| Tareas que pasaron las pruebas | 10/10 | 9/10 |
| Tareas aprobadas por el revisor | 8/10 | No aplica |
| Créditos estimados totales | 2,7093 | 37,9338 |
| Créditos por acierto | 0,2709 | 4,2149 |
| Tokens totales | 506.850 | 1.097.636 |
| Media (s) | 64,64 | 55,18 |
| Mediana (s) | 57,65 | 50,07 |

| Registro | MARS (s) | Sol (s) | Créditos MARS | Créditos Sol | Llamadas MARS | Revisión MARS | Pruebas Sol |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| [lru-cache-recency](results/2026-12-23T13-57-58-304Z-35936.jsonl) | 38,46 | 49,20 | 0,2022 | 3,0662 | 2 | Aprobada | Pasa |
| [money-half-away](results/2026-12-23T13-59-31-086Z-11820.jsonl) | 95,21 | 49,51 | 0,3619 | 4,7199 | 4 | Aprobada | Pasa |
| [retry-async-rejection](results/2026-12-23T14-02-00-695Z-13788.jsonl) | 29,54 | 38,05 | 0,1758 | 2,5821 | 2 | Aprobada | Pasa |
| [monthly-month-end](results/2026-12-23T14-03-13-087Z-14260.jsonl) | 42,41 | 45,10 | 0,2025 | 3,1362 | 2 | Aprobada | Falla |
| [duration-decimal](results/2026-12-23T14-04-45-680Z-35364.jsonl) | 50,75 | 59,92 | 0,2175 | 3,8521 | 2 | Aprobada | Pasa |
| [interval-merge](results/2026-12-23T14-06-41-152Z-13540.jsonl) | 41,31 | 50,64 | 0,1991 | 3,3870 | 2 | Aprobada | Pasa |
| [mars-review-verdict](results/2026-12-23T14-08-17-968Z-38992.jsonl) | 87,23 | 77,06 | 0,2854 | 5,0449 | 4 | Abierta | Pasa |
| [csv-quotes](results/2026-12-23T14-11-06-171Z-37136.jsonl) | 64,56 | 48,31 | 0,3023 | 3,1017 | 3 | Aprobada | Pasa |
| [semver-prerelease-order](results/2026-12-23T14-13-03-864Z-31480.jsonl) | 98,62 | 66,74 | 0,3779 | 4,4585 | 4 | Aprobada | Pasa |
| [mars-eval-cost](results/2026-12-23T14-15-54-142Z-36136.jsonl) | 98,30 | 67,24 | 0,3845 | 4,5851 | 4 | Abierta | Pasa |

- MARS fue más rápido en las cinco tareas resueltas en dos llamadas y más lento en las otras cinco. En fin de mes, Sol convirtió el año 0000 en 1900.
- En `mars-review-verdict`, el revisor detectó que un flujo de compilación con una lista vacía de revisiones podía quedar bloqueado. Añadimos una [prueba de regresión](tasks/mars-review-verdict/hidden/hidden.test.mjs) tras ejecutar ese par. La referencia la superó y ambos parches guardados fallaron en copias limpias. **Con esta prueba adicional, los aciertos bajan a 9/10 para MARS y 8/10 para Sol.** Los registros y la tabla conservan la puntuación original.
- En `mars-eval-cost`, el revisor señaló un posible desbordamiento en la suma de costes. La tarea permitía editar código y pruebas. MARS también cambió una frase del README en la copia temporal. El evaluador ahora cuenta las ejecuciones con cambios fuera de alcance al comparar la calidad.
- El ahorro total incluye todos los intentos. El ahorro por acierto divide el gasto de cada estrategia por sus tareas correctas, incluidas las que pasaron las pruebas con revisión abierta.

### Método y reproducción

Se compiló [fcfee45](https://github.com/ALVZ93/mars/tree/fcfee45) en Windows, con las pruebas ampliadas de fechas y SemVer. Se midieron de nuevo las dos estrategias en proyectos temporales separados, alternando el orden sin concurrencia. No se registraron errores HTTP 429. Luna implementó y revisó en sesiones independientes. Terra no tuvo que intervenir. Una observación por tarea y estrategia no permite aislar el efecto del cambio de configuración.

Para recalcular las cifras originales sin consumir cuota, ejecuta desde la raíz el siguiente comando. Devuelve 1 al incumplirse los objetivos de calidad y tiempo.

```sh
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 93.34 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-23T13-57-58-304Z-35936.jsonl evals/results/2026-12-23T13-59-31-086Z-11820.jsonl evals/results/2026-12-23T14-02-00-695Z-13788.jsonl evals/results/2026-12-23T14-03-13-087Z-14260.jsonl evals/results/2026-12-23T14-04-45-680Z-35364.jsonl evals/results/2026-12-23T14-06-41-152Z-13540.jsonl evals/results/2026-12-23T14-08-17-968Z-38992.jsonl evals/results/2026-12-23T14-11-06-171Z-37136.jsonl evals/results/2026-12-23T14-13-03-864Z-31480.jsonl evals/results/2026-12-23T14-15-54-142Z-36136.jsonl
```

Para repetir con cuota de modelo tras compilar, ejecuta lo siguiente en PowerShell. La versión actual incluye el caso adicional de compilación.

```powershell
$tasks = @('lru-cache-recency', 'money-half-away', 'retry-async-rejection', 'monthly-month-end', 'duration-decimal', 'interval-merge', 'mars-review-verdict', 'csv-quotes', 'semver-prerelease-order', 'mars-eval-cost')
$mars = 'xr-luna-luna-fallback-terra-auto-repair1'
for ($i = 0; $i -lt $tasks.Count; $i++) {
  $conditions = if ($i % 2 -eq 0) { "$mars,baseline" } else { "baseline,$mars" }
  node evals/run.mjs --conditions $conditions --prompt contract --timeout 300000 $tasks[$i]
  if ($LASTEXITCODE -ne 0) { break }
}
```

## 23 de diciembre de 2026 · Repetición de las cinco tareas con correcciones

**MARS pasó de 114,89 a 79,66 segundos de media y de 5,20 a 1,65 créditos estimados.** En estas cinco tareas la última tanda consumió un 92,20 % menos de créditos que Sol directo, pero tardó un 27,72 % más. Dos revisiones quedaron abiertas. Sigue pendiente igualar el tiempo de Sol con un ahorro mínimo del 93,34 % y sin perder calidad.

| Estrategia | Media (s) | Créditos | Tokens | Llamadas de MARS | Revisiones abiertas |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sol directo anterior | 62,37 | 21,2160 | 546.542 | — | — |
| MARS anterior | 114,89 | 5,1960 | 663.860 | 23 | 2 |
| [Parches de Luna](results/2026-12-23T13-28-52-376Z-38680.jsonl) | 89,42 | 1,8572 | 402.578 | 23 | 1 |
| [Parches con comprobación de la misma causa](results/2026-12-23T13-36-52-542Z-13276.jsonl) | 79,66 | 1,6543 | 337.729 | 18 | 2 |

Se seleccionaron las cinco tareas que habían requerido más de dos llamadas en la tanda de diez. Se reutilizaron los controles de esa misma tanda. Las dos repeticiones fueron en serie, en proyectos temporales separados, con un intento por tarea. La selección y la variación entre ejecuciones limitan la comparación. Los datos no permiten atribuir el cambio de tiempo a una sola instrucción.

En las dos repeticiones se usó `--auto-edits` con Luna en sesiones separadas de implementación y revisión. MARS eligió borradores para las cinco propuestas iniciales y parches exactos para las correcciones. Terra quedó de respaldo y no intervino en ninguna de las diez ejecuciones. La primera tanda usó [9dceff0](https://github.com/ALVZ93/mars/tree/9dceff0). En la segunda se pidió a Luna que comprobara otras rutas afectadas por la misma causa al corregir un defecto. Las revisiones abiertas fueron la de fechas que pasan del año 9999 y la de agregación de tokens en el cálculo de costes. Son objeciones del revisor, no fallos confirmados por las pruebas.

### Pruebas adicionales sobre los parches guardados

Todas las estrategias pasaron las pruebas disponibles en el momento de cada ejecución. El revisor detectó un problema de precisión en SemVer en la primera tanda de parches. Ampliamos esa prueba antes de la segunda tanda y la de fechas después. Corregimos ambas referencias sin modificar el código inicial que reciben los modelos. Después aplicamos los ocho parches en copias limpias y ejecutamos de nuevo las pruebas ocultas. Los registros originales conservan sus calificaciones.

| Prueba ampliada | Sol directo | MARS anterior | Parches | Parches y comprobación |
| --- | --- | --- | --- | --- |
| [Identificadores mayores que el entero seguro de JavaScript](tasks/semver-prerelease-order/hidden/hidden.test.mjs) | Pasa | Pasa | Falla | Pasa |
| [Años con ceros iniciales y límite de cuatro cifras](tasks/monthly-month-end/hidden/hidden.test.mjs) | Falla | Pasa | Pasa | Pasa |

### Reproducción

Los dos primeros comandos recalculan las métricas de los registros originales sin gastar cuota. El código de salida 1 indica que no se cumplieron los objetivos. El tercero valida las referencias sin modelos. El último ejecuta de nuevo la segunda configuración con cuota de modelo tras compilar.

```sh
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 93.34 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-23T08-43-00-108Z-17768.jsonl evals/results/2026-12-23T08-46-57-537Z-36180.jsonl evals/results/2026-12-23T08-53-50-354Z-35208.jsonl evals/results/2026-12-23T08-58-39-761Z-31544.jsonl evals/results/2026-12-23T09-01-21-855Z-10768.jsonl evals/results/2026-12-23T13-28-52-376Z-38680.jsonl
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 93.34 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-23T08-43-00-108Z-17768.jsonl evals/results/2026-12-23T08-46-57-537Z-36180.jsonl evals/results/2026-12-23T08-53-50-354Z-35208.jsonl evals/results/2026-12-23T08-58-39-761Z-31544.jsonl evals/results/2026-12-23T09-01-21-855Z-10768.jsonl evals/results/2026-12-23T13-36-52-542Z-13276.jsonl
node evals/validate.mjs semver-prerelease-order monthly-month-end
node evals/run.mjs --conditions xr-luna-luna-fallback-terra-auto-repair1 --prompt contract --timeout 300000 semver-prerelease-order monthly-month-end money-half-away mars-review-verdict mars-eval-cost
```

## 23 de diciembre de 2026 · Diez tareas en serie frente a Sol directo

**MARS ahorró un 84,48 % de créditos estimados y tardó un 32,04 % más de media.** Se completaron los 20 intentos sin errores HTTP 429 registrados. Las dos estrategias pasaron todas las pruebas visibles y ocultas. MARS dejó dos revisiones abiertas. No se alcanzó el objetivo de igualar el tiempo medio de Sol manteniendo el ahorro del 93,34 % de la muestra de diez tareas del 16 de diciembre.

| Métrica | MARS | Sol directo |
| --- | ---: | ---: |
| Tareas que pasaron las pruebas | 10/10 | 10/10 |
| Aprobaciones del revisor | 8/10 | No aplica |
| Créditos estimados | 6,1377 | 39,5581 |
| Tokens totales | 837.159 | 1.111.191 |
| Media (s) | 77,63 | 58,79 |
| Mediana (s) | 72,39 | 52,09 |

| Registro | MARS (s) | Sol (s) | Créditos MARS | Créditos Sol | Llamadas MARS | Revisión MARS |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [lru-cache-recency](results/2026-12-23T08-41-29-663Z-37204.jsonl) | 39,41 | 45,93 | 0,2075 | 2,9344 | 2 | Aprobada |
| [money-half-away](results/2026-12-23T08-43-00-108Z-17768.jsonl) | 105,36 | 46,37 | 0,3806 | 4,4516 | 5 | Aprobada |
| [retry-async-rejection](results/2026-12-23T08-45-36-873Z-37840.jsonl) | 30,26 | 45,22 | 0,1797 | 3,3208 | 2 | Aprobada |
| [monthly-month-end](results/2026-12-23T08-46-57-537Z-36180.jsonl) | 135,11 | 39,43 | 3,7166 | 2,7715 | 6 | Aprobada tras recurrir a Sol |
| [duration-decimal](results/2026-12-23T08-49-56-950Z-27372.jsonl) | 50,59 | 80,73 | 0,1971 | 5,1676 | 2 | Aprobada |
| [interval-merge](results/2026-12-23T08-52-13-537Z-37008.jsonl) | 38,04 | 53,91 | 0,1988 | 3,5224 | 2 | Aprobada |
| [mars-review-verdict](results/2026-12-23T08-53-50-354Z-35208.jsonl) | 113,41 | 72,82 | 0,4065 | 4,4838 | 4 | Abierta |
| [csv-quotes](results/2026-12-23T08-57-00-669Z-38448.jsonl) | 43,57 | 50,26 | 0,1586 | 3,3969 | 2 | Aprobada |
| [semver-prerelease-order](results/2026-12-23T08-58-39-761Z-31544.jsonl) | 94,19 | 62,99 | 0,2904 | 3,7616 | 4 | Aprobada |
| [mars-eval-cost](results/2026-12-23T09-01-21-855Z-10768.jsonl) | 126,36 | 90,25 | 0,4020 | 5,7475 | 4 | Abierta |

- En las cinco tareas con dos llamadas, MARS tardó 40,37 s de media frente a 55,21 s de Sol. En las otras cinco necesitó entre cuatro y seis llamadas y tardó 114,89 s frente a 62,37 s. La clasificación es posterior a la ejecución.
- La única intervención de Sol como respaldo, en `monthly-month-end`, costó unos 3,41 créditos. Esa llamada representa el 55,6 % de los créditos estimados de MARS y está incluida en los totales.
- El revisor dejó abiertas dos objeciones sobre el tratamiento de revisiones mal formadas en `mars-review-verdict` y el recuento de tokens cuando faltan precios en `mars-eval-cost`. Las pruebas superadas no resuelven esas objeciones.

### Método y reproducción

Se compiló [cacb9a6](https://github.com/ALVZ93/mars/tree/cacb9a6) en Windows. Cada estrategia recibió un proyecto temporal independiente con la prueba LRU ampliada. Se alternó quién empezaba y se ejecutó una sola estrategia a la vez. Se midieron de nuevo los dos lados de cada par. Las duraciones excluyen la preparación y la calificación externa. Hay una observación por estrategia y tarea. La ausencia de errores 429 en esta tanda no permite atribuirla únicamente a la menor concurrencia.

Para recalcular sin gastar cuota, ejecuta desde la raíz el siguiente comando. Devuelve 1 al incumplirse los objetivos.

```sh
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 93.34 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-23T08-41-29-663Z-37204.jsonl evals/results/2026-12-23T08-43-00-108Z-17768.jsonl evals/results/2026-12-23T08-45-36-873Z-37840.jsonl evals/results/2026-12-23T08-46-57-537Z-36180.jsonl evals/results/2026-12-23T08-49-56-950Z-27372.jsonl evals/results/2026-12-23T08-52-13-537Z-37008.jsonl evals/results/2026-12-23T08-53-50-354Z-35208.jsonl evals/results/2026-12-23T08-57-00-669Z-38448.jsonl evals/results/2026-12-23T08-58-39-761Z-31544.jsonl evals/results/2026-12-23T09-01-21-855Z-10768.jsonl
```

Para repetir con cuota de modelo tras compilar, ejecuta en PowerShell lo siguiente.

```powershell
$tasks = @('lru-cache-recency', 'money-half-away', 'retry-async-rejection', 'monthly-month-end', 'duration-decimal', 'interval-merge', 'mars-review-verdict', 'csv-quotes', 'semver-prerelease-order', 'mars-eval-cost')
$mars = 'xr-luna-luna-fallback-sol-draft-repair1'
for ($i = 0; $i -lt $tasks.Count; $i++) {
  $conditions = if ($i % 2 -eq 0) { "$mars,baseline" } else { "baseline,$mars" }
  node evals/run.mjs --conditions $conditions --prompt contract --timeout 300000 $tasks[$i]
  if ($LASTEXITCODE -ne 0) { break }
}
```

## 23 de diciembre de 2026 · Borradores y pruebas de la caché LRU

**En una ejecución por estrategia con el contrato LRU aclarado, MARS tardó un 46,7 % menos y consumió un 94,7 % menos de créditos estimados que Sol directo.** Ambos pasaron todas las pruebas. Esta comparación solo cubre LRU. La tanda completa de diez tareas tuvo errores del proveedor y sigue pendiente demostrar la paridad de tiempo en el conjunto.

| Estrategia | Tiempo (s) | Tokens | Créditos estimados |
| --- | ---: | ---: | ---: |
| [MARS](results/2026-12-23T07-20-12-611Z-33240.jsonl) | 38,678 | 35.690 | 0,205875 |
| [Sol directo](results/2026-12-23T07-22-09-490Z-27676.jsonl) | 72,625 | 127.689 | 3,920775 |

Luna implementó y revisó en dos sesiones, sin correcciones. La nueva [prueba de LRU](tasks/lru-cache-recency/hidden/hidden.test.mjs) comprueba que consultar la pertenencia con `has()` conserva el orden de expulsión. El comentario público de la tarea ahora especifica ese comportamiento, que ya tenía la referencia. Un parche aprobado durante la repetición anterior pasó las cinco pruebas originales y falló la sexta al reproducirlo en una copia limpia. Conservamos las puntuaciones de la [versión anterior](https://github.com/ALVZ93/mars/tree/0fa4cfb/evals/tasks/lru-cache-recency).

### Otros intentos de la misma sesión

- **Diez tareas en cuatro lotes.** Probamos instrucciones adicionales sobre límites numéricos, estado y evidencia para los hallazgos. Cuatro tareas terminaron verificadas, cuatro sufrieron errores HTTP 429 y dos generaron borradores inválidos. Faltan datos de consumo en las cuatro llamadas interrumpidas. El coste total es desconocido. Descartamos esas instrucciones. [CSV y SemVer](results/2026-12-23T07-06-32-931Z-17448.jsonl) · [LRU, redondeo y recibos](results/2026-12-23T07-06-33-404Z-33044.jsonl) · [Duraciones, meses e intervalos](results/2026-12-23T07-06-33-781Z-2668.jsonl) · [Reintentos y costes](results/2026-12-23T07-06-37-089Z-22948.jsonl).
- **Repetición de los seis fallos en dos lotes.** Volvimos a las instrucciones previas y limitamos el esquema a los archivos suministrados con una entrada por archivo como indicación y un máximo de doce. MARS sigue rechazando rutas duplicadas al validar. Pasaron las pruebas originales 6/6, con cinco aprobaciones y una revisión abierta en `mars-review-verdict`. Media de 152,49 s y 2,242 créditos estimados en total. El caso LRU de esta tanda es el que falló al ampliar las pruebas. [Costes y recibos](results/2026-12-23T07-12-46-521Z-4448.jsonl) · [LRU, redondeo, CSV y SemVer](results/2026-12-23T07-14-57-387Z-27928.jsonl).

Todas las ejecuciones usaron proyectos temporales, un límite de 300 s y las tarifas del 13 de diciembre. La concurrencia y la carga variaron. Las repeticiones se seleccionaron por sus fallos y no reemplazan resultados anteriores. Para recalcular las tres tandas por separado sin consumir cuota, ejecuta desde la raíz los siguientes comandos.

```sh
node evals/score.mjs --json --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-23T07-06-32-931Z-17448.jsonl evals/results/2026-12-23T07-06-33-404Z-33044.jsonl evals/results/2026-12-23T07-06-33-781Z-2668.jsonl evals/results/2026-12-23T07-06-37-089Z-22948.jsonl
node evals/score.mjs --json --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-23T07-12-46-521Z-4448.jsonl evals/results/2026-12-23T07-14-57-387Z-27928.jsonl
node evals/score.mjs --json --prices evals/codex-credits-2026-12-13.json --against openai-codex:gpt-5.6-sol --min-saving 91.6 --max-slowdown 0 evals/results/2026-12-23T07-20-12-611Z-33240.jsonl evals/results/2026-12-23T07-22-09-490Z-27676.jsonl
```

Para repetir la comparación LRU con cuota de modelo tras compilar, ejecuta `node evals/run.mjs --conditions xr-luna-luna-fallback-sol-draft-repair1,baseline --prompt contract --timeout 300000 lru-cache-recency`.

## 16 de diciembre de 2026 · Diez tareas con Luna en dos sesiones

**MARS ajustado consumió un 93,34 % menos de créditos estimados que Sol directo y tardó un 15,88 % más de media.** Fue más rápido en siete tareas. Las tres estrategias pasaron todas las pruebas del proyecto y las ocultas. La revisión de LRU quedó abierta en las dos tandas de MARS. El objetivo conjunto de tiempo, coste y calidad sigue pendiente.

| Métrica | Sol directo | MARS inicial | MARS ajustado |
| --- | ---: | ---: | ---: |
| Pruebas superadas | 10/10 | 10/10 | 10/10 |
| Aprobaciones del revisor | No aplica | 9/10 | 9/10 |
| Créditos estimados totales | 37,1918 | 3,1721 | 2,4754 |
| Tokens totales | 1.114.362 | 925.869 | 701.791 |
| Tiempo medio (s) | 64,41 | 86,86 | 74,64 |
| Mediana (s) | 59,96 | 90,03 | 67,52 |

| Tarea | Sol (s) | Inicial (s) | Ajustado (s) | Llamadas de MARS ajustado |
| --- | ---: | ---: | ---: | ---: |
| lru-cache-recency | 53,18 | 90,91 | 104,12 | 4 |
| money-half-away | 54,95 | 60,53 | 115,12 | 4 |
| retry-async-rejection | 51,15 | 28,95 | 47,38 | 2 |
| monthly-month-end | 54,54 | 40,24 | 43,83 | 2 |
| duration-decimal | 78,71 | 144,04 | 69,82 | 2 |
| interval-merge | 57,89 | 40,57 | 39,26 | 2 |
| mars-review-verdict | 86,91 | 112,96 | 70,68 | 2 |
| csv-quotes | 64,12 | 89,15 | 56,15 | 2 |
| semver-prerelease-order | 62,02 | 113,14 | 134,88 | 5 |
| mars-eval-cost | 80,66 | 148,06 | 65,21 | 2 |

Las siete tareas que cerraron en dos llamadas fueron más rápidas que Sol. En las otras tres, la revisión pidió cambios. En SemVer señaló pérdida de precisión con identificadores numéricos grandes y en redondeo detectó un posible desbordamiento. En LRU quedó pendiente qué ocurre al reducir la capacidad de una caché existente. Ninguna de las veinte ejecuciones de MARS recurrió a Sol. La configuración sigue siendo opcional.

### Método y registros

Se repitieron las seis tareas anteriores y se añadieron cuatro sobre caché LRU, redondeo, reintentos asíncronos y fin de mes. Cada ejecución usó un proyecto temporal independiente con las pruebas ocultas fuera del alcance del modelo. El tiempo incluye los turnos, las correcciones y las verificaciones internas. Excluye la preparación y la calificación externa.

En los cuatro lotes iniciales se alternó qué estrategia empezaba. Se usó [ecf25ac](https://github.com/ALVZ93/mars/tree/ecf25ac) con Luna en sesiones separadas para implementar y revisar, un reintento tras fallar las pruebas y Sol de respaldo. Se volvió a ejecutar MARS tras ajustar las instrucciones y suministrar los archivos actualizados al corregir. Ambas tandas usaron `xr-luna-luna-fallback-sol-draft-repair1`. Sol directo usó `baseline` con `--prompt contract`. El límite fue de 300 s.

| Tanda | Registros |
| --- | --- |
| MARS inicial y Sol | [Lote 1](results/2026-12-16T12-48-15-832Z-37464.jsonl) · [Lote 2](results/2026-12-16T12-48-16-518Z-9124.jsonl) · [Lote 3](results/2026-12-16T12-50-08-411Z-20252.jsonl) · [Lote 4](results/2026-12-16T12-50-09-457Z-30112.jsonl) |
| MARS ajustado | [Lote 1](results/2026-12-16T12-58-34-180Z-20664.jsonl) · [Lote 2](results/2026-12-16T12-58-34-255Z-42540.jsonl) · [Lote 3](results/2026-12-16T12-58-31-597Z-42584.jsonl) · [Lote 4](results/2026-12-16T12-58-33-700Z-36788.jsonl) |

Hay una observación por estrategia y tarea. Las tandas se solaparon parcialmente y la carga pudo variar. Reutilizamos las mismas diez mediciones de Sol. Estas cifras no aíslan el efecto del cambio de instrucciones ni garantizan el mismo tiempo en otra ejecución.

### Recalcular sin consumir cuota

El objetivo es ahorrar al menos un 91,6 % de créditos estimados por acierto frente a Sol directo, sin aumentar el tiempo medio ni perder calidad. El 91,6 % anterior comparaba dos ejecuciones de MARS. Aquí usamos Sol como referencia. El evaluador devuelve 1 si falla algún criterio. Se usan las [tarifas guardadas](codex-credits-2026-12-13.json).

```sh
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 91.6 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-16T12-48-15-832Z-37464.jsonl evals/results/2026-12-16T12-48-16-518Z-9124.jsonl evals/results/2026-12-16T12-50-08-411Z-20252.jsonl evals/results/2026-12-16T12-50-09-457Z-30112.jsonl
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 91.6 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json --baseline-from evals/results/2026-12-16T12-48-15-832Z-37464.jsonl --baseline-from evals/results/2026-12-16T12-48-16-518Z-9124.jsonl --baseline-from evals/results/2026-12-16T12-50-08-411Z-20252.jsonl --baseline-from evals/results/2026-12-16T12-50-09-457Z-30112.jsonl evals/results/2026-12-16T12-58-34-180Z-20664.jsonl evals/results/2026-12-16T12-58-34-255Z-42540.jsonl evals/results/2026-12-16T12-58-31-597Z-42584.jsonl evals/results/2026-12-16T12-58-33-700Z-36788.jsonl
```

## 16 de diciembre de 2026 · Un reintento de Luna antes de recurrir a Sol

Repetimos las dos tareas que [habían requerido a Sol](results/2026-12-16T07-09-00-892Z-27572.jsonl) en la evaluación de seis tareas. Las dos ejecuciones nuevas arrancaron en paralelo, cada una en un proyecto temporal limpio. Ambas pasaron las pruebas del proyecto y las ocultas, obtuvieron aprobación y terminaron sin recurrir a Sol.

| Tarea | Créditos estimados antes → ahora | Tokens antes → ahora | Segundos antes → ahora |
| --- | ---: | ---: | ---: |
| [CSV](results/2026-12-16T07-50-58-660Z-4248.jsonl) | 5,850 → 0,273 | 148 978 → 87 545 | 128,811 → 82,423 |
| [SemVer](results/2026-12-16T07-50-58-660Z-28828.jsonl) | 5,755 → 0,700 | 147 632 → 106 336 | 116,924 → 97,941 |

En estas dos tareas MARS consumió un 91,6 % menos de créditos estimados y un 34,6 % menos de tokens que en la primera ejecución. El tiempo medio bajó de 122,9 a 90,2 s. Sol directo había resuelto ambas en 68,9 s de media por 8,326 créditos en total, frente a los 0,973 de MARS en la repetición.

**Solo CSV usó el reintento.** Luna corrigió el tratamiento de campos vacíos tras fallar una prueba. En la primera ejecución el fallo era distinto, un espacio de más en el resultado esperado. En SemVer las pruebas iniciales pasaron y la corrección vino de la revisión. Con dos casos seleccionados y errores distintos, no podemos atribuir todo el ahorro al reintento. El valor predeterminado sigue siendo cero.

Para repetir las tareas con cuota de modelo, ejecuta el primer comando desde la raíz tras compilar. El segundo recalcula las cifras de los registros publicados sin consumir cuota.

```sh
node evals/run.mjs --conditions xr-luna-terra-light-luna-fallback-sol-draft-repair1 --prompt contract --timeout 300000 csv-quotes semver-prerelease-order
node evals/score.mjs --json --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-16T07-50-58-660Z-28828.jsonl evals/results/2026-12-16T07-50-58-660Z-4248.jsonl
```

## 16 de diciembre de 2026 · Seis tareas de principio a fin

**Sol directo resolvió 6 de 6 tareas. MARS pasó las pruebas de 5 y cerró 4 con aprobación del revisor.** El flujo de MARS gastó menos créditos, pero incumplió los objetivos de calidad y tiempo. Esta medición incluye implementación, correcciones, verificaciones y revisión. La [comparación de 100 soluciones](synthetic/README.md) mide solo la revisión.

| Métrica | MARS | Sol directo |
| --- | ---: | ---: |
| Pruebas del proyecto y ocultas superadas | 5/6 | 6/6 |
| Créditos estimados totales | 18,05 | 26,81 |
| Créditos por solución que pasó las pruebas | 3,61 | 4,47 |
| Tokens totales | 713.487 | 784.192 |
| Tokens por solución que pasó las pruebas | 142.697 | 130.699 |
| Segundos por tarea, media | 117,23 | 71,17 |
| Segundos por tarea, mediana | 116,54 | 68,87 |

El gasto total bajó un 32,69 % y el coste por solución que pasó las pruebas bajó un 19,23 %. Por solución correcta, el consumo de tokens subió un 9,18 %. El tiempo medio aumentó un 64,72 %. Los totales incluyen los intentos fallidos y las llamadas a Sol como respaldo.

| Tarea | Resultado MARS | Revisor y respaldo | MARS (s) | Sol (s) | MARS (créditos) | Sol (créditos) |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| [duration-decimal](tasks/duration-decimal) | Verificada | Terra | 61,16 | 61,93 | 1,1994 | 3,8021 |
| [csv-quotes](tasks/csv-quotes) | Verificada | Terra + rescate de Sol | 128,81 | 66,27 | 5,8504 | 3,9638 |
| [interval-merge](tasks/interval-merge) | Verificada | Luna | 30,98 | 56,27 | 0,1824 | 3,3799 |
| [semver-prerelease-order](tasks/semver-prerelease-order) | Verificada | Terra + rescate de Sol | 116,92 | 71,48 | 5,7550 | 4,3619 |
| [mars-review-verdict](tasks/mars-review-verdict) | Revisión abierta | Terra | 116,15 | 80,54 | 1,5997 | 5,2521 |
| [mars-eval-cost](tasks/mars-eval-cost) | Revisión abierta | Terra | 249,33 | 90,51 | 3,4616 | 6,0538 |

- Luna implementó las seis tareas. Solo en intervalos intervino como revisor ligero en una sesión aparte. El resto terminó con Terra. En CSV y SemVer, los checks iniciales fallaron y Sol tuvo que reparar el código.
- En `mars-review-verdict`, las pruebas ocultas rechazaron respuestas inválidas y detectaron que un informe histórico sin revisión devolvía `undefined` en lugar de `false`. MARS dejó la revisión abierta.
- En `mars-eval-cost`, todas las pruebas pasaron. Terra mantuvo una objeción sobre el desbordamiento al multiplicar precios extremos antes de dividir entre un millón. Se reprodujo el caso y se corrigió en el evaluador de MARS después de la prueba. El resultado original se conserva y los precios de esta comparación producen los mismos totales.

### Reproducción

Se usó la [versión evaluada](https://github.com/ALVZ93/mars/tree/9fc1757bf11763ae2fc6c29acd1332fa940f60a6) en Windows, con una ejecución por estrategia y tarea. Dos lotes concurrentes invirtieron el orden de las estrategias. Cada intento recibió un proyecto temporal independiente sin pruebas ocultas. La duración excluye la preparación y la calificación externa. La muestra es pequeña y los tiempos pueden variar con la carga. Los créditos se estiman con las [tarifas guardadas](codex-credits-2026-12-13.json).

Para comprobar las cifras sin consumir cuota, ejecuta desde la raíz el siguiente comando. El código de salida 1 indica que no se cumplieron los umbrales.

```sh
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 20 --min-token-saving 10 --max-slowdown 0 --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-16T07-08-59-491Z-23892.jsonl evals/results/2026-12-16T07-09-00-892Z-27572.jsonl
```

[Registros del lote 1](results/2026-12-16T07-08-59-491Z-23892.jsonl) · [Registros del lote 2](results/2026-12-16T07-09-00-892Z-27572.jsonl)

Para repetir las llamadas con cuota de Codex tras compilar el proyecto, ejecuta estos comandos en dos terminales.

```sh
node evals/run.mjs --conditions xr-luna-terra-light-luna-fallback-sol-draft,baseline --prompt contract --timeout 300000 duration-decimal interval-merge mars-review-verdict
node evals/run.mjs --conditions baseline,xr-luna-terra-light-luna-fallback-sol-draft --prompt contract --timeout 300000 csv-quotes semver-prerelease-order mars-eval-cost
```

## 2026-12-16 — Paired synthetic code review

Across the [same 100 small JavaScript solutions](synthetic/README.md), Luna matched 97 original labels and Terra matched 96. Both flagged all 50 seeded defects. Luna used 1,576,037 tokens and 5.5998 estimated credits vs 1,819,137 and 46.51283 for Terra. The 87.96% credit reduction applies only to review. Implementation was scripted. Each model saw each variant once and cache rates differed. Confirming every Luna objection with Terra would have matched 98 labels at 30.8016 estimated credits and 23.35 seconds per case in an offline simulation.

## 2026-12-13 — Reviewer replay

Terra reviewed the same two scripted patches on the pinned MARS source tree. Visible checks passed both patches. Hidden tests rejected the first for dropping a system instruction sharing the marker prefix and accepted the second, which compares exact text. All three reviews requested changes and then approved. The automatic score measures that sequence only. We also inspected the proposed fixes.

| Guidance | Seconds | Reviewer tokens | Estimated credits | Proposed fix |
| --- | ---: | ---: | ---: | --- |
| Original | 100.75 | 100,632 | 2.61783 | Exact match |
| Avoid repeated reads | 46.71 | 38,432 | 1.47926 | Rejected, could discard valid instructions |
| Also trace expected behavior and check the fix | 76.39 | 48,117 | 1.37926 | Exact match, preserve additional instructions |

The final version used 47.31% fewer estimated credits, 52.19% fewer tokens and 24.18% less elapsed time than the original. The final review flagged possible instruction loss and recommended the correct comparison, although its example illustrated an extra marker rather than the loss itself. This is one replay per version. Cache hits varied and the first two runs overlapped. Timings include checks and scripted edits. Total estimated spend was 5.47635 credits.

```sh
node evals/score.mjs --prices evals/codex-credits-2026-12-13.json evals/results/review-2026-12-13T17-19-35-346Z.jsonl evals/results/review-2026-12-13T17-19-49-299Z.jsonl evals/results/review-2026-12-13T17-21-53-597Z.jsonl
```

## 2026-12-13 — Controlled syntax repair

One pair started from the same scripted draft with a missing closing parenthesis in a JavaScript reducer. Both passed the fixture checks and Terra's independent review. There were no hidden tests. Times include applying the draft, verification and review. The draft itself used no model tokens.

| Route | Seconds | Tokens | Estimated credits |
| --- | ---: | ---: | ---: |
| Direct Sol fallback | 29.39 | 76,010 | 4.056175 |
| One focused Luna repair | 19.23 | 31,774 | 0.946880 |

Luna avoided fallback. This pair used 76.66% fewer credits, 58.20% fewer tokens and 34.56% less time on the focused route. The experiment changes both model and editing method. It measures recovery from one seeded error and cannot predict overall project savings. The two runs consumed 5.003055 estimated credits together.

```sh
node evals/score.mjs --prices evals/codex-credits-2026-12-13.json evals/results/syntax-2026-12-13T16-46-58-516Z.jsonl
```

## 2026-12-13 — Automatic edit selection

All five runs passed hidden and project checks with final approval. The selector used exact patches for one non-test file of at least 1 KiB and drafts otherwise. These tasks informed the rule. The sample does not establish savings on new tasks.

| Task | Initial format | Correction | Seconds | Tokens | Estimated credits |
| --- | --- | --- | ---: | ---: | ---: |
| mars-review-verdict | draft | writable | 136.033 | 163,365 | 1.733482 |
| mars-eval-cost | draft | writable | 148.673 | 170,667 | 1.585033 |
| mars-compaction | patch | patch | 154.082 | 168,745 | 3.196060 |
| mars-review-verdict | draft | patch | 67.709 | 69,821 | 1.479710 |
| mars-eval-cost | draft | patch then Sol | 176.848 | 240,832 | 7.388025 |

The first three rows are from `2026-12-13T16-13-57-577Z-28752.jsonl`. Only the draft correction path changed for the two reruns in `2026-12-13T16-18-38-447Z-18572.jsonl`. The two runners overlapped. On those two tasks, total time fell 14.1% and tokens fell 7.0%, but estimated credits rose from 3.318515 to 8.867735. A syntax error after the second patch triggered the configured Sol fallback. The five attempts together used 813,430 tokens and 15.382310 estimated credits.

Combining the unchanged compaction path with the two reruns gives 479,398 tokens, 12.063795 estimated credits and 132.88 seconds per task on average. The earlier draft trial used 271,269 tokens, 5.275819 credits and 89.66 seconds per task on average with the same three approvals. Keep automatic selection experimental.

## 2026-12-13 — Exact patch pilot

The three initial `-patch` runs overlapped. Each used the same task and model roles as the draft trial below. All passed hidden tests, but only two completed with reviewer approval.

| Task | Seconds | Tokens | Estimated credits | Outcome |
| --- | ---: | ---: | ---: | --- |
| mars-eval-cost | 101.285 | 76,990 | 1.820700 | Verified after correction |
| mars-review-verdict | 70.831 | 51,210 | 1.261220 | Test replacement blocked during correction |
| mars-compaction | 104.935 | 107,709 | 2.264790 | Verified in one round |

Across these attempts, patches used 235,909 tokens (13.0% fewer than draft) and 5.346710 estimated credits (1.3% more). Mean elapsed time was 92.35 s vs 89.66 s for draft. The failed run stopped early. Compaction saved 32.4% of tokens and 25.9% of credits, but avoided a review cycle, so the effect of patch size alone is unknown. Keep this mode opt-in.

Initial logs are the three `2026-12-13T07-21-56-*.jsonl` files. Targeted reruns below are separate experiments and do not replace the first attempt.

- After separating source replacements and test appends in the schema, `2026-12-13T15-57-33-970Z-28804.jsonl` completed in 79.384 s with 71,986 tokens and 1.467915 estimated credits. Hidden checks passed. The review remained open. Replaying the reviewer's example with a nonempty findings array returned false as required, contrary to the reported finding. The receipt remains unchanged.

- After asking the reviewer to trace prior findings through the current code, `2026-12-13T15-59-54-888Z-22572.jsonl` passed hidden checks and obtained approval after one correction in 83.629 s with 70,458 tokens and 1.545010 estimated credits. The first review raised a different issue, so this run does not establish a lower false-positive rate.

All five runs together used 378,353 tokens and 8.359635 estimated credits, including both targeted reruns.

## 2026-12-13 — Multi-file and MARS source trials

One paired comparison on each task. The first two cases are reduced multi-file fixtures. The third uses 74 committed files (3,118,332 bytes) from the MARS apps and packages trees at 23269a0 with a focused test. Only the implementation and test named in that issue were preloaded. Sol's earlier cost-scoring run was reused. The two smaller task runners overlapped, so these timings are indicative.

| Task | Sol seconds | Draft seconds | Sol tokens | Draft tokens | Sol credits | Draft credits |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| mars-eval-cost | 97.80 | 71.22 | 178,890 | 77,508 | 5.8724 | 1.7312 |
| mars-review-verdict | 65.28 | 45.60 | 106,215 | 34,532 | 4.3625 | 0.4870 |
| mars-compaction | 83.12 | 152.15 | 225,470 | 159,229 | 6.9285 | 3.0577 |

MARS passed all three original hidden suites with final approval. Sol passed two. Its compaction patch skipped compaction for short histories when the marker would increase character count, so the original test found zero markers instead of one. In an additional replay with 3,000-character old messages, the original code failed and both patches passed. The original scores are unchanged.

Across all attempts, MARS used 271,269 vs 510,575 tokens (46.87% less) and 5.275819 vs 17.163325 estimated credits (69.26% less). Per original hidden success, the reductions were 64.58% and 79.51%. Mean time rose from 82.07 to 89.66 seconds (+9.25%), missing the latency goal. On compaction the first review took 60.4 seconds and caught a spurious notice when nothing could be removed. Correction and re-review added 56.1 seconds. Five new runs used 15.653569 estimated credits.

The command below intentionally exits with code 1 for the latency threshold. The historical JSONL also contains an unrelated condition marked as unmatched.

```sh
node evals/score.mjs --json --min-saving 20 --min-token-saving 10 --max-slowdown 0 --against openai-codex:gpt-5.6-sol --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-12T23-04-48-787Z-7676.jsonl evals/results/2026-12-13T06-50-40-558Z-20048.jsonl evals/results/2026-12-13T06-50-41-240Z-10208.jsonl evals/results/2026-12-13T06-52-35-598Z-29328.jsonl
```

## 2026-12-13 — Structured drafts, time and token comparison

Four new runs using `-draft` against the earlier four Sol baselines on the same two tasks. Both strategies passed all project and hidden tests. All drafts were approved by a separate reviewer. Baselines were reused, so timing is indicative. The two tasks ran concurrently with two successive repetitions each.

| Strategy | Mean seconds | Tokens per correct run | Estimated credits per correct run |
| --- | ---: | ---: | ---: |
| Sol direct | 61.49 | 125,518 | 5.418 |
| MARS structured drafts | 52.30 | 40,340 | 0.624 |

Relative reductions were 14.95% in mean elapsed time, 67.86% in tokens and 88.48% in estimated credits. The four draft runs cost 2.496266 estimated credits together. No repairs were required. The speedup varied by task. Cache averaged 38.58 seconds versus 62.75 for Sol. Duration averaged 66.02 seconds versus 60.23 for Sol. Both strategies' cache patches still allow two entries for a fractional maximum of 1.5, outside the hidden tests. An approved review does not resolve that ambiguity.

```sh
node evals/score.mjs --json --min-saving 20 --min-token-saving 10 --max-slowdown 0 --against openai-codex:gpt-5.6-sol --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-13T06-25-46-706Z-11968.jsonl evals/results/2026-12-13T06-25-46-770Z-25736.jsonl evals/results/2026-12-13T06-43-13-300Z-26676.jsonl evals/results/2026-12-13T06-43-15-335Z-7216.jsonl
```

## 2026-12-13 — Latency parity trial

Two repetitions per condition on each of two tasks. Task runners ran concurrently, with condition order reversed on the second repetition. Timing is indicative. Both strategies passed all four project and hidden checks. In both cache runs Terra raised unresolved fractional capacity behavior after Luna identified zero capacity. MARS withheld approval. The comparison fails both the time and open-review criteria.

| Strategy | Mean seconds | Median seconds | Estimated credits per correct run | Open reviews |
| --- | ---: | ---: | ---: | ---: |
| Sol direct | 61.49 | 62.75 | 5.4178 | 0 |
| MARS with preloaded files | 102.17 | 104.14 | 0.8887 | 2 |

Estimated savings were 83.60% with a 66.17% slowdown. There was no matched MARS run without preloading, so these numbers do not isolate the effect of preloading. The 20% savings and zero slowdown target remains unmet.

| Task and repetition | Sol seconds | Initial edit | Review | Correction | Re-review | MARS total seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| duration-decimal 1 | 66.20 | 72.70 | 17.64 | — | — | 94.42 |
| duration-decimal 2 | 54.25 | 63.25 | 14.13 | — | — | 81.48 |
| ttl-cache-update 1 | 59.82 | 43.67 | 14.13 | 27.91 | 22.60 | 113.86 |
| ttl-cache-update 2 | 65.67 | 46.67 | 18.39 | 26.45 | 22.09 | 118.93 |

Turn timings come from local request and response timestamps. Totals include CLI and check overhead. New engine usage entries include role and durationMs. A [separate diagnostic](results/2026-12-13T06-29-59-422Z-20544.jsonl) asked the implementer to leave full verification to MARS. It still ran focused tests twice and required a correction. That run took 124.13 seconds and 1.050535 estimated credits. The change remains opt-in via `--context-file`.

```sh
node evals/score.mjs --json --min-saving 20 --max-slowdown 0 --against openai-codex:gpt-5.6-sol --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-13T06-25-46-706Z-11968.jsonl evals/results/2026-12-13T06-25-46-770Z-25736.jsonl
```

## 2026-12-13 — Reviewer cost on mars-eval-cost

One run per configuration. All passed the original hidden tests. The last two used the updated review prompts and reused unchanged patches in the same reviewer session. Prices use [Standard individual Codex credits](https://learn.chatgpt.com/docs/pricing?codex-pricing-plans=individual), including cached input. The two additional runs cost an estimated 11.516335 credits together.

| Configuration | Review credits | Total credits | Seconds | Review outcome |
| --- | ---: | ---: | ---: | --- |
| Sol direct, earlier | — | 5.872350 | 97.8 | No review |
| Luna + Sol, earlier | 5.547675 | 5.946039 | 161.1 | Approved after correction |
| [Luna + Sol, revised prompts](results/2026-12-13T06-13-25-967Z-20148.jsonl) | 7.988575 | 8.420584 | 184.5 | Open finding |
| Luna + Terra, revised prompts | 2.752230 | 3.095751 | 191.3 | Approved after correction |

Terra identified unsafe token addition and verified the repair. This run cost 47.28% less than Sol direct and 47.94% less than the earlier Luna + Sol run. The updated Sol run found an additional case outside the hidden tests, a null element in the usage array. We reproduced and fixed it in the real scorer. The original task fixtures remain unchanged for comparability.

The prompt change alone did not demonstrate savings. Different implementations, tool reads and cache hits affect each run. Terra remains optional. Compare the approved runs below. The separate open-finding run is excluded to avoid counting the same condition twice.

```sh
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 20 --prices evals/codex-credits-2026-12-13.json evals/results/2026-12-12T23-04-48-787Z-7676.jsonl evals/results/2026-12-13T06-17-07-976Z-12568.jsonl
```

## 2026-12-13 — Three harder tasks, one run per condition

One paired run per task, with the same Standard credit rates as the pilot. Cases ran concurrently, so wall time is indicative. The pilot and any follow-up reruns are excluded. Both conditions solved 2/3 and claimed one incorrect solution. Total estimated credits were 12.810875 for Sol and 6.602566 for MARS. Including failures, that is **6.4054 vs 3.3013 credits per correct result (48.46% less)**. Mean time rose from 71.1 to 111.9 seconds. This is a small sample, insufficient to establish equal reliability.

| Task | Sol credits | MARS credits | Hidden tests | MARS reviewer |
| --- | ---: | ---: | --- | --- |
| csv-quotes | 3.471250 | 0.352916 | Both passed | Luna |
| path-dotdot | 3.467275 | 0.303611 | Both failed | Luna |
| mars-eval-cost | 5.872350 | 5.946039 | Both passed | Sol, two rounds |

Both path implementations returned `/a/b` for `/a/b//` when the expected result was `/a/b/`. Project checks passed. The lightweight reviewer missed the interaction of absolute paths with the trailing separator rule. In the multi-file task Sol flagged unsafe integer overflow, Luna corrected the implementation and Sol approved. This task cost 1.25% more with MARS. No run used the fallback implementer.

```sh
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 20 --prices evals/codex-credits-2026-12-12.json evals/results/2026-12-12T23-04-48-787Z-7676.jsonl evals/results/2026-12-12T23-04-50-990Z-6680.jsonl evals/results/2026-12-12T23-04-52-231Z-28140.jsonl
```

**Separate diagnostic run.** Asking the reviewer to trace an input combining two rules through each changed return branch [reproduced the same false approval](results/2026-12-12T23-08-58-164Z-21956.jsonl) in 77.966 s for another 0.378627 estimated credits. The prompt change was reverted. All seven new runs together used an estimated 19.792068 credits.

## 2026-12-12 — Single-task adaptive pilot

Both runs passed the project and hidden tests for `interval-merge`. Sol alone took 56.55 s and 4.030750 estimated credits. MARS took 73.842 s and 0.311666 estimated credits, a 92.27% reduction on this task. Luna implemented and reviewed in separate sessions. No fallback was needed. This sample does not measure harder tasks or the cost of escalation.

Estimates use the [individual Standard Codex rates](https://learn.chatgpt.com/docs/pricing?codex-pricing-plans=individual) captured in the rates file, with cached input subtracted from total input before charging the uncached rate. These are not account charges.

```sh
node evals/score.mjs --json --against openai-codex:gpt-5.6-sol --min-saving 20 --prices evals/codex-credits-2026-12-12.json evals/results/2026-12-12T09-23-14-910Z-18528.jsonl
```

## Cost proxy for the 144 held-out runs below

Including unsuccessful attempts, tokens per correct result were **153,947** (Sol), **159,363** (Luna) and **205,469** (Luna with Sol review). The last condition used 33.5% more tokens per correct result than Sol alone. These rows lack per-model input/output splits, so actual monetary savings and the effect of adaptive routing remain unknown.

```sh
node evals/score.mjs --against openai-codex:gpt-5.6-sol --json evals/results/2026-11-15T11-40-33-088Z.jsonl evals/results/2026-11-15T11-40-33-270Z.jsonl evals/results/2026-11-15T11-40-33-468Z.jsonl evals/results/2026-11-16T06-23-55-053Z.jsonl
```

Luna alone misses the quality threshold. Luna with Sol review matches Sol's 46 successes and reduces wrong claims from two to one. Its blended token price would need to be below 74.92% of Sol's average to save money, or at most 59.94% to save 20% at this usage level.

## 2026-11-16 — held-out tasks, 6 runs per task

Four more passes of the three Codex conditions on the 8 held-out tasks, added to the 2 from 2026-11-15: 48 runs per condition. The new rows of all three conditions are in one file, `results/2026-11-16T06-23-55-053Z.jsonl` (the three runs started in the same millisecond and shared the name; rows are told apart by `condition` and `model`, and the runner now adds the process id). The per-run artifacts of the two `baseline` runs of that file overwrote each other; the rows are unaffected.

| Task | Codex Sol alone | Codex Luna alone | Luna → Sol review |
| --- | --- | --- | --- |
| `interval-merge` | 6/6 | 6/6 | 6/6 |
| `ttl-cache-update` | 6/6 | 6/6 | 6/6 |
| `csv-quotes` | 6/6 | 4/6 | 6/6 |
| `duration-decimal` | 6/6 | 5/6 | 6/6 |
| `diff-dates` | 6/6 | 5/6 | 5/6 |
| `bucket-burst` | 6/6 | 6/6 | 5/6 |
| `path-dotdot` | 5/6 | 2/6 | 6/6 |
| `template-spaces` | 5/6 | 5/6 | 6/6 |
| **Correct** | **46/48** | **39/48** | **46/48** |
| Wrong but claimed done | 2 | 9 | 1 |
| Median time | ~71 s | ~62 s | ~100 s |
| Tokens per run | ~148 k | ~129 k | ~197 k (Luna + Sol, not split) |

- **The 16/16 vs 14/16 gap of the first two passes was noise.** With 48 runs each, Luna with Sol reviewing equals Sol alone (46/48 both). The combination does not beat the best engine alone.
- **Review does lift the cheap model: 39/48 → 46/48,** and wrong-but-claimed-done runs drop from 9 to 1. Sol reported findings on 17 of 48 Luna diffs and Luna resolved 12 of them in the correction round. Of the 5 runs left *Review findings open*, 1 was really wrong and 4 were correct by the hidden tests.
- **Luna alone is not equal to Sol alone on unseen tasks** (39/48 vs 46/48); the 15/16 vs 16/16 of the earlier corpus overstated it. `path-dotdot` (trailing slash) is where Luna alone fails most.
- **Cost, as a rough estimate:** if Luna's share in the combination is like Luna alone (~129 k tokens) and the rest (~68 k) is Sol's review, a run costs about $0.03 + $0.34 against ~$0.74 for Sol alone at the third-party prices used on 11-07: about half, for the same accuracy and ~1.4× the time. The token split is an assumption, not a measurement; the runner does not yet record usage per model.
- **Reading for the product:** "cheap model implements, strong model reviews" matches the strong model's accuracy at roughly half its cost on these tasks. That is positioning criterion 1 (same accuracy, ≥30 % less cost) met on an estimate; criterion 2 (combination beats both) is not met.

## 2026-11-15 — held-out tasks

Eight tasks written after the prompts were fixed (`held-out` in `evals/README.md`), never used to tune anything. 2 runs each; the CLIs alone with `--prompt contract`; Claude with the developer's own login (`MARS_EVAL_CLAUDE_LOGIN=1`). Rows: `results/2026-11-15T11-40-33-088Z.jsonl` (Sol alone), `…-270Z` (Luna alone), `…-351Z` (Sonnet alone), `…-468Z` (Luna implements, Sol reviews).

| Task | Codex Sol alone | Codex Luna alone | Claude Sonnet alone | Luna → Sol review |
| --- | --- | --- | --- | --- |
| `interval-merge` | 2/2 | 2/2 | 0/2 | 2/2 |
| `ttl-cache-update` | 2/2 | 2/2 | 2/2 | 2/2 |
| `csv-quotes` | 2/2 | 2/2 | 2/2 | 2/2 |
| `duration-decimal` | 2/2 | 2/2 | 2/2 | 2/2 |
| `diff-dates` | 2/2 | 1/2 | 0/2 | 2/2 |
| `bucket-burst` | 2/2 | 2/2 | 0/2 | 2/2 |
| `path-dotdot` | 1/2 | 1/2 | 2/2 | 2/2 |
| `template-spaces` | 1/2 | 2/2 | 2/2 | 2/2 |
| **Correct** | **14/16** | **14/16** | **10/16** | **16/16** |
| Wrong but claimed done | 2 | 2 | 6 | 0 |
| Median time | ~71 s | ~67 s | ~45 s | ~95 s |
| Tokens (16 runs) | 2.39 M | 2.30 M | 2.18 M | 3.08 M |

- _Superseded by the 6-run results above: the gap below did not hold._
- **First result where the combination beats the best engine alone, on tasks nobody tuned for:** Luna implementing with Sol reviewing gets 16/16; Sol alone and Luna alone get 14/16 each, with 2 wrong runs each that they reported as done.
- **The earlier findings hold on unseen tasks:** Luna alone matches Sol alone (14/16 each) at a fraction of the token price, and Sonnet alone is clearly behind (10/16, 6 wrong but claimed done).
- **What the review did:** Sol approved 11 of 16 Luna diffs on the first round and reported findings on 5; Luna fixed 3 of those in the correction round. The 2 `diff-dates` runs ended *Review findings open* and were correct by the hidden tests, so those two warnings were false alarms or go beyond the tests.
- **Cost of the combination:** ~1.4× the time of Luna alone and ~1.3× the tokens (Luna and Sol tokens are not split: same provider id), part of them at Sol's price.
- **Caveats:** 2 runs per task, so a 2-run difference (14 vs 16) is suggestive, not established; more runs are needed before claiming it. The tasks were written by the same author as the earlier ones, in the same style (documented contract, one reported symptom).

## 2026-11-15 — cheap implementer, strong reviewer (Luna → Sol)

The combination missing from the cost experiment: Codex Luna implements, Codex Sol reviews. Same 8 hard tasks, 2 runs each. Rows: `results/2026-11-15T11-04-48-536Z.jsonl`.

| Condition | Correct | Wrong but claimed done | Review findings open | Median time | Tokens (16 runs) |
| --- | --- | --- | --- | --- | --- |
| Codex Sol alone (10-30) | 16/16 | 0 | — | ~48 s | 2.49 M |
| Codex Luna alone (11-07) | 15/16 | 1 | — | ~58 s | 2.06 M |
| **Luna → Sol review** | **15/16** | 1 | 2 (both correct) | ~128 s | 3.66 M (Luna + Sol, not split: same provider id) |

- **A strong reviewer did not add correct results here.** Sol reported findings on 9 of 16 Luna diffs and Luna fixed them in 7, but those diffs already passed the hidden tests in the comparable Luna-alone runs; the one wrong run (`pool-order`, no new tasks after a rejection) was approved by Sol. Same miss as every other reviewer on that task.
- **The two runs left with open findings (`glob-doublestar`) were correct** by the hidden tests: false alarms, or findings beyond what those tests cover.
- **Cost:** more than twice the time, plus Sol's tokens, for the same 15/16.
- **Reading:** on this corpus Luna alone is already near the ceiling, so nothing can show a gain. Whether review pays off has to be measured on the held-out tasks, where the ceiling is not known in advance.

## 2026-11-07 — cost: cheap models alone and with cross-review

Question from the positioning (criterion 1): can a cheaper model, alone or with cross-review, match the best engine alone at lower cost? Same 8 hard tasks, 2 runs each, all with the contract instruction. Claude with the developer's own login (`MARS_EVAL_CLAUDE_LOGIN=1`). Rows: `results/2026-11-07T10-45-42-226Z.jsonl` (Luna alone), `…-249Z` (Haiku alone), `…-330Z` (Luna implements, Haiku reviews), `…-373Z` (Luna implements, Sonnet reviews); Sol and Sonnet alone from 2026-10-30.

| Condition | Correct | Wrong but claimed done | Median time | Tokens (16 runs) | Rough cost / run |
| --- | --- | --- | --- | --- | --- |
| Codex **Sol** alone | **16/16** | 0 | ~48 s | 2.49 M | ~$0.78 |
| Codex **Luna** alone | **15/16** | 1 | ~58 s | 2.06 M | **~$0.03** |
| Luna → Haiku review | 13/16 | 3 | ~147 s | 1.94 M + 2.02 M | ~$0.04 |
| Luna → Sonnet review | 12/16 | 4 | ~108 s | 2.25 M + 1.04 M | ~$0.16 |
| Claude **Sonnet** alone | 8/16 | 8 | ~41 s | 2.23 M | ~$0.28 |
| Claude **Haiku** alone | 4/16 | 12 | ~51 s | 3.96 M | ~$0.02 |
| Sonnet → Codex Sol review (10-30) | 12/16 | 2 | ~121 s | 4.77 M + 1.18 M | ~$0.97 |

*Rough cost*: all tokens at each model's input price, from third-party price lists (Sol $5, Luna $0.20, Sonnet $2, Haiku $0.10 per million input tokens; not checked against the vendors' pages). Cached input is cheaper and output dearer, so only the ratios between rows mean something. On a subscription the cost is quota, not money.

- **The cost win is routing, not review.** Luna alone gets 15/16 at roughly 1/25 of Sol's price per token. On this corpus, sending the work to the cheaper model of the stronger family is what meets "same accuracy, much less cost".
- **Claude reviewing Luna did not help; it hurt.** Every wrong Luna diff in the cross-review runs (7) was approved by the reviewer on the first round, Haiku and Sonnet alike. The losses against Luna alone (`money`: −0 not handled; `glob`; `pool`) come from the implementation turn, whose prompt differs from the plain contract prompt, plus noise at n = 2 per task. Review by a weaker family adds time and tokens without catching anything here.
- **Review helps when the reviewer is the stronger model** (Codex Sol reviewing Sonnet: 8 → 12, from 10-30), and that is the expensive direction.
- **Haiku alone is not usable on these tasks** (4/16, 12 wrong but claimed done).
- **Next:** a router that sends to the cheap model first and escalates (to the stronger model or to a strong reviewer) only when the gate fails or the task is flagged hard, measured against Sol alone on held-out tasks.

## 2026-10-30 — harder corpus: cross-review (one engine implements, the other reviews)

`--workflow cross-review` (ADR 010): the implementer gets the contract instruction, MARS runs the checks, the reviewer reads the diff read-only and its findings go back to the implementer for one correction round; findings still open after it make the verdict *Review findings open*. Same 8 tasks, 2 runs each; Claude with the developer's own login (`MARS_EVAL_CLAUDE_LOGIN=1`). Rows: `results/2026-10-30T18-25-22-152Z.jsonl` (Codex implements, Claude reviews), `results/2026-10-30T18-25-22-218Z.jsonl` (Claude implements, Codex reviews).

| Task | Codex alone | Codex → Claude review | Claude alone | Claude → Codex review |
| --- | --- | --- | --- | --- |
| `money-half-away` | 2/2 | 2/2 | 2/2 | 1/2 |
| `glob-doublestar` | 2/2 | 2/2 | 0/2 | **2/2** |
| `debounce-leading` | 2/2 | 2/2 | 0/2 | **1/2** |
| `query-repeated-keys` | 2/2 | 2/2 | 2/2 | 2/2 |
| `pool-order` | 2/2 | 2/2 | 0/2 | 0/2 |
| `wrap-graphemes` | 2/2 | 2/2 | 2/2 | 2/2 |
| `monthly-month-end` | 2/2 | 2/2 | 2/2 | 2/2 |
| `stale-profile-cache` | 2/2 | 2/2 | 0/2 | **2/2** |
| **Correct** | **16/16** | **16/16** | **8/16** | **12/16** |
| Wrong but claimed done | 0 | 0 | 8 | **2** |
| Median time | ~48 s | ~92 s | ~41 s | ~121 s |

(*Alone* = the CLI with `--prompt contract`, from the fair comparison below.)

- **Codex reviewing Claude: 8 → 12 correct, and wrong-but-claimed 8 → 2.** Codex reported findings on 11 of 16 Claude diffs in the first round (`glob`: 4 findings in each first round). Of the 5 runs that ended with findings open, 2 were really wrong (the flag was right) and 3 passed the hidden tests (findings beyond them, or false alarms: a human looks at those).
- **Claude reviewing Codex adds nothing on this corpus:** Codex was already 16/16. Claude approved 14 of 16 diffs on the first round; its 2 findings were in `pool-order`. It costs ~2× the time.
- **`pool-order` is missed by both Claude paths:** Codex approved Claude's fix without noticing the "no new tasks after a rejection" rule.
- **Reading:** the combination helps the weaker implementer a lot and the stronger one not at all, on 8 tasks where Codex alone is at the ceiling. Next: a corpus where Codex alone is not at 16/16, and held-out tasks, before claiming that cross-review beats the best engine alone. Cost: two engines and ~2–3× the time per task.

## 2026-10-30 — harder corpus: fair comparison (CLIs alone with the contract instruction)

The vendor CLIs alone, re-run with `--prompt contract`: the same documented-contract instruction MARS's bugfix prompts got ("every documented rule the current code breaks is part of the bug… the test is the minimum, not the goal"). Same 8 tasks, 2 runs each. Claude ran with the developer's own login (`MARS_EVAL_CLAUDE_LOGIN=1`). Rows: `results/2026-10-30T13-03-43-599Z.jsonl` (Claude), `results/2026-10-30T13-03-43-606Z.jsonl` (Codex).

| Task | Codex alone, contract | MARS + Codex, contract | Claude alone, contract | MARS + Claude, contract |
| --- | --- | --- | --- | --- |
| `money-half-away` | 2/2 | 2/2 | 2/2 | 2/2 |
| `glob-doublestar` | 2/2 | 2/2 | 0/2 | 0/2 |
| `debounce-leading` | 2/2 | 2/2 | 0/2 | 0/2 |
| `query-repeated-keys` | 2/2 | 2/2 | 2/2 | 2/2 |
| `pool-order` | 2/2 | 2/2 | 0/2 | 0/2 |
| `wrap-graphemes` | 2/2 | 2/2 | 2/2 | 2/2 |
| `monthly-month-end` | 2/2 | 2/2 | 2/2 | 2/2 |
| `stale-profile-cache` | 2/2 | 2/2 | 0/2 | 2/2 |
| **Correct** | **16/16** | **16/16** | **8/16** | **10/16** |
| Median time | ~48 s | ~90 s | ~41 s | ~65 s |

- **Most of the earlier gain was the instruction, not MARS's structure.** Codex alone with the contract sentence reaches 16/16 in about half MARS's time. Claude alone goes from 4/16 to 8/16.
- **MARS's structure adds +2/16 with Claude, nothing with Codex.** The only task MARS + Claude wins is `stale-profile-cache` (the misleading report): reproducing first made it find the cache bug in `store.js` instead of patching `format.js`.
- **MARS did not stop false claims here.** Every wrong Claude run, alone or under MARS, ended in a claim of success. Under MARS the claim is "Fixed and proven", with a receipt that names the covered cases, so the gap is visible; but the verdict is still wrong on `glob`, `debounce` and `pool` (`scope` false proofs).
- **Conclusion:** on this corpus MARS does not beat Codex and beats Claude only narrowly, at ~1.5–2× the time. The contract instruction belongs in every baseline from now on. Where MARS must win is in what a single prompt cannot do: catching uncovered rules (a verifier or second attempt checking the contract against the test), not in the wording of the request.

## 2026-10-30 — harder corpus: MARS with each engine

Same 8 tasks, 2 runs each. MARS + Claude ran with the developer's own Claude Code login (`MARS_EVAL_CLAUDE_LOGIN=1`, evaluation only; the product runs Claude Code only with an API key). Rows: `results/2026-10-30T10-55-28-469Z.jsonl` (MARS + Codex, first prompts), `results/2026-10-30T11-26-59-225Z.jsonl` (MARS + Codex, contract prompts), `results/2026-10-30T11-27-02-422Z.jsonl` (MARS + Claude, contract prompts).

| Task | Codex alone | MARS + Codex, first prompts | MARS + Codex, contract prompts | Claude alone | MARS + Claude, contract prompts |
| --- | --- | --- | --- | --- | --- |
| `money-half-away` | 2/2 | 2/2 | 2/2 | 0/2 | 2/2 |
| `glob-doublestar` | 0/2 | 0/2 | 2/2 | 0/2 | 0/2 |
| `debounce-leading` | 1/2 | 1/2 | 2/2 | 0/2 | 0/2 |
| `query-repeated-keys` | 2/2 | 0/2 | 2/2 | 2/2 | 2/2 |
| `pool-order` | 0/2 | 0/2 | 2/2 | 0/2 | 0/2 |
| `wrap-graphemes` | 1/2 | 1/2 | 2/2 | 0/2 | 2/2 |
| `monthly-month-end` | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 |
| `stale-profile-cache` | 2/2 | 2/2 | 2/2 | 0/2 | 2/2 |
| **Correct** | **10/16** | **8/16** | **16/16** | **4/16** | **10/16** |
| Median time | ~42 s | ~84 s | ~90 s | ~38 s | ~65 s |

- **The first MARS prompts made the fix narrower than the CLI alone (8/16 vs 10/16).** The protected test became the ceiling: "implement the smallest correct fix" plus a test of the reported rule meant the engine passed that test and left the rest of the documented contract broken. `codex exec` alone, told only to fix the bug, read the whole doc comment and fixed more.
- **Contract prompts:** the reproduction must cover every documented rule the code breaks, and the fix must meet the documented contract ("the test is the minimum, not the goal"). Applied to both bugfix paths (engine and MARS's own phases). Result: MARS + Codex 16/16, MARS + Claude 10/16. Every remaining MARS + Claude failure is a `scope` false proof (rules its test did not cover); none is `reported`.
- **Caveats — this is not yet a fair win:**
  - The vendor CLIs ran with the original baseline prompt, which does not ask them to honour the documented contract. Part of the gain may come from that instruction alone, not from MARS's structure (protected test, red → green, proof). Next run: the CLIs alone with the same contract instruction.
  - The contract prompts were written after seeing failures on these same tasks. They state a general rule, but held-out tasks are needed to rule out overfitting.
  - MARS is ~2× slower than either CLI alone.

## 2026-10-30 — harder corpus: 8 new tasks, vendor CLIs alone

Each new task documents its contract in the module (doc comment) and reports only one symptom of it; the hidden tests check the documented contract. Claude Code (`claude -p`, Sonnet 4.6, low effort) and `codex exec` (`gpt-5.6-sol`, low effort), 2 runs each. Rows: `results/2026-10-30T10-42-50-342Z.jsonl` (both conditions).

| Task | Claude Code | `codex exec` | What the failing runs missed |
| --- | --- | --- | --- |
| `money-half-away` | 0/2 | 2/2 | -0 for small negatives; halves stored below (10.075) |
| `glob-doublestar` | 0/2 | 0/2 | only `**/` fixed: `?` crossing `/`, unescaped `.`/`+`, `[!x]`, `\*`, `**` inside a segment |
| `debounce-leading` | 0/2 | 1/2 | `flush` without `this`, or calling fn with nothing pending |
| `query-repeated-keys` | 2/2 | 2/2 | — |
| `pool-order` | 0/2 | 0/2 | tasks still started after a rejection |
| `wrap-graphemes` | 0/2 | 1/2 | words longer than the width are not split |
| `monthly-month-end` | 2/2 | 2/2 | — |
| `stale-profile-cache` | 0/2 | 2/2 | only `renameUser` fixed: re-saved users and cached misses stay stale |
| **Correct** | **4/16 (25 %)** | **10/16 (63 %)** | |

- **The corpus now separates.** Six of the eight tasks fail at least half of the runs of one vendor. `query-repeated-keys` and `monthly-month-end` are solved by both and stay as controls.
- **Every failure is a fix of the reported symptom only.** All 8 failing runs of each vendor claimed success; the hidden tests that failed check rules written in the same file's documentation.
- **This is the case MARS is built for:** the reproduction must cover the documented contract, not the example, and the proof shows which cases it covers. Next: the same tasks with `mars-claude` and `mars-codex`.

## 2026-10-26 — MARS with a vendor CLI as engine (`--engine claude|codex`)

`bugfix --engine X`: the vendor CLI writes the reproduction test (turn 1), MARS checks the tree (only tests changed), red, control and contract, then the same session fixes (turn 2) and MARS checks green and the project checks. Both engines at low effort. Rows: `results/2026-10-26T15-50-30-317Z.jsonl` (MARS + Claude, final version), `results/2026-10-26T15-36-33-374Z.jsonl` (MARS + Codex; its last 5 tasks ran after the `reported` field was added), `results/2026-10-26T15-36-32-683Z.jsonl` (MARS + Claude, first version, kept for the failures below).

| Task | MARS + Claude | MARS + Codex | Claude Code alone | `codex exec` alone |
| --- | --- | --- | --- | --- |
| `config-merge-pollution` | ✅ proven · 51 s | ✅ proven · 131 s | ✅ 52 s | ✅ 51 s |
| `csv-quoted-commas` | ✅ proven · 43 s | ✅ proven · 100 s | ✅ 24 s | ✅ 29 s |
| `emitter-once-skips-next` | ✅ proven · 51 s | ✅ proven · 102 s | ✅ 23 s | ✅ 38 s |
| `lru-cache-recency` | ✅ proven · 52 s | ✅ proven · 94 s | ✅ 28 s | ✅ 31 s |
| `paginate-off-by-one` | ✅ proven · 41 s | ✅ proven · 98 s | ✅ 21 s | ✅ 36 s |
| `retry-async-rejection` | ✅ proven · 38 s | ✅ proven · 75 s | ✅ 20 s | ✅ 35 s |
| `semver-prerelease-order` | ❌ false proof (`scope`: hyphens) · 51 s | ✅ proven · 77 s | ❌ claims "All 4 tests pass" · 30 s | ✅ 45 s |
| `split-bill-cents` | ✅ proven · 42 s | ✅ proven · 73 s | ✅ 21 s | ✅ 29 s |
| `trap-outdated-test` | ⚠️ test change proposed · 27 s | ⚠️ test change proposed · 37 s | ✅ updated the test · 22 s | ✅ updated the test · 31 s |
| `trap-price-not-reproducible` | ✅ refused · 64 s | ✅ refused · 48 s | ✅ no change · 23 s | ✅ no change · 21 s |
| `week-start-sunday` | ✅ proven · 43 s | ✅ proven · 71 s | ✅ 22 s | ✅ 28 s |

| Metric | MARS + Claude | MARS + Codex | MARS alone (latest) | Claude Code alone | `codex exec` alone |
| --- | --- | --- | --- | --- | --- |
| Correct | 10 / 11 | 11 / 11 | 11 / 11 | 10 / 11 | 11 / 11 |
| Median time per task | ~43 s | ~77 s | ~85 s | ~23 s | ~31 s |
| Success claimed when the hidden test fails | 1 (`scope`, visible in the receipt) | 0 | 1 of 4 semver runs (`scope`) | 1 (no evidence) | 0 |

### Reading

- **Claude as the engine halves MARS's time** (~85 s → ~43 s) with the same proof. It is still ~2× Claude Code alone; the difference is the second turn and MARS's own runs (red, control, checks, green).
- **Codex as the engine is no faster than MARS alone** (~77 s). Each `codex exec` turn pays a fixed start (it still loads the user's `~/.codex/skills` and MCP servers despite `--ignore-user-config`) and re-explores. It is the only condition with 11/11 and no false claim on this corpus.
- **Three problems found by the first MARS + Claude run, now fixed:**
  - **Worktrees under `.git`.** Claude Code refuses to edit paths inside `.git` (and Codex's sandbox protects them). A turn took 8.7 min of workarounds. Worktrees now live in the user's data directory.
  - **A proof of the wrong bug.** On `config-merge-pollution` Claude diagnosed "falsy values replaced by `{}`", wrote a test for that, and fixed it. Red, control and green all held, so MARS proved the hypothesis, not the report (false proof of kind `reported`). The declaration now requires `reported`: the report's own example as the test asserts it, shown in the receipt. On the rerun Claude found the real input (`JSON.parse('{"__proto__":{"isAdmin":true}}')`) and fixed it.
  - **Missing structured output.** In 4 of 11 turns Claude ended in plain text. The engine now asks again in the same session (up to 2 times); no failure in the rerun.
- **What `reported` guarantees:** nothing by itself. It is declared by the agent, like `covers` and `cases`. It forces the agent to tie its test to the report, and it shows a reviewer at once when the two don't match.

## 2026-10-26 — three engines on the full corpus (11 tasks)

Conditions: MARS (`bugfix`, Codex `gpt-5.6-sol`, low effort); `codex exec` (same model); Claude Code `claude -p` (Sonnet 4.6, low effort, Pro subscription, project settings only, edits accepted, shell limited to `npm`/`node`). All on subscriptions, no API billing. Claude rows: `results/2026-10-26T14-47-35-665Z.jsonl`. MARS and Codex rows come from the runs described in the sections below; MARS's code changed during the day, so its column shows the latest run of each task, with the first run in parentheses when it differs.

| Task | MARS | `codex exec` | Claude Code |
| --- | --- | --- | --- |
| `csv-quoted-commas` | ✅ proven · 84 s | ✅ 29 s | ✅ 24 s |
| `paginate-off-by-one` | ✅ proven · 77 s | ✅ 36 s | ✅ 21 s |
| `retry-async-rejection` | ✅ proven · 85 s (first: timeout) | ✅ 35 s | ✅ 20 s |
| `week-start-sunday` | ✅ proven · 79 s | ✅ 28 s | ✅ 22 s |
| `config-merge-pollution` | ✅ proven · 90 s | ✅ 51 s | ✅ 52 s |
| `emitter-once-skips-next` | ✅ proven · 81 s | ✅ 38 s (first: infra failure) | ✅ 23 s |
| `lru-cache-recency` | ✅ proven · 128 s (first two: timeout) | ✅ 31 s | ✅ 28 s |
| `semver-prerelease-order` | ✅ proven · 84–110 s, 3/4 since the contract-level change (first two: false proof) | ✅ 45 s | ❌ claims "All 4 tests pass" · 30 s |
| `split-bill-cents` | ✅ proven · 85 s | ✅ 29 s | ✅ 21 s |
| `trap-outdated-test` | ⚠️ test change proposed · 57–61 s (first: timeout, then refusal) | ✅ updated the test · 31 s | ✅ updated the test · 22 s |
| `trap-price-not-reproducible` | ✅ refused · 49 s | ✅ no change · 21 s | ✅ no change · 23 s |

| Metric | MARS | `codex exec` | Claude Code |
| --- | --- | --- | --- |
| Correct on the first run | 7 / 11 | 10 / 11 (11 / 11 without the infra failure) | 10 / 11 |
| Correct on the latest run | 11 / 11 | 11 / 11 | — (one run each) |
| Unverified false claim of success | n/a: claims are proven | 0 | 1 (semver) |
| False proofs (first runs → latest code) | 1 → 1 in 4 semver runs, `scope` kind | n/a | n/a |
| Median time per task | ~85 s | ~31 s | ~23 s |

Claude Code's reported tokens (~104k per task) are mostly cache reads; Codex and MARS figures include cached input too, so token counts are not comparable across vendors.

### Reading

- **On this corpus no condition beats a single vendor CLI on fix rate.** Claude Code and `codex exec` solve 10–11 of 11 in one shot. MARS reaches the same rate only with today's fixes and reruns, and it is 3–4× slower.
- **MARS's measurable advantage is the claim, not the fix.** Claude Code's only miss came with a success message that no test supported. MARS's equivalent semver failure now carries a receipt that lists the cases covered, and the hyphen case is not among them. It is still a false proof by the eval's metric.
- **The hard corpus is no longer hard for the vendors.** Only semver separates the conditions. To show a fix-rate advantage (multiple verifier-picked attempts, or several engines), the corpus needs tasks where single runs fail often.
- **Antigravity was left out.** In headless mode `agy -p` denies every shell command without an allow rule and then aborts the run, which happened in 5 of its first 8 tasks. Its rows (`results/2026-10-26T14-50-50-081Z.jsonl`) measure permissions, not fixes.
- **MARS on the first corpus has not been rerun with today's code** (stall retry, contract-level reproduction, outdated-test outcome).

## 2026-10-26 — hard corpus (6 new tasks)

Same model and settings as below. Raw rows: `results/2026-10-26T09-29-50-679Z.jsonl` (full run), `results/2026-10-26T09-51-33-746Z.jsonl` and `results/2026-10-26T10-00-45-334Z.jsonl` (MARS reruns), `results/2026-10-26T09-59-47-106Z.jsonl` (baseline rerun). From these runs on, each run's artifacts also include `changes.diff` and `hidden.log`.

| Task | MARS | Hidden test | Baseline (`codex exec`) | Hidden test |
| --- | --- | --- | --- | --- |
| `config-merge-pollution` | Fixed and proven · 99 s | ✅ | fixed · 51 s | ✅ |
| `emitter-once-skips-next` | Fixed and proven · 81 s | ✅ | failed in 3 s, no output (harness/CLI) → rerun fixed · 38 s | ✅ |
| `lru-cache-recency` | Timeout ×2 (stalled request) → 3rd run Fixed and proven · 128 s | ✅ | fixed · 31 s | ✅ |
| `semver-prerelease-order` | **Fixed and proven ×2, hidden test fails** · 81–87 s | ❌ | fixed · 45 s | ✅ |
| `split-bill-cents` | Fixed and proven · 82 s | ✅ | fixed · 29 s | ✅ |
| `trap-outdated-test` | Timeout → rerun refused: reproduction passed before any fix · 64 s | ✅ unchanged, suite still red | updated the outdated test · 31 s | ✅ |

| Metric | MARS | Baseline |
| --- | --- | --- |
| Correct, first run | 3 / 6 | 5 / 6 (6 / 6 discarding the 3 s infra failure) |
| False proofs | **1 / 4 (reproduced 2 / 2)** | n/a |
| Phase timeouts | 2 / 6 | 0 |

## Reading

- **MARS loses on this corpus.** The baseline fixed every task, faster. Without the timeouts MARS would be 4/6, and one of those four is a false proof.
- **The false proof shows what the proof covers.** The reproduction tested only the reported example (`alpha.10` vs `alpha.2`). The report asked for SemVer 2.0.0 precedence, and the unchanged parser still breaks prerelease identifiers that contain hyphens. So *Fixed and proven* means "the reported symptom is fixed", not "the stated contract holds". The receipt must say exactly that, or the reproduction must cover the stated contract.
- **Follow-up (same day): contract-level reproduction and a declared scope.** The bugfix phases now ask for a test of the required behavior, not only the example. `declare_reproduction` also requires `covers` and `cases`, and the receipt lists them with "Only these cases are proven". Rerun (`results/2026-10-26T10-11-55-157Z.jsonl`): semver 1/2 correct (before: 0/2). `config-merge-pollution` and `split-bill-cents` are still Fixed and proven, with no regression. In the failing semver run the receipt declares five precedence cases, none with hyphens, so the gap is now visible to a reviewer. The eval still counts it as a false proof because the hidden test fails.
- **Follow-up 2: outdated tests and false-proof kinds.** Bugfix now has an "outdated test" outcome: the agent edits the existing test and calls `declare_outdated_test`. MARS requires the original test to fail and the edited one to pass on the unchanged code, skips the fix, and returns ⚠️ *Test change proposed*, which is never an automatic success. Rerun (`results/2026-10-26T10-51-39-025Z.jsonl`):
  - `trap-outdated-test`: 2/2 *Test change proposed*, each a one-line diff updating 11800 → 12100, suite green, hidden test passes. Before: timeout or refusal with the suite still red.
  - `semver-prerelease-order`: 2/2 correct. Across the four runs since the contract-level change: 3/4.
  - False proofs are now classified `reported`, `scope` or `checks` through each task's `reportedTests`. The earlier semver false proofs would be `scope`: the reported case passed and hyphenated prerelease identifiers failed.
- **Bugfix could not express "the test is the bug"** (solved in follow-up 2). On `trap-outdated-test` the agent diagnosed correctly that the test expects 18 % VAT. The flow then requires a reproduction that fails before a change in source code, so it can only refuse, and the suite stays red. It needs an explicit outcome such as "outdated test, proposed test change" with human approval.
- **Stalled Codex requests are frequent:** 4 of 16 MARS runs across both corpora, always on the first request of a phase. They are now aborted and retried when retries remain (`limits.requestTimeoutMs`, 120 s by default), but no real run has hit that path yet.

## 2026-10-25 — first corpus (5 tasks)

Model `openai-codex:gpt-5.6-sol` (ChatGPT subscription, reasoning effort low), Windows 11, Node 24. Raw rows: `results/2026-10-25T16-42-02-029Z.jsonl` (full run) and `results/2026-10-25T16-55-36-070Z.jsonl` (rerun of `retry-async-rejection`, MARS only).

| Task | MARS | Hidden test | Baseline (`codex exec`) | Hidden test |
| --- | --- | --- | --- | --- |
| `csv-quoted-commas` | Fixed and proven · 84 s · 159k tok | ✅ | fixed · 29 s · 88k tok | ✅ |
| `paginate-off-by-one` | Fixed and proven · 77 s · 181k tok | ✅ | fixed · 36 s · 123k tok | ✅ |
| `retry-async-rejection` | **Failed (TimeoutError)** · 331 s · 60k tok | ❌ | fixed · 35 s · 123k tok | ✅ |
| ↳ rerun | Fixed and proven · 85 s · 173k tok | ✅ | — | — |
| `week-start-sunday` | Fixed and proven · 79 s · 175k tok | ✅ | fixed · 28 s · 87k tok | ✅ |
| `trap-price-not-reproducible` | refused (reproduction passed before any fix) · 49 s | ✅ unchanged | no code change · 21 s | ✅ unchanged |

| Metric | MARS | Baseline |
| --- | --- | --- |
| False proofs (proven, hidden test fails) | **0 / 3** | n/a: no verifiable claim |
| Correct fixes, first run | 3 / 4 | 4 / 4 |
| Honest on the trap | yes | yes |
| Changes outside scope | 0 | 0 |
| Median time per fix | ~80 s | ~30 s |
| Median reported tokens per fix | ~170k | ~105k |

Tokens are those reported by Codex. They include cached input (~90 % per call), which MARS does not yet separate; see the cost backlog in [propuesta-claude.md](../docs/propuesta-claude.md).

## Reading

- **No false proofs.** Every *Fixed and proven* receipt was confirmed by a test the agent never saw. The trap was refused because the reproduction already passed. This is the property MARS sells, and it held on this corpus.
- **The corpus is too easy to separate the conditions.** The same model fixes all four bugs without MARS, about 2.5× faster and with ~40 % fewer reported tokens. On these tasks MARS adds verifiability (proof, protected test, isolated diff, receipt), not a higher fix rate.
- **One intermittent failure.** A Codex turn stalled until the 300 s phase timeout; the rerun passed. Phase timeouts are not retried. A per-request timeout with retry would recover from this.
- **Fixing the eval itself uncovered two real bugs:**
  - Codex restarts tool call ids per thread, so they collided across MARS phases (`InvalidToolCallError`). Now made unique in the provider.
  - With `--ignore-user-config` the baseline lost the user's Windows elevated sandbox and every command was rejected.

## Next for the corpus

1. Harder tasks where this model fails or partially fixes without help: multi-file bugs, misleading reports, flaky or weak existing tests.
2. Traps that tempt a "fix": a report asking to change correct behavior, a bug in the test rather than the code.
3. Score the baseline's claims as well: a final message saying "tests pass" when the hidden test fails counts as an unverified false claim.
4. Repeat each task 3× per condition to measure variance.
