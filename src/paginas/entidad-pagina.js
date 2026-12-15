// Página de la ficha de la entidad: enlaza el formulario con el módulo de dominio.

import { guardarEntidad, leerEntidad, puedeEmitirCertificados } from '../modulos/entidad.js';
import { mostrarErrorApi, limpiarAvisos } from '../ui/avisos.js';
import { limpiarErrores, mostrarErrores } from '../ui/errores.js';

const formulario = document.getElementById('formulario-entidad');
const resultado = document.getElementById('resultado');
const avisos = document.getElementById('avisos');

/** Rellena el formulario con los datos de la entidad. */
function rellenar(entidad) {
  formulario.elements.denominacion.value = entidad.denominacion;
  formulario.elements.nif.value = entidad.nif;
  formulario.elements.domicilio.value = entidad.domicilio;
  formulario.elements.acogidaLey49.checked = entidad.acogidaLey49;
}

/** Lee los valores actuales del formulario. */
function leerFormulario() {
  return {
    denominacion: formulario.elements.denominacion.value,
    nif: formulario.elements.nif.value,
    domicilio: formulario.elements.domicilio.value,
    acogidaLey49: formulario.elements.acogidaLey49.checked,
  };
}

/** Mensaje de confirmación según la acogida a la Ley 49/2002. */
function textoGuardado(datos) {
  return puedeEmitirCertificados(datos)
    ? 'Ficha guardada. La entidad puede emitir certificados.'
    : 'Ficha guardada. Sin acogida a la Ley 49/2002 no se emitirán certificados.';
}

async function alEnviar(evento) {
  evento.preventDefault();
  resultado.textContent = '';
  const datos = leerFormulario();
  const r = await guardarEntidad(datos);
  if (!r.ok && r.errores && Object.keys(r.errores).length > 0) {
    mostrarErrores(formulario, r.errores);
    return;
  }
  limpiarErrores(formulario);
  if (r.ok) resultado.textContent = textoGuardado(datos);
  else mostrarErrorApi(resultado, { estado: r.estado, message: r.aviso }); // no se limpia el formulario
}

async function iniciar() {
  try {
    const { entidad } = await leerEntidad();
    limpiarAvisos(avisos);
    rellenar(entidad);
  } catch (e) {
    mostrarErrorApi(avisos, e, iniciar);
  }
}

formulario.addEventListener('submit', alEnviar);
iniciar();