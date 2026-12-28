<div align="center">

# 🥩 Carnitas Estilo Clay · App

**Sistema de punto de venta y control financiero para negocio de carnitas de fin de semana**

Captura ventas, insumos, gastos y sueldos desde el celular, sin servidor ni costos de hosting, sincronizado directo a Google Sheets.

[![Versión](https://img.shields.io/badge/versión-2.17.0-E36414)]()
[![Static Site](https://img.shields.io/badge/hosting-GitHub%20Pages-24292e?logo=github)](https://pages.github.com/)
[![No Build](https://img.shields.io/badge/build-none-brightgreen)]()
[![Backend](https://img.shields.io/badge/backend-Google%20Sheets%20%2B%20Apps%20Script-34A853?logo=googlesheets&logoColor=white)]()
[![Licencia](https://img.shields.io/badge/uso-privado-lightgrey)]()

</div>

---

## 📱 Qué hace

Carnitas App reemplazó una hoja de cálculo manual y una app de terceros como sistema de captura del negocio. Corre como una **PWA** (Progressive Web App): se instala en la pantalla de inicio del celular y se siente como una app nativa, pero es solo un archivo HTML.

<table>
<tr>
<td width="20%" align="center">🥩<br><b>Ventas</b><br><sub>Captura por categoría, en kilos, gramos, monto o piezas</sub></td>
<td width="20%" align="center">🛒<br><b>Insumos</b><br><sub>Compras de carne y materia prima, por categoría</sub></td>
<td width="20%" align="center">🧾<br><b>Gastos</b><br><sub>Gastos del día a día</sub></td>
<td width="20%" align="center">👷<br><b>Sueldos</b><br><sub>Pagos a ayudantes por turno</sub></td>
<td width="20%" align="center">📊<br><b>Ventas</b><br><sub>Por día o por semana, con margen</sub></td>
</tr>
</table>

**Cotizaciones para eventos** (v2.4): se cotiza por persona con paquete y extras, con IVA opcional si el cliente pide factura. Cada cotización recibe folio `COT-AA-####`, pasa por Borrador → Enviada → Confirmada (anticipo de 50%) → Liquidada → Convertida en venta, y se puede marcar como Rechazada con motivo. El margen estimado solo se ve en la app. Se guarda en la pestaña `Cotizaciones`.

**Planear la semana** (v2.6, antes *Asuetos y pronóstico*): calcula la venta esperada del fin de semana y el **pedido sugerido de carne cruda**. El pedido es igual a los kilos a vender multiplicados por los kilos crudos que realmente compras por cada kilo vendido. Ese factor es la mediana de 8 semanas y descuenta la carne que sobró. El calendario de **fechas atípicas** (pestaña `Asuetos`) marca cada fecha como ▼ baja, ▲ sube o ? por confirmar, y le da dos impactos: el que dicen tus datos y el que decides tú, que es el que se usa. Después del fin de semana, la app te pide confirmar si la próxima vez usas lo que realmente pasó. El calendario se puede precargar con los festivos de la LFT, Semana Santa, las fechas publicadas de la SEP y de San Luis Potosí, y fechas comerciales como el Día de las Madres y el Día del Padre. Tus fechas propias pueden repetirse cada año. El **cierre del domingo** registra la carne cocida que sobró en la pestaña `Cierres`. El apartado también compara cada fecha contra la misma del año anterior.

**Pedidos** (v2.8): apartados para recoger, casi siempre del mismo día. Cada pedido guarda cliente, teléfono opcional, día y hora en que pasa, quién lo tomó, productos del mismo catálogo y precios que Ventas, notas y cómo paga: *ya pagó todo*, *dejó abono* (monto y método) o *paga al recoger*, con el saldo calculado. Recibe folio `PED-####` y pasa de Pendiente a Entregado, No pasó o Cancelado (con motivo). **15 minutos antes** de la hora acordada la app suena, vibra, manda notificación (si das permiso) y muestra una barra fija con el pedido hasta que lo marcas como listo o lo entregas; el aviso funciona mientras la app está abierta en la tablet. Al **entregar** se ajusta el peso real, se cobra el saldo y el pedido se vuelve venta normal en `Ventas` con el folio como ticket y la fecha de entrega, sin volver a capturar. El corte de caja resta los abonos cobrados otro día y suma los recibidos hoy, y Planear la semana muestra los kilos ya apartados (sin sumarlos: el histórico de ventas ya incluye pedidos). Se guarda en la pestaña `Pedidos`.

**Pedidos v2.9**: el pedido se captura igual que una venta: categoría → producto (nuca, aldilla, gorda normal…) → cantidad (kg, ½, ¼ o piezas), con el ticket y el monto a la derecha en horizontal (abajo en vertical).

**Qué vendo** (Ajustes › Qué vendo): cada categoría y producto se marca *Se vende*, *Pausada* o *Ya no*. Lo pausado u omitido deja de salir en Ventas y Pedidos, pero el historial, el tablero y las comparaciones no cambian. Se guarda en la pestaña `Precios`, columnas `Estado` y `Estado desde` (vacío = se vende); se puede cambiar en la app o en el Excel.

**Cortesías** (v2.9): en Ventas y Pedidos cualquier producto se puede marcar *Cortesía* con motivo opcional. Sale en el ticket en $0 con lo que vale, se registra en `Ventas` con Categoría `Regalo`, Total = lo que vale y el motivo en la columna `Nota`; no suma a la venta, pero la carne regalada sí cuenta para el pedido de carne. El reporte del día muestra cuántas cortesías, cuánto valen y los kg de carne regalada.

**Insumos › Revisar semana** (v2.10): en la pestaña Insumos, junto a *Capturar*, muestra la semana de negocio (vie–jue) día por día: qué insumos y sueldos se capturaron y cuáles faltan contra lo **habitual** (mediana de las últimas 8 semanas con captura). Semanales: Carne, Verdura/Salsa, Frijoles charros, Masa, Tortillas. Por cadencia, con aviso *Toca*: Gas y Desechables (21 días), Renta (30). Sueldos por persona del equipo de las últimas 6 semanas. Lo que falta se captura ahí mismo (o *Pagar a los N*); *No se compró* / *No trabajó* quita el pendiente sin inventar un monto (pestaña `Revision`). También lista las semanas anteriores con huecos y avisa de renglones de Insumos repetidos.

**Combos por temporada** (v2.12): en ⚙ Ajustes › *Combos* armas un paquete con nombre, fecha de inicio y de fin (vacía = siempre) y sus productos; la carne va como Surtido. Mientras lo armas ves el **margen de contribución** en % y en pesos, el ahorro del cliente, el margen de los productos sueltos, el precio para llegar a 50% y cuánto baja si piden Aldilla o Costilla al mismo precio. El precio es el **sugerido** (15% de ahorro, redondeado a $10) o **el tuyo**. *Buscar mejor margen* prueba todas las combinaciones dentro de los rangos que le des y marca la de mejor margen % y la que deja más pesos (con precio máximo opcional). En **Ventas** y **Pedidos** hay pestañas *Venta normal / Combos* (en Pedidos salen los vigentes el día que pasan a recoger); un ticket puede mezclar combos y productos sueltos, el corte se elige al vender (Surtido si no dice, mismo precio) y, si lo suelto ya completa un combo, la app ofrece cobrarlo como combo. En `Ventas` el combo se guarda como sus productos con el precio repartido según su precio normal y la columna nueva `Combo`.

**Costos por producto** (v2.12): costo por kg, pieza o litro de cada producto. *Auto* sale de las últimas 4 semanas completas de Insumos y Ventas (carne, pellet, manteca y cuero ÷ kg que salieron; factor por corte según su precio de compra; masa ÷ 16 gorditas por kilo; tortilla a precio de compra; charros como % de lo que venden). Lo que escribas a mano se usa y no se pisa. Gas, renta, verdura, desechables y sueldos no se reparten.

**Captura de insumos** (v2.10): fuera de Carne la descripción es opcional y se llena sola con la categoría. Masa y Tortillas aceptan kilos (opcional) y Gas los tanques de 20/30 kg (se guarda en kg de gas). Categoría nueva **Frijoles charros**; en Verdura/Salsa se puede decir cuánto de la nota fue para charros y se guardan 2 renglones. En Sueldos el nombre se elige de una lista (los errores de dedo de un solo pago, como "Pefro", no salen).

La app usa la identidad de **Carnitas Estilo Clay**: paleta «Cobre y Noche» (Naranja Cazo `#E36414`, Azul Noche `#1B263B`, Ámbar `#F2A541`, Manteca `#FFF8F0`, Cobre `#B84A00`), letras Kanit y Archivo, y el escudo de la marca como ícono.

Además incluye un **tablero ejecutivo** (`carnitasdashboard.html`) para revisar el negocio por semana o por mes desde la computadora.

---

## ✨ Características

**Captura**
- **Selector de modo** para productos por peso: *Kilos · Gramos · Monto* en Carne y Tortillas, *Gramos · Monto* en Chicharrón
- **Precios por kilo, medio y cuarto** desde la pestaña `Precios`, visibles en cada botón: ¾ = medio + cuarto, 1¼ = kilo + cuarto, 1½ = kilo + medio (gramos y monto se calculan con el precio del kilo)
- **Piezas** para Gorditas, Tacos, Frijoles charros, Bebida y Torta, con el campo vacío y teclado numérico (sin un "1" que borrar)
- **Pollo** entero o medio (botones Medio · 1 · 1½ · 2 u otra cantidad)
- **Surtido** como un producto más: se guarda en un solo renglón con lo que se cobró (kilos, gramos o monto), sin repartos estimados entre cortes
- **Ticket en vivo** con ✕ para quitar productos antes de cobrar
- **Tacos regalados** por ticket (opcional, vacío cuenta como cero)
- **Venta perdida** por categoría: en kilos (¼, ½, ¾, 1 kg), piezas o monto, según el tipo de producto
- **Cobro según el método de pago**
  - *Efectivo*: "¿con cuánto paga?" con billetes sugeridos y cálculo del cambio; no deja registrar si el pago no cubre el total
  - *Tarjeta*: se registra al tocarla
  - *Transferencia*: muestra los datos de la cuenta con la CLABE en grande y agrupada para dictarla fácil; se registra hasta confirmar que llegó
- **Botón 🏦 Datos para transferencia** para mostrar la cuenta en cualquier momento, sin perder el ticket en curso

**Corregir lo capturado (v2.17)**
- **Insumos, Gastos y Sueldos**: abajo de cada captura, la lista *Registros* muestra lo del día (‹ › o calendario para ir a otro día). Con ✎ se corrige cualquier dato, **incluida la fecha**, o se borra el registro
- **Ventas › Día**: *Tickets del día* con ✎ para cambiar fecha, hora, cómo pagó, cantidades y totales, quitar productos o **borrar el ticket completo** (por ejemplo, un doble toque)
- **Ventas › Día**: *Ventas perdidas registradas* con ✎ para corregir hora, categoría, kilos, piezas, monto o motivo, o borrarla
- **Insumos › Revisar semana**: *Renglones de la semana* con ✎; se abre sola cuando hay una posible doble captura
- La corrección cambia **el mismo renglón** de la hoja (no agrega otro). Si hay dos renglones idénticos, borra solo uno. Sin señal, la corrección espera en la cola como cualquier captura
- Pedidos, cotizaciones, fechas, combos y costos ya se editaban desde su propia pantalla; precios y cuenta se cambian en la hoja

**Diseño**
- Funciona en **horizontal y vertical**: en horizontal el ticket va a un lado; en vertical baja a una barra fija con total y botón Cobrar, que se despliega al tocarla
- Respeta la muesca y las orillas del iPhone en ambas orientaciones

**Confiabilidad**
- **Todo se guarda primero en el celular** y luego se envía a la hoja. Sin señal, las capturas se quedan en cola y se reenvían solas al volver la conexión
- **Sin ventas duplicadas**: cada envío lleva un identificador único; si se reintenta un envío que ya había llegado, la hoja lo ignora
- **Sin esperas infinitas**: toda consulta tiene tiempo límite; si el servicio no responde, la app sigue funcionando con los últimos datos guardados
- **Sin inicio de sesión con Google**: la app habla con la hoja a través de un servicio de Apps Script protegido con clave

**Ventas en la app: Día | Semana**
- *Día*: venta total, tickets, ticket promedio, kilos de carne, comparación contra el mismo día de la semana anterior, venta por hora, categorías, método de pago y efectivo esperado en caja
- *Semana* (viernes a jueves): venta, utilidad, margen y tickets contra la semana anterior; cascada de la venta a la utilidad; sábado vs domingo con hora pico; categorías; productos principales; cobro; costos de la semana
- Aviso de costos incompletos cuando hay ventas sin insumos capturados

**Tablero ejecutivo**
- **Semana del negocio: viernes a jueves.** Las ventas de sábado y domingo se cruzan con los insumos, gastos y sueldos de esos 7 días; los periodos siempre son semanas completas
- Filtros: *Semana* (con flechas), *Últimas 4 semanas*, *Mes* (semanas cuyo sábado cae en el mes), *Todo* y *Personalizado*
- **Utilidad = ventas − carne − otros insumos − gastos − sueldos**, con margen y promedio de 4 semanas
- **Qué revisar en cada pestaña**: hasta 5 alertas ordenadas de lo más grave (▼) a lo positivo (▲), con umbrales configurables en `UMBRAL`
- *Resumen*: KPIs, alertas principales de todas las pestañas, venta y utilidad por semana con margen, cascada de la venta a la utilidad, mezcla por categoría, sábado vs domingo, cobro
- *Ventas*: mapa de calor día × hora, venta por hora, ranking de productos con regla 80/20, productos por ticket, tickets más grandes, ventas perdidas
- *Costos*: costo por semana, estado de resultados, evolución del precio por kilo por corte, compras por proveedor, costo de carne por kilo vendido, rendimiento, punto de equilibrio semanal, gastos y nómina
- *Datos*: **selector de tabla** (Ventas, Insumos, Gastos, Sueldos, Ventas perdidas) con indicadores y renglones marcados (`¿dup?`, `¿doble?`, `¿hora?`); alertas de captura (duplicados, doble cobro, ventas fuera de horario o en días no operativos, servicio desactualizado); calidad del histórico y descarga CSV de cualquier tabla
- **Clic para filtrar** por categoría o producto; botón de **tema claro/oscuro** que se recuerda
- Lee en vivo del servicio o de un Excel descargado de la hoja

---

## 🗂️ Categorías

<table>
<tr>
<td valign="top" width="50%">

**Insumos**
| | |
|---|---|
| Carne | Verdura/Salsa |
| Frijoles charros | Bebidas |
| Cerveza | |
| Desechables | Oxxo |
| Masa | Tortillas |
| Gas | Luz |
| Renta | Agua |
| Internet | Super |
| Otros | |

</td>
<td valign="top" width="50%">

**Gastos**
| |
|---|
| Oxxo |
| Comida |
| Postres |
| Otros |

</td>
</tr>
</table>

> `Oxxo` aparece en ambas secciones a propósito: en **Insumos** es una compra para el negocio (hielo, servilletas); en **Gastos** es consumo personal. Se reportan por separado.

---

## 🧱 Arquitectura

```
carnitas-app/
├── index.html              ← la app (HTML + CSS + JavaScript en un solo archivo)
├── carnitasdashboard.html  ← tablero ejecutivo
├── manifest.json           ← instalación como app en el celular
├── icon.png
├── logo_c.png              ← logo del encabezado
├── icons/                  ← íconos propios (sprite SVG + CSS + guía ICONOS.md)
└── Code.gs                 ← servicio de Google Apps Script (se pega en la hoja, no corre en GitHub)
```

```
 Celular (PWA)  ──┐                     ┌──> Google Sheets
                  ├──> Apps Script ─────┤    Ventas · Insumos · Gastos
 Tablero (web) ───┘    (clave de acceso)└──> Sueldos · VentasPerdidas · Precios
```

- **Sin frameworks, sin npm, sin build**: se edita y se sube directo
- **Google Apps Script** como servicio web: escribe y lee la hoja con permisos del dueño, así que la app no necesita iniciar sesión
- La clave vive en las propiedades del script, **nunca en el código** del repositorio
- Los datos bancarios viven en la pestaña `Cuenta` de la hoja, **nunca en el código**
- Las pestañas se crean solas la primera vez que se captura algo en cada una; si una pestaña existente tiene menos columnas, se agregan al final sin mover las actuales

### Hojas de Google

| Pestaña | Columnas |
|---|---|
| Ventas | Fecha · Ticket · Categoría · Producto · Modo · Cantidad · Precio unitario · Total · Método de pago · Nota · Combo |
| Insumos | Fecha · Categoría · Producto · Cantidad · Tipo · Precio unitario · Costo total · Proveedor |
| Gastos | Fecha · Categoría · Descripción · Monto · Proveedor |
| Sueldos | Fecha · Nombre · Puesto · Días trabajados · Monto pagado |
| VentasPerdidas | Fecha · Categoría · Kilos estimados · Motivo · Monto estimado · Piezas estimadas |
| Precios | Producto · Precio · Precio medio · Precio cuarto |
| Cuenta | Campo · Valor (CLABE, beneficiario, institución, celular) |
| Cotizaciones | Un renglón por cotización (folio, cliente, evento, importes, pagos y estado) |
| Asuetos | Fecha inicio · Fecha fin · Nombre · Tipo · Impacto estimado (%) · Considerar · Notas · ID · Actualizado · Efecto · Repetir · Fuente · Real (%) · Revisado |
| Cierres | Fecha · Carne sobrante (kg) · Notas (el cierre del domingo escribe aquí las carnitas que se guardan) |
| CierreDia | Fecha · Producto · Unidad · Preparado · Vendido · Se usa o se guarda · Equipo · Se regaló · Merma · Notas · ID · Actualizado |
| Revision | Semana · Concepto · Estado (No se compró · No trabajó · Pendiente) · Nota · Fecha |
| Costos | Producto · Categoría · Unidad · Costo · Fuente · Costo auto · Semanas · Actualizado · Notas |
| Combos | ID · Nombre · Inicio · Fin · Precio · Precio sugerido · Tipo de precio · Estado · Costo · Margen (%) · Precio normal · Productos · Creado · Actualizado |
| ComboDetalle | ID combo · Combo · Categoría · Producto · Modo · Cantidad · Precio normal · Costo |
| Pedidos | Folio · ID · Creado · Actualizado · Estado · Cliente · Teléfono · Fecha recoger · Hora · Tomó · Productos · Detalle · Kg carne · Total · Forma de pago · Abono · Método abono · Fecha abono · Saldo · Método saldo · Fecha entrega · Ticket venta · Notas · Motivo |

---

## 🚀 Despliegue

La app vive en GitHub Pages:

```
https://migueloted3v.github.io/carnitas-app/
https://migueloted3v.github.io/carnitas-app/carnitasdashboard.html
```

### Primera configuración
1. En la hoja de Google: **Extensiones → Apps Script**, pega `Code.gs`, ejecuta `crearClave()` y publícalo como **Aplicación web**
2. En la app: **⚙ Ajustes** → pega la URL del servicio y la clave → **Guardar y probar conexión**
3. En **⚙ Ajustes**: *Configurar precios de medio y cuarto* y *Crear pestaña Cuenta*
4. Llena la pestaña `Cuenta` en la hoja, ajusta `Precios` si hace falta y toca **Sincronizar precios y cuenta**

---

## 🔒 Datos

Todo vive en **tu** Google Drive. La app no tiene servidor propio ni guarda tus datos en ningún otro lugar. En el celular solo se guarda la configuración, los precios y las capturas pendientes de enviar cuando no hay internet.

---

## 📝 Historial de versiones

| Versión | Cambios |
|---|---|
| **2.17.0** | **Todo lo capturado se puede corregir o borrar, fecha incluida**: *Registros* por día en Insumos, Gastos y Sueldos (antes solo "Capturados hoy", sin editar Insumos ni Gastos) · *Tickets del día* y *Ventas perdidas registradas* en Ventas › Día · *Renglones de la semana* en Revisar semana · el pago de Sueldos ahora también corrige nombre, puesto y cualquier fecha · **servicio 2.17** con `editarFila` y `editarTicket` (hay que actualizar Apps Script; mientras, las correcciones esperan en la cola y las ventas se siguen enviando) |
| **2.13.0** | **Sueldos**: ✎ *Modificar* y *Borrar pago* en Revisar semana y en "Capturados hoy" (corrige el mismo renglón de la hoja, sin duplicar) · al pagar, días y monto vienen con el último pago de cada quien y el monto se ajusta por día · servicio: acción `editarSueldo` (POST) |
| **2.14.1** | Costos por producto: la **tortilla** ya no se calcula dividiendo la compra entre los kilos vendidos (casi toda se da con la carne y salía en ~$117/kg); ahora usa el precio de compra por kilo cuando capturas los kilos, o tu costo manual · **charros** solo con semanas donde se capturó la categoría Frijoles charros (mín. 2) · se recalculan los costos guardados en la tablet |
| **2.16.0** | **Fechas 2027**: la precarga suma la **Jornada electoral** (LFT art. 74 fr. IX, primer domingo de junio en años de elección federal; 6 jun 2027, también gubernatura de SLP) y las **vacaciones de Semana Santa SEP 2026-2027** (22 mar – 3 abr) · **aviso en Inicio** cuando el próximo fin de semana trae un puente o fecha que mueve la venta, con el ajuste y el pedido sugerido de carne cruda; al tocarlo abre *Planear compra* en esa semana · sin cambios en el servicio |
| **2.15.3** | Cotizaciones · Compartir con **dos formas**: *WhatsApp Web · tablet* (descarga el PDF y abre WhatsApp Web en Chrome con el chat y el mensaje; el PDF se adjunta con el clip) y *WhatsApp · celular* (menú de compartir con el PDF adjunto); la app pone primero la que corresponde al aparato · **Reenviar PDF** a la mano: en la barra de abajo (vertical) y como botón en *Mis cotizaciones* (Borrador = Compartir; Enviada/Vencida = Reenviar PDF) · corrige la lista de cotizaciones, que se veía desacomodada desde 2.15.0 por un estilo del Cierre del día con el mismo nombre · sin cambios en el servicio |
| **2.15.2** | Cotizaciones: botón **Reenviar PDF** en cotizaciones *Enviada* o *Vencida* · **Pagos parciales**: el anticipo puede ser cualquier monto (efectivo, transferencia o tarjeta) y la app muestra *Recibido* y *Falta por cobrar*; *+ Parte en otro método* para pagar en dos métodos (el detalle queda en Notas, a Ventas va el método de mayor monto); *Registrar saldo* viene con lo que falta y acepta abonos hasta liquidar; la lista dice *Falta $X antes del…* · sin cambios en el servicio |
| **2.15.1** | **Cotización en PDF** (Cotizaciones › *Compartir*): la app arma en la tablet una hoja carta con la marca Clay (escudo, folio, datos del evento, *Incluye* un producto por renglón, total, anticipo y saldo, CLABE de la pestaña *Cuenta*, condiciones, tel 444 325 8999) y la comparte con el menú de compartir (WhatsApp) junto con un mensaje corto; *Descargar PDF* y *Ver PDF completo* si la tablet no tiene WhatsApp; costo y margen nunca salen en el PDF · *Solo texto* sigue mandando el mensaje por wa.me, ahora con la lista de lo que incluye · paquete: *Chicharrón* pasa a **Durito botanero**, *Gorditas* a **Gorditas botaneras** (2 por persona) y se agrega **Ensalada** ($0.50 por persona) · librerías locales en `lib/` (html2canvas, jsPDF) y `escudo.jpg` · sin cambios en el servicio |
| **2.15.0** | **Cierre del día** (Ventas · día y semana › *Cerrar el día*, y aviso en Inicio sáb/dom desde las 5 pm): por charros, gordas, durito botanero y crakelyn, tortilla, tortilla para taco y carnitas solo pregunta lo que sobró y a dónde fue (*se usa mañana* / *se guarda* el domingo, *comida del equipo*, *se tiró*; las gordas *se regalan*). Lo preparado sale de los litros, la masa (16 gordas/kg) o los kilos comprados; lo vendido, de Ventas (vaso de charros = 234 ml). Si no cuadra lo marca *sin registrar* · **Tacos de cortesía**: 1 por cada venta de más de $50, con su costo (tortilla + ½ carne de un taco) · **Costos**: columna *Merma* y el costo automático de charros, gordas, durito y tortilla la incluye · **Planear compra**: cuánto preparar sábado y domingo (mediana de los últimos 4 + 10%) · servicio: pestaña `CierreDia`, acciones `cierres` (GET) y `guardarCierreDia` (POST) |
| **2.14.0** | **Menú de inicio adaptable**: Ventas siempre como opción principal (en horizontal ocupa 2 renglones, en vertical va a lo ancho), las demás se reacomodan solas según cuántas haya y todo cabe sin desplazarse · se quita **Sueldos** del menú (se paga en Insumos › Revisar semana) · Revisar semana sin conexión: botón *Pagar sueldos sin conexión* con el equipo y último pago guardados en la tablet (se encolan) · "+ Otra persona" con 1 o 2 días |
| **2.12.0** | **Combos por temporada**: armar a mano con margen en vivo, precio sugerido o propio, vigencia por fechas, borrador / pausar / duplicar · **Buscar mejor margen** entre combinaciones · pestaña *Combos* en Ventas y Pedidos, ticket mixto, corte a elegir al mismo precio y aviso para cobrar como combo · **Costos por producto** automáticos desde Insumos con ajuste manual · servicio: pestañas `Costos`, `Combos`, `ComboDetalle`, columna `Combo` en `Ventas`, acciones `combos` (GET), `guardarCombo` y `guardarCostos` (POST) |
| **2.10.0** | **Insumos › Revisar semana**: qué se capturó y qué falta por día contra lo habitual, aviso *Toca* para Gas/Desechables/Renta, sueldos por persona, captura y pago ahí mismo, *No se compró* / *No trabajó*, semanas anteriores con huecos y aviso de renglones repetidos · descripción automática y opcional, kilos de masa/tortillas y tanques de gas · categoría **Frijoles charros** y división de la nota de verdura · nombres de Sueldos de una lista · servicio: pestaña `Revision`, `rango` la incluye |
| **2.9.0** | Pedidos con captura tipo venta (categoría → producto → cantidad, piezas rápidas) · **Qué vendo**: Se vende / Pausada / Ya no por categoría y producto, guardado en `Precios` (`Estado`, `Estado desde`) · **Cortesías** en Ventas y Pedidos (renglón `Regalo` con lo que vale y motivo en la nueva columna `Nota` de `Ventas`), tarjeta de cortesías en el día · servicio: acción `guardarEstados` (POST), carne regalada cuenta en kg semanales |
| **2.8.0** | **Pedidos** para recoger: captura con catálogo y precios de Ventas, quién lo tomó, pago completo / abono / al recoger con saldo, estados Pendiente → Entregado / No pasó / Cancelado, **aviso 15 min antes** (sonido, vibración, notificación y barra fija), entrega con peso real que se registra en `Ventas` con ticket `PED-####` · corte de caja ajustado por abonos · kilos apartados en Planear la semana · KPIs de % que no pasan, ticket promedio y quién toma más pedidos · `sw.js` mínimo (sin caché) para las notificaciones · servicio: pestaña `Pedidos`, acciones `pedidos` (GET, incluye nombres de Sueldos) y `guardarPedido` (POST, folio con candado, una sola venta por pedido) |
| **2.7.0** | **Clientes perdidos** en el reporte de Ventas (día y semana) y en el tablero 2.4.0: número de clientes, venta perdida estimada (monto capturado o kilos/piezas valorados con tus precios), demanda real (venta + perdida) y % no atendido, qué buscaban, a qué hora y por qué · **Planear la semana** usa la demanda (venta + venta perdida) para no repetir faltantes; el factor crudo/vendido sigue con lo vendido · servicio: `ventas` devuelve `perdidas`, `rango` incluye `VentasPerdidas`, nueva acción `perdidas` |
| **2.6.0** | **Planear la semana**: pedido sugerido de carne cruda con el factor real de compra contra venta (descuenta lo que sobró), venta esperada con rango y comparación con hace un año · fechas atípicas con efecto ▼/▲/?, impacto de tus datos contra el tuyo y aviso para revisar después del fin de semana · fechas propias que se repiten cada año · precarga ampliada (SEP 2025-2026, FENAPO, Xantolo, Día del Maestro de Primaria SLP, regreso a clases, Día de las Madres y Día del Padre) · cierre del domingo con la carne sobrante (pestaña `Cierres`) · pestaña Histórico con compra contra venta · servicio: `semanal` trae kilos comprados y sobrantes |
| **2.5.0** | Apartado **Asuetos y pronóstico**: pestaña `Asuetos` con alta/edición/borrado y precarga de festivos de México (con su puente) · pronóstico semanal de venta y kilos de carne ajustado por asueto (impacto capturado, histórico del mismo asueto o promedio de asuetos, con encogimiento hacia 0% cuando hay pocos datos) · tabla de asuetos pasados vs. fin de semana normal · aviso de semana de asueto en la vista Semana · servicio: acciones `asuetos`, `semanal` y `guardarAsuetos` · ícono `icon-asuetos` |
| **2.4.2** | Íconos propios estilo Clay (`icons/icons.svg`): insignia en el menú principal, ícono del módulo en el encabezado y en *Nueva cotización*; 5 íconos de apoyo (venta perdida, transferencia, efectivo, tarjeta, ajustes). Ya no quedan emojis en la app. Los colores del set toman la paleta oficial de la app |
| **2.3.0** | Surtido se guarda en un solo renglón (sin reparto por porcentajes) · servicio: `ajustarZonaHoraria()`, `revisarSurtido()` y `consolidarSurtido()` para juntar el histórico, y `ping`/`todo` informan la zona horaria · tablero: alertas *Qué revisar* en las 4 pestañas, selector de tablas en *Datos*, aviso si el servicio está desactualizado, Surtido repartido se agrupa al mostrarlo · app: aviso en Ajustes si la hoja no está en hora de México |
| **2.2.1** | Servicio: las fechas se leen con la zona horaria de la propia hoja; corrige insumos capturados a mano que caían en la semana anterior y horas de venta recorridas 6 horas · acepta fechas escritas como texto (25/09/2026) |
| **2.2.0** | Semana del negocio de viernes a jueves en tablero y app · margen con gastos incluidos · vista *Semana* en la app · tablero con tema claro/oscuro, clic para filtrar, *Qué revisar*, mapa de calor, ranking 80/20, evolución del precio por kilo, compras por proveedor y punto de equilibrio · nueva acción `rango` en el servicio |
| **2.1.1** | Se quita el código QR (las cámaras no copian texto simple); la CLABE se muestra más grande y agrupada en bloques · el aviso de versiones distintas solo compara MAYOR.MENOR |
| **2.1.0** | Categoría Pollo (entero o medio) · precios por kilo, medio y cuarto desde la hoja, visibles en cada botón · cobro en efectivo con cálculo de cambio · cobro por transferencia con datos de cuenta · botón 🏦 para mostrar la cuenta sin perder el ticket · pestaña `Cuenta` · categorías en cuadrícula de 3 (vertical) y 5 (horizontal) |
| **2.0.0** | Servicio de Apps Script en lugar de inicio de sesión con Google · cola de envío con reintento y sin duplicados · selector Kilos/Gramos/Monto · chicharrón por monto · piezas sin valor precargado · venta perdida por categoría · diseño horizontal y vertical con barra de ticket · vista *Venta del día* · tablero ejecutivo nuevo · corrección de fecha después de las 6 p. m. · el Surtido cuadra exacto con lo cobrado |
| 1.x | Captura de ventas, insumos, gastos y sueldos; Surtido; tacos regalados; ventas perdidas por corte |

---

<div align="center">
<sub>Construido para un negocio de carnitas que abre sábado y domingo 🌮</sub>
</div>
