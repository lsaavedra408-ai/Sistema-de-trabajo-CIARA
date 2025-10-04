/**
 * Sistema de Trabajo Fundación CIARA Trujillo
 * Arquitectura 2 archivos: Code.gs (backend) + index.html (frontend)
 * Contenedor del Spreadsheet recomendado.
 */

/** CONFIGURACIÓN */
const SYSTEM_NAME = 'Sistema de Trabajo Fundación CIARA Trujillo';
// Si el proyecto NO está vinculado al Spreadsheet (no es container-bound),
// configura el ID aquí o usando apiSetSpreadsheetId(id).
const SPREADSHEET_ID = '1Ko9YjB4CSoadkCsO8MGZ83PPLNNSuBDdAyL0MZ3P2-U';
const SHEET_ORDER = [
  'Usuarios',
  'Planificación',
  'Ámbito Geográfico',
  'Acompañamiento Formativo',
  'Acompañamiento Productivo',
  'Fundo Zamorano',
  'Actividades Complementarias',
];

// Encabezados para "Acompañamiento Formativo"
const FORMATIVO_HEADERS = [
  'ID Reporte',
  'Técnico',
  'Fecha',
  'Formación - Plan Konuco (Vegetal)',
  'Formación - Plan Konuco (Animal)',
  'Formación - Plan Café',
  'Formación - Plan Cacao',
  'Formación - Otros',
  'Actividad - Demostración de Método',
  'Actividad - Demostración de Resultados',
  'Actividad - Conversatorio',
  'Actividad - Taller',
  'Actividad - Visita Técnica',
  'Cantidad de UPF Registradas',
  'Niñas y niños (0-12) - F',
  'Niñas y niños (0-12) - M',
  'Adolescentes y jóvenes (13-30) - F',
  'Adolescentes y jóvenes (13-30) - M',
  'Adultos (30-59) - F',
  'Adultos (30-59) - M',
  'Adultos mayores (60+) - F',
  'Adultos mayores (60+) - M',
  'Total Personas Atendidas (automático)',
  'Comuna o Circuito',
  'Listado de Participantes',
];

const USUARIOS_HEADERS = [
  'Usuario (Cédula)',
  'Contraseña',
  'Nombre Completo',
  'Rol',
  'Activo',
];

const PLANIFICACION_HEADERS = [
  'Fecha',
  'Actividad',
  'Demostración de método',
  'Resultados',
  'Conversatorio',
  'Taller',
  'Reunión',
  'Visita técnica',
  'Municipio',
  'Parroquia',
  'Comuna',
  'Consejo Comunal',
  'Participantes estimados',
  'Observaciones',
  'Técnico',
  'Timestamp',
];

// Encabezados: Actividades Complementarias (según hoja actual del usuario)
const COMPLEMENTARIAS_HEADERS = [
  'ID Reporte',
  'Técnico',
  'Fecha',
  'Municipio',
  'Parroquia',
  'Tipo de Actividad',
  'Descripción',
  'N° de Participantes',
  'Institución/Entidad',
  'Observaciones',
];

// Getter flexible para la hoja de Actividades Complementarias (usado por dashboard admin)
function getComplSheetFlexible() {
  return getSheetByNameFlexible('Actividades Complementarias')
      || getSheetByNameFlexible('Complementarias')
      || getSheetByNameFlexible('Actividades Complementaria');
}

/** =====================
 *  HTTP Router (para clientes PWA via fetch)
 *  - doGet: ping simple
 *  - doPost: enrutador por acción { action, args }
 * ===================== */
