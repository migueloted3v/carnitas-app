/**
 * Carnitas App — servicio web (Google Apps Script)
 * Versión: 2.17.0
 *
 * Vive pegado a la hoja "Carnitas Ventas" (Extensiones → Apps Script).
 * La app y el tablero le mandan y le piden datos con una clave; así la app
 * ya no necesita iniciar sesión con Google.
 *
 * Primera vez:
 *   1. Pega este archivo completo en el editor de Apps Script.
 *   2. Ejecuta la función crearClave() y copia la clave del registro.
 *   3. Implementar → Nueva implementación → Aplicación web
 *      (Ejecutar como: Yo · Quién tiene acceso: Cualquier persona).
 *   4. Pega la URL /exec y la clave en ⚙ Ajustes de la app.
 *
 * Mantenimiento (se ejecutan a mano desde el editor, una sola vez):
 *   - ajustarZonaHoraria()  pone la hoja en hora de Ciudad de México.
 *   - revisarSurtido()      simulación: dice cuántos renglones de Surtido se juntarían, sin tocar nada.
 *   - consolidarSurtido()   hace un respaldo de la hoja y junta cada Surtido repartido en un solo renglón.
 */

const SCRIPT_VERSION = '2.17.0';
const TZ = 'America/Mexico_City'; // respaldo si la hoja no tiene zona horaria

// Las fechas se leen y escriben SIEMPRE con la zona horaria de la propia hoja
// (Archivo → Configuración). Así la hora que ves en la celda es la misma que
// recibe la app, sin importar si la fecha la capturó la app o tú a mano.
let _tzHoja = null;
function tzHoja() {
  if (!_tzHoja) _tzHoja = SpreadsheetApp.getActive().getSpreadsheetTimeZone() || TZ;
  return _tzHoja;
}

// Pestañas que se pueden escribir y leer desde la app, con su encabezado oficial.
// Si una pestaña ya existe con menos columnas, se agregan las que falten al final
// (nunca se mueven ni se borran columnas existentes).
const HOJAS = {
  // Categoría 'Regalo' = cortesía: Total es lo que vale, no lo que se cobró (no cuenta como venta). Nota = motivo.
  // Combo = nombre del combo cuando el renglón es parte de uno: el precio del combo se reparte entre sus
  // productos según su precio normal (Precio unitario sigue siendo el normal; Total es lo que tocó del combo).
  Ventas:         ['Fecha','Ticket','Categoría','Producto','Modo','Cantidad','Precio unitario','Total','Método de pago','Nota','Combo'],
  Insumos:        ['Fecha','Categoría','Producto','Cantidad','Tipo','Precio unitario','Costo total','Proveedor'],
  Gastos:         ['Fecha','Categoría','Descripción','Monto','Proveedor'],
  Sueldos:        ['Fecha','Nombre','Puesto','Días trabajados','Monto pagado'],
  VentasPerdidas: ['Fecha','Categoría','Kilos estimados','Motivo','Monto estimado','Piezas estimadas'],
  // Estado: vacío o 'Se vende' · 'Pausada' · 'Ya no'. Solo oculta el producto de la captura; el historial no cambia.
  Precios:        ['Producto','Precio','Precio medio','Precio cuarto','Estado','Estado desde'],
  Cuenta:         ['Campo','Valor'],
  Cotizaciones:   ['Folio','ID','Creada','Actualizada','Estado','Cliente','WhatsApp','Ocasión','Fecha evento','Horario',
                   'Ubicación','Zona','Personas','Precio por persona','Extras','Cazo','Facturar','Subtotal','IVA','Total',
                   'Anticipo','Saldo','Costo estimado','Margen estimado','Válida hasta','Anticipo pagado','Método anticipo',
                   'Fecha anticipo','Saldo pagado','Método saldo','Fecha saldo','Motivo rechazo','Ticket venta','Notas'],
  // Días de asueto (festivos, puentes, vacaciones) que mueven la venta del fin de semana.
  // Un renglón por periodo. La app los usa para el pronóstico semanal.
  // Impacto estimado (%) = el que decide el dueño. Real (%) = lo que dieron los datos al revisarlo.
  Asuetos:        ['Fecha inicio','Fecha fin','Nombre','Tipo','Impacto estimado (%)','Considerar','Notas','ID','Actualizado',
                   'Efecto','Repetir','Fuente','Real (%)','Revisado'],
  // Cierre del fin de semana: carne cocida que sobró (para afinar el siguiente pedido)
  Cierres:        ['Fecha','Carne sobrante (kg)','Notas'],
  // Cierre del día (v2.15): un renglón por producto y día. Lo preparado sale de la olla, la masa o los kilos comprados;
  // Vendido es lo que salió en Ventas (incluye cortesías). Lo que sobró se reparte en: Se usa o se guarda (sábado: pasa al
  // domingo; domingo: se guarda) · Equipo (comida del equipo) · Se regaló (gordas) · Merma (se tiró).
  // El renglón "Tacos de cortesía" guarda en Vendido cuántos se dieron (1 por cada venta de más de $50).
  // ID = fecha|producto. Volver a guardar el mismo día reemplaza sus renglones.
  CierreDia:      ['Fecha','Producto','Unidad','Preparado','Vendido','Se usa o se guarda','Equipo','Se regaló','Merma','Notas','ID','Actualizado'],
  // Pedidos para recoger: un renglón por pedido. Al entregarlo se vuelve venta normal
  // (renglones en Ventas con el folio como ticket). Detalle = renglones de la venta en JSON.
  // Revisión semanal de Insumos y Sueldos: marca que algo NO se compró o alguien NO trabajó esa semana,
  // para que deje de salir como pendiente sin inventar un monto. Semana = viernes de la semana de negocio.
  // Estado: 'No se compró' · 'No trabajó' · 'Pendiente' (deshace). Gana el último renglón de cada semana y concepto.
  Revision:       ['Semana','Concepto','Estado','Nota','Fecha'],
  // Costo por unidad de cada producto (kg, pieza, litro). Fuente: 'Auto' (calculado de Insumos y Ventas de
  // las últimas semanas completas) o 'Manual' (lo fijó el dueño y no se pisa). La app reescribe la tabla completa.
  Costos:         ['Producto','Categoría','Unidad','Costo','Fuente','Costo auto','Semanas','Actualizado','Notas'],
  // Combos por temporada: un renglón por combo. Vigente si hoy está entre Inicio y Fin (Fin vacío = siempre)
  // y Estado = 'Activo'. Costo y Margen son los del momento en que se guardó.
  Combos:         ['ID','Nombre','Inicio','Fin','Precio','Precio sugerido','Tipo de precio','Estado','Costo','Margen (%)',
                   'Precio normal','Productos','Creado','Actualizado'],
  // Productos de cada combo (formato largo: un renglón por producto)
  ComboDetalle:   ['ID combo','Combo','Categoría','Producto','Modo','Cantidad','Precio normal','Costo'],
  Pedidos:        ['Folio','ID','Creado','Actualizado','Estado','Cliente','Teléfono','Fecha recoger','Hora','Tomó',
                   'Productos','Detalle','Kg carne','Total','Forma de pago','Abono','Método abono','Fecha abono',
                   'Saldo','Método saldo','Fecha entrega','Ticket venta','Notas','Motivo']
};

// Cortes que se cocinan: los que cuentan para el pedido de carne (sin manteca, pellet ni cuero)
const CORTES_COCCION = ['Pierna','Nuca','Aldilla','Costilla','Buche','Maciza','Chamorro','Codillo'];

