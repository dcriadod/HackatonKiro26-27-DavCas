// Página de alta de donantes: enlaza el formulario con el módulo de dominio.

import { crearDonante } from '../modulos/donantes.js';
import { mostrarErrorApi } from '../ui/avisos.js';
import { limpiarErrores, mostrarErrores } from '../ui/errores.js';

const formulario = document.getElementById('formulario-donante');
const resultado = document.getElementById('resultado');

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
    mostrarErrorApi(resultado, { estado: r.estado, message: r.aviso }); // no se limpia el formulario
    return;
  }
  resultado.textContent = `Donante «${r.donante.nombre}» guardado correctamente.`;
  formulario.reset();
  formulario.elements.nombre.focus();
}

formulario.addEventListener('submit', alEnviar);
