// Guía Docente UNPHU IA V2. Exportación y restauración local sin sobrescrituras.
// El catálogo lo genera database.js. La marca de migración es propia de cada navegador.
(() => {
  'use strict';
  const formato='UNPHU-GuiaDocente-V2', version=1;
  const historial='guiasFinalizadas', activo='guiasEnProceso', config='configuracion';
  const trabajo=[activo,'evaluaciones','instrumentos','respaldos'];
  const tablas=[historial,...trabajo,config];
  const clave=(tabla,fila)=>tabla===config ? fila.clave : fila.id;
  const objeto=x=>x!==null && typeof x==='object' && !Array.isArray(x);
  const igual=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const local=k=>typeof k==='string' && k.startsWith('migracion:');
  function exigir(ok,mensaje){ if(!ok) throw new Error(mensaje); }

  // Las tablas se leen en una sola transacción. En restauración se insertan
  // los registros dentro de esa misma transacción para evitar carreras.
  async function instantanea(modo, tarea) {
    let resultado, fallo;
    try {
      await GuiaDB.transaccion(tablas,modo,tx=>{
        const lecturas=tablas.map(t=>tx.objectStore(t).getAll());
        lecturas[lecturas.length-1].onsuccess=()=>{
          try {
            const datos=Object.fromEntries(tablas.map((t,i)=>[t,lecturas[i].result]));
            datos[config]=datos[config].filter(r=>!local(r.clave));
            resultado=tarea(datos,tx);
          } catch(e){fallo=e;tx.abort();}
        };
      });
    } catch(e){throw fallo || e;}
    return resultado;
  }
  async function huella(datos){
    exigir(globalThis.crypto?.subtle,'Abre la aplicación mediante HTTPS para verificar la copia.');
    const bytes=new TextEncoder().encode(JSON.stringify(datos));
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function validar(datos){
    exigir(objeto(datos) && Object.keys(datos).length===tablas.length,'Estructura de respaldo incorrecta.');
    for(const t of tablas){
      exigir(Array.isArray(datos[t]),'Faltan registros de '+t+'.');
      const vistas=new Set();
      for(const r of datos[t]){
        exigir(objeto(r),'Registro inválido en '+t+'.');
        const id=clave(t,r);
        exigir((typeof id==='string' && id.trim()) || Number.isFinite(id),'Identificador inválido en '+t+'.');
        exigir(!vistas.has(id),'Identificador repetido en '+t+'.');
        vistas.add(id);
        if(t===config) exigir(!local(id),'La copia contiene marcas internas de migración.');
        if(t===historial || t===activo) {
          exigir(objeto(r.datosGuia) && Object.keys(r.datosGuia).length,'La copia contiene una guía sin datos.');
          if(t===activo && r.origen==='edicionGuiaFinalizada')
            exigir(datos[historial].some(g=>g.id===r.idGuiaFinalizada),'Falta la guía original de una edición.');
        }
      }
    }
  }
  async function exportar(){
    const datos=await instantanea('readonly',d=>d);
    validar(datos);
    const contenido={formato,version,creado:new Date().toISOString(),datos};
    const sha256=await huella(contenido);
    return JSON.stringify({contenido,sha256});
  }
  async function interpretar(texto){
    let archivo;
    try {
      archivo=JSON.parse(texto,(k,v)=>{
        if(k==='__proto__'||k==='constructor'||k==='prototype') throw new Error();
        return v;
      });
    } catch {throw new Error('El archivo no contiene un respaldo JSON válido.');}
    const c=archivo?.contenido;
    exigir(c?.formato===formato && c.version===version,'El archivo no es una copia compatible de Guía Docente V2.');
    exigir(await huella(c)===archivo.sha256,'La copia se modificó o está incompleta. No se importaron datos.');
    exigir(Number.isFinite(Date.parse(c.creado)),'Fecha de copia inválida.');
    validar(c.datos);
    return c;
  }
  function planificar(fuente,destino){
    const insertar=[], conflictos=[], idsEnConflicto=new Set();
    let iguales=0, extras=0;
    const existentes=new Map(destino[historial].map(g=>[g.id,g]));
    for(const g of fuente[historial]){
      const previa=existentes.get(g.id);
      if(!previa) insertar.push([historial,GuiaDB.prepararGuia(g)]);
      else if(igual(previa.datosGuia,g.datosGuia) && previa.fechaFinalizacion===g.fechaFinalizacion) iguales++;
      else {
        idsEnConflicto.add(g.id);
        conflictos.push(String(g.codigo || g.nombreAsignatura || g.id));
      }
    }
    const nuevas=insertar.length;
    const opcionales=fuente[config].filter(r=>r.clave!=='volverCronogramaCompleto');
    const claves=new Set(destino[config].map(r=>r.clave));
    for(const r of opcionales) if(!claves.has(r.clave)){insertar.push([config,r]); extras++;}
    // El trabajo y sus auxiliares forman un conjunto. Los datos locales prevalecen.
    const grupo=d=>[...trabajo.flatMap(t=>d[t].map(r=>[t,r])),
      ...d[config].filter(r=>r.clave==='volverCronogramaCompleto').map(r=>[config,r])];
    const origen=grupo(fuente), actual=grupo(destino);
    let estado='La copia no contiene trabajo en curso.';
    if(origen.length){
      const incompatible=fuente[activo].some(r=>idsEnConflicto.has(r.idGuiaFinalizada));
      if(igual(origen,actual)) estado='El trabajo en curso ya está en este navegador.';
      else if(actual.length || incompatible) estado='Se conserva el trabajo local. Se omiten el respaldo de trabajo y sus auxiliares de la copia.';
      else {
        for(const fila of origen) insertar.push(fila);
        estado='Se recuperarán el respaldo de trabajo y sus datos auxiliares.';
      }
    }
    return {insertar,resumen:{nuevas,iguales,conflictos,estado,extras,registros:insertar.length}};
  }
  async function preparar(texto){
    const copia=await interpretar(texto);
    const previa=await instantanea('readonly',d=>planificar(copia.datos,d));
    const control=await huella(previa);
    return {creado:copia.creado,resumen:structuredClone(previa.resumen),async confirmar(){
      exigir(control===await huella(previa),'Previsualización inválida.');
      return instantanea('readwrite',(d,tx)=>{
        const nuevo=planificar(copia.datos,d);
        exigir(igual(nuevo,previa),'Los datos cambiaron. Vuelve a seleccionar la copia para revisar los cambios.');
        for(const [tabla,registro] of nuevo.insertar) tx.objectStore(tabla).add(registro);
        return nuevo.resumen;
      });
    }};
  }
  globalThis.GuiaBackup=Object.freeze({exportar,preparar});
})();
