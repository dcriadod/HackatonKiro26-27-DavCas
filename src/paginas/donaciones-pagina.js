// Página de listado de donaciones (R5.2 a R5.7).

import { cargarEstado } from '../modulos/almacenamiento.js';
import { ETIQUETAS_PAGO, ordenarPorFechaDescendente } from '../modulos/donaciones.js';
import { enmascararNif } from '../modulos/donantes.js';
import { formatearFecha, formatearImporte } from '../modulos/formato.js';
import { pintarTabla } from '../ui/tablas.js';

/** Muestra avisos de almacenamiento como texto. */
function mostrarAvisos(lista) {
  const destino = document.getElementById('avisos');
  destino.replaceChildren(...lista.map((texto) => {
    const p = document.createElement('p');
    p.className = 'mensaje-aviso';
    p.textContent = texto;
    return p;
  }));
}

/** Crea el enlace «Ver certificado» con contexto para lectores de pantalla. */
function crearEnlaceCertificado(donacion, donante) {
  const a = document.createElement('a');
  a.href = `certificado.html?id=${encodeURIComponent(donacion.id)}`;
  a.append('Ver certificado');
  const contexto = document.createElement('span');
  contexto.className = 'sr-only';
  contexto.textContent = ` de la donación de ${donante?.nombre ?? 'donante desconocido'} del ${formatearFecha(donacion.fecha) || donacion.fecha}`;
  a.append(contexto);
  return a;
}

/** Define las columnas; `donantes` es un mapa id → donante. */
function crearColumnas(donantes) {
  const donanteDe = (d) => donantes.get(d.donanteId);
  return [
    { titulo: 'Fecha', valor: (d) => formatearFecha(d.fecha) || d.fecha },
    { titulo: 'Donante', valor: (d) => donanteDe(d)?.nombre ?? 'Donante desconocido' },
    { titulo: 'NIF', valor: (d) => (donanteDe(d) ? enmascararNif(donanteDe(d).nif) : '') },
    { titulo: 'Importe', valor: (d) => formatearImporte(d.importe) },
    { titulo: 'Forma de pago', valor: (d) => ETIQUETAS_PAGO[d.formaPago] ?? d.formaPago },
    { titulo: 'Acción', valor: (d) => crearEnlaceCertificado(d, donanteDe(d)) },
  ];
}

async function iniciar() {
  const { estado, avisos } = await cargarEstado();
  mostrarAvisos(avisos);
  const donantes = new Map(estado.donantes.map((d) => [d.id, d]));
  pintarTabla(document.getElementById('tabla-donaciones'), {
    titulo: 'Donaciones registradas',
    columnas: crearColumnas(donantes),
    filas: ordenarPorFechaDescendente(estado.donaciones),
    mensajeVacio: 'No hay donaciones registradas.',
  });
}

iniciar();