// Productos de la categoría Carne en la app (para contar la carne regalada en cortesías)
const CARNE_VENTA = ['Surtido','Maciza','Pierna','Chamorro','Buche','Aldilla','Nuca','Costilla','Cuerito'];

// Renglones que se crean en la pestaña Cuenta (el valor lo llenas tú en la hoja)
const CAMPOS_CUENTA = ['CLABE','Beneficiario','Institución','Celular (Dimo)'];

/* ---------- Configuración inicial ---------- */

/** Ejecútala una sola vez desde el editor. Genera la clave y la muestra en el registro. */
function crearClave() {
  const props = PropertiesService.getScriptProperties();
  let clave = props.getProperty('APP_KEY');
  if (!clave) {
    clave = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
    props.setProperty('APP_KEY', clave);
  }
  Logger.log('Tu clave de acceso es: ' + clave);
  return clave;
}

/** Úsala solo si crees que alguien más conoce tu clave. Después actualízala en la app. */
function cambiarClave() {
  PropertiesService.getScriptProperties().deleteProperty('APP_KEY');
  return crearClave();
}

/* ---------- Entrada web ---------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    validarClave(p.key);
    switch (p.action) {
      case 'ping':     return responder({ ok: true, version: SCRIPT_VERSION, tz: tzHoja(), hoja: SpreadsheetApp.getActive().getName() });
      case 'precios':  return responder({ ok: true, filas: leer('Precios') });
      case 'insumos':  return responder({ ok: true, filas: leer('Insumos') });
      case 'cuenta':   return responder({ ok: true, filas: leer('Cuenta') });
      case 'cotizaciones': return responder({ ok: true, columnas: HOJAS.Cotizaciones, filas: leer('Cotizaciones') });
      case 'pedidos':  return responder({ ok: true, columnas: HOJAS.Pedidos, filas: leer('Pedidos'), tomadores: nombresSueldos_() });
      case 'asuetos':  return responder({ ok: true, columnas: HOJAS.Asuetos, filas: leerAsuetos_() });
      case 'semanal':  return responder({ ok: true, semanas: ventasSemanales(p.desde) });
      case 'rango':    return responder({ ok: true, datos: porRango(p.desde, p.hasta) });
      case 'ventas':   return responder({ ok: true, filas: ventasPorFechas(p.fechas), perdidas: ventasPorFechas(p.fechas, 'VentasPerdidas') });
      case 'perdidas': return responder({ ok: true, filas: perdidasDesde_(p.desde) });
      case 'cierres':  return responder({ ok: true, filas: cierresDesde_(p.desde) });
      case 'combos':   return responder({ ok: true, combos: leerObjetos_('Combos'), detalle: leerObjetos_('ComboDetalle'), costos: leerObjetos_('Costos') });
      case 'todo':     return responder({ ok: true, version: SCRIPT_VERSION, tz: tzHoja(), datos: leerTodo() });
      default:         return responder({ ok: false, error: 'Acción no reconocida' });
    }
  } catch (err) {
    return responder({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  let body = {};
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    validarClave(body.key);
    if (body.action === 'append')       return responder(agregarFilas(body));
    if (body.action === 'initPrecios')  return responder(inicializarPrecios(body.precios));
    if (body.action === 'initCuenta')   return responder(inicializarCuenta());
    if (body.action === 'guardarCotizacion') return responder(guardarCotizacion(body.cot));
    if (body.action === 'guardarPedido')     return responder(guardarPedido(body.ped));
    if (body.action === 'guardarEstados')    return responder(guardarEstados(body.estados));
    if (body.action === 'editarSueldo')      return responder(editarSueldo(body));
    if (body.action === 'editarFila')        return responder(editarFila(body));
    if (body.action === 'editarTicket')      return responder(editarTicket(body));
    if (body.action === 'guardarCombo')      return responder(guardarCombo(body.combo));
    if (body.action === 'guardarCostos')     return responder(guardarCostos(body.costos));
    if (body.action === 'guardarCierreDia')  return responder(guardarCierreDia(body));
    if (body.action === 'guardarAsuetos')    return responder(guardarAsuetos(body.asuetos, body.borrar));
    return responder({ ok: false, error: 'Acción no reconocida' });
  } catch (err) {
    return responder({ ok: false, error: String(err.message || err) });
  }
}

/* ---------- Escritura ---------- */

/**
 * Agrega filas a una pestaña. Cada envío trae un id único: si la app reintenta
 * un envío que sí llegó (se cortó la señal antes de recibir la respuesta),
 * no se duplica.
 */
function agregarFilas(body) {
  const hoja = body.sheet;
  const filas = body.rows;
  if (!HOJAS[hoja]) throw new Error('Pestaña no permitida: ' + hoja);
  if (!Array.isArray(filas) || filas.length === 0) return { ok: true, agregadas: 0 };

  const cache = CacheService.getScriptCache();
  const idKey = body.id ? 'env_' + body.id : null;
  if (idKey && cache.get(idKey)) return { ok: true, agregadas: 0, duplicado: true };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    return escribirFilas_(hoja, filas, idKey);
  } finally {
    lock.releaseLock();
  }
}

/** Escribe las filas al final de la pestaña. Quien la llama ya tiene el candado. */
function escribirFilas_(hoja, filas, idKey) {
  const cache = CacheService.getScriptCache();
  if (idKey && cache.get(idKey)) return { ok: true, agregadas: 0, duplicado: true };
  const sh = asegurarHoja(hoja);
  const ancho = Math.max(HOJAS[hoja].length, ...filas.map(f => f.length));
  const normalizadas = filas.map(f => {
    const r = f.slice(0, ancho);
    while (r.length < ancho) r.push('');
    return r;
  });
  const inicio = sh.getLastRow() + 1;
  sh.getRange(inicio, 1, normalizadas.length, ancho).setValues(normalizadas);
  // Las fechas llegan como texto "aaaa-mm-dd hh:mm:ss"; se convierten a fecha real
  const col = sh.getRange(inicio, 1, normalizadas.length, 1);
  col.setValues(col.getValues().map(([v]) => [aFecha(v)]));
  if (idKey) cache.put(idKey, '1', 21600); // 6 horas
  return { ok: true, agregadas: normalizadas.length };
}

/**
 * Prepara la pestaña Precios para precios por kilo, medio y cuarto.
 * precios = { Producto: [kilo, medio, cuarto], ... }
 * - Agrega las columnas "Precio medio" y "Precio cuarto" si faltan.
 * - Llena medio y cuarto solo donde estén vacíos (no pisa lo que ya capturaste).
 * - El precio por kilo solo se cambia si todavía tiene el valor provisional de 380.
 * - Agrega los productos que falten (por ejemplo, Surtido).
 */
function inicializarPrecios(precios) {
  precios = precios || {};
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = asegurarHoja('Precios');
    const n = Math.max(sh.getLastRow() - 1, 0);
    const filas = n ? sh.getRange(2, 1, n, 4).getValues() : [];
    const vistos = {};
    let cambios = 0;
    filas.forEach(r => {
      const nombre = String(r[0]).trim();
      const p = precios[nombre];
      vistos[nombre] = true;
      if (!p) return;
      if (Number(r[1]) === 380 && p[0] !== 380) { r[1] = p[0]; cambios++; }
      if (r[2] === '' && p[1] !== '' && p[1] != null) { r[2] = p[1]; cambios++; }
      if (r[3] === '' && p[2] !== '' && p[2] != null) { r[3] = p[2]; cambios++; }
    });
    if (filas.length) sh.getRange(2, 1, filas.length, 4).setValues(filas);
    const nuevos = Object.keys(precios).filter(k => !vistos[k]).map(k => [k, precios[k][0], precios[k][1] ?? '', precios[k][2] ?? '']);
    if (nuevos.length) sh.getRange(sh.getLastRow() + 1, 1, nuevos.length, 4).setValues(nuevos);
    return { ok: true, cambios: cambios, agregados: nuevos.map(r => r[0]) };
  } finally {
    lock.releaseLock();
  }
}

