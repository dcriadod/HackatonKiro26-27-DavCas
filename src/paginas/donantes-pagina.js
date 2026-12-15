// Página de listado de donantes (R5.1, R5.3, R5.5 a R5.7) y mejora M1 (exportar y eliminar).

import { leerEstado } from '../modulos/almacenamiento.js';
import { eliminarDonante, enmascararNif, exportarDonante } from '../modulos/donantes.js';
import { mostrarErrorApi } from '../ui/avisos.js';
import { pintarTabla } from '../ui/tablas.js';

let estadoActual = null;
let donanteEnDialogo = null; // { id, nombre, boton }

/** Crea un botón de acción de fila con el nombre del donante en su texto accesible. */
function crearBoton(texto, donante, clase, alPulsar) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = `boton ${clase}`;
  boton.append(texto);
  const oculto = document.createElement('span');
  oculto.className = 'sr-only';
  oculto.textContent = ` de ${donante.nombre}`;
  boton.append(oculto);
  boton.addEventListener('click', () => alPulsar(donante, boton));
  return boton;
}

/** Celda de acciones: exportar y eliminar. */
function crearAcciones(donante) {
  const div = document.createElement('div');
  div.className = 'acciones';
  div.append(
    crearBoton('Exportar datos', donante, 'boton-secundario', (d) => descargarDatos(d.id)),
    crearBoton('Eliminar', donante, 'boton-acento', abrirDialogo),
  );
  return div;
}

const COLUMNAS = [
  { titulo: 'Nombre o razón social', valor: (d) => d.nombre },
  { titulo: 'NIF', valor: (d) => enmascararNif(d.nif) },
  { titulo: 'Acciones', valor: crearAcciones },
];

/** Muestra un mensaje de texto en la región de estado. */
function mostrarMensaje(texto, clase = 'mensaje-exito') {
  const p = document.createElement('p');
  p.className = clase;
  p.textContent = texto;
  document.getElementById('avisos').replaceChildren(p);
}

function pintarListado() {
  pintarTabla(document.getElementById('tabla-donantes'), {
    titulo: 'Donantes registrados',
    columnas: COLUMNAS,
    filas: estadoActual.donantes,
    mensajeVacio: 'No hay donantes registrados.',
  });
}

/** Descarga un JSON con los datos del donante, generado en el navegador (M1). */
async function descargarDatos(donanteId) {
  let datos;
  try {
    datos = await exportarDonante(donanteId);
  } catch (e) {
    mostrarErrorApi(document.getElementById('avisos'), e);
    return;
  }
  if (!datos) {
    mostrarMensaje('El donante ya no existe. Se ha actualizado el listado.', 'mensaje-aviso');
    await recargarListado();
    return;
  }
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `donante-${donanteId}.json`;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
  mostrarMensaje(`Se han exportado los datos de ${datos.donante.nombre} al fichero donante-${donanteId}.json. Contiene el NIF completo: trátelo con cuidado.`);
}
function abrirDialogo(donante, boton) {
  const n = estadoActual.donaciones.filter((d) => d.donanteId === donante.id).length;
  donanteEnDialogo = { id: donante.id, nombre: donante.nombre, boton };
  document.getElementById('dialogo-texto').textContent =
    `Se eliminará a ${donante.nombre} y ${n === 1 ? 'su donación registrada' : `sus ${n} donaciones registradas`}.`;
  const dialogo = document.getElementById('dialogo-eliminar');
  dialogo.showModal();
  document.getElementById('dialogo-cancelar').focus(); // foco inicial en la opción segura
}

/** Devuelve el foco al botón de origen; si la fila ya no existe, al listado. */
function devolverFoco() {
  const origen = donanteEnDialogo?.boton;
  if (origen && origen.isConnected) origen.focus();
  else document.getElementById('tabla-donantes').querySelector('button')?.focus();
}

async function confirmarEliminacion() {
  const { id, nombre } = donanteEnDialogo;
  document.getElementById('dialogo-eliminar').close('confirmado');
  try {
    const r = await eliminarDonante(id);
    if (r.ok) mostrarMensaje(`Se ha eliminado a ${nombre} y ${r.donacionesEliminadas} donación(es).`);
    else mostrarMensaje('El donante ya no existe. Se ha actualizado el listado.', 'mensaje-aviso');
  } catch (e) {
    // No se da por eliminado nada: el listado queda como estaba.
    mostrarErrorApi(document.getElementById('avisos'), e);
    devolverFoco();
    return;
  }
  await recargarListado();
  devolverFoco();
}
function prepararDialogo() {
  const dialogo = document.getElementById('dialogo-eliminar');
  document.getElementById('dialogo-cancelar').addEventListener('click', () => dialogo.close('cancelado'));
  document.getElementById('dialogo-confirmar').addEventListener('click', confirmarEliminacion);
  document.getElementById('dialogo-exportar').addEventListener('click', () => descargarDatos(donanteEnDialogo.id));
  // Escape y cierre por Cancelar devuelven el foco al botón que abrió el diálogo
  dialogo.addEventListener('close', () => {
    if (dialogo.returnValue !== 'confirmado') devolverFoco();
    dialogo.returnValue = '';
  });
}

/** Vuelve a leer el estado y repinta el listado (el mensaje de confirmación se conserva). */
async function recargarListado() {
  try {
    estadoActual = await leerEstado();
  } catch (e) {
    mostrarErrorApi(document.getElementById('avisos'), e, iniciar);
    return;
  }
  pintarListado();
}

async function iniciar() {
  try {
    estadoActual = await leerEstado();
  } catch (e) {
    mostrarErrorApi(document.getElementById('avisos'), e, iniciar);
    return;
  }
  document.getElementById('avisos').replaceChildren();
  pintarListado();
}

prepararDialogo();
iniciar();