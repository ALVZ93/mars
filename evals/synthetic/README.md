# Muestra sintética para el revisor de MARS

## Comparación del 16 de diciembre de 2026

Luna revisó los mismos 100 casos en cuatro lotes de 25, sin conocer las etiquetas. Se usó la misma compilación del SDK que en la evaluación de Terra. Las ejecuciones se realizaron en días distintos. La proporción de tokens de entrada en caché fue del 38,24 % para Luna y del 59,24 % para Terra.

| Revisor | Coincidencias | Fallos detectados | Tokens | Créditos estimados | Media por caso |
| --- | ---: | ---: | ---: | ---: | ---: |
| Terra | 96/100 | 50/50 | 1.819.137 | 46,51 | 15,85 s |
| Luna | 97/100 | 50/50 | 1.576.037 | 5,60 | 14,36 s |

Ambos objetaron en range-1 y lookup-3. En length-4 Luna solicitó más cobertura Unicode aunque la implementación era correcta. En whitespace-4 y positive-3 solo Terra solicitó cambios. El recuento mantiene las etiquetas originales. Cada variante se revisó una vez por modelo. La diferencia de un acierto no establece superioridad general.

Para reproducir la comparación desde esta carpeta sin usar cuota, ejecuta en PowerShell

```powershell
node compare.mjs (Get-ChildItem live-*.jsonl,luna-*.jsonl).FullName
```

En Bash usa `node compare.mjs live-*.jsonl luna-*.jsonl`. Las filas confirmChanges y confirmApprovals son simulaciones que suman el coste y el tiempo de ambas revisiones cuando Luna pide cambios o aprueba, respectivamente. Terra tiene la última palabra en esos casos. No se repitieron llamadas para las simulaciones.

## Resultados del 14 de diciembre de 2026

Abre informe.html para explorar los 100 casos sin conexión. Se incluyen cuatro revisiones del piloto y 96 posteriores en cuatro lotes concurrentes. Hubo 96 coincidencias con las etiquetas iniciales. Terra señaló las 50 mutaciones deliberadas y aprobó 46 de las 50 variantes previstas como válidas. Las cuatro discrepancias se mantienen para poder reproducir el resultado. En range-1 se confirmó una omisión del oráculo original para NaN. En lookup-3 el contraejemplo usa un objeto con prototipo personalizado ajeno al JSON estándar. En whitespace-4 se cuestionó el alcance del ejemplo visible y en positive-3 el revisor pasó por alto el cero inicial de reduce.

El conjunto consumió 1.819.137 tokens y 46,51283 créditos estimados, incluidos 1,59245 del piloto. La media fue de 15,85 segundos por tarea y un 59,24 % de los tokens de entrada se contabilizó en caché. Los créditos son una estimación con las tarifas indicadas al final. No hubo comparación con otro modelo ni con otra estrategia.

Para repetir solo las comprobaciones adicionales y regenerar el informe con los cinco registros originales, usa PowerShell en esta carpeta. No se consume cuota.

```powershell
node audit.mjs
node report.mjs (Get-ChildItem live-*.jsonl).FullName
```

Hay 25 problemas independientes y cuatro implementaciones por problema. Dos implementaciones son válidas y dos tienen fallos conocidos. Los 100 casos comparten 119 ejemplos de entrada y salida que se aplican cuatro veces. Cada solución recibe un ejemplo público y el resto queda fuera del proyecto temporal. El conjunto mide la decisión de revisión en funciones pequeñas de JavaScript. No mide la implementación completa de tareas ni equivale a 100 proyectos reales.

## Validación local

Con Node.js 24 o posterior, ejecuta desde esta carpeta:

```powershell
node run.mjs
```

Por defecto el script usa exclusivamente las soluciones incluidas en cases.mjs, sin modelo, dependencias externas ni Git. Ejecuta las 476 comprobaciones y exige que cada solución defectuosa pase el ejemplo público y falle al menos un ejemplo privado. Las soluciones válidas deben superar todos los ejemplos.

## Revisión con Terra o Luna

El modo en vivo consume cuota de Codex y requiere Git, Codex autenticado y una compilación local de MARS. Ya se ejecutaron los 100 casos. Este ejemplo repetiría cuatro. Guarda los registros nuevos por separado para no duplicar casos. El argumento --sdk apunta al directorio dist de la compilación.

```powershell
node run.mjs --offset 4 --live 4 --sdk ../../dist --reviewer luna
```

Cada caso usa un repositorio Git nuevo y temporal sin remotos, sin plantillas ni credenciales del Git global. El implementador está programado y el revisor de MARS utiliza una sesión de solo lectura. MARS recibe el contrato, la solución y el ejemplo público. Los archivos de pruebas privados permanecen fuera del proyecto temporal. El script elimina cada entorno temporal al terminar y guarda los resultados junto al script. La carpeta de la muestra debe permanecer fuera de los proyectos que se desee proteger.

Los registros nuevos usan el nombre del modelo como prefijo. Elige `--reviewer terra` para repetir con Terra. Los scripts stats.mjs y report.mjs están destinados al lote original de Terra.

## Resultados

```powershell
node stats.mjs (Get-ChildItem live-*.jsonl).FullName
```

Las filas indican la respuesta esperada y las columnas el veredicto recibido. La herramienta cuenta intentos y casos distintos por separado. Conviene leer los hallazgos antes de atribuir un acierto al motivo correcto. La estimación de créditos usa las tarifas individuales de Terra de la instantánea de MARS del 13 de diciembre de 2026.

El piloto incluido acertó cuatro de cuatro decisiones. Aprobó clamp y page. Detectó que first sustituía valores falsos por null y que suffix borraba extensiones con mayúsculas. Se verificaron ambas explicaciones. Consumió 67.325 tokens, 1,59245 créditos estimados y 10,97 segundos de media por caso. El piloto carece de grupo de control y no permite inferir el ahorro en proyectos reales.
