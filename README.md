# Guía Docente UNPHU IA · V2

Aplicación web para elaborar, revisar y descargar guías docentes de la Universidad Nacional Pedro Henríquez Ureña (UNPHU). Reúne el cronograma, el sistema de evaluación y los instrumentos en un documento Word. El docente revisa las propuestas de inteligencia artificial y decide cuáles acepta.

**Estado del proyecto** · Versión de pruebas. Se han realizado verificaciones locales con datos ficticios. Queda pendiente validar el recorrido completo en GitHub Pages con el servicio de IA y los documentos de uso habitual.

> **Antes de cambiar de equipo o borrar datos del navegador**, abre **Mis guías finalizadas → Copias de seguridad → Descargar copia de seguridad**. Comprueba que el archivo JSON se descargó. Cada perfil de navegador conserva su propio historial.

## Primer acceso

Abre la [dirección prevista de la V2](https://jjortegaunphu.github.io/guia-docente-unphu-ia-v2/) una vez habilitado GitHub Pages. Si ya utilizabas la versión original, revisa primero la [migración inicial](#migración-inicial).

La portada muestra el número de guías finalizadas en este navegador. Si detecta un respaldo de trabajo, ofrece **Continuar cronograma**. Espera el aviso de guardado antes de cerrar la pestaña. Evita editar la misma guía en varias ventanas.

## Elaborar una guía

| Paso | Qué hacer | Qué comprobar antes de avanzar |
|---|---|---|
| 1. Cronograma | Indica el código y el nombre de la asignatura. Configura las semanas y clases. Introduce los datos del programa manualmente o carga un DOCX o PDF. | Revisa los contenidos, la metodología, las actividades, los resultados de aprendizaje (REA), los recursos y la bibliografía. |
| 2. Sistema de evaluación | Define los rubros, las actividades, su valor y la clase de aplicación. | Acepta cada propuesta y aplica las adaptaciones aprobadas que deban pasar al cronograma. Aprobar y aplicar son acciones distintas. |
| 3. Instrumentos | Elabora las rúbricas, listas de cotejo, escalas de estimación y pruebas objetivas requeridas. | Revisa los indicadores y las puntuaciones. Al regenerar un instrumento, el original se conserva hasta aceptar su reemplazo. |
| 4. Revisión y finalización | Comprueba el cronograma, los REA, el sistema de evaluación y los instrumentos. Selecciona APA 7 o Vancouver. | Corrige los errores, revisa las advertencias y confirma **Finalizar Guía Docente**. Descarga el Word y comprueba su contenido. |

Si las copias del cronograma de Elaboración e Instrumentos difieren, la revisión impide finalizar. Vuelve a Evaluación y verifica las adaptaciones de las semanas afectadas. Si aparece un aviso de recuperación pendiente, conserva el respaldo y evita iniciar otra guía hasta resolverlo.

## Mis guías finalizadas

El historial permite buscar por código o nombre, filtrar por unidad académica, programa o prefijo y año, y ordenar por fecha, asignatura o código. Los contadores del panel lateral corresponden al historial completo. **Resultados** indica cuántas guías coinciden con los filtros actuales.

- **Ocultar unidades vacías** deja visibles las unidades con guías. **Mostrar todas** recupera el catálogo completo.
- **Abrir guía** muestra el detalle. **Ver y descargar Word** abre la versión finalizada sin sustituir la guía activa.
- **Editar evaluación** abre una copia de trabajo. Si ya editabas esa guía, recupera los cambios pendientes. Cambiar a otra puede sustituir el único respaldo activo. Descarga una copia de seguridad antes de confirmar.
- **Guardar modificaciones** actualiza la guía original conservando su identificador y fecha de finalización.
- **Eliminar** solicita confirmación y ofrece abrir el Word antes de retirar la guía. La V2 impide eliminar una guía que se está editando.

### Clasificación académica

El catálogo contiene **38 prefijos, 15 escuelas y 12 departamentos**. Por ejemplo, FIL-104, fil104 y FIL 104 corresponden a Letras y Filosofía. Un código desconocido queda en **Pendientes de clasificación**. Para ampliar el catálogo, revisa [catalogo-academico.js](catalogo-academico.js) y las reglas de actualización de la base.

| Escuela | Prefijos |
|---|---|
| Medicina | MED · Medicina, TSO · Técnico Superior Oftálmico |
| Farmacia | FAR |
| Odontología | ODO |
| Veterinaria | VET |
| Arquitectura | ARQ |
| Diseño de Interiores | DIS |
| Música | MUS |
| Negocios | ADM · Administración de Empresas, CON · Contabilidad y Auditoría, MER · Mercadotecnia, NEG · Negocios Internacionales, ATH · Hotelería y Turismo, GAE · Gestión Aeronáutica, GFT · Gestión Financiera y Tributaria, TGT · Técnico Superior en Guianza Turística |
| Derecho | DER |
| Ingeniería Agronómica | AGR |
| Ingeniería Civil | ING |
| Ingeniería Geomática | IGE · Ingeniería Geomática, IAG · Agrimensura |
| Informática | INF · Informática, TDS · Técnico Superior en Desarrollo de Software |
| Ingeniería Industrial | INI |
| Psicología | PSI |

| Departamento | Prefijos |
|---|---|
| Sociología | SOC |
| Matemáticas | MAT |
| Física | FIS |
| Economía | ECO |
| Recursos Naturales | RNA |
| Química | QUI |
| Biología | BIO |
| Actividades Artísticas | ART |
| Actividades Deportivas | EDF |
| Geografía e Historia | HUM |
| Letras y Filosofía | LET, FIL |
| Lenguas Extranjeras | LEX |

## Migración inicial

1. Guarda los cambios de la [versión original](https://github.com/jjortegaunphu/guia-docente-unphu-ia) y cierra sus pestañas. Anota la cantidad de guías y conserva los documentos importantes.
2. Abre la V2 en el mismo dispositivo, navegador y perfil. Ambas páginas deben compartir protocolo, dominio y puerto para que la V2 pueda leer los datos originales. La ruta puede variar.
3. Revisa el aviso de la portada y el listado de **Mis guías**. Comprueba los códigos, las fechas y al menos un documento descargado.
4. Descarga una copia JSON desde la V2 y guárdala fuera del navegador.

La migración copia los registros disponibles de LocalStorage a IndexedDB y verifica cada copia antes de confirmar la transacción. Conserva los datos de origen. Si hay una colisión de identificadores o un registro inválido, cancela el lote. Si no encuentra datos, podrá volver a intentarlo al iniciar.

**La copia inicial se realiza una sola vez cuando termina correctamente.** Los cambios posteriores en la versión original no se sincronizan automáticamente. Borrar los datos del sitio podría afectar a ambas versiones si comparten origen.

## Copias de seguridad y restauración

En **Mis guías finalizadas → Copias de seguridad**, elige **Descargar copia de seguridad**. El JSON incluye todo el historial, incluso las guías ocultas por filtros, el respaldo activo, las evaluaciones, instrumentos, borradores, registros de recuperación y preferencias disponibles. El catálogo se genera desde el código y la marca de migración permanece en cada navegador.

El Word sirve para consultar y entregar la guía. Utiliza el **JSON** para restaurarla y continuar editándola.

1. En el navegador de destino, abre **Restaurar desde archivo** y selecciona una copia de confianza.
2. Revisa la fecha, los registros nuevos, las coincidencias y los conflictos. Si el destino ya tiene trabajo activo o datos auxiliares diferentes, se conserva ese conjunto local y se omite el conjunto de trabajo de la copia.
3. Confirma la restauración y verifica los resultados. Ante el mismo identificador, se conserva la versión local. Una guía con otro identificador puede agregarse aunque comparta código de asignatura.

La comprobación SHA-256 detecta cambios respecto de la huella incluida en el archivo. No certifica su procedencia. **El JSON no está cifrado.** Guárdalo en un lugar privado. Nunca publiques respaldos, documentos confidenciales ni credenciales en el repositorio.

## Publicación y mantenimiento

En [el repositorio V2](https://github.com/jjortegaunphu/guia-docente-unphu-ia-v2), conserva los archivos en la raíz de la rama `main`. En **Settings → Pages → Build and deployment**, elige **Deploy from a branch**, selecciona `main` y `/ (root)`, y pulsa **Save**. Cuando termine el despliegue, abre el enlace que indique Pages.

Para una prueba local, ejecuta `python -m http.server 8000 --bind 127.0.0.1` desde la carpeta del proyecto y abre [la portada local](http://127.0.0.1:8000/). El servidor local utiliza otro origen y tendrá su propio historial. Evita abrir los HTML directamente desde el explorador de archivos.

| Archivos | Responsabilidad |
|---|---|
| [index.html](index.html) | Inicio, migración y recuperación del progreso |
| [elaborar.html](elaborar.html) | Configuración, programa y cronograma |
| [evaluacion.html](evaluacion.html) | Rubros y sincronización de actividades |
| [instrumentos.html](instrumentos.html) | Elaboración, regeneración y aceptación |
| [revision.html](revision.html) | Validación final, historial y generación de Word |
| [mis-guias.html](mis-guias.html) | Consulta, filtros, edición, eliminación y copias de seguridad |
| [catalogo-academico.js](catalogo-academico.js) | Clasificación y contadores |
| [database.js](database.js) | Esquema de IndexedDB, índices y transacciones |
| [storage.js](storage.js) | Operaciones compartidas de lectura y escritura |
| [migration.js](migration.js) | Copia inicial y verificación de registros |
| [backup.js](backup.js) | Exportación, comparación y restauración del JSON |
| [logo-unphu.png](logo-unphu.png) | Identidad visual de la aplicación |

La base `GuiaDocenteUNPHUV2` utiliza ocho almacenes. Son `unidadesAcademicas`, `programas`, `guiasFinalizadas`, `guiasEnProceso`, `evaluaciones`, `instrumentos`, `respaldos` y `configuracion`. Los instrumentos aceptados viajan dentro de la guía. Si se modifica el esquema, incrementa la versión de la base y define la actualización de registros existentes antes de publicar.

Las funciones de IA utilizan el Cloudflare Worker existente y pueden generar consumo. Los módulos también cargan bibliotecas externas para documentos. Se requiere conexión para esos servicios. Revisa el contenido que envías y evita incluir datos personales innecesarios.

## Verificación antes de utilizar la V2 con guías reales

- [ ] Comprobar la portada, el logo y la cantidad de guías después de la migración.
- [ ] Crear una guía de prueba, guardar, recargar y recuperar la semana en curso.
- [ ] Probar la lectura de un programa DOCX y un PDF, además de la generación con IA.
- [ ] Aplicar cambios en las semanas 4 y 5 y verificar que aparezcan en el Word final.
- [ ] Regenerar un instrumento y verificar que el anterior se conserve hasta la aceptación.
- [ ] Editar una guía desde el historial y comprobar que se mantiene un solo registro.
- [ ] Restaurar una copia en un perfil de prueba y repetir la importación para comprobar que no se dupliquen registros.

---

Desarrollo de la aplicación original · John Joseph Ortega Pérez · Universidad Nacional Pedro Henríquez Ureña (UNPHU).