/** Crea la pestaña Cuenta con sus campos vacíos. Si ya tiene datos, no la toca. */
function inicializarCuenta() {
  const sh = asegurarHoja('Cuenta');
  if (sh.getLastRow() > 1) return { ok: true, creada: false };
  sh.getRange(2, 1, CAMPOS_CUENTA.length, 2).setValues(CAMPOS_CUENTA.map(c => [c, '']));
  sh.getRange(2, 2, CAMPOS_CUENTA.length, 1).setNumberFormat('@'); // CLABE y celular como texto, sin notación científica
  return { ok: true, creada: true };
}

function asegurarHoja(nombre) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(nombre);
  const enc = HOJAS[nombre];
  if (!sh) {
    sh = ss.insertSheet(nombre);
    sh.getRange(1, 1, 1, enc.length).setValues([enc]);
    sh.setFrozenRows(1);
    return sh;
  }
  const ultimaCol = Math.max(sh.getLastColumn(), 1);
  const actual = sh.getRange(1, 1, 1, ultimaCol).getValues()[0];
  if (actual.length < enc.length || actual.some((v, i) => i < enc.length && v === '')) {
    // Completa encabezados faltantes sin mover los existentes
    const nuevo = enc.map((h, i) => (actual[i] !== undefined && actual[i] !== '') ? actual[i] : h);
    sh.getRange(1, 1, 1, nuevo.length).setValues([nuevo]);
  }
  // Migración de VentasPerdidas: "Corte deseado" pasa a "Categoría"
  if (nombre === 'VentasPerdidas' && sh.getRange(1, 2).getValue() === 'Corte deseado') {
    sh.getRange(1, 2).setValue('Categoría');
  }
  return sh;
}

/* ---------- Cotizaciones ---------- */

// Columnas de Cotizaciones que son fecha (se guardan como fecha real en la hoja)
const COT_FECHAS = ['Creada','Actualizada','Fecha evento','Válida hasta','Fecha anticipo','Fecha saldo'];

/**
 * Crea o actualiza una cotización (un renglón por cotización, se busca por ID).
 * - La primera vez que llega se le asigna el folio COT-AA-#### (consecutivo por año).
 * - Reenviar la misma cotización no la duplica: se sobreescribe su renglón.
 * - Si trae convertir: true y aún no tiene venta, agrega un renglón en Ventas con el
 *   folio como ticket, en la fecha del evento, por el subtotal sin IVA.
 * cot = { 'ID': ..., 'Cliente': ..., ... } con las llaves de HOJAS.Cotizaciones
 */
function guardarCotizacion(cot) {
  if (!cot || !cot['ID']) throw new Error('Cotización sin ID');
  const enc = HOJAS.Cotizaciones;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = asegurarHoja('Cotizaciones');
    const col = nombre => enc.indexOf(nombre);
    const n = Math.max(sh.getLastRow() - 1, 0);
    const actuales = n ? sh.getRange(2, 1, n, enc.length).getValues() : [];
    let fila = actuales.findIndex(r => String(r[col('ID')]) === String(cot['ID']));
    const previa = fila >= 0 ? actuales[fila] : null;

    let folio = previa ? String(previa[col('Folio')]) : '';
    if (!folio) {
      const aa = Utilities.formatDate(new Date(), tzHoja(), 'yy');
      const prefijo = 'COT-' + aa + '-';
      const max = actuales.reduce((m, r) => {
        const f = String(r[col('Folio')]);
        return f.indexOf(prefijo) === 0 ? Math.max(m, Number(f.slice(prefijo.length)) || 0) : m;
      }, 0);
      folio = prefijo + String(max + 1).padStart(4, '0');
    }

    const datos = Object.assign({}, cot, { 'Folio': folio, 'Actualizada': ahoraTexto_() });
    if (previa && previa[col('Ticket venta')]) datos['Ticket venta'] = previa[col('Ticket venta')]; // una venta por cotización

    let venta = false;
    if (cot.convertir && !datos['Ticket venta']) {
      const fecha = String(datos['Fecha evento'] || '').slice(0, 10) || ahoraTexto_().slice(0, 10);
      const hora = (String(datos['Horario'] || '').match(/(\d{1,2}):(\d{2})/) || [null, '12', '00']);
      const personas = Number(datos['Personas']) || 0;
      escribirFilas_('Ventas', [[`${fecha} ${hora[1].padStart(2, '0')}:${hora[2]}:00`, folio, 'Evento', 'Paquete por persona', 'Persona',
                personas, Number(datos['Precio por persona']) || 0, Number(datos['Subtotal']) || 0,
                datos['Método saldo'] || datos['Método anticipo'] || 'Transferencia']], 'env_cot_' + cot['ID']);
      datos['Ticket venta'] = folio;
      datos['Estado'] = 'Convertida';
      venta = true;
    }

    const renglon = enc.map(h => {
      const v = datos[h] == null ? '' : datos[h];
      return COT_FECHAS.indexOf(h) >= 0 ? aFecha(String(v)) : v;
    });
    const destino = fila >= 0 ? fila + 2 : sh.getLastRow() + 1;
    sh.getRange(destino, col('WhatsApp') + 1).setNumberFormat('@');
    sh.getRange(destino, 1, 1, enc.length).setValues([renglon]);
    return { ok: true, folio: folio, estado: datos['Estado'], ticket: datos['Ticket venta'] || '', venta: venta };
  } finally {
    lock.releaseLock();
  }
}

function ahoraTexto_() { return Utilities.formatDate(new Date(), tzHoja(), 'yyyy-MM-dd HH:mm:ss'); }

/* ---------- Cierre del día (v2.15) ---------- */

/** Renglones de CierreDia desde una fecha (aaaa-mm-dd), como objetos. */
function cierresDesde_(desde) {
  const f = /^\d{4}-\d{2}-\d{2}$/.test(String(desde || '')) ? String(desde) : '';
  return leerObjetos_('CierreDia').filter(o => { const d = String(o['Fecha']).slice(0, 10); return !f || d >= f; });
}

/**
 * Guarda el cierre de un día: borra los renglones que ya tenía esa fecha en CierreDia y escribe los nuevos.
 * body = { fecha: 'aaaa-mm-dd', filas: [{Producto, Unidad, Preparado, Vendido, ...}], carne: {kg, notas} | null }
 * carne: solo el domingo. Se escribe también en Cierres (la carne que se guarda para el siguiente fin de semana),
 * así Planear compra la sigue descontando. Si ese domingo ya tenía un renglón puesto por el cierre, se reemplaza.
 */
