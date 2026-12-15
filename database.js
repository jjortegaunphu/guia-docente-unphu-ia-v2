// Guía Docente UNPHU IA V2 · Etapa 2
// Cargar catalogo-academico.js antes de llamar a GuiaDB.abrir().
// El esquema se crea en el navegador. No lee ni modifica LocalStorage.
(() => {
  'use strict';
  const nombre = 'GuiaDocenteUNPHUV2';
  const version = 1;
  // Clave primaria e índices secundarios (no únicos).
  // Para guardar una guía, storage.js debe usar GuiaDB.prepararGuia(guia).
  const indicesGuia = ['codigo', 'prefijo', 'unidad', 'tipo', 'programa',
    'nombreAsignatura', 'fechaCreacion', 'fechaActualizacion', 'estado'];
  const esquema = {
    unidadesAcademicas: ['unidad', ['tipo']],
    programas: ['prefijo', ['unidad', 'tipo', 'programa']],
    guiasFinalizadas: ['id', indicesGuia],
    guiasEnProceso: ['id', indicesGuia],
    evaluaciones: ['id', ['idGuia', 'semana', 'estado']],
    instrumentos: ['id', ['idGuia', 'idEvaluacion', 'estado']],
    respaldos: ['id', ['idGuia', 'fecha', 'tipo']],
    configuracion: ['clave', []]
  };

  function obtenerCatalogo() {
    const api = globalThis.CatalogoAcademico;
    if (!api?.catalogo?.length || typeof api.clasificarGuia !== 'function') {
      throw new Error('Carga catalogo-academico.js antes de iniciar la base de datos.');
    }
    return api;
  }

  // Mantiene el objeto datosGuia y el identificador del registro original.
  function prepararGuia(guia) {
    if (!guia || guia.id == null || guia.id === '') {
      throw new Error('Cada guía necesita un identificador estable.');
    }
    const datos = guia.datosGuia ?? guia;
    const nombreAsignatura = datos.instrumentosEvaluacion?.fuente?.asignatura?.nombre ||
      datos.configuracion?.nombreAsignatura || guia.nombreAsignatura || '';
    return {...guia, ...obtenerCatalogo().clasificarGuia(guia), nombreAsignatura};
  }

  function crearEsquema(db, tx, catalogo) {
    for (const [nombreAlmacen, [clave, indices]] of Object.entries(esquema)) {
      const almacen = db.createObjectStore(nombreAlmacen, {keyPath: clave});
      for (const indice of indices) almacen.createIndex(indice, indice);
    }
    const unidades = new Map();
    for (const ficha of catalogo) {
      unidades.set(ficha.unidad, {unidad: ficha.unidad, tipo: ficha.tipo});
      tx.objectStore('programas').add(ficha);
    }
    for (const unidad of unidades.values()) tx.objectStore('unidadesAcademicas').add(unidad);
  }

  let conexion = null;
  let pendiente = null;

  async function abrir() {
    if (conexion) return conexion;
    if (pendiente) return pendiente;
    const {catalogo} = obtenerCatalogo();
    if (!globalThis.indexedDB) throw new Error('IndexedDB no está disponible en este navegador.');
    pendiente = new Promise((resolve, reject) => {
      const solicitud = globalThis.indexedDB.open(nombre, version);
      let cancelada = false;
      let causa;
      solicitud.onblocked = () => {
        cancelada = true;
        reject(new Error('Cierra las demás pestañas de Guía Docente V2 y vuelve a intentar.'));
      };
      solicitud.onupgradeneeded = evento => {
        const tx = solicitud.transaction;
        if (cancelada) return tx.abort();
        try {
          // Añadir futuras migraciones por versión sin borrar registros existentes.
          if (evento.oldVersion === 0) crearEsquema(solicitud.result, tx, catalogo);
        } catch (error) {
          causa = error;
          tx.abort();
        }
      };
      solicitud.onerror = () => reject(causa || solicitud.error);
      solicitud.onsuccess = () => {
        const db = solicitud.result;
        if (cancelada) return db.close();
        conexion = db;
        const liberar = () => {
          if (conexion === db) conexion = null;
        };
        db.onclose = liberar;
        db.onversionchange = () => { liberar(); db.close(); };
        resolve(db);
      };
    }).finally(() => { pendiente = null; });
    return pendiente;
  }

  // Usar este método en vez de cerrar directamente la conexión compartida.
  async function cerrar() {
    if (pendiente) await pendiente;
    conexion?.close();
    conexion = null;
  }

  // La función debe encolar operaciones de forma síncrona. Puede devolver
  // una petición IDBRequest. Se resuelve solo al confirmar la transacción.
  // Ejemplo: await GuiaDB.transaccion('programas','readonly',tx =>
  //   tx.objectStore('programas').get('IAG'));
  async function transaccion(almacenes, modo, operar) {
    const db = await abrir();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(almacenes, modo);
      let salida, causa;
      tx.oncomplete = () => resolve(salida instanceof IDBRequest ? salida.result : salida);
      tx.onabort = () => reject(causa || tx.error || new Error('Transacción cancelada.'));
      try {
        salida = operar(tx);
        if (typeof salida?.then === 'function') {
          Promise.resolve(salida).catch(() => {});
          throw new TypeError('No uses async en la función de transacción.');
        }
      } catch (error) {
        causa = error;
        try { tx.abort(); } catch { reject(error); }
      }
    });
  }

  globalThis.GuiaDB = Object.freeze({
    nombre, version, almacenes: Object.freeze(Object.keys(esquema)),
    abrir, cerrar, transaccion, prepararGuia
  });
})();
