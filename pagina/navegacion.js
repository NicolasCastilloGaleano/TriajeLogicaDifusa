// Índice en forma de sendero, tema claro u oscuro y modo presentación.
(function () {
  const $ = (s) => document.querySelector(s);
  const raiz = document.documentElement;
  const enlaces = [...document.querySelectorAll('.camino a')];
  const secciones = enlaces.map((a) => $(a.getAttribute('href')));
  const movimiento = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
  let actual = 0;

  // ---------- Sendero ----------
  let largos = [];

  function trazar(puntos) {
    return puntos.map(([x, y], i) => {
      if (i === 0) return `M${x},${y}`;
      const [xa, ya] = puntos[i - 1];
      const medio = (ya + y) / 2;
      return `C${xa},${medio} ${x},${medio} ${x},${y}`;
    }).join(' ');
  }

  function dibujarSendero() {
    const camino = $('#camino');
    if (!camino.offsetHeight) return;
    const puntos = enlaces.map((a, i) => [i % 2 ? 25 : 8, a.parentElement.offsetTop + a.offsetHeight / 2]);
    const hecho = $('.sendero-hecho');
    largos = puntos.map((_, i) => {
      if (i === 0) return 0;
      hecho.setAttribute('d', trazar(puntos.slice(0, i + 1)));
      return hecho.getTotalLength();
    });
    $('.sendero-base').setAttribute('d', trazar(puntos));
    hecho.setAttribute('d', trazar(puntos));
    avanzarSendero();
  }

  function avanzarSendero() {
    if (!largos.length) return;
    const hecho = $('.sendero-hecho');
    hecho.style.strokeDasharray = `${largos[actual]} ${largos[largos.length - 1] + 10}`;
    hecho.style.visibility = actual === 0 ? 'hidden' : 'visible';
  }

  function marcar(i) {
    actual = i;
    enlaces.forEach((a, j) => {
      a.classList.toggle('pasada', j < i);
      if (j === i) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    $('#barra-titulo').textContent = enlaces[i].textContent;
    $('#mando-donde').textContent = `${i + 1} de ${enlaces.length}`;
    $('#mando-antes').disabled = i === 0;
    $('#mando-despues').disabled = i === enlaces.length - 1;
    avanzarSendero();
  }

  // La sección activa es la que cruza el centro de la pantalla.
  const observador = new IntersectionObserver((entradas) => {
    for (const e of entradas) if (e.isIntersecting) marcar(secciones.indexOf(e.target));
  }, { rootMargin: '-50% 0px -50% 0px' });
  secciones.forEach((s) => observador.observe(s));
  document.addEventListener('scrollend', ubicar);
  new ResizeObserver(dibujarSendero).observe($('#camino'));
  marcar(0);
  dibujarSendero();

  // ---------- Índice en pantallas pequeñas ----------
  function abrirRuta(abierta) {
    $('#ruta').classList.toggle('abierta', abierta);
    $('#abrir-ruta').setAttribute('aria-expanded', String(abierta));
    $('#abrir-ruta').textContent = abierta ? 'Cerrar' : 'Índice';
    if (abierta) dibujarSendero();
  }
  $('#abrir-ruta').addEventListener('click', () => abrirRuta(!$('#ruta').classList.contains('abierta')));
  $('#ruta').addEventListener('click', (ev) => { if (ev.target.closest('a')) abrirRuta(false); });

  // ---------- Tema ----------
  const esOscuro = () => (raiz.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  function avisarTema() {
    $('#cambiar-tema').textContent = esOscuro() ? 'Modo día' : 'Modo noche';
    document.dispatchEvent(new Event('tema'));
  }
  $('#cambiar-tema').addEventListener('click', () => {
    raiz.dataset.theme = esOscuro() ? 'light' : 'dark';
    avisarTema();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', avisarTema);
  avisarTema();

  // ---------- Modo presentación ----------
  const presentando = () => raiz.classList.contains('presentando');

  function irA(i) {
    const destino = Math.max(0, Math.min(secciones.length - 1, i));
    secciones[destino].scrollIntoView({ behavior: movimiento() });
  }

  // Se calcula con la posición real: el observador puede avisar tarde o no avisar.
  function ubicar() {
    const i = secciones.findLastIndex((s) => s.getBoundingClientRect().top <= innerHeight / 2);
    marcar(Math.max(0, i));
  }

  // Si la sección no cabe en la pantalla, primero la recorre. Así el control remoto no salta contenido.
  function paso(direccion) {
    ubicar();
    const caja = secciones[actual].getBoundingClientRect();
    const queda = direccion > 0 ? caja.bottom - innerHeight : -caja.top;
    if (queda > 40) scrollBy({ top: direccion * Math.min(queda, innerHeight * 0.8), behavior: movimiento() });
    else irA(actual + direccion);
  }

  function presentar(activo) {
    ubicar();
    const i = actual;
    raiz.classList.toggle('presentando', activo);
    $('#mando').hidden = !activo;
    abrirRuta(false);
    secciones[i].scrollIntoView({ behavior: 'instant' });
    if (activo) {
      $('#mando-despues').focus({ preventScroll: true });
      // La pantalla completa es opcional: el modo funciona aunque el navegador la rechace.
      if (raiz.requestFullscreen) raiz.requestFullscreen().catch(() => {});
    } else {
      if (document.fullscreenElement) document.exitFullscreen();
      $('#presentar').focus({ preventScroll: true });
    }
  }

  $('#presentar').addEventListener('click', () => presentar(true));
  $('#mando-salir').addEventListener('click', () => presentar(false));
  $('#mando-antes').addEventListener('click', () => paso(-1));
  $('#mando-despues').addEventListener('click', () => paso(1));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && presentando()) presentar(false);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (presentando()) presentar(false);
      else if ($('#ruta').classList.contains('abierta')) { abrirRuta(false); $('#abrir-ruta').focus(); }
      return;
    }
    if (!presentando() || ev.target.closest('input, select, textarea, .desliza, .catalogo')) return;
    const direccion = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[ev.key];
    if (direccion) { ev.preventDefault(); paso(direccion); }
  });
})();