function guardarCierreDia(body) {
  const fecha = String(body.fecha || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('Cierre sin fecha');
  if (!Array.isArray(body.filas)) throw new Error('Cierre sin productos');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const enc = HOJAS.CierreDia, sh = asegurarHoja('CierreDia');
    const n = Math.max(sh.getLastRow() - 1, 0);
    if (n) {
      const fechas = sh.getRange(2, 1, n, 1).getValues().map(r => r[0] instanceof Date ? Utilities.formatDate(r[0], tzHoja(), 'yyyy-MM-dd') : String(r[0]).slice(0, 10));
      for (let i = fechas.length - 1; i >= 0; i--) if (fechas[i] === fecha) sh.deleteRow(i + 2);
    }
    const ahora = ahoraTexto_();
    const filas = body.filas.map(o => enc.map(h => h === 'Fecha' ? fecha : h === 'ID' ? fecha + '|' + o['Producto'] : h === 'Actualizado' ? ahora : (o[h] == null ? '' : o[h])));
    if (filas.length) {
      const ini = sh.getLastRow() + 1;
      sh.getRange(ini, 1, filas.length, 1).setNumberFormat('@');
      sh.getRange(ini, 1, filas.length, enc.length).setValues(filas);
    }
    // Carne del domingo → Cierres (solo el renglón que puso el cierre; los capturados a mano no se tocan)
    const ci = asegurarHoja('Cierres'), nc = Math.max(ci.getLastRow() - 1, 0);
    if (nc) {
      const vals = ci.getRange(2, 1, nc, 3).getValues();
      for (let i = vals.length - 1; i >= 0; i--) {
        const d = vals[i][0] instanceof Date ? Utilities.formatDate(vals[i][0], tzHoja(), 'yyyy-MM-dd') : String(vals[i][0]).slice(0, 10);
        if (d === fecha && /^Cierre del día/.test(String(vals[i][2]))) ci.deleteRow(i + 2);
      }
    }
    if (body.carne && Number(body.carne.kg) > 0) {
      const r = ci.getLastRow() + 1;
      ci.getRange(r, 1, 1, 3).setValues([[aFecha(fecha + ' 20:00:00'), Number(body.carne.kg), 'Cierre del día' + (body.carne.notas ? ' · ' + body.carne.notas : '')]]);
    }
    return { ok: true, filas: filas.length };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Pedidos ---------- */

// Columnas de Pedidos que son fecha (se guardan como fecha real en la hoja)
const PED_FECHAS = ['Creado','Actualizado','Fecha recoger','Fecha abono','Fecha entrega'];
// Columnas que se guardan como texto tal cual (Sheets convertiría 10:00 en hora y quitaría ceros)
const PED_TEXTO = ['Hora','Teléfono','Detalle'];

/**
 * Crea o actualiza un pedido (un renglón por pedido, se busca por ID).
 * - La primera vez se le asigna el folio PED-#### (consecutivo).
 * - Reenviar el mismo pedido no lo duplica: se sobreescribe su renglón.
 * - Si trae ventas (renglones con la forma de Ventas) y aún no tiene venta, se agregan
 *   a Ventas con el folio como ticket y el pedido queda Entregado. Solo una vez por pedido.
 * ped = { 'ID': ..., 'Cliente': ..., ..., ventas: [[fecha, '', cat, prod, modo, cant, precio, total, método], ...] }
 */
/* ---------- Combos y costos (v2.12) ---------- */

/** Lee una pestaña como objetos {encabezado: valor}. Fechas como aaaa-mm-dd. */
function leerObjetos_(nombre) {
  const sh = SpreadsheetApp.getActive().getSheetByName(nombre);
  if (!sh || sh.getLastRow() < 2) return [];
  const enc = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
  return sh.getRange(2, 1, sh.getLastRow() - 1, enc.length).getValues()
    .filter(r => r.some(v => v !== ''))
    .map(r => {
      const o = {};
      enc.forEach((h, i) => { if (h) o[h] = r[i] instanceof Date ? Utilities.formatDate(r[i], tzHoja(), 'yyyy-MM-dd') : r[i]; });
      return o;
    });
}

/**
 * Guarda un combo (alta o cambio, por ID) y reemplaza sus renglones en ComboDetalle.
 * combo = {ID, Nombre, Inicio, Fin, Precio, ..., lineas: [{Categoría, Producto, Modo, Cantidad, Precio normal, Costo}]}
 */
function guardarCombo(combo) {
  if (!combo || !combo['ID']) throw new Error('Combo sin ID');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const enc = HOJAS.Combos, sh = asegurarHoja('Combos');
    const n = Math.max(sh.getLastRow() - 1, 0);
    const ids = n ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0])) : [];
    const fila = ids.indexOf(String(combo['ID']));
    const datos = Object.assign({}, combo, { 'Actualizado': ahoraTexto_() });
    const renglon = enc.map(h => datos[h] == null ? '' : datos[h]);
    const destino = fila >= 0 ? fila + 2 : sh.getLastRow() + 1;
    ['Inicio', 'Fin'].forEach(h => sh.getRange(destino, enc.indexOf(h) + 1).setNumberFormat('@'));
    sh.getRange(destino, 1, 1, enc.length).setValues([renglon]);

    // Detalle: se borran los renglones anteriores del combo y se escriben los nuevos
    const det = asegurarHoja('ComboDetalle'), encD = HOJAS.ComboDetalle;
    const nd = Math.max(det.getLastRow() - 1, 0);
    if (nd) {
      const idsD = det.getRange(2, 1, nd, 1).getValues().map(r => String(r[0]));
      for (let i = idsD.length - 1; i >= 0; i--) if (idsD[i] === String(combo['ID'])) det.deleteRow(i + 2);
    }
    const lineas = (combo.lineas || []).map(l => encD.map(h => h === 'ID combo' ? combo['ID'] : h === 'Combo' ? combo['Nombre'] : (l[h] == null ? '' : l[h])));
    if (lineas.length) det.getRange(det.getLastRow() + 1, 1, lineas.length, encD.length).setValues(lineas);
    return { ok: true, id: combo['ID'] };
  } finally {
    lock.releaseLock();
  }
}

/** Reescribe la pestaña Costos completa. costos = [{Producto, Categoría, Unidad, Costo, Fuente, ...}] */
function guardarCostos(costos) {
  if (!Array.isArray(costos)) throw new Error('Costos inválidos');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const enc = HOJAS.Costos, sh = asegurarHoja('Costos');
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), enc.length)).clearContent();
    const filas = costos.map(c => enc.map(h => c[h] == null ? '' : c[h]));
    if (filas.length) sh.getRange(2, 1, filas.length, enc.length).setValues(filas);
    return { ok: true, filas: filas.length };
  } finally {
    lock.releaseLock();
  }
}

function guardarPedido(ped) {
  if (!ped || !ped['ID']) throw new Error('Pedido sin ID');
  const enc = HOJAS.Pedidos;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = asegurarHoja('Pedidos');
    const col = nombre => enc.indexOf(nombre);
    const n = Math.max(sh.getLastRow() - 1, 0);
    const actuales = n ? sh.getRange(2, 1, n, enc.length).getValues() : [];
    const fila = actuales.findIndex(r => String(r[col('ID')]) === String(ped['ID']));
    const previa = fila >= 0 ? actuales[fila] : null;

    let folio = previa ? String(previa[col('Folio')]) : '';
    if (!folio) {
      const max = actuales.reduce((m, r) => {
        const f = String(r[col('Folio')]);
        return f.indexOf('PED-') === 0 ? Math.max(m, Number(f.slice(4)) || 0) : m;
      }, 0);
      folio = 'PED-' + String(max + 1).padStart(4, '0');
    }

    const datos = Object.assign({}, ped, { 'Folio': folio, 'Actualizado': ahoraTexto_() });
    delete datos.ventas;
    if (previa && previa[col('Ticket venta')]) {
      // Ya se entregó: una sola venta por pedido
      datos['Ticket venta'] = previa[col('Ticket venta')];
      datos['Estado'] = 'Entregado';
    }

    let venta = false;
    if (Array.isArray(ped.ventas) && ped.ventas.length && !datos['Ticket venta']) {
      const filas = ped.ventas.map(r => { const x = r.slice(); x[1] = folio; return x; });
      escribirFilas_('Ventas', filas, 'env_ped_' + ped['ID']);
      datos['Ticket venta'] = folio;
      datos['Estado'] = 'Entregado';
      venta = true;
    }

    const renglon = enc.map(h => {
      const v = datos[h] == null ? '' : datos[h];
      return PED_FECHAS.indexOf(h) >= 0 ? aFecha(String(v)) : v;
    });
    const destino = fila >= 0 ? fila + 2 : sh.getLastRow() + 1;
    PED_TEXTO.forEach(h => sh.getRange(destino, col(h) + 1).setNumberFormat('@'));
    sh.getRange(destino, 1, 1, enc.length).setValues([renglon]);
    return { ok: true, folio: folio, estado: datos['Estado'], ticket: datos['Ticket venta'] || '', venta: venta };
  } finally {
    lock.releaseLock();
  }
}

