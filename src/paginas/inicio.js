// Portada: pinta los datos reales de la entidad y el impacto de las donaciones (GET /api/impacto).

import { leerImpacto } from '../modulos/almacenamiento.js';
import { formatearImporte } from '../modulos/formato.js';
import { mostrarErrorApi, limpiarAvisos } from '../ui/avisos.js';

const avisos = document.getElementById('avisos-impacto');
const cifras = document.getElementById('cifras-impacto');
const respaldo = document.getElementById('impacto-respaldo');
const entidad = document.getElementById('datos-entidad');

/** Crea un elemento de la lista de cifras (dt + dd dentro de un div). */
function crearCifra(etiqueta, valor) {
  const caja = document.createElement('div');
  caja.className = 'tarjeta';
  const dt = document.createElement('dt');
  dt.textContent = etiqueta;
  const dd = document.createElement('dd');
  dd.textContent = valor;
  dd.style.fontSize = '1.75rem';
  dd.style.fontWeight = '700';
  dd.style.margin = '0';
  caja.append(dt, dd);
  return caja;
}

/** Pinta la entidad y las cifras. Si faltan datos de la entidad, deja el texto de respaldo. */
function pintar(impacto) {
  const { denominacion, domicilio } = impacto.entidad ?? {};
  if (denominacion) entidad.textContent = domicilio ? `${denominacion}. ${domicilio}.` : `${denominacion}.`;
  cifras.replaceChildren(
    crearCifra('Total recaudado', formatearImporte(impacto.totalRecaudado)),
    crearCifra('Donaciones registradas', String(impacto.totalDonaciones)),
    crearCifra('Donantes', String(impacto.totalDonantes)),
  );
  cifras.hidden = false;
  respaldo.hidden = true;
}

async function iniciar() {
  try {
    const impacto = await leerImpacto();
    limpiarAvisos(avisos);
    pintar(impacto);
  } catch (e) {
    mostrarErrorApi(avisos, e, iniciar);
  }
}

iniciar();
