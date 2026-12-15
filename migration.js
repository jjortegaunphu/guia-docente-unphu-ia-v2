// Guía Docente UNPHU IA V2 · Etapa 4
// Cargar después de catalogo-academico.js, database.js y storage.js.
// await GuiaMigracion.revisar()   -> diagnóstico sin escrituras en IndexedDB.
// await GuiaMigracion.migrar()    -> copia inicial verificada, una sola vez.
// No se ejecuta al cargar este script. El origen siempre es de solo lectura.
// Abrir V2 en el mismo origen y perfil que V1. Cerrar las pestañas V1 al copiar.
(() => {
  'use strict';
  const marca = 'migracion:localStorage:v1:inicial';
  const historial = 'guiasDocentesFinalizadas';
  const activa = 'respaldoGuiaDocente';
  const prefijo = 'adaptacionEvaluativaAprobada:';
  const auxiliares = ['borradorPruebaObjetivaGuiaDocente',
    'recuperacionSincronizacionEvaluativa', 'volverCronogramaCompleto'];
  const objeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const serializar = v => JSON.stringify(v);

  function capturar() {
    const ls = globalThis.localStorage;
    const claves = [historial, activa, ...auxiliares,
      ...Object.keys(ls).filter(k => k.startsWith(prefijo)).sort()];
    return new Map(claves.map(k => [k, ls.getItem(k)]));
  }
  function comprobarOrigen(inicial) {
    const actual = capturar();
    if (actual.size !== inicial.size || [...inicial].some(([k,v]) => actual.get(k) !== v))
      throw new Error('La versión original cambió durante la copia. Cierra V1 y vuelve a intentarlo.');
  }
  function interpretar(texto, clave) {
    try { return JSON.parse(texto); }
    catch { throw new Error('El contenido de ' + clave + ' no es JSON válido. Revisa el original.'); }
  }

  function preparar() {
    const db = globalThis.GuiaDB, storage = globalThis.GuiaStorage;
    if (!db || !storage || !globalThis.CatalogoAcademico)
      throw new Error('Falta cargar el catálogo, database.js o storage.js.');
    const origen = capturar();
    const lista = interpretar(origen.get(historial) ?? '[]', historial);
    if (!Array.isArray(lista)) throw new Error('El historial de V1 debe ser una lista.');
    const filas = [], ids = new Set();
    const informe = {finalizadas:lista.length, pendientesClasificacion:0,
      idsGenerados:0, respaldoActivo:false, auxiliares:0, avisos:[]};
    const agregar = (almacen, registro) => filas.push({almacen, registro,
      clave:almacen === 'configuracion' ? registro.clave : registro.id});
    for (const [indice, guia] of lista.entries()) {
      if (!objeto(guia?.datosGuia)) throw new Error('Faltan datosGuia en la guía ' + (indice+1));
      let id = guia.id;
      if (id == null || id === '') {
        id = 'v1-sin-id-' + indice;
        informe.idsGenerados++;
      }
      if (!(typeof id === 'string' && id.trim()) && !Number.isFinite(id))
        throw new Error('Identificador inválido en la guía ' + (indice+1));
      if (ids.has(id)) throw new Error('Identificador repetido en V1: ' + id);
      ids.add(id);
      const fecha = guia.fechaFinalizacion || guia.datosGuia.fechaFinalizacion || null;
      const registro = db.prepararGuia({...guia, id, estado:'finalizada',
        fechaFinalizacion:fecha, fechaCreacion:guia.fechaCreacion || fecha,
        fechaActualizacion:guia.fechaUltimaModificacion || guia.fechaActualizacion || fecha});
      if (registro.tipo === 'Pendiente') informe.pendientesClasificacion++;
      agregar('guiasFinalizadas', registro);
    }
    if (origen.get(activa) !== null) {
      const respaldo = interpretar(origen.get(activa), activa);
      if (!objeto(respaldo?.datosGuia)) throw new Error('Respaldo de V1 sin datosGuia.');
      agregar('guiasEnProceso', storage.registroActivo(respaldo));
      informe.respaldoActivo = true;
    }
    for (const [clave, texto] of origen) {
      if (texto === null || clave === activa || clave === historial) continue;
      if (!informe.respaldoActivo) {
        informe.avisos.push('Se conserva solo en V1 por faltar el respaldo activo: ' + clave);
        continue;
      }
      const valor = clave === 'volverCronogramaCompleto' ? texto : interpretar(texto, clave);
      if (clave !== 'volverCronogramaCompleto' && !objeto(valor))
        throw new Error('Registro auxiliar inválido: ' + clave);
      const op = storage.operacionAuxiliar(clave, valor);
      agregar(op.almacen, op.registro);
      informe.auxiliares++;
    }
    return {origen, filas, informe};
  }

  async function revisar() { return preparar().informe; }
  async function estado() {
    return (await globalThis.GuiaStorage.obtener('configuracion', marca))?.valor ?? null;
  }

  async function migrar() {
    const previo = await estado();
    if (previo) return {estado:'yaMigrada', informe:previo};
    const {origen, filas, informe} = preparar();
    if (!filas.length) return {estado:'sinDatos', informe};
    const db = globalThis.GuiaDB;
    const almacenes = [...new Set(['configuracion', ...filas.map(f => f.almacen)])];
    let fallo, resultado;
    try {
      await db.transaccion(almacenes, 'readwrite', tx => {
        const config = tx.objectStore('configuracion');
        // Todos los eventos quedan dentro de la misma transacción, incluso
        // la segunda lectura de la marca para aperturas concurrentes.
        function alLeer(peticion, continuar) {
          peticion.onsuccess = () => {
            if (fallo) return;
            try { continuar(peticion.result); }
            catch (error) { fallo = error; tx.abort(); }
          };
        }
        alLeer(config.get(marca), anterior => {
          if (anterior) {
            resultado = {estado:'yaMigrada', informe:anterior.valor};
            return;
          }
          comprobarOrigen(origen);
          let pendientes = filas.length;
          for (const {almacen, registro, clave} of filas) {
            const destino = tx.objectStore(almacen);
            // add rechaza colisiones sin reemplazar el registro de V2.
            destino.add(registro);
            alLeer(destino.get(clave), copia => {
              if (serializar(copia) !== serializar(registro))
                throw new Error('No se pudo verificar la copia en ' + almacen);
              if (--pendientes === 0) {
                comprobarOrigen(origen);
                informe.fecha = new Date().toISOString();
                informe.verificados = filas.length;
                config.add({clave:marca, valor:informe});
                resultado = {estado:'migrada', informe};
              }
            });
          }
        });
      });
    } catch (e) {
      if (fallo) throw fallo;
      if (e.name === 'ConstraintError')
        throw new Error('Un registro ya existe en V2. Se canceló toda la copia para evitar sobrescribirlo.', {cause:e});
      if (e.name === 'QuotaExceededError')
        throw new Error('Espacio insuficiente. La migración no se completó.', {cause:e});
      throw e;
    }
    return resultado;
  }
  globalThis.GuiaMigracion = Object.freeze({revisar, estado, migrar});
})();
