// Página del certificado (?id=dna-N) (R4.1 a R4.11).

import { cargarEstado } from '../modulos/almacenamiento.js';
import { construirCertificado } from '../modulos/certificado.js';

/** Crea un elemento con texto (siempre textContent, nunca HTML). */
function crear(etiqueta, texto, clase) {
  const el = document.createElement(etiqueta);
  if (texto !== undefined) el.textContent = texto;
  if (clase) el.className = clase;
  return el;
}

/** Muestra avisos de almacenamiento como texto. */
function mostrarAvisos(lista) {
  document.getElementById('avisos').replaceChildren(...lista.map((t) => crear('p', t, 'mensaje-aviso')));
}

/** Añade pares término/descripción a una lista de definiciones. */
function crearLista(pares) {
  const dl = document.createElement('dl');
  for (const [termino, valor] of pares) {
    dl.append(crear('dt', termino), crear('dd', valor));
  }
  return dl;
}

/** Mensaje de error con enlace de vuelta al panel (R4.11). */
function pintarError(mensaje, detalle = []) {
  const caja = crear('div', undefined, 'mensaje-error');
  caja.setAttribute('role', 'alert');
  caja.append(crear('p', mensaje));
  if (detalle.length) {
    const ul = document.createElement('ul');
    detalle.forEach((t) => ul.append(crear('li', t)));
    caja.append(ul);
  }
  const enlace = crear('a', 'Volver al panel de gestión');
  enlace.href = 'panel.html';
  const pEnlace = crear('p');
  pEnlace.append(enlace);
  caja.append(pEnlace);
  document.getElementById('resultado').replaceChildren(caja);
}

/** Pinta el certificado y el botón de impresión. */
function pintarCertificado(c) {
  const art = crear('article', undefined, 'certificado');
  art.setAttribute('aria-labelledby', 'titulo-certificado');
  const titulo = crear('h2', 'Certificado de donación para la deducción en el IRPF');
  titulo.id = 'titulo-certificado';
  art.append(
    titulo,
    crear('h3', 'Entidad donataria'),
    crearLista([
      ['Denominación', c.entidad.denominacion],
      ['NIF', c.entidad.nif],
      ['Domicilio', c.entidad.domicilio],
    ]),
    crear('h3', 'Donante'),
    crearLista([
      ['Nombre o razón social', c.donante.nombre],
      ['NIF', c.donante.nif],
      ['Domicilio fiscal', c.donante.domicilioFiscal],
    ]),
    crear('h3', 'Donación'),
    crearLista([
      ['Importe', c.donacion.importeTexto],
      ['Fecha de la donación', c.donacion.fechaTexto],
      ['Forma de pago', c.donacion.formaPagoTexto],
    ]),
    crear('p', c.textos.mencionMecenazgo),
    crear('p', c.textos.irrevocable),
    crear('p', `Fecha de emisión: ${c.fechaEmisionTexto}.`),
    crear('p', c.textos.orientativo, 'aviso-orientativo'),
  );

  const boton = crear('button', 'Imprimir certificado', 'boton');
  boton.type = 'button';
  boton.addEventListener('click', () => window.print());
  const acciones = crear('div', undefined, 'acciones');
  acciones.append(boton);

  document.getElementById('resultado').replaceChildren(art, crear('p'), acciones);
}

async function iniciar() {
  const { estado, avisos } = await cargarEstado();
  mostrarAvisos(avisos);
  const id = new URLSearchParams(window.location.search).get('id') ?? '';
  const r = construirCertificado(id, estado, new Date());
  if (r.ok) return pintarCertificado(r.certificado);
  if (r.noExiste) return pintarError('No existe ninguna donación con ese identificador, por lo que no se puede mostrar el certificado.');
  pintarError(r.motivo ?? 'No se puede emitir el certificado porque faltan datos obligatorios:', r.faltan);
}

iniciar();
