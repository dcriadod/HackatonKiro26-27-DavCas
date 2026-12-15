// Página de registro de donaciones: enlaza el formulario con el módulo de dominio.

import { crearDonacion } from '../modulos/donaciones.js';
import { cargarEstado } from '../modulos/almacenamiento.js';
import { formatearFecha, formatearImporte } from '../modulos/formato.js';
import { enmascararNif } from '../modulos/donantes.js';
import { limpiarErrores, mostrarErrores } from '../ui/errores.js';

const formulario = document.getElementById('formulario-donacion');
const resultado = document.getElementById('resultado');
const avisos = document.getElementById('avisos');
const sinDonantes = document.getElementById('sin-donantes');

/** Fecha de hoy en formato AAAA-MM-DD (hora local). */
function hoyComoTexto() {
  const f = new Date();
  const mes = String(f.getMonth() + 1).padStart(2, '0');
  const dia = String(f.getDate()).padStart(2, '0');
  return `${f.getFullYear()}-${mes}-${dia}`;
}

/** Muestra avisos de almacenamiento como texto. */
function mostrarAvisos(lista) {
  avisos.replaceChildren(...lista.map((texto) => {
    const p = document.createElement('p');
    p.className = 'mensaje-aviso';
    p.textContent = texto;
    return p;
  }));
}

/** Rellena el selector de donantes (NIF parcialmente oculto, R5.7). */
function rellenarDonantes(donantes) {
  const selector = formulario.elements.donanteId;
  const opciones = donantes.map((d) => {
    const o = document.createElement('option');
    o.value = d.id;
    o.textContent = `${d.nombre} (${enmascararNif(d.nif)})`;
    return o;
  });
  selector.append(...opciones);
}

/** Lee los valores actuales del formulario. */
function leerFormulario() {
  return {
    donanteId: formulario.elements.donanteId.value,
    fecha: formulario.elements.fecha.value,
    importe: formulario.elements.importe.value,
    formaPago: formulario.elements.formaPago.value,
  };
}

async function alEnviar(evento) {
  evento.preventDefault();
  resultado.textContent = '';
  const r = await crearDonacion(leerFormulario());
  if (!r.ok && r.errores && Object.keys(r.errores).length > 0) {
    mostrarErrores(formulario, r.errores);
    return;
  }
  limpiarErrores(formulario);
  if (!r.ok) {
    resultado.textContent = `Error: ${r.aviso}`;
    return;
  }
  const { donacion } = r;
  resultado.textContent = `Donación de ${formatearImporte(donacion.importe)} del ${formatearFecha(donacion.fecha)} guardada correctamente.`;
  formulario.reset();
  formulario.elements.donanteId.focus();
}

async function iniciar() {
  const { estado, avisos: lista } = await cargarEstado();
  mostrarAvisos(lista);
  formulario.elements.fecha.max = hoyComoTexto();
  if (estado.donantes.length === 0) {
    sinDonantes.hidden = false;
    formulario.hidden = true;
    return;
  }
  rellenarDonantes(estado.donantes);
  formulario.addEventListener('submit', alEnviar);
}

iniciar();
