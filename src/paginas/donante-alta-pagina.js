// Página de alta de donantes: enlaza el formulario con el módulo de dominio.

import { crearDonante } from '../modulos/donantes.js';
import { cargarEstado } from '../modulos/almacenamiento.js';
import { limpiarErrores, mostrarErrores } from '../ui/errores.js';

const formulario = document.getElementById('formulario-donante');
const resultado = document.getElementById('resultado');
const avisos = document.getElementById('avisos');

/** Muestra avisos de almacenamiento como texto. */
function mostrarAvisos(lista) {
  avisos.replaceChildren(...lista.map((texto) => {
    const p = document.createElement('p');
    p.className = 'mensaje-aviso';
    p.textContent = texto;
    return p;
  }));
}

/** Lee los valores actuales del formulario. */
function leerFormulario() {
  return {
    nombre: formulario.elements.nombre.value,
    nif: formulario.elements.nif.value,
    domicilioFiscal: formulario.elements.domicilioFiscal.value,
    consentimiento: formulario.elements.consentimiento.checked,
  };
}

async function alEnviar(evento) {
  evento.preventDefault();
  resultado.textContent = '';
  const r = await crearDonante(leerFormulario());
  if (!r.ok && r.errores && Object.keys(r.errores).length > 0) {
    mostrarErrores(formulario, r.errores);
    return;
  }
  limpiarErrores(formulario);
  if (!r.ok) {
    resultado.textContent = `Error: ${r.aviso}`;
    return;
  }
  resultado.textContent = `Donante «${r.donante.nombre}» guardado correctamente.`;
  formulario.reset();
  formulario.elements.nombre.focus();
}

async function iniciar() {
  const { avisos: lista } = await cargarEstado();
  mostrarAvisos(lista);
  formulario.addEventListener('submit', alEnviar);
}

iniciar();
