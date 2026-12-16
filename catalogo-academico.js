// Guía Docente UNPHU IA V2. Cargar antes de los scripts que consultan el catálogo.
// Uso: CatalogoAcademico.clasificarCodigo('FIL-104')
//      CatalogoAcademico.resumir(guias, { ocultarVacias: true })
// No modifica las guías ni accede al almacenamiento.
(() => {
  'use strict';
  const escuelas = {
    'Medicina': {MED:'Medicina', TSO:'Técnico Superior Oftálmico'},
    'Farmacia': {FAR:'Farmacia'},
    'Odontología': {ODO:'Odontología'},
    'Veterinaria': {VET:'Veterinaria'},
    'Arquitectura': {ARQ:'Arquitectura'},
    'Diseño de Interiores': {DIS:'Diseño de Interiores'},
    'Música': {MUS:'Música'},
    'Negocios': {
      ADM:'Administración de Empresas', CON:'Contabilidad y Auditoría',
      MER:'Mercadotecnia', NEG:'Negocios Internacionales',
      ATH:'Hotelería y Turismo', GAE:'Gestión Aeronáutica',
      GFT:'Gestión Financiera y Tributaria',
      TGT:'Técnico Superior en Guianza Turística'
    },
    'Derecho': {DER:'Derecho'},
    'Educación': {EDU:'Educación'},
    'Ingeniería Agronómica': {AGR:'Ingeniería Agronómica'},
    'Ingeniería Civil': {ING:'Ingeniería Civil'},
    'Ingeniería Geomática': {IGE:'Ingeniería Geomática', IAG:'Agrimensura'},
    'Informática': {INF:'Informática', TDS:'Técnico Superior en Desarrollo de Software'},
    'Ingeniería Industrial': {INI:'Ingeniería Industrial'},
    'Psicología': {PSI:'Psicología'}
  };
  const departamentos = {
    'Sociología':['SOC'], 'Matemáticas':['MAT'], 'Física':['FIS'],
    'Economía':['ECO'], 'Recursos Naturales':['RNA'], 'Química':['QUI'],
    'Biología':['BIO'], 'Actividades Artísticas':['ART'],
    'Actividades Deportivas':['EDF'], 'Geografía e Historia':['HUM'],
    'Letras y Filosofía':['LET','FIL'], 'Lenguas Extranjeras':['LEX']
  };
  const porPrefijo = new Map();
  function registrar(tipo, nombre, prefijo, programa = null) {
    if (porPrefijo.has(prefijo)) throw new Error('Prefijo duplicado: ' + prefijo);
    porPrefijo.set(prefijo, Object.freeze({
      tipo, unidad: tipo + ' de ' + nombre, prefijo, programa
    }));
  }
  for (const [nombre, programas] of Object.entries(escuelas)) {
    for (const [prefijo, programa] of Object.entries(programas)) {
      registrar('Escuela', nombre, prefijo, programa);
    }
  }
  for (const [nombre, prefijos] of Object.entries(departamentos)) {
    for (const prefijo of prefijos) {
      const programa = prefijo === 'MAT' ? 'Matemática' : prefijo === 'FIL' ? 'Filosofía' : prefijo === 'LET' ? 'Letras' : nombre;
      registrar('Departamento', nombre, prefijo, programa);
    }
  }
  const catalogo = Object.freeze([...porPrefijo.values()]);
  const pendiente = 'Pendientes de clasificación';
  function clasificarCodigo(valor) {
    const codigo = typeof valor === 'string' ? valor.trim().toUpperCase() : '';
    // Evita interpretar palabras como MEDICINA como códigos de asignatura.
    const prefijo = codigo.match(/^([A-Z]{3})(?=$|[0-9\s‐‑–—-])/u)?.[1] || '';
    const ficha = porPrefijo.get(prefijo);
    return ficha ? {...ficha, codigo} :
      {tipo:'Pendiente', unidad:pendiente, programa:null, prefijo, codigo};
  }
  function clasificarGuia(guia) {
    const datos = guia?.datosGuia ?? guia;
    // Mismo orden de lectura que mis-guias.html.
    const codigo = [datos?.instrumentosEvaluacion?.fuente?.asignatura?.codigo,
      datos?.configuracion?.codigoAsignatura, datos?.codigoAsignatura, datos?.codigo]
      .find(v => typeof v === 'string' && v.trim());
    return clasificarCodigo(codigo);
  }
  // Cada entrada representa una guía. Aplicar los filtros de búsqueda antes de resumir.
  function resumir(guias = [], {ocultarVacias = false} = {}) {
    const grupos = new Map();
    const detalle = new Map();
    for (const {tipo, unidad, prefijo, programa} of catalogo) {
      if (!grupos.has(unidad)) grupos.set(unidad, {tipo, unidad, total:0, prefijos:[]});
      const fila = {prefijo, programa, total:0};
      grupos.get(unidad).prefijos.push(fila);
      detalle.set(prefijo, fila);
    }
    const pendientes = {tipo:'Pendiente', unidad:pendiente, total:0, prefijos:[]};
    for (const guia of guias) {
      const {unidad, prefijo} = clasificarGuia(guia);
      if (unidad === pendiente) { pendientes.total++; continue; }
      grupos.get(unidad).total++;
      detalle.get(prefijo).total++;
    }
    const unidades = [...grupos.values()].sort((a,b) =>
      b.tipo.localeCompare(a.tipo,'es') || a.unidad.localeCompare(b.unidad,'es'));
    if (pendientes.total) unidades.push(pendientes);
    return {total:guias.length, unidades:unidades.filter(u => !ocultarVacias || u.total > 0)};
  }
  globalThis.CatalogoAcademico = Object.freeze({catalogo, clasificarCodigo, clasificarGuia, resumir});
})();
