// Guía Docente UNPHU IA V2 · Etapa 3. Script clásico, sin dependencias externas.
// Orden: catalogo-academico.js, database.js, storage.js.
// Todas las operaciones de almacenamiento devuelven promesas. Esperar con await
// antes de navegar, actualizar la interfaz o anunciar un guardado correcto.
(() => {
  'use strict';
  const db = globalThis.GuiaDB;
  if (!db) throw new Error('Carga database.js antes de storage.js.');
  const historial = 'guiasFinalizadas';
  const trabajo = 'guiasEnProceso';
  const activa = 'respaldoGuiaDocente';
  const editables = new Set([historial, trabajo, 'evaluaciones', 'instrumentos',
    'respaldos', 'configuracion']);
  const ahora = () => new Date().toISOString();

  function validarId(id) {
    if (!(typeof id === 'string' && id.trim()) && !Number.isFinite(id))
      throw new TypeError('Se requiere una clave de texto o numérica válida.');
    return id;
  }
  function validarObjeto(valor) {
    if (!valor || typeof valor !== 'object' || Array.isArray(valor))
      throw new TypeError('Se esperaba un registro de datos.');
  }
  function preparar(almacen, original) {
    validarObjeto(original);
    const registro = structuredClone(original);
    validarId(almacen === 'configuracion' ? registro.clave : registro.id);
    if (almacen !== historial && almacen !== trabajo) return registro;
    validarObjeto(registro.datosGuia);
    const fecha = ahora();
    registro.fechaCreacion ??= registro.fechaFinalizacion || fecha;
    registro.fechaActualizacion = registro.fechaUltimaModificacion ||
      registro.fechaActualizacion || registro.fechaFinalizacion || fecha;
    registro.estado = almacen === historial ? 'finalizada' :
      (registro.estadoGuia || registro.datosGuia.estadoGuia || 'enProceso');
    return db.prepararGuia(registro);
  }

  // Un lote es atómico. 'agregar' exige una clave nueva, 'guardar' inserta
  // o sustituye. Para migrar sin sobrescribir se utiliza 'agregar'.
  async function aplicarLote(operaciones) {
    if (!Array.isArray(operaciones)) throw new TypeError('Se esperaba una lista.');
    if (!operaciones.length) return;
    const pasos = operaciones.map(({accion, almacen, registro, id}) => {
      if (!editables.has(almacen)) throw new Error('Almacén no editable: ' + almacen);
      if (accion === 'eliminar') return {almacen, metodo:'delete', dato:validarId(id)};
      if (accion !== 'agregar' && accion !== 'guardar') throw new Error('Acción inválida.');
      return {almacen, metodo:accion === 'agregar' ? 'add' : 'put',
        dato:preparar(almacen, registro)};
    });
    const nombres = [...new Set(pasos.map(p => p.almacen))];
    await db.transaccion(nombres, 'readwrite', tx => {
      for (const {almacen, metodo, dato} of pasos) tx.objectStore(almacen)[metodo](dato);
    });
  }

  const guardar = (almacen, registro) => aplicarLote([{accion:'guardar', almacen, registro}]);
  const eliminar = (almacen, id) => aplicarLote([{accion:'eliminar', almacen, id}]);
  const obtener = (almacen, id) => db.transaccion(almacen, 'readonly',
    tx => tx.objectStore(almacen).get(validarId(id)));
  function consultar(almacen, metodo, indice, valor) {
    return db.transaccion(almacen, 'readonly', tx => {
      const objeto = tx.objectStore(almacen);
      if (indice === undefined) return objeto[metodo]();
      if (valor == null) throw new Error('Falta el valor del índice.');
      return objeto.index(indice)[metodo](valor);
    });
  }
  const listar = (a, i, v) => consultar(a, 'getAll', i, v);
  const contar = (a, i, v) => consultar(a, 'count', i, v);
  async function listarFinalizadas(filtros = {}) {
    const campos = ['unidad','tipo','prefijo','programa','estado','codigo'];
    const activos = campos.filter(k => filtros[k] != null && filtros[k] !== '');
    const filas = await listar(historial, activos[0], filtros[activos[0]]);
    const normalizar = v => String(v ?? '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const texto = normalizar(filtros.texto);
    const fecha = g => Date.parse(g.fechaFinalizacion || g.fechaCreacion) || 0;
    return filas.filter(g => activos.every(k => g[k] === filtros[k]) &&
      normalizar([g.codigo,g.nombreAsignatura,g.unidad,g.programa].join(' ')).includes(texto))
      .sort((a,b) => fecha(b) - fecha(a));
  }
  async function resumen(filtros = {}, ocultarVacias = false) {
    return globalThis.CatalogoAcademico.resumir(await listarFinalizadas(filtros), {ocultarVacias});
  }

  // Un único espacio de trabajo compartido por las pantallas. Se conserva
  // idGuiaFinalizada por separado para identificar el original en una edición.
  function registroActivo(respaldo) {
    validarObjeto(respaldo);
    return preparar(trabajo, {...respaldo, id:activa, fechaActualizacion:ahora()});
  }
  const obtenerActivo = () => obtener(trabajo, activa);
  const guardarActivo = respaldo => guardar(trabajo, registroActivo(respaldo));
  const eliminarActivo = () => eliminar(trabajo, activa);

  // Finaliza historial y copia de trabajo en una sola transacción.
  // editarId solo para edición. Si el original desapareció, no se recrea.
  async function finalizar(respaldo, {editarId, revisionEsperada} = {}) {
    const copia = structuredClone(respaldo);
    validarObjeto(copia?.datosGuia);
    const editar = editarId != null;
    if (copia.origen === 'edicionGuiaFinalizada' &&
        (!editar || editarId !== copia.idGuiaFinalizada))
      throw new Error('El identificador de la edición no coincide con el original.');
    const id = editar ? validarId(editarId) : 'guia-' + globalThis.crypto.randomUUID();
    let resultado, fallo;
    try {
      await db.transaccion([historial, trabajo], 'readwrite', tx => {
        const archivo = tx.objectStore(historial);
        const escribir = anterior => {
          if (editar && !anterior) throw new Error('No se encontró la guía original.');
          if (editar && revisionEsperada != null && anterior.fechaActualizacion !== revisionEsperada)
            throw new Error('Otra edición modificó la guía. Vuelve a abrirla.');
          const fecha = ahora();
          const fechaFinalizacion = anterior?.fechaFinalizacion || fecha;
          const datosGuia = {...copia.datosGuia, estadoGuia:'finalizada', fechaFinalizacion};
          resultado = preparar(historial, {...anterior, id, datosGuia, fechaFinalizacion,
            fechaActualizacion:fecha, ...(editar ? {fechaUltimaModificacion:fecha} : {})});
          archivo[editar ? 'put' : 'add'](resultado);
          tx.objectStore(trabajo).put(registroActivo({...copia, datosGuia,
            estadoGuia:'finalizada', fechaFinalizacion, idGuiaFinalizada:id}));
        };
        if (!editar) return escribir();
        const peticion = archivo.get(id);
        peticion.onsuccess = () => {
          try { escribir(peticion.result); }
          catch (e) { fallo = e; tx.abort(); }
        };
      });
    } catch (error) { throw fallo || error; }
    return resultado;
  }

  // Claves auxiliares de evaluación, instrumentos y preferencias. Los valores
  // conservan su tipo original, sin codificar objetos como texto JSON.
  function destino(clave) {
    if (typeof clave !== 'string' || !clave.trim() ||
        [activa,'guiasDocentesFinalizadas'].includes(clave))
      throw new Error('Clave auxiliar no válida. Usa los métodos de guías para el historial y el respaldo activo.');
    if (clave.startsWith('adaptacionEvaluativaAprobada:')) return 'evaluaciones';
    if (clave === 'recuperacionSincronizacionEvaluativa') return 'respaldos';
    if (clave === 'borradorPruebaObjetivaGuiaDocente') return 'instrumentos';
    return 'configuracion';
  }
  function operacionAuxiliar(clave, valor, borrar = false) {
    const almacen = destino(clave);
    if (borrar) return {accion:'eliminar', almacen, id:clave};
    if (valor === undefined) throw new Error('Falta el valor auxiliar.');
    const registro = almacen === 'configuracion' ? {clave, valor} :
      {id:clave, valor, fecha:ahora(), tipo:clave.split(':')[0],
        idGuia:valor?.idGuia, estado:valor?.estado, semana:valor?.semana,
        idEvaluacion:valor?.idEvaluacion};
    return {accion:'guardar', almacen, registro};
  }
  async function leerAuxiliar(clave) {
    return (await obtener(destino(clave), clave))?.valor;
  }
  const guardarAuxiliar = (clave, valor) => aplicarLote([operacionAuxiliar(clave, valor)]);
  const eliminarAuxiliar = clave => aplicarLote([operacionAuxiliar(clave, undefined, true)]);
  async function clavesAdaptaciones() {
    const prefijo = 'adaptacionEvaluativaAprobada:';
    return db.transaccion('evaluaciones', 'readonly', tx =>
      tx.objectStore('evaluaciones').getAllKeys(IDBKeyRange.bound(prefijo, prefijo + '\uffff')));
  }
  globalThis.GuiaStorage = Object.freeze({
    obtener, listar, contar, guardar, eliminar, aplicarLote,
    obtenerActivo, guardarActivo, eliminarActivo, registroActivo,
    finalizar, listarFinalizadas, resumen,
    obtenerFinalizada:id => obtener(historial,id),
    eliminarFinalizada:id => eliminar(historial,id),
    operacionAuxiliar, leerAuxiliar, guardarAuxiliar, eliminarAuxiliar, clavesAdaptaciones
  });
})();