/** Nombres de quien ha cobrado sueldo en los últimos 120 días (para "Lo tomó"). */
function nombresSueldos_() {
  const desde = Utilities.formatDate(new Date(Date.now() - 120 * 86400000), tzHoja(), 'yyyy-MM-dd');
  const vistos = {};
  leer('Sueldos').forEach(r => {
    const nombre = String(r[1] || '').trim();
    if (nombre && String(r[0]).slice(0, 10) >= desde) vistos[nombre] = (vistos[nombre] || 0) + 1;
  });
  return Object.keys(vistos).sort((a, b) => vistos[b] - vistos[a]);
}

/* ---------- Sueldos: corregir o borrar un pago ---------- */

/**
 * body.orig  = [fecha, nombre, puesto, días, monto] tal como se guardó
 * body.nuevo = [fecha, nombre, puesto, días, monto] corregido, o null para borrar el renglón
 * Busca de abajo hacia arriba el renglón con la misma fecha (día), nombre, días y monto,
 * y lo corrige en su lugar (no agrega otro). Con id, un reintento no lo aplica dos veces.
 */
function editarSueldo(body) {
  const orig = body.orig, nuevo = body.nuevo;
  if (!Array.isArray(orig) || orig.length < 5) throw new Error('Pago sin datos');
  const cache = CacheService.getScriptCache();
  const idKey = body.id ? 'edit_' + body.id : null;
  if (idKey && cache.get(idKey)) return { ok: true, duplicado: true };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = asegurarHoja('Sueldos');
    const n = sh.getLastRow() - 1;
    if (n < 1) throw new Error('No encontré ese pago en la hoja');
    const valores = sh.getRange(2, 1, n, 5).getValues();
    const textos = sh.getRange(2, 1, n, 1).getDisplayValues();
    const igual = (a, b) => Math.abs(Number(a || 0) - Number(b || 0)) < 0.005;
    let fila = -1;
    for (let i = n - 1; i >= 0; i--) {
      const r = valores[i];
      if (String(fechaCelda(r[0], textos[i][0])).slice(0, 10) === String(orig[0]).slice(0, 10)
          && String(r[1]).trim() === String(orig[1]).trim()
          && igual(r[3] || 1, orig[3] || 1) && igual(r[4], orig[4])) { fila = i + 2; break; }
    }
    if (fila < 0) throw new Error('No encontré ese pago en la hoja (' + orig[1] + ', ' + String(orig[0]).slice(0, 10) + ')');
    if (nuevo) {
      sh.getRange(fila, 1, 1, 5).setValues([[aFecha(String(nuevo[0]).slice(0, 10)), nuevo[1], nuevo[2], nuevo[3], nuevo[4]]]);
    } else {
      sh.deleteRow(fila);
    }
    if (idKey) cache.put(idKey, '1', 21600);
    return { ok: true, fila: fila, borrado: !nuevo };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Corregir o borrar lo capturado (v2.17) ---------- */

// Pestañas donde la app puede corregir o borrar un renglón ya capturado
const EDITABLES = ['Insumos', 'Gastos', 'Sueldos', 'VentasPerdidas'];

/** Dos celdas valen lo mismo: números con tolerancia de centavos; texto sin espacios de más. */
function mismoValor_(a, b) {
  const vacio = x => x === '' || x === null || x === undefined;
  if (!vacio(a) && !vacio(b) && isFinite(Number(a)) && isFinite(Number(b))) return Math.abs(Number(a) - Number(b)) < 0.005;
  return String(vacio(a) ? '' : a).trim() === String(vacio(b) ? '' : b).trim();
}

/**
 * El renglón de la hoja es el que la app tiene en pantalla: mismo día (y misma hora si la trae),
 * y las demás columnas iguales.
 */
function mismaFila_(fechaTxt, r, orig, ancho) {
  const fo = String(orig[0] || ''), fr = String(fechaTxt || '');
  if (fr.slice(0, 10) !== fo.slice(0, 10)) return false;
  const ho = fo.slice(11, 19), hr = fr.slice(11, 19);
  if (ho && ho !== '00:00:00' && hr && hr !== ho) return false;
  for (let j = 1; j < Math.min(orig.length, ancho); j++) if (!mismoValor_(r[j], orig[j])) return false;
  return true;
}

/**
 * Corrige (nuevo = renglón) o borra (nuevo = null) un renglón de Insumos, Gastos, Sueldos o VentasPerdidas.
 * Busca de abajo hacia arriba el renglón igual a orig y lo cambia en su lugar: no agrega otro.
 * Si hay dos idénticos (doble toque), solo toca uno. Con id, un reintento no se aplica dos veces.
 */
function editarFila(body) {
  const hoja = body.sheet, orig = body.orig, nuevo = body.nuevo;
  if (EDITABLES.indexOf(hoja) < 0) throw new Error('Pestaña no permitida: ' + hoja);
  if (!Array.isArray(orig) || orig.length < 2) throw new Error('Registro sin datos');
  const cache = CacheService.getScriptCache();
  const idKey = body.id ? 'edit_' + body.id : null;
  if (idKey && cache.get(idKey)) return { ok: true, duplicado: true };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = asegurarHoja(hoja);
    const ancho = HOJAS[hoja].length;
    const n = sh.getLastRow() - 1;
    if (n < 1) throw new Error('No encontré ese registro en la hoja');
    const valores = sh.getRange(2, 1, n, ancho).getValues();
    const textos = sh.getRange(2, 1, n, 1).getDisplayValues();
    let fila = -1;
    for (let i = n - 1; i >= 0; i--) {
      if (mismaFila_(fechaCelda(valores[i][0], textos[i][0]), valores[i], orig, ancho)) { fila = i + 2; break; }
    }
    if (fila < 0) throw new Error('No encontré ese registro en la hoja (' + hoja + ', ' + String(orig[0]).slice(0, 10) + ')');
    if (nuevo) {
      const r = nuevo.slice(0, ancho);
      while (r.length < ancho) r.push('');
      r[0] = aFecha(String(r[0]));
      sh.getRange(fila, 1, 1, ancho).setValues([r]);
    } else {
      sh.deleteRow(fila);
    }
    if (idKey) cache.put(idKey, '1', 21600);
    return { ok: true, fila: fila, borrado: !nuevo };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Corrige o borra un ticket completo de Ventas (todos sus renglones).
 * fecha = día del ticket (aaaa-mm-dd), ticket = número de ticket, nuevas = renglones nuevos ([] = borrar).
 * Los renglones nuevos quedan en el lugar del primero que tenía el ticket.
 */
function editarTicket(body) {
  const fecha = String(body.fecha || '').slice(0, 10), ticket = String(body.ticket || '').trim();
  const nuevas = Array.isArray(body.nuevas) ? body.nuevas : [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !ticket) throw new Error('Ticket sin datos');
  const cache = CacheService.getScriptCache();
  const idKey = body.id ? 'edit_' + body.id : null;
  if (idKey && cache.get(idKey)) return { ok: true, duplicado: true };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = asegurarHoja('Ventas');
    const ancho = HOJAS.Ventas.length;
    const n = sh.getLastRow() - 1;
    if (n < 1) throw new Error('No encontré ese ticket en la hoja');
    const valores = sh.getRange(2, 1, n, 2).getValues();
    const textos = sh.getRange(2, 1, n, 1).getDisplayValues();
    const filas = [];
    for (let i = 0; i < n; i++) {
      if (String(valores[i][1]).trim() === ticket && String(fechaCelda(valores[i][0], textos[i][0])).slice(0, 10) === fecha) filas.push(i + 2);
    }
    if (!filas.length) throw new Error('No encontré ese ticket en la hoja (' + ticket + ', ' + fecha + ')');
    const primera = filas[0];
    const normal = nuevas.map(f => {
      const r = f.slice(0, ancho);
      while (r.length < ancho) r.push('');
      r[0] = aFecha(String(r[0]));
      return r;
    });
    // Si los renglones del ticket están juntos y son los mismos, se cambian en su lugar
    const juntos = filas[filas.length - 1] - primera === filas.length - 1;
    if (juntos && normal.length === filas.length) {
      sh.getRange(primera, 1, normal.length, ancho).setValues(normal);
    } else {
      for (let k = filas.length - 1; k >= 0; k--) sh.deleteRow(filas[k]);
      if (normal.length) {
        if (primera <= sh.getLastRow()) sh.insertRowsBefore(primera, normal.length);
        else {
          const falta = primera + normal.length - 1 - sh.getMaxRows();
          if (falta > 0) sh.insertRowsAfter(sh.getMaxRows(), falta);
        }
        sh.getRange(primera, 1, normal.length, ancho).setValues(normal);
      }
    }
    if (idKey) cache.put(idKey, '1', 21600);
    return { ok: true, antes: filas.length, despues: normal.length };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Qué vendo (estado de cada producto en Precios) ---------- */

/**
 * estados = { 'Pollo': 'Ya no', 'Torta': 'Pausada', 'Taco': 'Se vende', ... }
 * Escribe Estado y la fecha del cambio en la pestaña Precios. Agrega el producto si no existe.
 * No borra ni cambia nada del historial.
 */
function guardarEstados(estados) {
  estados = estados || {};
  const validos = ['Se vende', 'Pausada', 'Ya no'];
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = asegurarHoja('Precios');
    const enc = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), HOJAS.Precios.length)).getValues()[0];
    const cE = enc.indexOf('Estado') + 1, cD = enc.indexOf('Estado desde') + 1;
    if (!cE || !cD) throw new Error('Faltan las columnas Estado en Precios');
    const n = Math.max(sh.getLastRow() - 1, 0);
    const nombres = n ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0]).trim()) : [];
    const hoy = Utilities.formatDate(new Date(), tzHoja(), 'yyyy-MM-dd');
    let cambios = 0;
    Object.keys(estados).forEach(prod => {
      const e = validos.indexOf(estados[prod]) >= 0 ? estados[prod] : 'Se vende';
      let fila = nombres.indexOf(String(prod).trim());
      if (fila < 0) {
        fila = nombres.length;
        nombres.push(String(prod).trim());
        sh.getRange(fila + 2, 1).setValue(String(prod).trim());
      }
      const actual = String(sh.getRange(fila + 2, cE).getValue() || 'Se vende');
      if (actual !== e) {
        sh.getRange(fila + 2, cE).setValue(e === 'Se vende' ? '' : e);
        sh.getRange(fila + 2, cD).setValue(e === 'Se vende' ? '' : hoy);
        cambios++;
      }
    });
    return { ok: true, cambios: cambios };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Días de asueto ---------- */

