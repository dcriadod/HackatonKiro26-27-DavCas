// Página de registro de donaciones: enlaza el formulario con el módulo de dominio.

import { crearDonacion } from '../modulos/donaciones.js';
import { leerEstado } from '../modulos/almacenamiento.js';
import { formatearFecha, formatearImporte } from '../modulos/formato.js';
import { enmascararNif } from '../modulos/donantes.js';
import { mostrarErrorApi, limpiarAvisos } from '../ui/avisos.js';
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
    mostrarErrorApi(resultado, { estado: r.estado, message: r.aviso }); // no se limpia el formulario
    return;
  }
  const { donacion } = r;
  resultado.textContent = `Donación de ${formatearImporte(donacion.importe)} del ${formatearFecha(donacion.fecha)} guardada correctamente.`;
  formulario.reset();
  formulario.elements.donanteId.focus();
}

async function iniciar() {
  let estado;
  try {
    estado = await leerEstado();
  } catch (e) {
    formulario.hidden = true;
    mostrarErrorApi(avisos, e, iniciar);
    return;
  }
  limpiarAvisos(avisos);
  formulario.elements.fecha.max = hoyComoTexto();
  if (estado.donantes.length === 0) {
    sinDonantes.hidden = false;
    formulario.hidden = true;
    return;
  }
  formulario.hidden = false;
  rellenarDonantes(estado.donantes);
}

formulario.addEventListener('submit', alEnviar);
iniciar();