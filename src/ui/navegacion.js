// Menú móvil accesible: sin JS la navegación queda siempre visible.
document.documentElement.classList.add('js');
const boton = document.querySelector('.menu-boton');
const menu = document.getElementById('menu-principal');
if (boton && menu) {
  const cambiar = (abrir) => {
    menu.classList.toggle('abierto', abrir);
    boton.setAttribute('aria-expanded', String(abrir));
  };
  boton.addEventListener('click', () => cambiar(!menu.classList.contains('abierto')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) { cambiar(false); boton.focus(); }
  });
}