/**
 * Crea, actualiza o borra días de asueto (se buscan por ID).
 * asuetos = [{ 'ID': ..., 'Nombre': ..., 'Fecha inicio': 'aaaa-mm-dd', ... }]
 * borrar  = ['id1', 'id2']
 * Mandar dos veces lo mismo no duplica: el renglón se sobreescribe.
 */
function guardarAsuetos(asuetos, borrar) {
  asuetos = Array.isArray(asuetos) ? asuetos : [];
  borrar = Array.isArray(borrar) ? borrar.map(String) : [];
  const enc = HOJAS.Asuetos;
  const col = nombre => enc.indexOf(nombre);
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  asuetos.forEach(a => {
    if (!a || !a['ID']) throw new Error('Asueto sin ID');
    if (!String(a['Nombre'] || '').trim()) throw new Error('Asueto sin nombre');
    if (!iso.test(String(a['Fecha inicio'])) || !iso.test(String(a['Fecha fin']))) throw new Error('Fechas de asueto inválidas: ' + a['Nombre']);
    if (String(a['Fecha fin']) < String(a['Fecha inicio'])) throw new Error('La fecha fin es anterior al inicio: ' + a['Nombre']);
  });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = asegurarHoja('Asuetos');
    const ids = () => {
      const n = Math.max(sh.getLastRow() - 1, 0);
      return n ? sh.getRange(2, col('ID') + 1, n, 1).getValues().map(r => String(r[0])) : [];
    };
    let guardados = 0, borrados = 0;
    asuetos.forEach(a => {
      const datos = Object.assign({}, a, { 'Actualizado': ahoraTexto_() });
      const renglon = enc.map(h => {
        const v = datos[h] == null ? '' : datos[h];
        if (h === 'Fecha inicio' || h === 'Fecha fin' || h === 'Actualizado') return aFecha(String(v));
        if (h === 'Impacto estimado (%)' || h === 'Real (%)') return v === '' ? '' : Number(v);
        return v;
      });
      const fila = ids().indexOf(String(a['ID']));
      const destino = fila >= 0 ? fila + 2 : sh.getLastRow() + 1;
      sh.getRange(destino, 1, 1, enc.length).setValues([renglon]);
      sh.getRange(destino, 1, 1, 2).setNumberFormat('yyyy-mm-dd');
      guardados++;
    });
    // Se borra de abajo hacia arriba para que no se recorran los renglones
    const actuales = ids();
    actuales.map((id, i) => ({ id: id, fila: i + 2 }))
      .filter(x => borrar.indexOf(x.id) >= 0)
      .sort((a, b) => b.fila - a.fila)
      .forEach(x => { sh.deleteRow(x.fila); borrados++; });
    return { ok: true, guardados: guardados, borrados: borrados };
  } finally {
    lock.releaseLock();
  }
}

/** Asuetos con fechas en aaaa-mm-dd aunque se hayan capturado a mano en la hoja. */
function leerAsuetos_() {
  return leer('Asuetos').map(r => {
    r[0] = String(r[0]).slice(0, 10);
    r[1] = String(fechaTexto(r[1]) || r[0]).slice(0, 10);
    return r;
  });
}