function doGet(e){
  return ContentService.createTextOutput(JSON.stringify({ ok:true, name: SYSTEM_NAME }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e){
  try {
    var body = e && e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    var action = body.action || '';
    var args = body.args || [];
    var result;
    switch(action){
      case 'apiLogin':            result = apiLogin.apply(null, args); break;
      case 'apiGetCurrentUser':   result = apiGetCurrentUser.apply(null, args); break;
      case 'apiLogout':           result = apiLogout.apply(null, args); break;
      case 'apiChatPing':         result = apiChatPing.apply(null, args); break;
      case 'apiChatPresence':     result = apiChatPresence.apply(null, args); break;
      case 'apiChatSend':         result = apiChatSend.apply(null, args); break;
      case 'apiChatList':         result = apiChatList.apply(null, args); break;
      // Extensibles: caracterización, etc.
      case 'apiEnsureCarTechStructure': result = apiEnsureCarTechStructure.apply(null, args); break;
      case 'apiSaveCarTech':      result = apiSaveCarTech.apply(null, args); break;
      case 'apiListCarTech':      result = apiListCarTech.apply(null, args); break;
      default:
        result = { ok:false, error: 'Unknown action: ' + action };
    }
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch(err){
    return ContentService.createTextOutput(JSON.stringify({ ok:false, error: String(err && err.message ? err.message : err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Encabezados: Acompañamiento Productivo (esquema completo solicitado)
const PRODUCTIVO_HEADERS = [
  'ID Reporte',
  'Técnico',
  'Fecha',
  'Municipio',
  'Parroquia',
  'Rubro Vegetal (Hortalizas)',
  'Superficie Sembrada (m²) - Hortalizas',
  'Producción (kg) - Hortalizas',
  'Rubro Vegetal (Cereales)',
  'Superficie Sembrada (m²) - Cereales',
  'Producción (kg) - Cereales',
  'Rubro Vegetal (Leguminosas)',
  'Superficie Sembrada (m²) - Leguminosas',
  'Producción (kg) - Leguminosas',
  'Rubro Vegetal (Frutales)',
  'Superficie Sembrada (m²) - Frutales',
  'Producción (kg) - Frutales',
  'Rubro Vegetal (Plantas Medicinales)',
  'Superficie Sembrada (m²) - Plantas Medicinales',
  'Producción (kg) - Plantas Medicinales',
  'Plan Café - Superficie (ha)',
  'Plan Café - Producción (kg)',
  'Plan Cacao - Superficie (ha)',
  'Plan Cacao - Producción (kg)',
  'Otros (Producción Vegetal) - Nombre',
  'Otros (Producción Vegetal) - Superficie (ha)',
  'Otros (Producción Vegetal) - Producción (kg)',
  'Modalidad de Siembra - Huertos Organopónicos',
  'Modalidad de Siembra - Huertos Intensivos',
  'Modalidad de Siembra - Patios Productivos',
  'Modalidad de Siembra - Casas de Cultivo',
  'Modalidad de Siembra - Konuco',
  'Modalidad de Siembra - Otros',
  'Nombre de Modalidad Adicional',
  'Especie Animal - Gallinas Ponedoras',
  'N° Animales - Gallinas Ponedoras',
  'Producción (und) - Gallinas Ponedoras',
  'Especie Animal - Pollo de Engorde',
  'N° Animales - Pollo de Engorde',
  'Producción (und) - Pollo de Engorde',
  'Especie Animal - Cunicola',
  'N° Animales - Cunicola',
  'Producción (und) - Cunicola',
  'Especie Animal - Porcino',
  'N° Animales - Porcino',
  'Producción (und) - Porcino',
  'Especie Animal - Ovino',
  'N° Animales - Ovino',
  'Producción (und) - Ovino',
  'Especie Animal - Caprino',
  'N° Animales - Caprino',
  'Producción (und) - Caprino',
  'Especie Animal - Piscícola',
  'N° Animales - Piscícola',
  'Producción (und) - Piscícola',
  'Especie Animal - Otros',
  'N° Animales - Otros',
  'Producción (und) - Otros',
  'Nombre de Especie Adicional',
  'Bioinsumo - Humus de Lombriz (Sólido)',
  'Cantidad - Humus de Lombriz (Sólido)',
  'Bioinsumo - Humus de Lombriz (Lixiviado)',
  'Cantidad - Humus de Lombriz (Lixiviado)',
  'Bioinsumo - Compost',
  'Cantidad - Compost',
  'Bioinsumo Adicional - Nombre',
  'Bioinsumo Adicional - Cantidad',
  'Cantidad de UPF Registradas',
  'Niñas y niños (0-12) - F',
  'Niñas y niños (0-12) - M',
  'Adolescentes y jóvenes (13-30) - F',
  'Adolescentes y jóvenes (13-30) - M',
  'Adultos (30-59) - F',
  'Adultos (30-59) - M',
  'Adultos mayores (60+) - F',
  'Adultos mayores (60+) - M',
  'Total Personas Atendidas (automático)'
];

// Encabezados: Fundo Zamorano (según hoja del usuario)
const FZ_HEADERS = [
  'ID Reporte',
  'Técnico',
  'Fecha',
  'Estado',
  'Municipio',
  'Parroquia',
  'Nombre de la Comuna o Circuito',
  'Código SITUR de la Comuna O Circuito',
  'Nombre del Consejo Comunal',
  'Código SITUR Consejo Comunal',
  'Nombre del Fundo Zamorano',
  'Nombre de los Voceros del Fundo',
  'Superficie Disponible (ha)',
  'Nombre de la Cooperativa',
  'Cooperativa - Actualizada (SI/NO)',
  'Cooperativa - Por Actualizar (SI/NO)',
  'Hombres',
  'Mujeres',
  'Total Personas (automático)',
  'Nombre del Rubro Vegetal',
  'Ciclo - Corto',
  'Ciclo - Anual',
  'Ciclo - Largo',
  'Superficie a Sembrar (ha)',
  'Producción Estimada (kg)',
  'Cosecha Total (kg)',
  'Especies - Aves',
  'Producción Total (kg) - Aves',
  'Producción Total (unidades) - Aves',
  'Especies - Especies Menores',
  'Producción Total (kg) - Especies Menores',
  'Producción Total (unidades) - Especies Menores',
  'Especies - Ganadería Bovina',
  'Producción Total (kg) - Ganadería Bovina',
  'Producción Total (unidades) - Ganadería Bovina',
  'Especies - Ganadería Bufalina',
  'Producción Total (kg) - Ganadería Bufalina',
  'Producción Total (unidades) - Ganadería Bufalina',
  'Especies - Otros',
  'Nombre de la Especie Adicional',
  'Producción Total (kg) - Otros',
  'Producción Total (unidades) - Otros',
  'Observaciones',
  'Nombre de la capacitacion',
  'demostracion de metodo',
  'taller',
  'conversatorio',
  'debate',
  'charla',
  'Cantidad de participantes',
  'Tipo de Acompañamiento 1',
  'Duración (horas) - Acompañamiento 1',
  'N° de Participantes - Acompañamiento 1',
  'Tipo de Acompañamiento 2',
  'Duración (horas) - Acompañamiento 2',
  'N° de Participantes - Acompañamiento 2',
  'Tipo de Acompañamiento 3',
  'Duración (horas) - Acompañamiento 3',
  'N° de Participantes - Acompañamiento 3',
];

/** UTILIDADES */
function getSS() {
  let ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;
  // Intentar por Script Properties o constante
  const props = PropertiesService.getScriptProperties();
  const idFromProps = props && props.getProperty('SPREADSHEET_ID');
  const id = idFromProps || SPREADSHEET_ID;
  if (!id) {
    throw new Error('No hay Spreadsheet activo. Vincula el sistema: define SPREADSHEET_ID o usa apiSetSpreadsheetId(id).');
  }
  try {
    ss = SpreadsheetApp.openById(id);
  } catch (e) {
    throw new Error('No se pudo abrir el Spreadsheet por ID. Verifica el ID configurado en SPREADSHEET_ID o apiSetSpreadsheetId().');
  }
  return ss;
}
// ------- Perfil de usuario -------
function ensureUserHeader(sh, headerName) {
  const lastCol = sh.getLastColumn();
  const headers = lastCol > 0 ? sh.getRange(1,1,1,lastCol).getValues()[0] : [];
  let idx = findHeaderIndex(headers, headerName);
  if (idx === -1) {
    // Agregar nueva columna al final con ese encabezado
    sh.insertColumnAfter(lastCol || 1);
    const newIdx = (lastCol || 1) + 1; // 1-based
    sh.getRange(1, newIdx).setValue(headerName);
    sh.setFrozenRows(1);
    return newIdx - 1; // 0-based para uso interno
  }
  return idx;
}

function apiGetProfile(sessionId) {
  const user = requireUser(sessionId);
  const sh = getSheetByNameFlexible('Usuarios');
  if (!sh) throw new Error('Hoja "Usuarios" no encontrada. Ejecuta initSetup().');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) throw new Error('No hay usuarios.');
  const headers = values[0];
  const rows = values.slice(1);
  const idxUsuario = findHeaderIndexAny(headers, ['Usuario (Cédula)','Usuario','Cédula','Cedula']);
  if (idxUsuario === -1) throw new Error('Encabezado de usuario no encontrado.');
  const rowIdx = rows.findIndex(r => String(r[idxUsuario]).trim() === String(user.usuario).trim());
  if (rowIdx === -1) throw new Error('Usuario no encontrado en la hoja.');
  const r = rows[rowIdx];
  const get = (name) => {
    const i = findHeaderIndex(headers, name);
    return i === -1 ? '' : (r[i] == null ? '' : r[i]);
  };
  const profile = {
    usuario: user.usuario,
    nombre: get('Nombre') || '',
    apellido: get('Apellido') || '',
    telefono: get('Teléfono') || get('Telefono') || '',
    municipioAtiende: get('Municipio que atiende') || '',
    nombreCompleto: get('Nombre Completo') || user.nombre || '',
    rol: get('Rol') || user.rol || '',
    activo: get('Activo') || '',
    fotoUrl: get('foto url') || get('Foto URL') || '',
  };
  return { ok: true, profile };
}

function apiUpdateProfile(sessionId, profile) {
  const user = requireUser(sessionId);
  const sh = getSheetByNameFlexible('Usuarios');
  if (!sh) throw new Error('Hoja "Usuarios" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) throw new Error('No hay usuarios.');
  const headers = values[0];
  const rows = values.slice(1);
  const idxUsuario = findHeaderIndexAny(headers, ['Usuario (Cédula)','Usuario','Cédula','Cedula']);
  if (idxUsuario === -1) throw new Error('Encabezado de usuario no encontrado.');
  const rowIdx = rows.findIndex(r => String(r[idxUsuario]).trim() === String(user.usuario).trim());
  if (rowIdx === -1) throw new Error('Usuario no encontrado en la hoja.');

  // Asegurar columnas
  const idxNombre = ensureUserHeader(sh, 'Nombre');
  const idxApellido = ensureUserHeader(sh, 'Apellido');
  const idxTelefono = ensureUserHeader(sh, 'Teléfono');
  const idxMunicipio = ensureUserHeader(sh, 'Municipio que atiende');
  const idxNombreCompleto = ensureUserHeader(sh, 'Nombre Completo');
  const idxFoto = ensureUserHeader(sh, 'foto url');

  const lastCol = sh.getLastColumn();
  const targetRow = rowIdx + 2; // 1 header + base1
  // Leer fila actual para no sobreescribir otras columnas
  const current = sh.getRange(targetRow, 1, 1, lastCol).getValues()[0];
  current[idxNombre] = profile.nombre || '';
  current[idxApellido] = profile.apellido || '';
  current[idxTelefono] = profile.telefono || '';
  current[idxMunicipio] = profile.municipioAtiende || '';
  current[idxFoto] = profile.fotoUrl || '';
  const full = ((profile.nombre || '').toString().trim() + ' ' + (profile.apellido || '').toString().trim()).trim();
  current[idxNombreCompleto] = full || current[idxNombreCompleto] || '';
  sh.getRange(targetRow, 1, 1, lastCol).setValues([current]);

  // Actualizar cache de sesión con nombre (para mostrar en UI)
  const updatedUser = { usuario: user.usuario, nombre: current[idxNombreCompleto] || user.nombre || '', rol: user.rol };
  cacheSet('sess_' + sessionId, JSON.stringify(updatedUser), 21600);
  return { ok: true, user: updatedUser };
}

/** FUNDO ZAMORANO */
function getFZSheetFlexible() {
  return getSheetByNameFlexible('Fundo Zamorano');
}

function buildFZRowFromRecord(user, record, headers) {
  // Total personas
  const hombres = Number(record.hombres || 0);
  const mujeres = Number(record.mujeres || 0);
  const totalPersonas = hombres + mujeres;
  const idRep = record.idReporte || ('FZ-' + new Date().getTime());
  // Normalizar SI/NO
  function siNo(v) {
    const s = String(v || '').trim().toLowerCase();
    if (s === 'si' || s === 'sí' || s === 'yes' || s === 'true' || s === 'x' || s === '1') return 'SI';
    if (s === 'no' || s === 'false' || s === '0') return 'NO';
    return String(v || '');
  }
  const desired = {
    'ID Reporte': idRep,
    'Técnico': user.nombre || user.usuario,
    'Fecha': record.fecha || '',
    'Estado': record.estado || '',
    'Municipio': record.municipio || '',
    'Parroquia': record.parroquia || '',
    'Nombre de la Comuna o Circuito': record.comunaCircuito || '',
    'Código SITUR de la Comuna O Circuito': record.siturComunaCircuito || '',
    'Nombre del Consejo Comunal': record.consejoComunal || '',
    'Código SITUR Consejo Comunal': record.siturConsejo || '',
    'Nombre del Fundo Zamorano': record.fundoNombre || '',
    'Nombre de los Voceros del Fundo': record.fundoVoceros || '',
    'Superficie Disponible (ha)': Number(record.superficieDisp || 0),
    'Nombre de la Cooperativa': record.coopNombre || '',
    'Cooperativa - Actualizada (SI/NO)': siNo(record.coopActualizada),
    'Cooperativa - Por Actualizar (SI/NO)': siNo(record.coopPorActualizar),
    'Hombres': hombres,
    'Mujeres': mujeres,
    'Total Personas (automático)': totalPersonas,
    'Nombre del Rubro Vegetal': record.vegNombre || '',
    'Ciclo - Corto': siNo(record.cicloCorto),
    'Ciclo - Anual': siNo(record.cicloAnual),
    'Ciclo - Largo': siNo(record.cicloLargo),
    'Superficie a Sembrar (ha)': Number(record.vegSupSiembra || 0),
    'Producción Estimada (kg)': Number(record.vegProdEst || 0),
    'Cosecha Total (kg)': Number(record.vegCosechaTotal || 0),
    'Especies - Aves': record.avicolaEspecie || '',
    'Producción Total (kg) - Aves': Number(record.avicolaKg || 0),
    'Producción Total (unidades) - Aves': Number(record.avicolaUnd || 0),
    'Especies - Especies Menores': record.menoresEspecie || '',
    'Producción Total (kg) - Especies Menores': Number(record.menoresKg || 0),
    'Producción Total (unidades) - Especies Menores': Number(record.menoresUnd || 0),
    'Especies - Ganadería Bovina': record.bovinaEspecie || '',
    'Producción Total (kg) - Ganadería Bovina': Number(record.bovinaKg || 0),
    'Producción Total (unidades) - Ganadería Bovina': Number(record.bovinaUnd || 0),
    'Especies - Ganadería Bufalina': record.bufalinaEspecie || '',
    'Producción Total (kg) - Ganadería Bufalina': Number(record.bufalinaKg || 0),
    'Producción Total (unidades) - Ganadería Bufalina': Number(record.bufalinaUnd || 0),
    'Especies - Otros': record.otrosEspecieFlag ? 'X' : '',
    'Nombre de la Especie Adicional': record.otrosEspecieNombre || '',
    'Producción Total (kg) - Otros': Number(record.otrosKg || 0),
    'Producción Total (unidades) - Otros': Number(record.otrosUnd || 0),
    'Observaciones': record.observaciones || '',
    'Nombre de la capacitacion': record.formNombre || '',
    'demostracion de metodo': record.formDemo ? 'X' : '',
    'taller': record.formTaller ? 'X' : '',
    'conversatorio': record.formConversatorio ? 'X' : '',
    'debate': record.formDebate ? 'X' : '',
    'charla': record.formCharla ? 'X' : '',
    'Cantidad de participantes': Number(record.formCant || 0),
    'Tipo de Acompañamiento 1': record.ac1Tipo || '',
    'Duración (horas) - Acompañamiento 1': Number(record.ac1Horas || 0),
    'N° de Participantes - Acompañamiento 1': Number(record.ac1Part || 0),
    'Tipo de Acompañamiento 2': record.ac2Tipo || '',
    'Duración (horas) - Acompañamiento 2': Number(record.ac2Horas || 0),
    'N° de Participantes - Acompañamiento 2': Number(record.ac2Part || 0),
    'Tipo de Acompañamiento 3': record.ac3Tipo || '',
    'Duración (horas) - Acompañamiento 3': Number(record.ac3Horas || 0),
    'N° de Participantes - Acompañamiento 3': Number(record.ac3Part || 0),
  };
  const normalizedMap = {};
  Object.keys(desired).forEach(k => normalizedMap[normalizeHeaderName(k)] = desired[k]);
  return headers.map(h => {
    const key = normalizeHeaderName(h);
    return key in normalizedMap ? normalizedMap[key] : '';
  });
}

function apiSaveFZ(sessionId, record) {
  const user = requireUser(sessionId);
  const sh = getFZSheetFlexible();
  if (!sh) throw new Error('Hoja "Fundo Zamorano" no encontrada. Ejecuta initSetup().');
  const headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  const row = buildFZRowFromRecord(user, record, headers);
  sh.appendRow(row);
  return { ok: true };
}

/** ACOMPAÑAMIENTO PRODUCTIVO (Normalizado por items) */
const AP_REPORTE_HEADERS = [
  'ID Reporte','Técnico','Fecha','Municipio','Parroquia',
  'Cantidad de UPF Registradas',
  'Niñas y niños (0-12) - F','Niñas y niños (0-12) - M',
  'Adolescentes y jóvenes (13-30) - F','Adolescentes y jóvenes (13-30) - M',
  'Adultos (30-59) - F','Adultos (30-59) - M',
  'Adultos mayores (60+) - F','Adultos mayores (60+) - M',
  'Total Personas Atendidas (automático)'
];
const AP_VEG_HEADERS = [
  'ID Reporte','Rubro','Superficie','Producción (kg)','Plan','Modalidad','Nombre Modalidad Adicional'
];
const AP_ANIMAL_HEADERS = [
  'ID Reporte','Especie','N° Animales','Producción (und)','Nombre Especie Adicional'
];
const AP_BIO_HEADERS = [
  'ID Reporte','Bioinsumo','Cantidad','Nombre Bioinsumo Adicional'
];

function getAPReporteSheet() { return getOrCreateSheet_('AP_Reporte', AP_REPORTE_HEADERS); }
function getAPVegetalSheet() { return getOrCreateSheet_('AP_Vegetal', AP_VEG_HEADERS); }
function getAPAnimalSheet() { return getOrCreateSheet_('AP_Animal', AP_ANIMAL_HEADERS); }
function getAPBioinsumosSheet() { return getOrCreateSheet_('AP_Bioinsumos', AP_BIO_HEADERS); }

function getOrCreateSheet_(name, headers){
  const ss = getSS();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); }
  const lastCol = sh.getLastColumn();
  const hdrs = (lastCol > 0) ? sh.getRange(1,1,1,lastCol).getValues()[0] : [];
  if (!hdrs || hdrs.length === 0 || normalizeHeaderName(hdrs[0]) !== normalizeHeaderName(headers[0]) || hdrs.length !== headers.length) {
    sh.clear();
    sh.getRange(1,1,1,headers.length).setValues([headers]);
  }
  return sh;
}

function apiEnsureAPStructure(sessionId){
  const user = requireUser(sessionId);
  if ((user.rol||'').toString().toLowerCase() !== 'admin') throw new Error('Solo admin');
  getAPReporteSheet(); getAPVegetalSheet(); getAPAnimalSheet(); getAPBioinsumosSheet();
  return { ok: true };
}

function apiSaveAP(sessionId, master, vegetalItems, animalItems, bioItems){
  const user = requireUser(sessionId);
  const shM = getAPReporteSheet();
  const shV = getAPVegetalSheet();
  const shA = getAPAnimalSheet();
  const shB = getAPBioinsumosSheet();
  const id = master && master.idReporte ? master.idReporte : ('APN-' + Date.now());
  const nF = Number(master.ninosF||0), nM = Number(master.ninosM||0);
  const jF = Number(master.jovenesF||0), jM = Number(master.jovenesM||0);
  const aF = Number(master.adultosF||0), aM = Number(master.adultosM||0);
  const mF = Number(master.mayoresF||0), mM = Number(master.mayoresM||0);
  const total = nF+nM+jF+jM+aF+aM+mF+mM;
  const rowM = [
    id,
    user.nombre || user.usuario,
    master.fecha || '',
    master.municipio || '',
    master.parroquia || '',
    Number(master.upf||0), nF,nM,jF,jM,aF,aM,mF,mM,total
  ];
  shM.appendRow(rowM);
  (Array.isArray(vegetalItems)?vegetalItems:[]).forEach(it=>{
    shV.appendRow([id, (it.rubro||''), Number(it.superficie||0), Number(it.produccion||0), (it.plan||''), (it.modalidad||''), (it.modalidadNombre||'')]);
  });
  (Array.isArray(animalItems)?animalItems:[]).forEach(it=>{
    shA.appendRow([id, (it.especie||''), Number(it.nAnimales||0), Number(it.produccion||0), (it.nombreAdicional||'')]);
  });
  (Array.isArray(bioItems)?bioItems:[]).forEach(it=>{
    shB.appendRow([id, (it.tipo||''), Number(it.cantidad||0), (it.nombreAdicional||'')]);
  });
  return { ok: true, idReporte: id };
}

function apiListAP(sessionId){
  const user = requireUser(sessionId);
  const shM = getAPReporteSheet();
  const shV = getAPVegetalSheet();
  const shA = getAPAnimalSheet();
  const shB = getAPBioinsumosSheet();
  const mVals = shM.getDataRange().getValues();
  if (mVals.length < 2) return { ok: true, items: [] };
  const masters = mVals.slice(1).map((r,i)=>({
    'ID Reporte': r[0], 'Técnico': r[1], 'Fecha': r[2], 'Municipio': r[3], 'Parroquia': r[4],
    'Cantidad de UPF Registradas': r[5], 'Niñas y niños (0-12) - F': r[6], 'Niñas y niños (0-12) - M': r[7],
    'Adolescentes y jóvenes (13-30) - F': r[8], 'Adolescentes y jóvenes (13-30) - M': r[9],
    'Adultos (30-59) - F': r[10], 'Adultos (30-59) - M': r[11],
    'Adultos mayores (60+) - F': r[12], 'Adultos mayores (60+) - M': r[13],
    'Total Personas Atendidas (automático)': r[14], _rowNumber: i+2
  }));
  // hijos por id
  const vMap = groupByFirstCol_(shV);
  const aMap = groupByFirstCol_(shA);
  const bMap = groupByFirstCol_(shB);
  masters.forEach(m=>{
    const id = m['ID Reporte'];
    m._vegetal = vMap[id]||[];
    m._animal = aMap[id]||[];
    m._bio = bMap[id]||[];
  });
  return { ok: true, items: masters };
}

function groupByFirstCol_(sh){
  const vals = sh.getDataRange().getValues();
  if (vals.length < 2) return {};
  const rows = vals.slice(1);
  const map = {};
  rows.forEach(r=>{
    const id = String(r[0]||'');
    if (!map[id]) map[id] = [];
    map[id].push(r);
  });
  return map;
}

/** ADMIN: Estadísticas */
function apiAdminStats(sessionId, params){
  const user = requireUser(sessionId);
  if ((user.rol||'').toString().toLowerCase() !== 'admin' || String(user.usuario) !== '17596228') throw new Error('No autorizado');
  params = params || {}; const from = params.from || null; const to = params.to || null;

  function inDateRange_(headers, row){
    const idxF = findHeaderIndexAny(headers, ['Fecha','FECHA']);
    if (idxF === -1) return true;
    const v = row[idxF]; if (!v) return true;
    const d = (v instanceof Date) ? v : new Date(v);
    if (from && d < new Date(from)) return false;
    if (to && d > new Date(to)) return false;
    return true;
  }
  function collectUniques_(headers, rows){
    const out = { tecnicos:new Set(), municipios:new Set(), comunas:new Set(), circuitos:new Set() };
    // Incluir variantes históricas de encabezados (p.ej. NOMBRE DEL TECNICO)
    const iTec = findHeaderIndexAny(headers, ['Técnico','Tecnico','NOMBRE DEL TECNICO']);
    const iMun = findHeaderIndexAny(headers, ['Municipio','MUNICIPIO']);
    const iCom = findHeaderIndexAny(headers, ['Comuna','Nombre de la Comuna']);
    const iCir = findHeaderIndexAny(headers, ['Circuito','Nombre del Circuito']);
    rows.forEach(r=>{
      if (iTec!==-1) out.tecnicos.add(String(r[iTec]||'').trim().toLowerCase());
      if (iMun!==-1) out.municipios.add(String(r[iMun]||'').trim().toLowerCase());
      if (iCom!==-1) out.comunas.add(String(r[iCom]||'').trim().toLowerCase());
      if (iCir!==-1) out.circuitos.add(String(r[iCir]||'').trim().toLowerCase());
    });
    return out;
  }
  function readSheet_(getSh){
    try {
      const sh = getSh(); if (!sh) return {count:0, uniq:{tecnicos:new Set(),municipios:new Set(),comunas:new Set(),circuitos:new Set()}};
      const values = sh.getDataRange().getValues(); if (values.length < 2) return {count:0, uniq:{tecnicos:new Set(),municipios:new Set(),comunas:new Set(),circuitos:new Set()}};
      const headers = values[0];
      const rows = values.slice(1).filter(r=>inDateRange_(headers, r));
      const u = collectUniques_(headers, rows);
      return { count: rows.length, uniq: u };
    } catch(e){ return { error: e && e.message ? e.message : String(e), count:0, uniq:{tecnicos:new Set(),municipios:new Set(),comunas:new Set(),circuitos:new Set()}}; }
  }

  // Planificación
  const plan = readSheet_(getPlanificacionSheetFlexible);
  // Ambito Geográfico
  const amb = readSheet_(getAmbitoGeograficoSheetFlexible);
  // Formativo
  const form = readSheet_(getFormativoSheetFlexible);
  // Productivo (ancho)
  const prodWide = readSheet_(getProductivoSheetFlexible);
  // Productivo (normalizado maestro)
  const prodN = readSheet_(getAPReporteSheet);
  // Complementarias
  const comp = readSheet_(getComplSheetFlexible);
  // FZ
  const fz = readSheet_(getFZSheetFlexible);

  function setSize(s){ return (s && s.size) ? s.size : 0; }
  function mUniq(u){ return {
    tecnicos: setSize(u.tecnicos), municipios: setSize(u.municipios), comunas: setSize(u.comunas), circuitos: setSize(u.circuitos)
  }; }

  const perModule = {
    planificacion: { count: plan.count, uniq: mUniq(plan.uniq) },
    ambito: { count: amb.count, uniq: mUniq(amb.uniq) },
    formativo: { count: form.count, uniq: mUniq(form.uniq) },
    productivo: { count: prodWide.count + prodN.count, uniq: {
      tecnicos: setSize(new Set([...(prodWide.uniq.tecnicos||[]), ...(prodN.uniq.tecnicos||[])])),
      municipios: setSize(new Set([...(prodWide.uniq.municipios||[]), ...(prodN.uniq.municipios||[])])),
      comunas: setSize(new Set([...(prodWide.uniq.comunas||[]), ...(prodN.uniq.comunas||[])])),
      circuitos: setSize(new Set([...(prodWide.uniq.circuitos||[]), ...(prodN.uniq.circuitos||[])])),
    } },
    complementarias: { count: comp.count, uniq: mUniq(comp.uniq) },
    fz: { count: fz.count, uniq: mUniq(fz.uniq) },
  };

  const kpis = {
    tecnicosPlan: perModule.planificacion.uniq.tecnicos,
    tecnicosReportes: perModule.formativo.uniq.tecnicos + perModule.productivo.uniq.tecnicos + perModule.complementarias.uniq.tecnicos + perModule.fz.uniq.tecnicos,
    municipiosActivos: perModule.planificacion.uniq.municipios + perModule.formativo.uniq.municipios + perModule.productivo.uniq.municipios + perModule.complementarias.uniq.municipios + perModule.fz.uniq.municipios,
    comunasCircuitosActivos: perModule.ambito.uniq.comunas + perModule.ambito.uniq.circuitos,
    registrosTotales: perModule.planificacion.count + perModule.formativo.count + perModule.productivo.count + perModule.complementarias.count + perModule.fz.count,
  };

  return { ok: true, kpis, perModule };
}

function apiAdminTechs(sessionId, params){
  const user = requireUser(sessionId);
  if ((user.rol||'').toString().toLowerCase() !== 'admin' || String(user.usuario) !== '17596228') throw new Error('No autorizado');
  params = params || {}; const from = params.from || null; const to = params.to || null;

  function inDateRange_(headers, row){
    const idxF = findHeaderIndexAny(headers, ['Fecha','FECHA']);
    if (idxF === -1) return true;
    const v = row[idxF]; if (!v) return true;
    const d = (v instanceof Date) ? v : new Date(v);
    if (from && d < new Date(from)) return false;
    if (to && d > new Date(to)) return false;
    return true;
  }
  function readByTec_(getSh){
    try {
      const sh = getSh(); if (!sh) return {};
      const values = sh.getDataRange().getValues(); if (values.length < 2) return {};
      const headers = values[0]; const rows = values.slice(1).filter(r=>inDateRange_(headers, r));
      const iTec = findHeaderIndexAny(headers, ['Técnico','Tecnico']);
      const map = {};
      rows.forEach(r=>{
        const tec = (iTec===-1? 'desconocido' : String(r[iTec]||'').trim().toLowerCase());
        map[tec] = (map[tec]||0) + 1;
      });
      return map;
    } catch(e){ return {}; }
  }

  // Contar por módulo
  const mPlan = readByTec_(getPlanificacionSheetFlexible);
  const mAmb = readByTec_(getAmbitoGeograficoSheetFlexible);
  const mForm = readByTec_(getFormativoSheetFlexible);
  const mProdWide = readByTec_(getProductivoSheetFlexible);
  const mProdN = readByTec_(getAPReporteSheet);
  const mComp = readByTec_(getComplSheetFlexible);
  const mFZ = readByTec_(getFZSheetFlexible);

  // Unificar el universo de técnicos
  const allTecs = new Set([
    ...Object.keys(mPlan),...Object.keys(mAmb),...Object.keys(mForm),...Object.keys(mProdWide),...Object.keys(mProdN),...Object.keys(mComp),...Object.keys(mFZ)
  ].filter(Boolean));

  const items = Array.from(allTecs).map(t=>({
    tecnico: t,
    planificacion: mPlan[t]||0,
    ambito: mAmb[t]||0,
    formativo: mForm[t]||0,
    productivo: (mProdWide[t]||0) + (mProdN[t]||0),
    complementarias: mComp[t]||0,
    fz: mFZ[t]||0,
    total: (mPlan[t]||0)+(mAmb[t]||0)+(mForm[t]||0)+((mProdWide[t]||0)+(mProdN[t]||0))+(mComp[t]||0)+(mFZ[t]||0),
  }));

  // Ordenar por total desc
  items.sort((a,b)=>b.total-a.total);
  return { ok: true, items };
}

// Presencia completa: todos los usuarios y estado online/offline
function apiChatPresence(sessionId){
  requireUser(sessionId);
  const shUsers = getSheetByNameFlexible('Usuarios');
  const shPings = getChatUsersSheet();
  // Si no hay hoja Usuarios, luego haremos fallback a pings
  const uv = shUsers ? shUsers.getDataRange().getValues() : [];
  const hasUsers = uv.length >= 2;
  if (!hasUsers && (!shPings || shPings.getLastRow() < 2)) return { ok: true, users: [] };
  const uh = hasUsers ? uv[0] : [];
  const rowsU = hasUsers ? uv.slice(1) : [];
  // Indices tolerantes
  let idxUsuario = findHeaderIndexAny(uh, ['Usuario (Cédula)','Usuario','Cédula','Cedula','CI']);
  if (idxUsuario === -1) idxUsuario = 0; // fallback primera columna
  let idxNombre = findHeaderIndexAny(uh, ['Nombre Completo','Nombre y Apellido','Nombres y Apellidos','Nombres','Apellidos','Nombre']);

  // mapa de pings recientes
  const pv = shPings.getDataRange().getValues();
  const ph = pv.length? pv[0] : CHAT_USERS_HEADERS;
  const pr = pv.length>1? pv.slice(1):[];
  const pIdxUsuario = findHeaderIndexAny(ph, ['Usuario (Cédula)','Usuario','Cédula','Cedula']);
  const pIdxNombre  = findHeaderIndexAny(ph, ['Nombre','Nombre Completo']);
  const pIdxPing = findHeaderIndexAny(ph, ['LastPing']);
  const now = Date.now();
  const ONLINE_MS = 60*1000; // 60s
  const pingByUsuario = {};
  const pingByNombre = {};
  pr.forEach(r=>{
    const u = String(r[pIdxUsuario]||'').trim();
    const n = String(r[pIdxNombre]||'').trim();
    const t = r[pIdxPing] instanceof Date ? r[pIdxPing].getTime() : (r[pIdxPing]? new Date(r[pIdxPing]).getTime() : 0);
    if (u) pingByUsuario[u] = t;
    if (n) pingByNombre[ normalizeHeaderName(n) ] = t;
  });

  let users = rowsU.map(r=>{
    const u = String((r[idxUsuario]||'')).trim();
    let n = (idxNombre !== -1 ? r[idxNombre] : '') || '';
    if (!n && uh.length>=3) {
      // intentar concatenar nombres y apellidos si existen
      const iNom = findHeaderIndexAny(uh, ['Nombres','Nombre']);
      const iApe = findHeaderIndexAny(uh, ['Apellidos','Apellido']);
      const partNom = iNom!==-1 ? (r[iNom]||'') : '';
      const partApe = iApe!==-1 ? (r[iApe]||'') : '';
      n = String(partNom).toString().trim() + (partApe? (' '+String(partApe).toString().trim()) : '');
    }
    if (!n) n = u;
    const t = (pingByUsuario[u] || pingByNombre[ normalizeHeaderName(String(n)) ] || 0);
    const online = t && (now - t) <= ONLINE_MS;
    return { usuario: u, nombre: n, online: !!online, lastPing: t? new Date(t) : null };
  });
  // Fallback: no hay Usuarios -> listar desde Chat_Users
  if (!hasUsers) {
    const seen = {};
    users = pr.map(r=>{
      const u = String(r[pIdxUsuario]||'').trim();
      const n = String(r[pIdxNombre]||'').trim() || u;
      const t = r[pIdxPing] instanceof Date ? r[pIdxPing].getTime() : (r[pIdxPing]? new Date(r[pIdxPing]).getTime() : 0);
      const online = t && (now - t) <= ONLINE_MS;
      const key = u || normalizeHeaderName(n);
      if (seen[key]) return null;
      seen[key] = true;
      return { usuario: u, nombre: n, online: !!online, lastPing: t? new Date(t) : null };
    }).filter(Boolean);
  }
  return { ok: true, users };
}

/** =====================
 *  CHAT INTERNO (no destructivo)
 *  - Presencia: Chat_Users (Usuario, Nombre, LastPing)
 *  - Mensajes: Chat_Messages (Timestamp, From, To, Message)
 * ===================== */
const CHAT_USERS_HEADERS = ['Usuario (Cédula)','Nombre','LastPing'];
const CHAT_MSGS_HEADERS = ['Timestamp','From','To','Message'];

function getChatUsersSheet(){ return getOrCreateSheet_('Chat_Users', CHAT_USERS_HEADERS); }
function getChatMsgsSheet(){ return getOrCreateSheet_('Chat_Messages', CHAT_MSGS_HEADERS); }

function apiChatPing(sessionId){
  const user = requireUser(sessionId);
  const sh = getChatUsersSheet();
  const vals = sh.getDataRange().getValues();
  const headers = vals.length? vals[0] : CHAT_USERS_HEADERS;
  const rows = vals.length>1? vals.slice(1):[];
  const idxUsuario = findHeaderIndexAny(headers, ['Usuario (Cédula)','Usuario','Cédula','Cedula']);
  const idxNombre = findHeaderIndexAny(headers, ['Nombre','Nombre Completo']);
  const idxPing = findHeaderIndexAny(headers, ['LastPing']);
  let rowIndex = -1;
  for (let i=0;i<rows.length;i++){
    const u = String(rows[i][idxUsuario]||'').trim();
    if (u === String(user.usuario).trim()) { rowIndex = i+2; break; }
  }
  if (rowIndex === -1){
    const row = [];
    row[idxUsuario] = user.usuario;
    row[idxNombre] = user.nombre || user.usuario;
    row[idxPing] = new Date();
    // Rellenar vacíos para no romper orden
    const out = headers.map((_,i)=> row[i]!==undefined?row[i]:'');
    sh.appendRow(out);
  } else {
    sh.getRange(rowIndex, idxPing+1).setValue(new Date());
    if (idxNombre!==-1) sh.getRange(rowIndex, idxNombre+1).setValue(user.nombre || user.usuario);
  }
  return { ok: true, now: new Date() };
}

function apiChatOnlineUsers(sessionId){
  requireUser(sessionId);
  const sh = getChatUsersSheet();
  const vals = sh.getDataRange().getValues();
  if (vals.length < 2) return { ok: true, users: [] };
  const headers = vals[0];
  const rows = vals.slice(1);
  const idxUsuario = findHeaderIndexAny(headers, ['Usuario (Cédula)','Usuario','Cédula','Cedula']);
  const idxNombre = findHeaderIndexAny(headers, ['Nombre','Nombre Completo']);
  const idxPing = findHeaderIndexAny(headers, ['LastPing']);
  const now = Date.now();
  const ONLINE_MS = 60*1000; // 60s
  const users = rows.map(r=>({
    usuario: r[idxUsuario],
    nombre: r[idxNombre] || r[idxUsuario],
    lastPing: r[idxPing]
  })).filter(u=>{
    const t = (u.lastPing instanceof Date) ? u.lastPing.getTime() : (u.lastPing? new Date(u.lastPing).getTime():0);
    return (now - t) <= ONLINE_MS;
  });
  return { ok: true, users };
}

function apiChatSend(sessionId, toUsuario, message){
  const user = requireUser(sessionId);
  const text = (message||'').toString();
  if (!text.trim()) return { ok:false, error:'Mensaje vacío' };
  const sh = getChatMsgsSheet();
  sh.appendRow([new Date(), user.usuario, String(toUsuario||'').trim()||'*', text]);
  return { ok: true };
}

function apiChatList(sessionId, sinceMs, peerUsuario){
  const user = requireUser(sessionId);
  const sh = getChatMsgsSheet();
  const vals = sh.getDataRange().getValues();
  if (vals.length < 2) return { ok: true, items: [] };
  const rows = vals.slice(1);
  const me = String(user.usuario).trim();
  const peer = peerUsuario ? String(peerUsuario).trim() : null;
  const since = Number(sinceMs||0);
  const items = rows.filter(r=>{
    const ts = r[0] instanceof Date ? r[0].getTime() : (r[0]? new Date(r[0]).getTime():0);
    const from = String(r[1]||'').trim();
    const to = String(r[2]||'').trim();
    const mine = (from===me || to===me);
    const matchesPeer = peer? ((from===me && to===peer) || (from===peer && to===me)) : mine;
    return mine && matchesPeer && (since? ts>since : true);
  }).map(r=>({ ts: r[0], from: r[1], to: r[2], msg: r[3] }));
  return { ok: true, items };
}
function apiListFZ(sessionId) {
  const user = requireUser(sessionId);
  const sh = getFZSheetFlexible();
  if (!sh) throw new Error('Hoja "Fundo Zamorano" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const idxTecnico = findHeaderIndexAny(headers, ['Técnico','Tecnico']);
  const targetName = (user.nombre || '').toString().trim().toLowerCase();
  const targetUser = (user.usuario || '').toString().trim().toLowerCase();
  const hasAnyTecnico = (idxTecnico !== -1) && rows.some(r => String(r[idxTecnico] || '').trim() !== '');
  const items = rows
    .filter(r => {
      if (idxTecnico === -1) return true;
      if (!hasAnyTecnico) return true;
      const cell = (r[idxTecnico] == null ? '' : String(r[idxTecnico])).trim().toLowerCase();
      return cell === targetName || cell === targetUser;
    })
    .map((r, i) => { const obj = {}; headers.forEach((h, j) => obj[h] = r[j]); obj._rowNumber = i + 2; return obj; });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiListFZAll(sessionId) {
  requireUser(sessionId);
  const sh = getFZSheetFlexible();
  if (!sh) throw new Error('Hoja "Fundo Zamorano" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const items = rows.map((r, i) => { const obj = {}; headers.forEach((h, j) => obj[h] = r[j]); obj._rowNumber = i + 2; return obj; });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiUpdateFZ(sessionId, rowNumber, record) {
  const user = requireUser(sessionId);
  const sh = getFZSheetFlexible();
  if (!sh) throw new Error('Hoja "Fundo Zamorano" no encontrada.');
  if (!rowNumber || rowNumber < 2) throw new Error('Fila inválida');
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (rowNumber > lastRow) throw new Error('Fila fuera de rango');
  const headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  const row = buildFZRowFromRecord(user, record, headers);
  sh.getRange(rowNumber, 1, 1, lastCol).setValues([row]);
  return { ok: true };
}
 

/** AMBITO GEOGRÁFICO */
function getAmbitoSheetFlexible() {
  return getSheetByNameFlexible('Ámbito Geográfico') || getSheetByNameFlexible('Ambito Geografico');
}

// Alias de compatibilidad para referencias antiguas en el dashboard admin
function getAmbitoGeograficoSheetFlexible() {
  return getAmbitoSheetFlexible();
}

function buildAmbitoRowFromRecord(user, record, headers) {
  const idRep = record.idReporte || ('AG-' + new Date().getTime());
  const desired = {
    'ID Reporte': idRep,
    'Técnico': user.nombre || user.usuario,
    'Fecha': record.fecha || '',
    'Municipio': record.municipio || '',
    'Parroquia': record.parroquia || '',
    'Nombre de la Comuna': record.comuna || '',
    'Codigo Situr de la Comuna': record.codigoSiturComuna || '',
    'Nombre del Circuito': record.circuito || '',
    'Código SITUR del circuito': record.codigoSiturCircuito || '',
    'Nombre del Consejo Comunal': record.consejo || '',
    'Código SITUR del Consejo Comunal': record.codigoSiturConsejo || '',
    'Formación - Plan Konuco (Vegetal)': record.formKonucoVegetal ? 'X' : '',
    'Formación - Plan Konuco (Animal)': record.formKonucoAnimal ? 'X' : '',
    'Formación - Plan Café': record.formCafe ? 'X' : '',
    'Formación - Plan Cacao': record.formCacao ? 'X' : '',
    'Formación - Otros': record.formOtros ? 'X' : '',
    'Nombre de la Formación': record.nombreFormacion || '',
  };
  const normalizedMap = {};
  Object.keys(desired).forEach(k => normalizedMap[normalizeHeaderName(k)] = desired[k]);
  return headers.map(h => {
    const key = normalizeHeaderName(h);
    return key in normalizedMap ? normalizedMap[key] : '';
  });
}

function apiSaveAmbitoGeografico(sessionId, record) {
  const user = requireUser(sessionId);
  const sh = getAmbitoSheetFlexible();
  if (!sh) throw new Error('Hoja "Ámbito Geográfico" no encontrada. Ejecuta initSetup().');
  const headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  const row = buildAmbitoRowFromRecord(user, record, headers);
  sh.appendRow(row);
  return { ok: true };
}

function apiListAmbitoGeografico(sessionId) {
  const user = requireUser(sessionId);
  const sh = getAmbitoSheetFlexible();
  if (!sh) throw new Error('Hoja "Ámbito Geográfico" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const idxTecnico = findHeaderIndexAny(headers, ['Técnico','Tecnico']);
  const targetName = (user.nombre || '').toString().trim().toLowerCase();
  const targetUser = (user.usuario || '').toString().trim().toLowerCase();
  const hasAnyTecnico = (idxTecnico !== -1) && rows.some(r => String(r[idxTecnico] || '').trim() !== '');
  const items = rows
    .filter(r => {
      if (idxTecnico === -1) return true;
      if (!hasAnyTecnico) return true;
      const cell = (r[idxTecnico] == null ? '' : String(r[idxTecnico])).trim().toLowerCase();
      return cell === targetName || cell === targetUser;
    })
    .map((r, i) => {
      const obj = {};
      headers.forEach((h, j) => obj[h] = r[j]);
      obj._rowNumber = i + 2;
      return obj;
    });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiListAmbitoGeograficoAll(sessionId) {
  requireUser(sessionId);
  const sh = getAmbitoSheetFlexible();
  if (!sh) throw new Error('Hoja "Ámbito Geográfico" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const items = rows.map((r, i) => {
    const obj = {};
    headers.forEach((h, j) => obj[h] = r[j]);
    obj._rowNumber = i + 2;
    return obj;
  });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiUpdateAmbitoGeografico(sessionId, rowNumber, record) {
  const user = requireUser(sessionId);
  const sh = getAmbitoSheetFlexible();
  if (!sh) throw new Error('Hoja "Ámbito Geográfico" no encontrada.');
  if (!rowNumber || rowNumber < 2) throw new Error('Fila inválida');
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (rowNumber > lastRow) throw new Error('Fila fuera de rango');
  const headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  const row = buildAmbitoRowFromRecord(user, record, headers);
  sh.getRange(rowNumber, 1, 1, lastCol).setValues([row]);
  return { ok: true };
}

/** ACTIVIDADES COMPLEMENTARIAS */
function getComplementariasSheetFlexible() {
  return getSheetByNameFlexible('Actividades Complementarias');
}

function buildComplementariasRowFromRecord(user, record, headers) {
  const idRep = record.idReporte || ('AC-' + new Date().getTime());
  const desired = {
    'ID Reporte': idRep,
    'Técnico': user.nombre || user.usuario,
    'Fecha': record.fecha || '',
    'Municipio': record.municipio || '',
    'Parroquia': record.parroquia || '',
    'Tipo de Actividad': record.tipo || '',
    'Descripción': record.descripcion || '',
    'N° de Participantes': Number(record.participantes || 0),
    'Institución/Entidad': record.institucion || '',
    'Observaciones': record.observaciones || '',
  };
  const normalizedMap = {};
  Object.keys(desired).forEach(k => normalizedMap[normalizeHeaderName(k)] = desired[k]);
  return headers.map(h => {
    const key = normalizeHeaderName(h);
    return key in normalizedMap ? normalizedMap[key] : '';
  });
}

function apiSaveComplementarias(sessionId, record) {
  const user = requireUser(sessionId);
  const sh = getComplementariasSheetFlexible();
  if (!sh) throw new Error('Hoja "Actividades Complementarias" no encontrada. Ejecuta initSetup().');
  const headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  const row = buildComplementariasRowFromRecord(user, record, headers);
  sh.appendRow(row);
  return { ok: true };
}

function apiListComplementarias(sessionId) {
  const user = requireUser(sessionId);
  const sh = getComplementariasSheetFlexible();
  if (!sh) throw new Error('Hoja "Actividades Complementarias" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const idxTecnico = findHeaderIndexAny(headers, ['Técnico','Tecnico']);
  const targetName = (user.nombre || '').toString().trim().toLowerCase();
  const targetUser = (user.usuario || '').toString().trim().toLowerCase();
  const hasAnyTecnico = (idxTecnico !== -1) && rows.some(r => String(r[idxTecnico] || '').trim() !== '');
  const items = rows
    .filter(r => {
      if (idxTecnico === -1) return true;
      if (!hasAnyTecnico) return true;
      const cell = (r[idxTecnico] == null ? '' : String(r[idxTecnico])).trim().toLowerCase();
      return cell === targetName || cell === targetUser;
    })
    .map((r, i) => { const obj = {}; headers.forEach((h, j) => obj[h] = r[j]); obj._rowNumber = i + 2; return obj; });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiListComplementariasAll(sessionId) {
  requireUser(sessionId);
  const sh = getComplementariasSheetFlexible();
  if (!sh) throw new Error('Hoja "Actividades Complementarias" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const items = rows.map((r, i) => { const obj = {}; headers.forEach((h, j) => obj[h] = r[j]); obj._rowNumber = i + 2; return obj; });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiUpdateComplementarias(sessionId, rowNumber, record) {
  const user = requireUser(sessionId);
  const sh = getComplementariasSheetFlexible();
  if (!sh) throw new Error('Hoja "Actividades Complementarias" no encontrada.');
  if (!rowNumber || rowNumber < 2) throw new Error('Fila inválida');
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (rowNumber > lastRow) throw new Error('Fila fuera de rango');
  const headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  const row = buildComplementariasRowFromRecord(user, record, headers);
  sh.getRange(rowNumber, 1, 1, lastCol).setValues([row]);
  return { ok: true };
}

/** ACOMPAÑAMIENTO PRODUCTIVO */
function getProductivoSheetFlexible() {
  return getSheetByNameFlexible('Acompañamiento Productivo');
}

function buildProductivoRowFromRecord(user, record, headers) {
  const idRep = record.idReporte || ('AP-' + new Date().getTime());
  // Totales demográficos
  const nF = Number(record.ninosF || 0), nM = Number(record.ninosM || 0);
  const jF = Number(record.jovenesF || 0), jM = Number(record.jovenesM || 0);
  const aF = Number(record.adultosF || 0), aM = Number(record.adultosM || 0);
  const mF = Number(record.mayoresF || 0), mM = Number(record.mayoresM || 0);
  const total = nF+nM+jF+jM+aF+aM+mF+mM;
  const desired = {
    'ID Reporte': idRep,
    'Técnico': user.nombre || user.usuario,
    'Fecha': record.fecha || '',
    'Municipio': record.municipio || '',
    'Parroquia': record.parroquia || '',
    // Vegetal
    'Rubro Vegetal (Hortalizas)': record.rvHortalizas || '',
    'Superficie Sembrada (m²) - Hortalizas': Number(record.supHortalizas || 0),
    'Producción (kg) - Hortalizas': Number(record.prodHortalizas || 0),
    'Rubro Vegetal (Cereales)': record.rvCereales || '',
    'Superficie Sembrada (m²) - Cereales': Number(record.supCereales || 0),
    'Producción (kg) - Cereales': Number(record.prodCereales || 0),
    'Rubro Vegetal (Leguminosas)': record.rvLeguminosas || '',
    'Superficie Sembrada (m²) - Leguminosas': Number(record.supLeguminosas || 0),
    'Producción (kg) - Leguminosas': Number(record.prodLeguminosas || 0),
    'Rubro Vegetal (Frutales)': record.rvFrutales || '',
    'Superficie Sembrada (m²) - Frutales': Number(record.supFrutales || 0),
    'Producción (kg) - Frutales': Number(record.prodFrutales || 0),
    'Rubro Vegetal (Plantas Medicinales)': record.rvMedicinales || '',
    'Superficie Sembrada (m²) - Plantas Medicinales': Number(record.supMedicinales || 0),
    'Producción (kg) - Plantas Medicinales': Number(record.prodMedicinales || 0),
    'Plan Café - Superficie (ha)': Number(record.cafeSup || 0),
    'Plan Café - Producción (kg)': Number(record.cafeProd || 0),
    'Plan Cacao - Superficie (ha)': Number(record.cacaoSup || 0),
    'Plan Cacao - Producción (kg)': Number(record.cacaoProd || 0),
    'Otros (Producción Vegetal) - Nombre': record.otrosVegNombre || '',
    'Otros (Producción Vegetal) - Superficie (ha)': Number(record.otrosVegSup || 0),
    'Otros (Producción Vegetal) - Producción (kg)': Number(record.otrosVegProd || 0),
    // Modalidades de siembra (marcar X / texto libre)
    'Modalidad de Siembra - Huertos Organopónicos': record.modHuertosOrganoponicos ? 'X' : '',
    'Modalidad de Siembra - Huertos Intensivos': record.modHuertosIntensivos ? 'X' : '',
    'Modalidad de Siembra - Patios Productivos': record.modPatiosProductivos ? 'X' : '',
    'Modalidad de Siembra - Casas de Cultivo': record.modCasasCultivo ? 'X' : '',
    'Modalidad de Siembra - Konuco': record.modKonuco ? 'X' : '',
    'Modalidad de Siembra - Otros': record.modOtros ? 'X' : '',
    'Nombre de Modalidad Adicional': record.modNombreAdicional || '',
    // Animal
    'Especie Animal - Gallinas Ponedoras': record.anGallinas ? 'X' : '',
    'N° Animales - Gallinas Ponedoras': Number(record.anGallinasNum || 0),
    'Producción (und) - Gallinas Ponedoras': Number(record.anGallinasProd || 0),
    'Especie Animal - Pollo de Engorde': record.anPollo ? 'X' : '',
    'N° Animales - Pollo de Engorde': Number(record.anPolloNum || 0),
    'Producción (und) - Pollo de Engorde': Number(record.anPolloProd || 0),
    'Especie Animal - Cunicola': record.anCunicola ? 'X' : '',
    'N° Animales - Cunicola': Number(record.anCunicolaNum || 0),
    'Producción (und) - Cunicola': Number(record.anCunicolaProd || 0),
    'Especie Animal - Porcino': record.anPorcino ? 'X' : '',
    'N° Animales - Porcino': Number(record.anPorcinoNum || 0),
    'Producción (und) - Porcino': Number(record.anPorcinoProd || 0),
    'Especie Animal - Ovino': record.anOvino ? 'X' : '',
    'N° Animales - Ovino': Number(record.anOvinoNum || 0),
    'Producción (und) - Ovino': Number(record.anOvinoProd || 0),
    'Especie Animal - Caprino': record.anCaprino ? 'X' : '',
    'N° Animales - Caprino': Number(record.anCaprinoNum || 0),
    'Producción (und) - Caprino': Number(record.anCaprinoProd || 0),
    'Especie Animal - Piscícola': record.anPiscicola ? 'X' : '',
    'N° Animales - Piscícola': Number(record.anPiscicolaNum || 0),
    'Producción (und) - Piscícola': Number(record.anPiscicolaProd || 0),
    'Especie Animal - Otros': record.anOtros ? 'X' : '',
    'N° Animales - Otros': Number(record.anOtrosNum || 0),
    'Producción (und) - Otros': Number(record.anOtrosProd || 0),
    'Nombre de Especie Adicional': record.anNombreAdicional || '',
    // Bioinsumos
    'Bioinsumo - Humus de Lombriz (Sólido)': record.bioHumusSolido ? 'X' : '',
    'Cantidad - Humus de Lombriz (Sólido)': Number(record.bioHumusSolidoCant || 0),
    'Bioinsumo - Humus de Lombriz (Lixiviado)': record.bioHumusLixiviado ? 'X' : '',
    'Cantidad - Humus de Lombriz (Lixiviado)': Number(record.bioHumusLixiviadoCant || 0),
    'Bioinsumo - Compost': record.bioCompost ? 'X' : '',
    'Cantidad - Compost': Number(record.bioCompostCant || 0),
    'Bioinsumo Adicional - Nombre': record.bioNombreAdicional || '',
    'Bioinsumo Adicional - Cantidad': Number(record.bioCantAdicional || 0),
    // UPF y demografía
    'Cantidad de UPF Registradas': Number(record.upf || 0),
    'Niñas y niños (0-12) - F': nF,
    'Niñas y niños (0-12) - M': nM,
    'Adolescentes y jóvenes (13-30) - F': jF,
    'Adolescentes y jóvenes (13-30) - M': jM,
    'Adultos (30-59) - F': aF,
    'Adultos (30-59) - M': aM,
    'Adultos mayores (60+) - F': mF,
    'Adultos mayores (60+) - M': mM,
    'Total Personas Atendidas (automático)': total,
  };
  const normalizedMap = {};
  Object.keys(desired).forEach(k => normalizedMap[normalizeHeaderName(k)] = desired[k]);
  return headers.map(h => {
    const key = normalizeHeaderName(h);
    return key in normalizedMap ? normalizedMap[key] : '';
  });
}

function apiSaveProductivo(sessionId, record) {
  const user = requireUser(sessionId);
  const sh = getProductivoSheetFlexible();
  if (!sh) throw new Error('Hoja "Acompañamiento Productivo" no encontrada. Ejecuta initSetup().');
  const headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  const row = buildProductivoRowFromRecord(user, record, headers);
  sh.appendRow(row);
  return { ok: true };
}

function apiListProductivo(sessionId) {
  const user = requireUser(sessionId);
  const sh = getProductivoSheetFlexible();
  if (!sh) throw new Error('Hoja "Acompañamiento Productivo" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const idxTecnico = findHeaderIndexAny(headers, ['Técnico','Tecnico']);
  const targetName = (user.nombre || '').toString().trim().toLowerCase();
  const targetUser = (user.usuario || '').toString().trim().toLowerCase();
  const hasAnyTecnico = (idxTecnico !== -1) && rows.some(r => String(r[idxTecnico] || '').trim() !== '');
  const items = rows
    .filter(r => {
      if (idxTecnico === -1) return true;
      if (!hasAnyTecnico) return true;
      const cell = (r[idxTecnico] == null ? '' : String(r[idxTecnico])).trim().toLowerCase();
      return cell === targetName || cell === targetUser;
    })
    .map((r, i) => { const obj = {}; headers.forEach((h, j) => obj[h] = r[j]); obj._rowNumber = i + 2; return obj; });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiListProductivoAll(sessionId) {
  requireUser(sessionId);
  const sh = getProductivoSheetFlexible();
  if (!sh) throw new Error('Hoja "Acompañamiento Productivo" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const items = rows.map((r, i) => { const obj = {}; headers.forEach((h, j) => obj[h] = r[j]); obj._rowNumber = i + 2; return obj; });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiUpdateProductivo(sessionId, rowNumber, record) {
  const user = requireUser(sessionId);
  const sh = getProductivoSheetFlexible();
  if (!sh) throw new Error('Hoja "Acompañamiento Productivo" no encontrada.');
  if (!rowNumber || rowNumber < 2) throw new Error('Fila inválida');
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (rowNumber > lastRow) throw new Error('Fila fuera de rango');
  const headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  const row = buildProductivoRowFromRecord(user, record, headers);
  sh.getRange(rowNumber, 1, 1, lastCol).setValues([row]);
  return { ok: true };
}
/** DEBUG: identificar a qué Spreadsheet está vinculado */
function apiWhichSpreadsheet(sessionId) {
  const user = requireUser(sessionId);
  const ss = getSS();
  return { ok: true, id: ss.getId(), name: ss.getName(), url: ss.getUrl() };
}

/** SETUP: establecer Spreadsheet ID cuando el script no es contenedor */
function apiSetSpreadsheetId(sessionId, spreadsheetId) {
  const user = requireUser(sessionId);
  if (!spreadsheetId || !/^[a-zA-Z0-9-_]{20,}$/.test(spreadsheetId)) {
    throw new Error('ID de Spreadsheet inválido');
  }
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', spreadsheetId);
  return { ok: true };
}

/** Verificar posible duplicado de planificación para el técnico actual */
function apiCheckPlanificacionDuplicate(sessionId, record) {
  const user = requireUser(sessionId);
  const sh = getPlanificacionSheetFlexible();
  if (!sh) throw new Error('Hoja de Planificación no encontrada');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, duplicate: false };
  const headers = values[0];
  const rows = values.slice(1);
  const idxTecnico = findHeaderIndexAny(headers, ['NOMBRE DEL TECNICO','Técnico','Tecnico']);
  const idxFecha = findHeaderIndexAny(headers, ['FECHA','Fecha']);
  const idxActividad = findHeaderIndexAny(headers, ['ACTIVIDAD (Descripción)','Actividad']);
  const idxMunicipio = findHeaderIndexAny(headers, ['MUNICIPIO','Municipio']);
  const idxParroquia = findHeaderIndexAny(headers, ['PARROQUIA','Parroquia']);
  const targetTec = (user.nombre || user.usuario || '').toString().trim().toLowerCase();
  const tFecha = (record.fecha || '').toString().trim();
  const tAct = (record.actividad || '').toString().trim().toLowerCase();
  const tMun = (record.municipio || '').toString().trim().toLowerCase();
  const tPar = (record.parroquia || '').toString().trim().toLowerCase();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const tec = idxTecnico === -1 ? '' : (r[idxTecnico] || '').toString().trim().toLowerCase();
    if (tec && tec !== targetTec) continue;
    const f = idxFecha === -1 ? '' : (r[idxFecha] || '').toString().trim();
    const a = idxActividad === -1 ? '' : (r[idxActividad] || '').toString().trim().toLowerCase();
    const m = idxMunicipio === -1 ? '' : (r[idxMunicipio] || '').toString().trim().toLowerCase();
    const p = idxParroquia === -1 ? '' : (r[idxParroquia] || '').toString().trim().toLowerCase();
    if (tFecha && tAct && f === tFecha && a === tAct) {
      // Si hay municipio/parroquia, también comparar si fueron provistos
      if ((tMun && m !== tMun) || (tPar && p !== tPar)) continue;
      const obj = {};
      headers.forEach((h, j) => obj[h] = r[j]);
      obj._rowNumber = i + 2;
      return { ok: true, duplicate: true, rowNumber: obj._rowNumber, existing: obj };
    }
  }
  return { ok: true, duplicate: false };
}

/** Exportar todo Planificaciones a CSV (sin autenticación, para respaldo rápido) */
function apiExportPlanificacionesCSVNoAuth() {
  const sh = getPlanificacionSheetFlexible();
  if (!sh) throw new Error('Hoja "Planificación" no encontrada. Ejecuta initSetup().');
  const values = sh.getDataRange().getValues();
  if (values.length === 0) return { ok: true, filename: 'planificaciones_vacio.csv', csv: '' };
  // Utilidad de escape CSV
  function toCSVRow(arr) {
    return arr.map(function(v){
      const s = (v == null) ? '' : String(v);
      return (/[",\n]/.test(s)) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',');
  }
  const lines = values.map(function(row){ return toCSVRow(row); });
  const ts = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'GMT-4', 'yyyyMMdd_HHmmss');
  const name = 'planificaciones_export_' + ts + '.csv';
  return { ok: true, filename: name, csv: lines.join('\n') };
}

function getOrCreateSheetByName(name) {
  const ss = getSS();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  return sh;
}

// Búsqueda flexible de hojas por nombre (ignora acentos, espacios y mayúsculas)
function getSheetByNameFlexible(name) {
  const ss = getSS();
  const target = normalizeHeaderName(name);
  const sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    const sh = sheets[i];
    if (normalizeHeaderName(sh.getName()) === target) return sh;
  }
  return null;
}

function getOrCreateSheetByNameFlexible(name) {
  let sh = getSheetByNameFlexible(name);
  if (!sh) {
    const ss = getSS();
    sh = ss.insertSheet(name);
  }
  return sh;
}

// Alias para hoja de planificación: priorizar 'Planificaciones' (según petición del usuario)
function getPlanificacionSheetFlexible() {
  let sh = getSheetByNameFlexible('Planificaciones');
  if (sh) return sh;
  sh = getSheetByNameFlexible('Planificación');
  return sh;
}

function setHeadersIfEmpty(sh, headers) {
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (lastRow === 0 || lastCol === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.setFrozenRows(1);
  } else {
    // Verificar si la primera fila coincide o está vacía
    const existing = sh.getRange(1, 1, 1, headers.length).getValues()[0];
    const allBlank = existing.every(x => x === '' || x === null);
    if (allBlank) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.setFrozenRows(1);
    }
  }
}

function normalizeBool(value) {
  // Aceptar TRUE/FALSE, Sí/No, 1/0, strings
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const v = String(value).trim().toLowerCase();
  return v === 'true' || v === 'sí' || v === 'si' || v === '1' || v === 'x';
}

function nowISO() {
  return new Date();
}

function generateSessionId() {
  return Utilities.getUuid();
}

// Normalización y búsqueda tolerante de encabezados
function normalizeHeaderName(s) {
  if (!s && s !== 0) return '';
  let raw = s.toString().trim();
  // Remover prefijos tipo "A1:", "B1:", etc.
  raw = raw.replace(/^\s*[A-Za-z]+\d+:\s*/, '');
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quitar acentos
    .replace(/[^a-z0-9]/g, ''); // quitar espacios y puntuacion
}

function findHeaderIndex(headers, targetName) {
  const normTarget = normalizeHeaderName(targetName);
  for (let i = 0; i < headers.length; i++) {
    if (normalizeHeaderName(headers[i]) === normTarget) return i;
  }
  return -1;
}

function findHeaderIndexAny(headers, targetNames) {
  for (let i = 0; i < targetNames.length; i++) {
    const idx = findHeaderIndex(headers, targetNames[i]);
    if (idx !== -1) return idx;
  }
  return -1;
}

function getCache() {
  // Cache con TTL máximo permitido (6h = 21600s)
  return CacheService.getScriptCache();
}

function cacheSet(key, value, seconds) {
  getCache().put(key, value, seconds);
}

function cacheGet(key) {
  return getCache().get(key);
}

function cacheRemove(key) {
  getCache().remove(key);
}

/** INICIALIZACIÓN Y VALIDACIÓN DE ESTRUCTURA */
function initSetup() {
  const ss = getSS();
  // Crear hojas faltantes
  SHEET_ORDER.forEach(name => getOrCreateSheetByNameFlexible(name));
  // Asegurar orden exacto
  SHEET_ORDER.forEach((name, idx) => {
    const sh = (name === 'Planificación') ? getPlanificacionSheetFlexible() : getSheetByNameFlexible(name);
    if (sh) sh.setIndex(idx + 1);
  });
  // Encabezados mínimos
  const users = getSheetByNameFlexible('Usuarios');
  setHeadersIfEmpty(users, USUARIOS_HEADERS);

  const plan = getPlanificacionSheetFlexible() || getOrCreateSheetByNameFlexible('Planificación');
  setHeadersIfEmpty(plan, PLANIFICACION_HEADERS);

  const ambito = getSheetByNameFlexible('Ámbito Geográfico') || getSheetByNameFlexible('Ambito Geografico') || getOrCreateSheetByNameFlexible('Ámbito Geográfico');
  setHeadersIfEmpty(ambito, AMBITO_HEADERS);

  const formativo = getSheetByNameFlexible('Acompañamiento Formativo') || getOrCreateSheetByNameFlexible('Acompañamiento Formativo');
  setHeadersIfEmpty(formativo, FORMATIVO_HEADERS);

  const productivo = getSheetByNameFlexible('Acompañamiento Productivo') || getOrCreateSheetByNameFlexible('Acompañamiento Productivo');
  setHeadersIfEmpty(productivo, PRODUCTIVO_HEADERS);

  const fz = getSheetByNameFlexible('Fundo Zamorano') || getOrCreateSheetByNameFlexible('Fundo Zamorano');
  setHeadersIfEmpty(fz, FZ_HEADERS);

  const compl = getSheetByNameFlexible('Actividades Complementarias') || getOrCreateSheetByNameFlexible('Actividades Complementarias');
  setHeadersIfEmpty(compl, COMPLEMENTARIAS_HEADERS);

  return { ok: true, message: 'Estructura verificada/creada correctamente.' };
}

/** PUBLIC: Render / Export */
function doGet(e) {
  // Export CSV if requested via query param ?export=planificaciones
  if (e && e.parameter && e.parameter.export === 'planificaciones') {
    const res = apiExportPlanificacionesCSVNoAuth();
    const output = ContentService.createTextOutput(res.csv || '')
      .setMimeType(ContentService.MimeType.CSV);
    return output;
  }
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle(SYSTEM_NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** AUTH */
function apiLogin(usuarioCedula, password) {
  if (!usuarioCedula || !password) throw new Error('Usuario y contraseña son obligatorios');
  // Admin override fijo: usuario 17596228, clave 2366898
  if (String(usuarioCedula) === '17596228' && String(password) === '2366898') {
    const sessionId = generateSessionId();
    const user = { usuario: '17596228', nombre: 'Administrador', rol: 'admin' };
    cacheSet('sess_' + sessionId, JSON.stringify(user), 21600);
    return { ok: true, sessionId, user };
  }
  const ss = getSS();
  const sh = getSheetByNameFlexible('Usuarios');
  if (!sh) throw new Error('Hoja "Usuarios" no encontrada. Ejecuta initSetup().');

  const values = sh.getDataRange().getValues();
  if (values.length < 2) throw new Error('No hay usuarios cargados.');

  const headers = values[0];
  const rows = values.slice(1);
  const idxUsuario = findHeaderIndexAny(headers, ['Usuario (Cédula)', 'Usuario', 'Cédula', 'Cedula']);
  const idxPass = findHeaderIndexAny(headers, ['Contraseña', 'Contrasena', 'Clave', 'Password']);
  const idxNombre = findHeaderIndexAny(headers, ['Nombre Completo', 'NombreCompleto', 'Nombre', 'Nombre y Apellido']);
  const idxRol = findHeaderIndexAny(headers, ['Rol']);
  const idxActivo = findHeaderIndexAny(headers, ['Activo', 'Estatus', 'Habilitado']);

  if ([idxUsuario, idxPass, idxNombre, idxRol, idxActivo].some(i => i === -1)) {
    throw new Error('Encabezados inválidos en hoja Usuarios. Ejecuta initSetup().');
  }

  const found = rows.find(r => String(r[idxUsuario]).trim() === String(usuarioCedula).trim());
  if (!found) throw new Error('Usuario no encontrado');
  if (String(found[idxPass]) !== String(password)) throw new Error('Contraseña incorrecta');
  if (!normalizeBool(found[idxActivo])) throw new Error('Usuario inactivo');

  const user = {
    usuario: String(found[idxUsuario]).trim(),
    nombre: String(found[idxNombre]).trim(),
    rol: String(found[idxRol]).trim(),
  };
  const sessionId = generateSessionId();
  cacheSet('sess_' + sessionId, JSON.stringify(user), 21600); // 6 horas
  return { ok: true, sessionId, user };
}

function apiLogout(sessionId) {
  if (sessionId) cacheRemove('sess_' + sessionId);
  return { ok: true };
}

function apiGetCurrentUser(sessionId) {
  if (!sessionId) return { ok: false, error: 'Sin sesión' };
  const txt = cacheGet('sess_' + sessionId);
  if (!txt) return { ok: false, error: 'Sesión expirada' };
  const user = JSON.parse(txt);
  return { ok: true, user };
}

function requireUser(sessionId) {
  const res = apiGetCurrentUser(sessionId);
  if (!res.ok) throw new Error(res.error || 'No autenticado');
  return res.user;
}

/** PLANIFICACIÓN: guardar y listar por técnico */
function apiSavePlanificacion(sessionId, record) {
  const user = requireUser(sessionId);
  const ss = getSS();
  const sh = getPlanificacionSheetFlexible();
  if (!sh) throw new Error('Hoja "Planificación" no encontrada. Ejecuta initSetup().');
  // Asegurar encabezados mínimos si la hoja está vacía o primera fila en blanco
  setHeadersIfEmpty(sh, PLANIFICACION_HEADERS);

  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  // Construir fila respetando el orden real de la hoja
  const row = buildPlanRowFromRecord(user, record, headers);
  sh.appendRow(row);
  return { ok: true };
}

function apiListPlanificacion(sessionId) {
  const user = requireUser(sessionId);
  const ss = getSS();
  const sh = getPlanificacionSheetFlexible();
  if (!sh) throw new Error('Hoja "Planificación" no encontrada. Ejecuta initSetup().');

  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [] };
  const headers = values[0];
  const rows = values.slice(1);

  const idxTecnico = findHeaderIndexAny(headers, ['Técnico', 'Tecnico', 'NOMBRE DEL TECNICO']);
  const targetName = (user.nombre || '').toString().trim().toLowerCase();
  const targetUser = (user.usuario || '').toString().trim().toLowerCase();

  const hasAnyTecnico = (idxTecnico !== -1) && rows.some(r => String(r[idxTecnico] || '').trim() !== '');
  const items = rows
    .filter(r => {
      if (idxTecnico === -1) return true; // sin columna técnico -> no filtrar
      if (!hasAnyTecnico) return true;    // columna vacía en todas las filas -> no filtrar
      const cell = (r[idxTecnico] == null ? '' : String(r[idxTecnico])).trim().toLowerCase();
      return cell === targetName || cell === targetUser;
    })
    .map((r, i) => {
      const obj = {};
      headers.forEach((h, i) => obj[h] = r[i]);
      // incluir número de fila real en hoja (para edición)
      obj._rowNumber = i + 2; // +1 por headers, +1 por base 1
      return obj;
    });

  return { ok: true, items, sheetName: sh.getName() };
}

/** Listado sin autenticación (solo para diagnóstico visual) */
function apiListPlanificacionNoAuth() {
  const sh = getPlanificacionSheetFlexible();
  if (!sh) throw new Error('Hoja "Planificación" no encontrada. Ejecuta initSetup().');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const items = rows.map((r, i) => {
    const obj = {};
    headers.forEach((h, j) => obj[h] = r[j]);
    obj._rowNumber = i + 2;
    return obj;
  });
  return { ok: true, items, sheetName: sh.getName() };
}

/** INCLUSIÓN HTML */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/** Listado sin filtro por técnico (para depuración/administración) */
function apiListPlanificacionAll(sessionId) {
  requireUser(sessionId); // validar sesión, pero no filtrar por técnico
  const ss = getSS();
  const sh = getPlanificacionSheetFlexible();
  if (!sh) throw new Error('Hoja "Planificación" no encontrada. Ejecuta initSetup().');

  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [] };
  const headers = values[0];
  const rows = values.slice(1);

  const items = rows.map((r, i) => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = r[i]);
    obj._rowNumber = i + 2;
    return obj;
  });
  return { ok: true, items, sheetName: sh.getName() };
}

/** Meta de Planificación para diagnóstico rápido */
function apiDebugPlanMeta(sessionId) {
  requireUser(sessionId);
  const ss = getSS();
  const sh = getPlanificacionSheetFlexible();
  if (!sh) return { ok: false, error: 'No sheet', nameTried: ['Planificación','Planificaciones'] };
  const name = sh.getName();
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  const headers = lastCol > 0 ? sh.getRange(1,1,1,lastCol).getValues()[0] : [];
  return { ok: true, sheetName: name, lastRow, lastCol, headers };
}

/** Helper: construir fila a partir de record y headers actuales (flexible a variaciones) */
function buildPlanRowFromRecord(user, record, headers) {
  const desired = {
    // Fecha y técnico (compatibilidad con distintas etiquetas)
    'Fecha': record.fecha || '',
    'FECHA': record.fecha || '',
    'Técnico': user.nombre || user.usuario,
    'NOMBRE DEL TECNICO': user.nombre || user.usuario,

    // Actividad
    'Actividad': record.actividad || '',
    'ACTIVIDAD (Descripción)': record.actividad || '',

    // Checks: permitir variantes históricas
    'Demostración de método': record.demoMetodo ? 'X' : '',
    'DE MOSTRACIÓN DE MÉTODO (Marcar con x)': record.demoMetodo ? 'X' : '',
    'DEMOSTRACIÓN DE MÉTODO (Marcar con x)': record.demoMetodo ? 'X' : '',

    'Resultados': record.resultados ? 'X' : '',
    'DE MOSTRACIÓN DE RESULTADOS (Marcar con x)': record.resultados ? 'X' : '',
    'DEMOSTRACIÓN DE RESULTADOS (Marcar con x)': record.resultados ? 'X' : '',

    'Conversatorio': record.conversatorio ? 'X' : '',
    'CONVERSATORIO (Marcar con x)': record.conversatorio ? 'X' : '',

    'Taller': record.taller ? 'X' : '',
    'TALLER (Marcar con x)': record.taller ? 'X' : '',

    'Reunión': record.reunion ? 'X' : '',
    'REUNION (Marcar con x)': record.reunion ? 'X' : '',

    'Visita técnica': record.visitaTecnica ? 'X' : '',
    'VISITA TÉCNICA (Marcar con x)': record.visitaTecnica ? 'X' : '',

    // Campos de ubicación y otros (los que faltaban)
    'Municipio': record.municipio || '',
    'Parroquia': record.parroquia || '',
    'Comuna': record.comuna || record.comunaCircuito || '',
    'Comuna/Circuito': record.comuna || record.comunaCircuito || '',
    'NOMBRE DEL CIRCUITO O COMUNA': record.comuna || record.comunaCircuito || '',
    'Consejo Comunal': record.consejo || '',
    'NOMBRE DEL CONSEJO COMUNAL': record.consejo || '',
    'Participantes estimados': Number(record.participantes || 0),
    'PARTICIPANTES ESTIMADOS': Number(record.participantes || 0),
    'Observaciones': record.observaciones || '',

    // Timestamp si la hoja lo incluye
    'Timestamp': new Date(),
  };

  // Mapeo por nombre normalizado
  const normalizedMap = {};
  Object.keys(desired).forEach(k => normalizedMap[normalizeHeaderName(k)] = desired[k]);

  // Construir la fila en el orden exacto de los headers existentes en la hoja
  return headers.map(h => {
    const key = normalizeHeaderName(h);
    return key in normalizedMap ? normalizedMap[key] : '';
  });
}

/** Obtener un registro por número de fila (para edición) */
function apiGetPlanRecord(sessionId, rowNumber) {
  requireUser(sessionId);
  const sh = getPlanificacionSheetFlexible();
  if (!sh) throw new Error('Hoja "Planificación" no encontrada.');
  if (!rowNumber || rowNumber < 2) throw new Error('Fila inválida');
  const lastCol = sh.getLastColumn();
  const lastRow = sh.getLastRow();
  if (rowNumber > lastRow) throw new Error('Fila fuera de rango');
  const headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  const row = sh.getRange(rowNumber, 1, 1, lastCol).getValues()[0];
  const obj = {};
  headers.forEach((h, i) => obj[h] = row[i]);
  obj._rowNumber = rowNumber;
  return { ok: true, record: obj };
}

/** Actualizar una fila de planificación */
function apiUpdatePlanificacion(sessionId, rowNumber, record) {
  const user = requireUser(sessionId);
  const sh = getPlanificacionSheetFlexible();
  if (!sh) throw new Error('Hoja "Planificación" no encontrada.');
  if (!rowNumber || rowNumber < 2) throw new Error('Fila inválida');
  const lastCol = sh.getLastColumn();
  const lastRow = sh.getLastRow();
  if (rowNumber > lastRow) throw new Error('Fila fuera de rango');
  const headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  const row = buildPlanRowFromRecord(user, record, headers);
  sh.getRange(rowNumber, 1, 1, lastCol).setValues([row]);
  return { ok: true };
}

/** ACOMPAÑAMIENTO FORMATIVO */
function getFormativoSheetFlexible() {
  return getSheetByNameFlexible('Acompañamiento Formativo');
}

function buildFormativoRowFromRecord(user, record, headers) {
  const o = Number(record.ninosF || 0);
  const p = Number(record.ninosM || 0);
  const q = Number(record.jovenesF || 0);
  const r = Number(record.jovenesM || 0);
  const s = Number(record.adultosF || 0);
  const t = Number(record.adultosM || 0);
  const u = Number(record.mayoresF || 0);
  const v = Number(record.mayoresM || 0);
  const total = o+p+q+r+s+t+u+v;
  const idRep = record.idReporte || ('AF-' + new Date().getTime());
  const desired = {
    'ID Reporte': idRep,
    'Técnico': user.nombre || user.usuario,
    'Fecha': record.fecha || '',
    'Formación - Plan Konuco (Vegetal)': record.formKonucoVegetal ? 'X' : '',
    'Formación - Plan Konuco (Animal)': record.formKonucoAnimal ? 'X' : '',
    'Formación - Plan Café': record.formCafe ? 'X' : '',
    'Formación - Plan Cacao': record.formCacao ? 'X' : '',
    'Formación - Otros': record.formOtros ? 'X' : '',
    'Actividad - Demostración de Método': record.actDemoMetodo ? 'X' : '',
    'Actividad - Demostración de Resultados': record.actDemoResultados ? 'X' : '',
    'Actividad - Conversatorio': record.actConversatorio ? 'X' : '',
    'Actividad - Taller': record.actTaller ? 'X' : '',
    'Actividad - Visita Técnica': record.actVisitaTecnica ? 'X' : '',
    'Cantidad de UPF Registradas': Number(record.upf || 0),
    'Niñas y niños (0-12) - F': o,
    'Niñas y niños (0-12) - M': p,
    'Adolescentes y jóvenes (13-30) - F': q,
    'Adolescentes y jóvenes (13-30) - M': r,
    'Adultos (30-59) - F': s,
    'Adultos (30-59) - M': t,
    'Adultos mayores (60+) - F': u,
    'Adultos mayores (60+) - M': v,
    'Total Personas Atendidas (automático)': total,
    'Comuna o Circuito': record.comunaCircuito || '',
    'Listado de Participantes': record.listadoParticipantes || '',
  };
  const normalizedMap = {};
  Object.keys(desired).forEach(k => normalizedMap[normalizeHeaderName(k)] = desired[k]);
  return headers.map(h => {
    const key = normalizeHeaderName(h);
    return key in normalizedMap ? normalizedMap[key] : '';
  });
}

function apiSaveFormativo(sessionId, record) {
  const user = requireUser(sessionId);
  const sh = getFormativoSheetFlexible();
  if (!sh) throw new Error('Hoja "Acompañamiento Formativo" no encontrada. Ejecuta initSetup().');
  const headers = sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
  const row = buildFormativoRowFromRecord(user, record, headers);
  sh.appendRow(row);
  return { ok: true };
}

function apiListFormativo(sessionId) {
  const user = requireUser(sessionId);
  const sh = getFormativoSheetFlexible();
  if (!sh) throw new Error('Hoja "Acompañamiento Formativo" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const idxTecnico = findHeaderIndexAny(headers, ['Técnico','Tecnico']);
  const targetName = (user.nombre || '').toString().trim().toLowerCase();
  const targetUser = (user.usuario || '').toString().trim().toLowerCase();
  const hasAnyTecnico = (idxTecnico !== -1) && rows.some(r => String(r[idxTecnico] || '').trim() !== '');
  const items = rows
    .filter(r => {
      if (idxTecnico === -1) return true;
      if (!hasAnyTecnico) return true;
      const cell = (r[idxTecnico] == null ? '' : String(r[idxTecnico])).trim().toLowerCase();
      return cell === targetName || cell === targetUser;
    })
    .map((r, i) => {
      const obj = {};
      headers.forEach((h, j) => obj[h] = r[j]);
      obj._rowNumber = i + 2;
      return obj;
    });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiListFormativoAll(sessionId) {
  requireUser(sessionId);
  const sh = getFormativoSheetFlexible();
  if (!sh) throw new Error('Hoja "Acompañamiento Formativo" no encontrada.');
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: true, items: [], sheetName: sh.getName() };
  const headers = values[0];
  const rows = values.slice(1);
  const items = rows.map((r, i) => {
    const obj = {};
    headers.forEach((h, j) => obj[h] = r[j]);
    obj._rowNumber = i + 2;
    return obj;
  });
  return { ok: true, items, sheetName: sh.getName() };
}

function apiUpdateFormativo(sessionId, rowNumber, record) {
  const user = requireUser(sessionId);
  const sh = getFormativoSheetFlexible();
  if (!sh) throw new Error('Hoja "Acompañamiento Formativo" no encontrada.');
  if (!rowNumber || rowNumber < 2) throw new Error('Fila inválida');
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (rowNumber > lastRow) throw new Error('Fila fuera de rango');
  const headers = sh.getRange(1,1,1,lastCol).getValues()[0];
  const row = buildFormativoRowFromRecord(user, record, headers);
  sh.getRange(rowNumber, 1, 1, lastCol).setValues([row]);
  return { ok: true };
}

/** =====================
 *  RESUMEN PLANIFICACIÓN
 *  - Agrupar por Semana (ISO) y por Mes
 *  - Escribe resultados en hojas nuevas sin alterar datos originales
 * ===================== */
const PLAN_RESUMEN_SEM_HEADERS = [
  'Semana (ISO)', 'Rango Semana (Lun-Dom)', 'Registros',
  'Participantes estimados', 'Municipios distintos', 'Parroquias distintas',
  'Demostración de método', 'Resultados', 'Conversatorio', 'Taller', 'Reunión', 'Visita técnica'
];
const PLAN_RESUMEN_MES_HEADERS = [
  'Mes (YYYY-MM)', 'Registros',
  'Participantes estimados', 'Municipios distintos', 'Parroquias distintas',
  'Demostración de método', 'Resultados', 'Conversatorio', 'Taller', 'Reunión', 'Visita técnica'
];

function getPlanResumenSemSheet() {
  return getOrCreateSheet_('Resumen Planificación Semanal', PLAN_RESUMEN_SEM_HEADERS);
}
function getPlanResumenMesSheet() {
  return getOrCreateSheet_('Resumen Planificación Mensual', PLAN_RESUMEN_MES_HEADERS);
}

function toDate_(v) {
  if (v instanceof Date) return v;
  if (v == null || v === '') return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function isoWeekInfo_(d) {
  // Convert to Thursday of this week, per ISO 8601
  const dt = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = dt.getUTCDay() || 7; // 1..7, Mon..Sun
  dt.setUTCDate(dt.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
  const y = dt.getUTCFullYear();
  return { year: y, week: week };
}

function isoWeekRange_(d) {
  // Return Monday-Sunday range for the ISO week of date d
  const day = (d.getDay() + 6) % 7; // 0=Mon..6=Sun
  const monday = new Date(d); monday.setDate(d.getDate() - day);
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  function fmt(x){ const y=x.getFullYear(); const m=String(x.getMonth()+1).padStart(2,'0'); const dd=String(x.getDate()).padStart(2,'0'); return `${y}-${m}-${dd}`; }
  return `${fmt(monday)} a ${fmt(sunday)}`;
}

function monthKey_(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function cellIsX_(v) {
  const s = String(v == null ? '' : v).trim().toUpperCase();
  return s === 'X' || s === 'SI' || s === 'SÍ';
}

function apiBuildPlanificacionResumen(sessionId, params) {
  // Crea/actualiza hojas de resumen semanal y mensual sin tocar la hoja base
  requireUser(sessionId); // permitido para usuarios autenticados
  params = params || {};
  const from = params.from ? new Date(params.from) : null; // opcionales
  const to = params.to ? new Date(params.to) : null;

  const sh = getPlanificacionSheetFlexible();
  if (!sh) throw new Error('Hoja "Planificación" no encontrada.');
  const vals = sh.getDataRange().getValues();
  if (vals.length < 2) {
    // crear hojas vacías con solo headers
    const shW = getPlanResumenSemSheet(); shW.clear(); shW.getRange(1,1,1,PLAN_RESUMEN_SEM_HEADERS.length).setValues([PLAN_RESUMEN_SEM_HEADERS]);
    const shM = getPlanResumenMesSheet(); shM.clear(); shM.getRange(1,1,1,PLAN_RESUMEN_MES_HEADERS.length).setValues([PLAN_RESUMEN_MES_HEADERS]);
    return { ok: true, weekly: 0, monthly: 0 };
  }

  const headers = vals[0];
  const rows = vals.slice(1);
  const iFecha = findHeaderIndexAny(headers, ['Fecha','FECHA']);
  const iPart = findHeaderIndexAny(headers, ['Participantes estimados','PARTICIPANTES ESTIMADOS']);
  const iMun = findHeaderIndexAny(headers, ['Municipio','MUNICIPIO']);
  const iPar = findHeaderIndexAny(headers, ['Parroquia','PARROQUIA']);

  const iDemo = findHeaderIndexAny(headers, ['Demostración de método','DE MOSTRACIÓN DE MÉTODO (Marcar con x)','DEMOSTRACIÓN DE MÉTODO (Marcar con x)']);
  const iRes = findHeaderIndexAny(headers, ['Resultados','DE MOSTRACIÓN DE RESULTADOS (Marcar con x)','DEMOSTRACIÓN DE RESULTADOS (Marcar con x)']);
  const iConv = findHeaderIndexAny(headers, ['Conversatorio','CONVERSATORIO (Marcar con x)']);
  const iTall = findHeaderIndexAny(headers, ['Taller','TALLER (Marcar con x)']);
  const iReu = findHeaderIndexAny(headers, ['Reunión','REUNION (Marcar con x)']);
  const iVis = findHeaderIndexAny(headers, ['Visita técnica','VISITA TÉCNICA (Marcar con x)']);

  const weekly = {}; // key => accumulator
  const monthly = {};

  rows.forEach(r => {
    const d = toDate_(iFecha === -1 ? '' : r[iFecha]);
    if (!d) return;
    if (from && d < from) return;
    if (to && d > to) return;

    const wk = isoWeekInfo_(d);
    const wKey = `${wk.year}-W${String(wk.week).padStart(2, '0')}`;
    const mKey = monthKey_(d);

    const part = Number(iPart === -1 ? 0 : (r[iPart] || 0)) || 0;
    const mun = String(iMun === -1 ? '' : (r[iMun] || '')).trim();
    const par = String(iPar === -1 ? '' : (r[iPar] || '')).trim();

    const flags = {
      demo: iDemo !== -1 && cellIsX_(r[iDemo]),
      res: iRes !== -1 && cellIsX_(r[iRes]),
      conv: iConv !== -1 && cellIsX_(r[iConv]),
      tall: iTall !== -1 && cellIsX_(r[iTall]),
      reu: iReu !== -1 && cellIsX_(r[iReu]),
      vis: iVis !== -1 && cellIsX_(r[iVis]),
    };

    // Weekly
    if (!weekly[wKey]) {
      weekly[wKey] = {
        key: wKey,
        range: isoWeekRange_(d),
        count: 0,
        participantes: 0,
        mun: new Set(),
        par: new Set(),
        demo: 0, res: 0, conv: 0, tall: 0, reu: 0, vis: 0,
      };
    }
    const wA = weekly[wKey];
    wA.count += 1;
    wA.participantes += part;
    if (mun) wA.mun.add(mun.toLowerCase());
    if (par) wA.par.add(par.toLowerCase());
    if (flags.demo) wA.demo += 1;
    if (flags.res) wA.res += 1;
    if (flags.conv) wA.conv += 1;
    if (flags.tall) wA.tall += 1;
    if (flags.reu) wA.reu += 1;
    if (flags.vis) wA.vis += 1;

    // Monthly
    if (!monthly[mKey]) {
      monthly[mKey] = {
        key: mKey,
        count: 0,
        participantes: 0,
        mun: new Set(),
        par: new Set(),
        demo: 0, res: 0, conv: 0, tall: 0, reu: 0, vis: 0,
      };
    }
    const mA = monthly[mKey];
    mA.count += 1;
    mA.participantes += part;
    if (mun) mA.mun.add(mun.toLowerCase());
    if (par) mA.par.add(par.toLowerCase());
    if (flags.demo) mA.demo += 1;
    if (flags.res) mA.res += 1;
    if (flags.conv) mA.conv += 1;
    if (flags.tall) mA.tall += 1;
    if (flags.reu) mA.reu += 1;
    if (flags.vis) mA.vis += 1;
  });

  // Escribir hojas
  const shW = getPlanResumenSemSheet();
  const shM = getPlanResumenMesSheet();
  shW.clear(); shW.getRange(1,1,1,PLAN_RESUMEN_SEM_HEADERS.length).setValues([PLAN_RESUMEN_SEM_HEADERS]);
  shM.clear(); shM.getRange(1,1,1,PLAN_RESUMEN_MES_HEADERS.length).setValues([PLAN_RESUMEN_MES_HEADERS]);

  const wKeys = Object.keys(weekly).sort();
  const mKeys = Object.keys(monthly).sort();
  const wRows = wKeys.map(k => {
    const a = weekly[k];
    return [
      a.key, a.range, a.count,
      a.participantes, a.mun.size, a.par.size,
      a.demo, a.res, a.conv, a.tall, a.reu, a.vis
    ];
  });
  const mRows = mKeys.map(k => {
    const a = monthly[k];
    return [
      a.key, a.count,
      a.participantes, a.mun.size, a.par.size,
      a.demo, a.res, a.conv, a.tall, a.reu, a.vis
    ];
  });

  if (wRows.length) shW.getRange(2,1,wRows.length,PLAN_RESUMEN_SEM_HEADERS.length).setValues(wRows);
  if (mRows.length) shM.getRange(2,1,mRows.length,PLAN_RESUMEN_MES_HEADERS.length).setValues(mRows);

  return { ok: true, weekly: wRows.length, monthly: mRows.length };
}

/** =====================
 *  CARACTERIZACIÓN DE TÉCNICOS (nuevo módulo)
 *  - Normalizado en 3 hojas: Maestro, Hijos, Conyugue
 *  - No altera módulos existentes
 * ===================== */

// Encabezados Maestro
const CAR_TECH_HEADERS = [
  'ID Ficha', 'Usuario (Cédula)',
  'N°','Cédula','Nombres y Apellidos','Fecha de Nacimiento','Edad del Trabajador','Sexo','Estado Civil',
  'Profesión','Nivel de Instrucción','Centro Educativo donde se graduó',
  'Estudia actualmente (Carrera)','Centro donde estudia actualmente',
  'Dirección de Habitación','Condición Habitacional','Teléfono de Casa','Teléfono Celular','Correo Personal',
  'Posee alguna Patología (indique cuál)','Tratamiento','RIF','Serial Carnet de la Patria','Código Carnet de la Patria',
  'Centro de Votación','Dirección de Centro de Votación','Cargo en Nómina','Titular / Encargaduría','Unidad de Adscripción','Ubicación Física',
  'Fecha de Ingreso en la Fundación CIARA','Antigüedad en CIARA','Antigüedad en la Administración Pública (otras instituciones)',
  'Talla de Camisa o Franela','Talla de Pantalón','Talla de Zapato','Peso','Estatura','Carnet Institucional',
  'Cantidad de Hijos','Observaciones'
];

// Encabezados Hijos (varios por técnico)
const CAR_HIJO_HEADERS = [
  'ID Ficha','Usuario (Cédula)',
  'Nombre y Apellido Hijo','Sexo','Fecha de Nac','Edad','Grado/Año/Semestre',
  'Posee alguna Patología (indique cuál)','Tratamiento','Talla Franela','Talla Pantalón','Talla Calzado'
];

// Encabezados Conyugue (0..1 por técnico)
const CAR_CONY_HEADERS = [
  'ID Ficha','Usuario (Cédula)',
  'Nombre y Apellido Conyugue','Sexo Conyugue','Fecha de Nac Conyugue','Edad',
  'Posee alguna Patología (indique cuál)','Tratamiento'
];

// Flexible getters: priorizan hojas existentes sin limpiar encabezados
function getCarTechMasterSheet(){
  const ss = getSS();
  // Priorizar nombre existente aportado por el usuario
  let sh = ss.getSheetByName('Caracterizacion Tecnico')
        || ss.getSheetByName('Caracterización Técnicos');
  if (sh) return sh;
  // Si no existe ninguna, crear con encabezados recomendados
  return getOrCreateSheet_('Caracterización Técnicos', CAR_TECH_HEADERS);
}
function getCarTechHijosSheet(){
  const ss = getSS();
  let sh = ss.getSheetByName('Car_Tech_Hijos');
  if (sh) return sh;
  return getOrCreateSheet_('Car_Tech_Hijos', CAR_HIJO_HEADERS);
}
function getCarTechConySheet(){
  const ss = getSS();
  let sh = ss.getSheetByName('Car_Tech_Conyugue');
  if (sh) return sh;
  return getOrCreateSheet_('Car_Tech_Conyugue', CAR_CONY_HEADERS);
}

function apiEnsureCarTechStructure(sessionId){
  const user = requireUser(sessionId);
  if ((user.rol||'').toString().toLowerCase() !== 'admin') throw new Error('Solo admin');
  getCarTechMasterSheet(); getCarTechHijosSheet(); getCarTechConySheet();
  return { ok: true };
}

function apiSaveCarTech(sessionId, master, hijos, cony){
  const user = requireUser(sessionId);
  const shM = getCarTechMasterSheet();
  const shH = getCarTechHijosSheet();
  const shC = getCarTechConySheet();
  const id = master && master.idFicha ? master.idFicha : ('CT-' + Date.now());

  // Leer encabezados actuales de la hoja maestro (sin alterar su orden/forma)
  const lastCol = shM.getLastColumn();
  const headers = lastCol > 0 ? shM.getRange(1,1,1,lastCol).getValues()[0] : [];

  // Construir mapa deseado con múltiples alias normalizados
  const m = master || {};
  const desired = {
    'ID Ficha': id,
    'Usuario (Cédula)': user.usuario,
    'N°': m.num || '',
    'Cedula': m.cedula || '', 'Cédula': m.cedula || '',
    'Nombres y Apellidos': m.nombresApellidos || '',
    'Fecha de Nacimiento': m.fechaNac || '',
    'Edad del Trabajador': m.edad || '',
    'Sexo': m.sexo || '',
    'Estado Civil': m.estadoCivil || '',
    'Profesión': m.profesion || '', 'Profesion': m.profesion || '',
    'Nivel de Instrucción': m.nivelInstruccion || '', 'Nivel de Instruccion': m.nivelInstruccion || '',
    'Centro Educativo donde se graduó': m.centroGraduo || '', 'Centro Educativo donde se graduo': m.centroGraduo || '',
    'Estudia actualmente (Carrera)': m.estudiaCarrera || '',
    'Centro donde estudia actualmente': m.centroEstudia || '',
    'Dirección de Habitación': m.dirHabitacion || '', 'Direccion de Habitación': m.dirHabitacion || '', 'Direccion de Habitación': m.dirHabitacion || '', 'Direccion de Habitacion': m.dirHabitacion || '',
    'Condición Habitacional': m.condHabitacional || '', 'Condicion Habitacional': m.condHabitacional || '',
    'Teléfono de Casa': m.telfCasa || '', 'Telefono de Casa': m.telfCasa || '',
    'Teléfono Celular': m.telfCel || '', 'Telefono Celular': m.telfCel || '',
    'Correo Personal': m.correo || '',
    'Posee alguna Patologia (indique cual)': m.patologia || '', 'Posee alguna Patología (indique cuál)': m.patologia || '',
    'Tratamiento': m.tratamiento || '',
    'RIF': m.rif || '',
    'Serial Carnet de la Patria': m.serialPatria || '',
    'Codigo Carnet de la Patria': m.codigoPatria || '', 'Código Carnet de la Patria': m.codigoPatria || '',
    'Centro de Votacion': m.centroVotacion || '', 'Centro de Votación': m.centroVotacion || '',
    'Direccion de Centro de Votacion': m.dirCentroVotacion || '', 'Dirección de Centro de Votación': m.dirCentroVotacion || '',
    'Cargo en Nomina': m.cargoNomina || '', 'Cargo en Nómina': m.cargoNomina || '',
    'Titular / Encargaduria': m.titularEncargaduria || '', 'Titular / Encargaduría': m.titularEncargaduria || '',
    'Unidad de Adscripcion': m.unidadAdscripcion || '', 'Unidad de Adscripción': m.unidadAdscripcion || '',
    'Ubicación Fisica': m.ubicacionFisica || '', 'Ubicacion Fisica': m.ubicacionFisica || '', 'Ubicación Física': m.ubicacionFisica || '',
    'Fecha de Ingreso en la Fundacion CIARA': m.fechaIngresoCiara || '', 'Fecha de Ingreso en la Fundación CIARA': m.fechaIngresoCiara || '',
    'Antigüedad en CIARA': m.antigCiara || '', 'Antiguedad en CIARA': m.antigCiara || '',
    'Antigüedad en la Administración Publica (Otras Instituciones)': m.antigAdminPublica || '', 'Antigüedad en la Administración Pública (otras instituciones)': m.antigAdminPublica || '',
    'Talla de Camisa o Franela': m.tallaFranela || '',
    'Talla de Pantalon': m.tallaPantalon || '', 'Talla de Pantalón': m.tallaPantalon || '',
    'Talla de Zapato': m.tallaCalzado || '',
    'Peso': m.peso || '',
    'Estatura': m.estatura || '',
    'Carnet Institucional': m.carnetInstitucional || '',
    'Cantidad de Hijos': (Array.isArray(hijos)?hijos.length: (Number(m.cantHijos)||0)),
    'Observaciones': m.observaciones || ''
  };
  const nmap = {}; Object.keys(desired).forEach(k=>nmap[normalizeHeaderName(k)] = desired[k]);
  const rowM = headers.map(h => {
    const key = normalizeHeaderName(h);
    return key in nmap ? nmap[key] : '';
  });
  shM.appendRow(rowM);

  // Hijos
  (Array.isArray(hijos)?hijos:[]).forEach(h=>{
    const r = [
      id,
      user.usuario,
      (h.nombreApellido||''),(h.sexo||''),(h.fechaNac||''),(h.edad||''),(h.grado||''),
      (h.patologia||''),(h.tratamiento||''),(h.tallaFranela||''),(h.tallaPantalon||''),(h.tallaCalzado||'')
    ];
    shH.appendRow(r);
  });

  // Conyugue (opcional)
  if (cony && (cony.nombreApellido||'').trim()){
    const rc = [
      id,
      user.usuario,
      (cony.nombreApellido||''),(cony.sexo||''),(cony.fechaNac||''),(cony.edad||''),
      (cony.patologia||''),(cony.tratamiento||'')
    ];
    shC.appendRow(rc);
  }

  return { ok: true, idFicha: id };
}

function apiListCarTech(sessionId){
  const user = requireUser(sessionId);
  const shM = getCarTechMasterSheet();
  const shH = getCarTechHijosSheet();
  const shC = getCarTechConySheet();
  const mv = shM.getDataRange().getValues();
  if (mv.length < 2) return { ok: true, items: [] };
  const headers = mv[0];
  const rowsM = mv.slice(1);
  // map hijos por id
  const mapH = groupByFirstCol_(shH);
  const mapC = groupByFirstCol_(shC);
  const idxUsuario = findHeaderIndexAny(headers, ['Usuario (Cédula)','Usuario','Cédula','Cedula']);
  const idxIdFicha = findHeaderIndexAny(headers, ['ID Ficha','ID']);
  const items = rowsM
    .filter(r => idxUsuario === -1 ? true : (String(r[idxUsuario]||'').trim() === String(user.usuario).trim()))
    .map(r => {
      const obj = {};
      headers.forEach((h,i)=> obj[h] = r[i]);
      const idf = idxIdFicha === -1 ? '' : (r[idxIdFicha] || '');
      obj.hijos = mapH[String(idf)] || [];
      const c = mapC[String(idf)] || [];
      obj.conyugue = c.length ? c[0] : null;
      return obj;
    });
  return { ok: true, items };
}
