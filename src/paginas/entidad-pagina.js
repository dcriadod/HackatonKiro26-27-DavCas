// Página de la ficha de la entidad: enlaza el formulario con el módulo de dominio.

import { guardarEntidad, leerEntidad, puedeEmitirCertificados } from '../modulos/entidad.js';
import { limpiarErrores, mostrarErrores } from '../ui/errores.js';

const formulario = document.getElementById('formulario-entidad');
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
  resultado.textContent = r.ok ? textoGuardado(datos) : `Error: ${r.aviso}`;
}

async function iniciar() {
  const { entidad, avisos: lista } = await leerEntidad();
  mostrarAvisos(lista);
  rellenar(entidad);
  formulario.addEventListener('submit', alEnviar);
}

iniciar();