/**
 * Venta por semana de negocio (viernes a jueves), para el pronóstico.
 * No cuenta Regalo (tacos regalados) ni Evento (cotizaciones convertidas):
 * el pronóstico es de la venta de mostrador del fin de semana.
 * También trae los kilos crudos comprados de cortes que se cocinan (Insumos) y la
 * carne cocida que sobró (Cierres), para calcular el pedido sugerido.
 * Devuelve [{ semana: 'aaaa-mm-dd' (viernes), venta, tickets, kg, dias, compraKg, sobranteKg, cierres }]
 */
function ventasSemanales(desde) {
  const filtro = /^\d{4}-\d{2}-\d{2}$/.test(String(desde || '')) ? String(desde) : '';
  const out = {};
  leer('Ventas').forEach(r => {
    const d = String(r[0]).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || (filtro && d < filtro)) return;
    if (r[2] === 'Evento') return;
    const sem = viernesDe_(d);
    const s = out[sem] || (out[sem] = { semana: sem, venta: 0, tickets: {}, kg: 0, dias: {} });
    // Cortesías: no son venta, pero la carne regalada sí sale del cazo (cuenta para el pedido de carne)
    if (r[2] === 'Regalo') { s.kg += kgCarne_(r); return; }
    s.venta += Number(r[7]) || 0;
    if (r[1]) s.tickets[r[1]] = true;
    s.kg += kgCarne_(r);
    s.dias[d] = true;
  });
  const extra = {};
  const ex = sem => extra[sem] || (extra[sem] = { compraKg: 0, sobranteKg: 0, cierres: 0 });
  leer('Insumos').forEach(r => {
    const d = String(r[0]).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || (filtro && d < filtro)) return;
    if (r[1] === 'Carne' && CORTES_COCCION.indexOf(String(r[2])) >= 0) ex(viernesDe_(d)).compraKg += Number(r[3]) || 0;
  });
  leer('Cierres').forEach(r => {
    const d = String(r[0]).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || (filtro && d < filtro)) return;
    const e = ex(viernesDe_(d));
    e.sobranteKg += Number(r[1]) || 0;
    e.cierres++;
  });
  const r2 = x => Math.round(x * 100) / 100;
  const semanas = {};
  Object.keys(out).concat(Object.keys(extra)).forEach(k => semanas[k] = true);
  return Object.keys(semanas).sort().map(k => {
    const s = out[k] || { venta: 0, tickets: {}, kg: 0, dias: {} };
    const e = extra[k] || { compraKg: 0, sobranteKg: 0, cierres: 0 };
    return { semana: k, venta: Math.round(s.venta), tickets: Object.keys(s.tickets).length,
             kg: r2(s.kg), dias: Object.keys(s.dias).length,
             compraKg: r2(e.compraKg), sobranteKg: r2(e.sobranteKg), cierres: e.cierres };
  });
}

/** Viernes que abre la semana de negocio de una fecha aaaa-mm-dd. */
function viernesDe_(iso) {
  const p = iso.split('-').map(Number);
  const f = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  f.setUTCDate(f.getUTCDate() - ((f.getUTCDay() - 5 + 7) % 7));
  return f.toISOString().slice(0, 10);
}

/** Kilos de carne de un renglón de Ventas (misma regla que la app). */
function kgCarne_(r) {
  if (r[2] !== 'Carne' && !(r[2] === 'Regalo' && CARNE_VENTA.indexOf(String(r[3])) >= 0)) return 0;
  const modo = r[4], cant = Number(r[5]) || 0, precio = Number(r[6]) || 0, total = Number(r[7]) || 0;
  if (modo === 'Fracción' || modo === 'Surtido') return cant;
  if (modo === 'Gramos') return cant / 1000;
  if (modo === 'Monto' || modo === 'Dinero') return precio > 0 ? total / precio : 0;
  return 0;
}

/* ---------- Lectura ---------- */

function leer(nombre) {
  const sh = SpreadsheetApp.getActive().getSheetByName(nombre);
  if (!sh || sh.getLastRow() < 2) return [];
  const n = sh.getLastRow() - 1;
  const valores = sh.getRange(2, 1, n, sh.getLastColumn()).getValues();
  // La fecha se toma tal como se VE en la celda: así nunca se recorre por zonas horarias
  const textos = sh.getRange(2, 1, n, 1).getDisplayValues();
  return valores
    .map((r, i) => r.map((v, j) => j === 0 ? fechaCelda(v, textos[i][0])
                         : (v instanceof Date ? Utilities.formatDate(v, tzHoja(), 'yyyy-MM-dd HH:mm:ss') : v)))
    .filter(r => r.some(v => v !== '' && v !== null));
}

let _mdy = null;
function fechaEnOrdenMDY() {
  if (_mdy === null) _mdy = /^en[_-]US/i.test(SpreadsheetApp.getActive().getSpreadsheetLocale() || '');
  return _mdy;
}

/** Texto visible de la celda Fecha (4/10/2026 14:42:12, 2/10/2026, 2026-10-02…) → aaaa-mm-dd hh:mm:ss */
function fechaCelda(v, txt) {
  const t = String(txt || '').trim();
  const p2 = x => String(x).padStart(2, '0');
  const hora = (h, mi, se, ampm) => {
    let hh = Number(h || 0);
    if (ampm && /p/i.test(ampm) && hh < 12) hh += 12;
    if (ampm && /a/i.test(ampm) && hh === 12) hh = 0;
    return `${p2(hh)}:${p2(mi || 0)}:${p2(se || 0)}`;
  };
  let m = t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s?m\.?)?)?/i);
  if (m) {
    const mdy = fechaEnOrdenMDY();
    return `${m[3]}-${p2(mdy ? m[1] : m[2])}-${p2(mdy ? m[2] : m[1])} ${hora(m[4], m[5], m[6], m[7])}`;
  }
  m = t.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})(?:[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s?m\.?)?)?/i);
  if (m) return `${m[1]}-${p2(m[2])}-${p2(m[3])} ${hora(m[4], m[5], m[6], m[7])}`;
  if (v instanceof Date) return Utilities.formatDate(v, tzHoja(), 'yyyy-MM-dd HH:mm:ss');
  return fechaTexto(v);
}

/** Diagnóstico: compara lo que se ve en la celda con lo que entrega el servicio (no modifica nada). */
function diagnosticarFechas() {
  const ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Ventas');
  const fila = sh.getLastRow();
  const v = sh.getRange(fila, 1).getValue(), txt = sh.getRange(fila, 1).getDisplayValue();
  Logger.log('Zona de la hoja: ' + ss.getSpreadsheetTimeZone() + ' · zona del script: ' + Session.getScriptTimeZone() + ' · configuración regional: ' + ss.getSpreadsheetLocale());
  Logger.log('Celda A' + fila + ' se ve como: ' + txt);
  Logger.log('Valor interno (UTC): ' + (v instanceof Date ? v.toISOString() : v));
  Logger.log('Con la zona de la hoja: ' + (v instanceof Date ? Utilities.formatDate(v, tzHoja(), 'yyyy-MM-dd HH:mm:ss') : v));
  Logger.log('Lo que entrega el servicio ' + SCRIPT_VERSION + ': ' + fechaCelda(v, txt));
}

/** Fecha capturada como texto (25/09/2026, 25-9-2026 o 2026-09-25) → aaaa-mm-dd. */
function fechaTexto(v) {
  if (typeof v !== 'string') return v;
  const t = v.trim();
  let m = t.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(.*)$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}${m[4]}`;
  m = t.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})(.*)$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}${m[4]}`;
  return t;
}

function ventasPorFechas(fechasTxt, hoja) {
  const fechas = String(fechasTxt || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!fechas.length) return [];
  const set = {};
  fechas.forEach(f => set[f] = true);
  return leer(hoja || 'Ventas').filter(r => set[String(r[0]).slice(0, 10)]);
}

/** Ventas perdidas desde una fecha (aaaa-mm-dd). La app calcula el monto estimado con sus precios. */
function perdidasDesde_(desde) {
  const filtro = /^\d{4}-\d{2}-\d{2}$/.test(String(desde || '')) ? String(desde) : '';
  return leer('VentasPerdidas').filter(r => { const d = String(r[0]).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(d) && (!filtro || d >= filtro); });
}

/** Ventas, insumos, gastos, sueldos y ventas perdidas entre dos fechas (aaaa-mm-dd, ambas incluidas). */
function porRango(desde, hasta) {
  const ok = /^\d{4}-\d{2}-\d{2}$/;
  if (!ok.test(String(desde)) || !ok.test(String(hasta))) throw new Error('Fechas inválidas');
  const out = {};
  ['Ventas', 'Insumos', 'Gastos', 'Sueldos', 'VentasPerdidas', 'Revision'].forEach(n => {
    out[n] = leer(n).filter(r => { const d = String(r[0]).slice(0, 10); return d >= desde && d <= hasta; });
  });
  return out;
}

function leerTodo() {
  const out = {};
  Object.keys(HOJAS).forEach(n => out[n] = leer(n));
  return out;
}

/* ---------- Mantenimiento (ejecutar a mano desde el editor) ---------- */

/**
 * Pone la hoja en hora de Ciudad de México. Las celdas no cambian: Sheets guarda
 * la fecha y hora tal como se ve, y el servicio la lee siempre con la zona de la hoja.
 */
function ajustarZonaHoraria() {
  const ss = SpreadsheetApp.getActive();
  const antes = ss.getSpreadsheetTimeZone();
  if (antes !== TZ) ss.setSpreadsheetTimeZone(TZ);
  Logger.log('Zona horaria de la hoja: ' + antes + (antes !== TZ ? ' → ' + TZ : ' (ya estaba bien)'));
  return TZ;
}

// Cortes en los que la versión anterior de la app repartía cada venta de Surtido
const CORTES_SURTIDO = ['Pierna', 'Buche', 'Nuca', 'Aldilla', 'Costilla'];

/**
 * Agrupa los renglones repartidos de Surtido. Un grupo son los renglones seguidos
 * de un mismo ticket con Modo "Surtido" y producto de la lista de cortes; si un
 * corte se repite dentro del ticket, empieza otra venta de Surtido.
 * Columnas: Fecha, Ticket, Categoría, Producto, Modo, Cantidad, Precio unitario, Total, Método de pago
 */
function planSurtido_(valores) {
  const salida = [];
  let grupos = 0, renglonesGrupo = 0, actual = null;
  const cerrar = () => {
    if (!actual) return;
    const f = actual.filas, base = f[0].slice();
    base[3] = 'Surtido';
    base[4] = 'Surtido';
    base[5] = Math.round(f.reduce((s, r) => s + (Number(r[5]) || 0), 0) * 1000) / 1000;
    base[7] = f.reduce((s, r) => s + (Number(r[7]) || 0), 0);
    salida.push(base);
    grupos++; renglonesGrupo += f.length;
    actual = null;
  };
  valores.forEach(r => {
    const esCorte = r[4] === 'Surtido' && r[2] === 'Carne' && CORTES_SURTIDO.indexOf(String(r[3])) >= 0;
    if (!esCorte) { cerrar(); salida.push(r); return; }
    const ticket = String(r[1]);
    if (actual && (actual.ticket !== ticket || actual.cortes[r[3]])) cerrar();
    if (!actual) actual = { ticket: ticket, cortes: {}, filas: [] };
    actual.cortes[r[3]] = true;
    actual.filas.push(r);
  });
  cerrar();
  return { salida: salida, grupos: grupos, renglonesGrupo: renglonesGrupo };
}

function sumaTotal_(filas) { return filas.reduce((s, r) => s + (Number(r[7]) || 0), 0); }

/** Simulación: no modifica nada. Revisa el registro (Ver → Registros) para ver el resultado. */
function revisarSurtido() {
  const sh = SpreadsheetApp.getActive().getSheetByName('Ventas');
  const n = sh.getLastRow() - 1;
  if (n < 1) { Logger.log('La pestaña Ventas está vacía'); return; }
  const valores = sh.getRange(2, 1, n, 9).getValues();
  const plan = planSurtido_(valores);
  Logger.log('Renglones de Ventas hoy: ' + valores.length);
  Logger.log('Ventas de Surtido repartidas: ' + plan.grupos + ' (en ' + plan.renglonesGrupo + ' renglones)');
  Logger.log('Renglones después de consolidar: ' + plan.salida.length);
  Logger.log('Total vendido antes: ' + sumaTotal_(valores) + ' · después: ' + sumaTotal_(plan.salida));
  return plan.grupos;
}

/**
 * Junta cada venta de Surtido repartida en un renglón: Producto "Surtido", Modo "Surtido",
 * Cantidad = kilos sumados, Total = total sumado. Fecha, ticket, precio y método no cambian.
 * Antes hace una copia de respaldo de toda la hoja en tu Drive. Si los totales no
 * cuadran, no escribe nada. Se puede ejecutar dos veces sin problema: lo ya consolidado no se toca.
 */
function consolidarSurtido() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName('Ventas');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const n = sh.getLastRow() - 1;
    if (n < 1) { Logger.log('La pestaña Ventas está vacía'); return; }
    const ancho = Math.max(sh.getLastColumn(), 9);
    const valores = sh.getRange(2, 1, n, ancho).getValues();
    const plan = planSurtido_(valores);
    if (!plan.grupos) { Logger.log('No hay Surtido repartido: nada que consolidar.'); return 0; }
    const antes = sumaTotal_(valores), despues = sumaTotal_(plan.salida);
    if (Math.abs(antes - despues) > 0.001) throw new Error('Los totales no cuadran (' + antes + ' vs ' + despues + '). No se modificó nada.');

    const nombre = ss.getName() + ' RESPALDO antes de consolidar ' + Utilities.formatDate(new Date(), tzHoja(), 'yyyy-MM-dd HH.mm');
    ss.copy(nombre);
    Logger.log('Respaldo creado en tu Drive: ' + nombre);

    sh.getRange(2, 1, n, ancho).clearContent();
    sh.getRange(2, 1, plan.salida.length, ancho).setValues(plan.salida);
    SpreadsheetApp.flush();
    Logger.log('Listo: ' + plan.grupos + ' ventas de Surtido juntadas. Renglones: ' + n + ' → ' + plan.salida.length + '. Total vendido sin cambio: ' + despues);
    return plan.grupos;
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Utilidades ---------- */

function validarClave(k) {
  const clave = PropertiesService.getScriptProperties().getProperty('APP_KEY');
  if (!clave) throw new Error('Falta crear la clave: ejecuta crearClave() en el editor');
  if (!k || k !== clave) throw new Error('Clave incorrecta');
}

function aFecha(v) {
  if (v instanceof Date || typeof v !== 'string') return v;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m) return v;
  const txt = `${m[1]}-${m[2]}-${m[3]} ${m[4] || '00'}:${m[5] || '00'}:${m[6] || '00'}`;
  return Utilities.parseDate(txt, tzHoja(), 'yyyy-MM-dd HH:mm:ss');
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
