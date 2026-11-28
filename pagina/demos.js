// Demostraciones de la página. Todos los resultados salen del motor del prototipo.
(function () {
  const T = globalThis.Triaje;
  const $ = (s) => document.querySelector(s);
  if (!T || !T.inferir || !T.casosValidacion) { $('#sin-motor').hidden = false; return; }

  const ROM = ['', 'I', 'II', 'III', 'IV', 'V'];
  const num = (x, d = 1) => x.toFixed(d).replace('.', ',');
  const simple = (x) => String(x).replace('.', ',');
  const pct = (x) => `${Math.round(x * 100)} %`;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sello = (n) => `<span class="sello" data-nivel="${n}"><span>${ROM[n]}</span></span>`;
  const dato = (id, v) => {
    const variable = T.variables[id];
    if (v === null || v === undefined || v === '') return 'sin medir';
    if (variable.tipo === 'categorica') return variable.terminos[v].etiqueta;
    return id === 'dolor' ? `${simple(v)}/10` : `${simple(v)} ${variable.unidad}`;
  };
  const edadTexto = (e) => (e < 2 ? `${Math.round(e * 12)} meses` : `${simple(e)} años`);

  // Grupo de botones en el que solo uno queda elegido.
  function opciones(caja, lista, alElegir) {
    caja.innerHTML = lista.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(x)}</button>`).join('');
    const elegir = (i) => {
      caja.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      alElegir(i);
    };
    caja.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (b) elegir(Number(b.dataset.i));
    });
    elegir(0);
  }

  // ---------- Portada: montañas ----------
  const lienzo = $('#montanas');
  let claridad = 0;
  let cuadro = 0;

  function colores(nombres) {
    const sonda = document.createElement('i');
    document.body.append(sonda);
    const lista = nombres.map((n) => {
      sonda.style.color = `var(${n})`;
      return getComputedStyle(sonda).color.match(/[\d.]+/g).slice(0, 3).map(Number);
    });
    sonda.remove();
    return lista;
  }
  const mezclar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgba = (c, a = 1) => `rgba(${c.join(',')},${a})`;

  function altura(u, capa) {
    const f = 1.5 + capa * 0.35;
    const pico = 1 - Math.abs(Math.sin(u * Math.PI * f + capa * 1.7));
    return pico * 0.62 + 0.24 * Math.sin(u * 9.3 + capa * 2.1) + 0.09 * Math.sin(u * 27 + capa) + 0.035 * Math.sin(u * 71 + capa * 3);
  }

  function dibujarMontanas() {
    const { width: w, height: h } = lienzo.getBoundingClientRect();
    if (!w) return;
    const escala = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = w * escala;
    lienzo.height = h * escala;
    const g = lienzo.getContext('2d');
    g.scale(escala, escala);
    const [lejos, cerca, niebla, astro] = colores(['--cumbre-lejos', '--cumbre-cerca', '--niebla', '--astro']);
    const bruma = 1 - claridad;
    const zona = Math.min(h * 0.62, 520);

    // El sol o la luna solo cabe entre el título y la hoja; en pantallas angostas taparía texto.
    if (w > 1000) {
      g.fillStyle = rgba(astro, 0.35 + claridad * 0.6);
      g.beginPath();
      g.arc(w * 0.49, h * 0.12, 38, 0, Math.PI * 2);
      g.fill();
    }

    const CAPAS = 5;
    for (let c = 0; c < CAPAS; c += 1) {
      const t = c / (CAPAS - 1);
      const base = h - zona * (0.66 - t * 0.56);
      const alto = zona * (0.3 - t * 0.1);
      const cima = (x) => base - altura(x / Math.max(w, 900), c) * alto;
      g.fillStyle = rgba(mezclar(mezclar(lejos, cerca, t), niebla, bruma * (0.88 - t * 0.5)));
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w + 3; x += 3) g.lineTo(x, cima(x));
      g.lineTo(w, h);
      g.fill();

      // El centro de salud aparece en la penúltima cumbre.
      if (c === 3) {
        const x = w * 0.16;
        const y = cima(x) + 2;
        g.fillStyle = rgba(mezclar(astro, niebla, bruma * 0.5));
        g.fillRect(x - 11, y - 14, 22, 15);
        g.fillStyle = rgba(colores(['--acento'])[0], 0.35 + claridad * 0.65);
        g.beginPath();
        g.moveTo(x - 15, y - 13); g.lineTo(x, y - 25); g.lineTo(x + 15, y - 13);
        g.fill();
      }

      const capaNiebla = g.createLinearGradient(0, base - alto, 0, base + alto * 1.4);
      capaNiebla.addColorStop(0, rgba(niebla, 0));
      capaNiebla.addColorStop(0.7, rgba(niebla, (0.15 + bruma * 0.6) * (1 - t * 0.65)));
      capaNiebla.addColorStop(1, rgba(niebla, 0));
      g.fillStyle = capaNiebla;
      g.fillRect(0, base - alto, w, alto * 2.4);
    }
  }

  function despejar(meta) {
    cancelAnimationFrame(cuadro);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { claridad = meta; dibujarMontanas(); return; }
    const inicio = performance.now();
    const desde = claridad;
    const animar = (ahora) => {
      const p = Math.min(1, Math.max(0, (ahora - inicio) / 700));
      claridad = desde + (meta - desde) * (1 - (1 - p) ** 3);
      dibujarMontanas();
      if (p < 1) cuadro = requestAnimationFrame(animar);
    };
    cuadro = requestAnimationFrame(animar);
  }
  new ResizeObserver(dibujarMontanas).observe(lienzo);
  document.addEventListener('tema', dibujarMontanas);

  // ---------- Portada: hoja de triaje ----------
  const V09 = T.casosPrimeraRonda.find((c) => c.id === 'V09');
  const ORDEN = ['dolor', 'temperatura', 'conciencia', 'respiracion', 'spo2', 'fr', 'fc', 'pas'];
  const CORTO = {
    dolor: 'Dolor', temperatura: 'Temperatura', conciencia: 'Conciencia', respiracion: 'Trabajo respiratorio', spo2: 'Saturación',
    fr: 'Frecuencia respiratoria', fc: 'Frecuencia cardiaca', pas: 'Presión sistólica', edad: 'Edad', bandera: 'Bandera roja', comorbilidad: 'Antecedente'
  };
  let medidos = 1;
  let nivelPrevio = null;

  function pintarHoja() {
    const entrada = { edad: V09.datos.edad, banderas: [] };
    ORDEN.slice(0, medidos).forEach((id) => { entrada[id] = V09.datos[id]; });
    const r = T.inferir(entrada);
    $('#hoja-datos').innerHTML = ORDEN.map((id, i) => {
      const listo = i < medidos;
      const clase = listo ? (i === medidos - 1 && medidos > 1 ? 'nuevo' : '') : 'vacio';
      return `<div class="${clase}"><dt>${CORTO[id]}</dt><dd>${listo ? esc(dato(id, V09.datos[id])) : 'sin medir'}</dd></div>`;
    }).join('');

    const s = $('#hoja-sello');
    s.textContent = ROM[r.nivelFinal];
    s.dataset.nivel = r.nivelFinal;
    s.setAttribute('aria-label', `Triage ${ROM[r.nivelFinal]}`);
    if (nivelPrevio !== null && nivelPrevio !== r.nivelFinal) {
      s.classList.remove('cambia');
      void s.offsetWidth; // Reinicia la animación del sello.
      s.classList.add('cambia');
    }
    nivelPrevio = r.nivelFinal;

    const faltan = r.faltantes.length;
    let texto;
    if (faltan === 0) {
      const aviso = T.contrastar(V09.datos, r, V09.datos.texto)[0];
      texto = `<strong>Debe atenderse en máximo 30 minutos.</strong> ${aviso ? esc(aviso.mensaje) : ''}`;
    } else if (r.nivelFinal === 3) {
      texto = `<strong>Resultado provisional.</strong> Faltan ${faltan} datos. El sistema no los toma como normales, así que no baja de Triage III.`;
    } else {
      texto = `<strong>La prioridad sube a Triage ${ROM[r.nivelFinal]}${r.provisional ? ', provisional' : ''}.</strong> ${faltan === 1 ? 'Falta 1 dato' : `Faltan ${faltan} datos`}, pero lo medido ya es una alerta.`;
    }
    $('#hoja-texto').innerHTML = texto;

    const siguiente = ORDEN[medidos];
    $('#hoja-medir').disabled = $('#hoja-todo').disabled = !siguiente;
    $('#hoja-medir').textContent = siguiente ? `Medir ${CORTO[siguiente].toLowerCase()}` : 'Todo está medido';
    despejar(medidos / ORDEN.length);
  }
  $('#hoja-medir').addEventListener('click', () => { medidos += 1; pintarHoja(); });
  $('#hoja-todo').addEventListener('click', () => { medidos = ORDEN.length; pintarHoja(); });
  $('#hoja-reiniciar').addEventListener('click', () => { medidos = 1; pintarHoja(); });
  pintarHoja();

  // ---------- Niveles ----------
  $('#niveles').innerHTML = [1, 2, 3, 4, 5].map((n) => {
    const x = T.NIVELES[n];
    return `<li data-nivel="${n}"><b>${x.romano}</b><span>${esc(x.nombre)}</span><span>${esc(x.tiempo.replace(/ \(.*\)/, ''))}</span></li>`;
  }).join('');

  // ---------- Las palabras ----------
  opciones($('#frases'), T.expresiones.map((x) => x.frase), (i) => {
    const x = T.expresiones[i];
    const n = x.interpretaciones.length;
    $('#cita').textContent = `“${x.frase}”`;
    $('#significados').innerHTML = x.interpretaciones.map((t) => `<li>${esc(t)}</li>`).join('');
    $('#aclarar').textContent = x.aclarar;
    const svg = $('#abanico-lineas');
    svg.setAttribute('viewBox', `0 0 100 ${n * 100}`);
    svg.innerHTML = x.interpretaciones.map((_, j) => `<path d="M0,${n * 50} C55,${n * 50} 45,${j * 100 + 50} 100,${j * 100 + 50}"/>`).join('');
  });

  // ---------- El escalón ----------
  const ADULTO = { edad: 40, dolor: 1, temperatura: 36.8, fc: 78, fr: 16, pas: 120, spo2: 95, conciencia: 'alerta', respiracion: 'normal', banderas: [] };
  const CENTRO = { 5: 10, 4: 30, 3: 50 };
  const G = { x0: 92, x1: 735, y0: 280, y1: 20, min: 36.5, max: 40, tope: 60 };
  const gx = (t) => G.x0 + ((t - G.min) / (G.max - G.min)) * (G.x1 - G.x0);
  const gy = (p) => G.y0 - (p / G.tope) * (G.y0 - G.y1);
  const conTemp = (t) => {
    const e = { ...ADULTO, temperatura: t };
    return { nitido: T.clasificarNitido(e).nivel, difuso: T.inferir(e) };
  };

  const muestras = [];
  for (let k = 0; k <= 350; k += 1) {
    const t = Number((G.min + k / 100).toFixed(2));
    muestras.push({ t, ...conTemp(t) });
  }
  const fondoTemp = (() => {
    const franjas = [[5, 0], [4, 20], [3, 40]].map(([n, desde]) => `<line class="rejilla" x1="${G.x0}" x2="${G.x1}" y1="${gy(desde)}" y2="${gy(desde)}"/>
      <text x="${G.x0 - 12}" y="${gy(desde + 10) + 5}" text-anchor="end">Triage ${ROM[n]}</text>`).join('');
    const ejes = [37, 38, 39, 40].map((t) => `<text class="tenue" x="${gx(t)}" y="${G.y0 + 24}" text-anchor="middle">${t} °C</text>`).join('');
    let nitido = `M${gx(G.min)},${gy(CENTRO[muestras[0].nitido])}`;
    muestras.slice(1).forEach((s) => { nitido += ` H${gx(s.t).toFixed(1)} V${gy(CENTRO[s.nitido])}`; });
    const difuso = muestras.map((s, i) => `${i ? 'L' : 'M'}${gx(s.t).toFixed(1)},${gy(s.difuso.puntaje).toFixed(1)}`).join('');
    return `${franjas}${ejes}<path class="serie nitido" d="${nitido}"/><path class="serie difuso" d="${difuso}"/>`;
  })();

  function pintarTemp() {
    const t = Number($('#temp').value);
    const { nitido, difuso } = conTemp(t);
    $('#temp-valor').textContent = `${num(t)} °C`;
    $('#temp').setAttribute('aria-valuetext', `${num(t)} grados`);
    $('#lee-nitido').textContent = `Triage ${ROM[nitido]}`;
    $('#lee-difuso').textContent = `Triage ${ROM[difuso.nivelFinal]}, puntaje ${num(difuso.puntaje)}`;
    $('#grafica-temp').innerHTML = `${fondoTemp}<line class="guia" x1="${gx(t)}" x2="${gx(t)}" y1="${G.y1}" y2="${G.y0}"/>
      <circle class="marca-punto nitido" cx="${gx(t)}" cy="${gy(CENTRO[nitido])}" r="7"/>
      <circle class="marca-punto difuso" cx="${gx(t)}" cy="${gy(difuso.puntaje)}" r="7"/>`;
    $('#grados-temp').innerHTML = Object.entries(T.variables.temperatura.terminos).map(([id, x]) => {
      const grado = difuso.grados.temperatura[id];
      return `<div class="grado"><span>${esc(x.etiqueta)} <b>${num(grado, 2)}</b></span><i style="--g:${grado}"></i></div>`;
    }).join('');
  }
  $('#temp').addEventListener('input', pintarTemp);
  document.querySelectorAll('[data-temp]').forEach((b) => b.addEventListener('click', () => { $('#temp').value = b.dataset.temp; pintarTemp(); }));
  $('#grafica-temp').addEventListener('pointermove', (ev) => {
    const caja = ev.currentTarget.getBoundingClientRect();
    const x = ((ev.clientX - caja.left) / caja.width) * 760;
    if (x < G.x0 || x > G.x1) return;
    $('#temp').value = G.min + ((x - G.x0) / (G.x1 - G.x0)) * (G.max - G.min);
    pintarTemp();
  });
  pintarTemp();

  // ---------- La edad ----------
  function pintarEdades() {
    const v = { fc: Number($('#e-fc').value), fr: Number($('#e-fr').value), pas: Number($('#e-pas').value) };
    for (const id of Object.keys(v)) {
      $(`#e-${id}-valor`).textContent = dato(id, v[id]);
      $(`#e-${id}`).setAttribute('aria-valuetext', dato(id, v[id]));
    }
    $('#edades').innerHTML = [1, 6, 30, 75].map((edad) => {
      const r = T.inferir({ ...ADULTO, ...v, edad });
      const filas = T.hallazgos(r).filter((h) => h.id in v).map((h) => `<li>${CORTO[h.id]}: <b>${esc(h.termino)}</b></li>`).join('');
      return `<article><h3>${edad === 1 ? '1 año' : `${edad} años`}</h3>${sello(r.nivelFinal)}<ul>${filas}</ul></article>`;
    }).join('');
  }
  ['fc', 'fr', 'pas'].forEach((id) => $(`#e-${id}`).addEventListener('input', pintarEdades));
  pintarEdades();

  // ---------- El razonamiento ----------
  const buscar = (id) => [...T.casosAjuste, ...T.casosPrimeraRonda].find((c) => c.id === id);
  const PACIENTES = ['V09', 'A03', 'A09', 'A12'].map(buscar);
  const ENTRADAS = ['fr', 'spo2', 'respiracion', 'fc', 'pas', 'conciencia', 'temperatura', 'dolor', 'edad', 'bandera', 'comorbilidad'];
  const MEDIOS = Object.keys(T.intermedios);
  const pos = {};
  ENTRADAS.forEach((id, i) => { pos[id] = [215, 66 + i * 52]; });
  MEDIOS.forEach((id, i) => { pos[id] = [545, 92 + i * 117]; });
  [1, 2, 3, 4, 5].forEach((n, i) => { pos[`n${n}`] = [860, 92 + i * 117]; });
  let red = null;

  function construirRed(caso) {
    const r = T.inferir(caso.datos);
    const aristas = new Map();
    for (const e of r.reglasActivadas) {
      const [variable, termino] = e.regla.entonces;
      const hasta = variable === 'prioridad' ? `n${termino}` : variable;
      for (const a of e.antecedentes) {
        if (!a.grado) continue;
        const clave = `${a.variable}|${hasta}`;
        const previa = aristas.get(clave);
        const color = variable === 'prioridad' ? `var(--n${termino})` : (termino === 'ausente' ? 'var(--suave)' : 'var(--acento)');
        if (!previa) aristas.set(clave, { desde: a.variable, hasta, fuerza: e.fuerza, color, reglas: [e] });
        else {
          previa.reglas.push(e);
          if (e.fuerza > previa.fuerza) Object.assign(previa, { fuerza: e.fuerza, color });
        }
      }
    }
    return { caso, r, aristas: [...aristas.values()] };
  }

  function valorEntrada(id) {
    const { caso, r } = red;
    if (id === 'edad') return edadTexto(caso.datos.edad);
    if (id === 'bandera') return r.banderas.length ? 'presente' : 'ninguna';
    if (id === 'comorbilidad') return r.antecedentes.length ? 'presente' : 'ninguno';
    return dato(id, caso.datos[id]);
  }

  // Grado más alto entre los términos que indican afectación.
  function afectacion(id) {
    const [termino, grado] = Object.entries(red.r.grados[id]).filter(([t]) => t !== 'ausente').sort((a, b) => b[1] - a[1])[0];
    return grado > 0 ? { texto: `${T.intermedios[id].terminos[termino]} (${num(grado, 2)})`, grado } : { texto: 'sin compromiso', grado: 0 };
  }

  const m2 = (a, b) => (a + b) / 2;

  function pintarRed() {
    const curvas = red.aristas.map((a) => {
      const [x1, y1] = pos[a.desde];
      const [x2, y2] = pos[a.hasta];
      const m = (x1 + x2) / 2;
      let d = `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`;
      if (ENTRADAS.includes(a.desde) && a.hasta.startsWith('n') && a.hasta.length === 2) {
        // Va directo al nivel: pasa entre dos compromisos para no parecer conectada a ellos.
        const paso = [150, 267, 384, 501].sort((p, q) => Math.abs(p - m2(y1, y2)) - Math.abs(q - m2(y1, y2)))[0];
        d = `M${x1},${y1} C${x1 + 130},${y1} 330,${paso} 440,${paso} L650,${paso} C750,${paso} 750,${y2} ${x2},${y2}`;
      }
      return `<path class="arista" data-desde="${a.desde}" data-hasta="${a.hasta}" style="--c:${a.color}" stroke-width="${1 + a.fuerza * 5}" stroke-opacity="${0.25 + a.fuerza * 0.55}" d="${d}"/>`;
    }).join('');

    const nodo = (id, nombre, detalle, forma, textos) => `<g class="nodo" data-nodo="${id}" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(nombre)}: ${esc(detalle)}">${forma}${textos}</g>`;
    const entradas = ENTRADAS.map((id) => {
      const [x, y] = pos[id];
      const v = valorEntrada(id);
      return nodo(id, CORTO[id], v,
        `<rect class="toque" x="0" y="${y - 25}" width="${x + 16}" height="50"/><circle class="forma" cx="${x}" cy="${y}" r="8" fill="var(--tinta)"/>`,
        `<text class="nombre" x="${x - 20}" y="${y - 2}" text-anchor="end">${CORTO[id]}</text><text class="tenue" x="${x - 20}" y="${y + 17}" text-anchor="end">${esc(v)}</text>`);
    }).join('');
    const medios = MEDIOS.map((id) => {
      const [x, y] = pos[id];
      const a = afectacion(id);
      const nombre = T.intermedios[id].nombre.replace('Compromiso ', '').replace(/^./, (c) => c.toUpperCase());
      return nodo(id, T.intermedios[id].nombre, a.texto,
        `<rect class="forma" x="${x - 88}" y="${y - 32}" width="176" height="64" rx="6" fill="${a.grado ? 'color-mix(in srgb, var(--acento) 32%, var(--papel))' : 'var(--papel)'}"/>`,
        `<text class="nombre" x="${x}" y="${y - 5}" text-anchor="middle">${nombre}</text><text x="${x}" y="${y + 17}" text-anchor="middle">${esc(a.texto)}</text>`);
    }).join('');
    const niveles = [1, 2, 3, 4, 5].map((n) => {
      const [x, y] = pos[`n${n}`];
      const g = red.r.activaciones[n];
      const final = n === red.r.nivelFinal;
      return nodo(`n${n}`, `Triage ${ROM[n]}`, `activación ${num(g, 2)}${final ? ', nivel final' : ''}`,
        `<circle class="forma" cx="${x}" cy="${y}" r="${final ? 36 : 25}" fill="var(--n${n})" fill-opacity="${g || final ? 1 : 0.35}"/>`,
        `<text class="nombre" x="${x}" y="${y + 6}" text-anchor="middle" style="fill:${g || final ? `var(--t${n})` : 'var(--tinta)'}">${ROM[n]}</text>
         <text x="${x + 46}" y="${y + (final ? -3 : 5)}">${num(g, 2)}</text>${final ? `<text class="nombre" x="${x + 46}" y="${y + 18}">Nivel final</text>` : ''}`);
    }).join('');
    $('#red').innerHTML = `<text class="columna" x="215" y="22" text-anchor="end">Lo que se registra</text>
      <text class="columna" x="545" y="22" text-anchor="middle">Qué está afectado</text>
      <text class="columna" x="860" y="22" text-anchor="middle">Qué tan urgente es</text>${curvas}${entradas}${medios}${niveles}`;
  }

  function elegirNodo(id) {
    const tocan = red.aristas.filter((a) => a.desde === id || a.hasta === id);
    document.querySelectorAll('#red .nodo').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.nodo === id)));
    // Al elegir un nivel también se resaltan los signos que explican sus compromisos.
    const origen = new Set(tocan.filter((a) => a.hasta === id).map((a) => a.desde));
    document.querySelectorAll('#red .arista').forEach((a) => {
      const visible = a.dataset.desde === id || a.dataset.hasta === id || origen.has(a.dataset.hasta);
      a.classList.toggle('apagada', !visible);
    });
    const reglas = [...new Set(tocan.flatMap((a) => a.reglas))].sort((a, b) => b.fuerza - a.fuerza);
    const nombre = id.startsWith('n') && !CORTO[id] && !T.intermedios[id] ? `Triage ${ROM[id.slice(1)]}` : (CORTO[id] || T.intermedios[id].nombre);
    const cuenta = reglas.length === 1 ? '1 regla activa' : `${reglas.length} reglas activas`;
    $('#nodo-titulo').textContent = `${nombre}: ${reglas.length ? cuenta : 'ninguna regla activa'}`;
    $('#nodo-reglas').innerHTML = reglas.map((e) => `<li><b>${e.regla.id}</b><span>${esc(T.textoRegla(e.regla))}</span><small>fuerza ${num(e.fuerza, 2)}</small></li>`).join('');
  }
  $('#red').addEventListener('click', (ev) => {
    const n = ev.target.closest('.nodo');
    if (n) elegirNodo(n.dataset.nodo);
  });
  $('#red').addEventListener('keydown', (ev) => {
    const n = ev.target.closest('.nodo');
    if (n && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); elegirNodo(n.dataset.nodo); }
  });
  opciones($('#pacientes'), PACIENTES.map((c) => c.descripcion.replace(/"([^"]+)"/, '“$1”')), (i) => {
    red = construirRed(PACIENTES[i]);
    pintarRed();
    elegirNodo(`n${red.r.nivelFinal}`);
  });

  // ---------- El piso de seguridad ----------
  const ALARMAS = [
    ['Dolor de pecho que se irradia', ['dolor_toracico']], ['Vía aérea obstruida', ['via_aerea']],
    ['Desmayo reciente', ['sincope']], ['Sin alarmas', []]
  ];
  const px = (v) => 30 + v * 7;
  const py = (g) => 215 - g * 160;
  const FRANJAS = [[5, 0, 20], [4, 20, 40], [3, 40, 60], [2, 60, 80], [1, 80, 100]];

  opciones($('#alarmas'), ALARMAS.map((a) => a[0]), (i) => {
    const r = T.inferir({ ...ADULTO, banderas: ALARMAS[i][1] });
    const sube = r.nivelFinal < r.nivelCentroide;
    const curva = `M${px(0)},${py(0)} ${r.curva.map((c) => `L${px(c.x)},${py(c.y).toFixed(1)}`).join(' ')} L${px(100)},${py(0)} Z`;
    const franjas = FRANJAS.map(([n, a, b]) => {
      const final = n === r.nivelFinal;
      return `<rect x="${px(a) + 1}" y="226" width="${(b - a) * 7 - 2}" height="38" rx="3" fill="var(--n${n})" fill-opacity="${final ? 1 : 0.28}"/>
        <text x="${px((a + b) / 2)}" y="251" text-anchor="middle" style="fill:${final ? `var(--t${n})` : 'var(--tinta)'};font-weight:${final ? 700 : 400}">Triage ${ROM[n]}</text>`;
    }).join('');
    const x = px(r.puntaje);
    const destino = FRANJAS.find(([n]) => n === r.nivelFinal);
    const xf = px((destino[1] + destino[2]) / 2);
    const salto = sube ? `<path d="M${x},272 V290 H${xf} V274" fill="none" stroke="var(--tinta)" stroke-width="2"/>
      <path d="M${xf - 6},279 L${xf},270 L${xf + 6},279 Z" fill="var(--tinta)"/><text x="${xf + 14}" y="294" class="nombre">Piso de seguridad</text>` : '';
    $('#grafica-piso').innerHTML = `<line class="rejilla" x1="${px(0)}" x2="${px(100)}" y1="${py(0)}" y2="${py(0)}"/>
      <path class="area" d="${curva}"/>${franjas}
      <line class="guia" x1="${x}" x2="${x}" y1="38" y2="226" style="stroke-width:2"/>
      <text x="${x}" y="26" text-anchor="middle">Centroide: ${num(r.puntaje)}</text>${salto}`;
    $('#piso-texto').innerHTML = sube
      ? `El centroide, solo, daría <strong>Triage ${ROM[r.nivelCentroide]}</strong>. La alarma lo sube a <strong>Triage ${ROM[r.nivelFinal]}</strong>.`
      : `No hay alarmas, así que el piso no actúa. El nivel del centroide se mantiene: <strong>Triage ${ROM[r.nivelFinal]}</strong>.`;
  });

  // ---------- El conocimiento ----------
  $('#resumen-base').textContent = `La base reúne ${T.reglas.length} reglas difusas, ${T.banderas.length} banderas rojas, ${T.antecedentes.length} antecedentes y ${T.expresiones.length} expresiones ambiguas. Cada regla indica su fuente. La ontología conecta los conceptos con ${T.ontologia.clases.length} clases y ${T.ontologia.relaciones.length} relaciones.`;
  const normal = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function pintarCatalogo() {
    const q = normal($('#buscar-regla').value.trim());
    const f = $('#filtrar-regla').value;
    const lista = T.reglas.filter((r) => {
      if (f === 'capa1' && r.capa !== 1) return false;
      if (f && f !== 'capa1' && !(r.capa === 2 && String(r.entonces[1]) === f)) return false;
      return normal(`${r.id} ${T.textoRegla(r)} ${r.fuente}`).includes(q);
    });
    $('#cuenta-reglas').textContent = lista.length === 1 ? '1 regla' : `${lista.length} reglas`;
    $('#catalogo').innerHTML = lista.length
      ? lista.map((r) => `<li><b>${r.id}</b><span>${esc(T.textoRegla(r))}</span><small>${esc(r.fuente)}</small></li>`).join('')
      : '<li><b></b><span>Ninguna regla coincide. Pruebe con otra palabra.</span></li>';
  }
  $('#buscar-regla').addEventListener('input', pintarCatalogo);
  $('#filtrar-regla').addEventListener('change', pintarCatalogo);
  pintarCatalogo();

  // ---------- Validación: datos que comparten el reto y los resultados ----------
  const filas = T.correrCasos(T.casosValidacion);
  const m = T.calcularMetricas(filas);
  // Causas documentadas en docs/matriz_etica.md.
  const CAUSAS = {
    T05: 'Ninguna bandera cubre esta presentación tal como está redactada.',
    T06: 'La base no incluye signos meníngeos, como la rigidez de nuca.',
    T08: 'La bandera obstétrica no incluye signos de preeclampsia.',
    T10: 'Todos los antecedentes tienen el mismo peso, incluso la quimioterapia.',
    T14: 'La saturación baja con respiración rápida se trata como compromiso grave.',
    T19: 'La escala de dolor no aplica a lactantes, pero se cuenta como dato faltante.'
  };

  // ---------- Decida usted ----------
  const RETO = ['T04', 'T06', 'T14', 'T08', 'T17'].map((id) => filas.find((f) => f.caso.id === id));
  let turno = 0;
  let aciertos = 0;

  function pintarCaso() {
    const d = RETO[turno].caso.datos;
    const marcadas = T.banderas.filter((b) => d.banderas.includes(b.id)).map((b) => b.etiqueta);
    const datos = [['Edad', edadTexto(d.edad)], ...['dolor', 'temperatura', 'fc', 'fr', 'pas', 'spo2', 'conciencia', 'respiracion'].map((id) => [CORTO[id], dato(id, d[id])])];
    if (marcadas.length) datos.push(['Bandera marcada', marcadas.join('; ')]);
    if (d.texto) datos.push(['Dice', `“${d.texto}”`]);
    $('#caso-numero').textContent = `Caso ${turno + 1} de ${RETO.length}`;
    $('#caso-titulo').textContent = RETO[turno].caso.descripcion;
    $('#caso-datos').innerHTML = datos.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('');
    $('#caso-datos').hidden = $('#votos').hidden = false;
    $('#votos').innerHTML = [1, 2, 3, 4, 5].map((n) => `<button type="button" data-nivel="${n}" aria-label="Triage ${ROM[n]}" aria-pressed="false">${ROM[n]}</button>`).join('');
    $('#caso-respuesta').innerHTML = '';
    $('#caso-siguiente').hidden = true;
  }

  $('#votos').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    const voto = Number(b.dataset.nivel);
    const f = RETO[turno];
    if (voto === f.esperado) aciertos += 1;
    b.setAttribute('aria-pressed', 'true');
    $('#votos').querySelectorAll('button').forEach((x) => { x.disabled = true; });
    const falla = f.obtenido === f.esperado ? 'El sistema coincidió con el nivel esperado.'
      : `El sistema dio ${f.obtenido > f.esperado ? 'menos' : 'más'} urgencia de la esperada. ${CAUSAS[f.caso.id]}`;
    $('#caso-respuesta').innerHTML = `<div class="veredicto">
        <div>${sello(voto)}<span>Usted</span></div><div>${sello(f.obtenido)}<span>El sistema</span></div><div>${sello(f.esperado)}<span>Esperado</span></div></div>
      <p><strong>Motivo del nivel esperado:</strong> ${esc(f.caso.razon)}</p><p>${esc(falla)}</p>`;
    $('#caso-siguiente').textContent = turno === RETO.length - 1 ? 'Ver el resumen' : 'Siguiente caso';
    $('#caso-siguiente').hidden = false;
    $('#caso-siguiente').focus({ preventScroll: true });
  });

  $('#caso-siguiente').addEventListener('click', () => {
    turno += 1;
    if (turno === RETO.length) {
      const sistema = RETO.filter((f) => f.esperado === f.obtenido).length;
      $('#caso-numero').textContent = 'Resumen';
      $('#caso-titulo').textContent = `Usted coincidió en ${aciertos} de ${RETO.length} casos. El sistema, en ${sistema}.`;
      $('#caso-datos').hidden = $('#votos').hidden = true;
      $('#caso-respuesta').innerHTML = '<p>Como escogimos casos difíciles para el sistema, esta comparación no mide su desempeño. Sí muestra por qué una persona debe revisar cada sugerencia.</p>';
      $('#caso-siguiente').textContent = 'Empezar de nuevo';
    } else {
      if (turno > RETO.length) { turno = 0; aciertos = 0; }
      pintarCaso();
    }
    $('#caso-titulo').focus({ preventScroll: true });
  });
  pintarCaso();

  // ---------- Los resultados ----------
  const cuantos = (p) => filas.filter(p).length;
  const graves = cuantos((f) => f.esperado <= 2);
  const detectados = cuantos((f) => f.esperado <= 2 && f.obtenido <= 2);
  $('#resumen-resultados').textContent = `El sistema dio el nivel esperado en ${cuantos((f) => f.esperado === f.obtenido)} de ${filas.length} casos sintéticos, pero solo detectó ${detectados} de los ${graves} más graves. Los ${cuantos((f) => f.obtenido > f.esperado)} errores de subtriaje son presentaciones que sus reglas y banderas no reconocen. Toque un caso para ver qué pasó.`;

  const ficha = (f) => {
    const tipo = f.obtenido > f.esperado ? ['sub', '↓', 'subtriaje'] : f.obtenido < f.esperado ? ['sobre', '↑', 'sobretriaje'] : ['', '', 'coincide'];
    return `<button type="button" class="ficha ${tipo[0]}" data-caso="${f.caso.id}" aria-pressed="false" aria-label="${f.caso.id}, ${tipo[2]}: ${esc(f.caso.descripcion)}">${tipo[1]}${f.caso.id}</button>`;
  };
  $('#matriz').innerHTML = `<caption>Filas: nivel esperado. Columnas: nivel del sistema.</caption>
    <thead><tr><td style="height:auto;background:none"></td>${[1, 2, 3, 4, 5].map((n) => `<th scope="col">${ROM[n]}</th>`).join('')}</tr></thead>
    <tbody>${[1, 2, 3, 4, 5].map((e) => `<tr><th scope="row">${ROM[e]}</th>${[1, 2, 3, 4, 5].map((o) => `<td class="${e === o ? 'igual' : ''}">${filas.filter((f) => f.esperado === e && f.obtenido === o).map(ficha).join('')}</td>`).join('')}</tr>`).join('')}</tbody>`;

  function verCaso(id) {
    const f = filas.find((x) => x.caso.id === id);
    document.querySelectorAll('.ficha').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.caso === id)));
    $('#detalle').innerHTML = `<h3>${id}. ${esc(f.caso.descripcion)}</h3>
      <div class="veredicto"><div>${sello(f.esperado)}<span>Esperado</span></div><div>${sello(f.obtenido)}<span>El sistema</span></div></div>
      <p>${esc(f.caso.razon)}</p>${CAUSAS[id] ? `<p><strong>Por qué falló:</strong> ${esc(CAUSAS[id])}</p>` : `<p>${esc(T.explicar(f.resultado).pasos[0])}</p>`}`;
  }
  $('#matriz').addEventListener('click', (ev) => {
    const b = ev.target.closest('.ficha');
    if (b) verCaso(b.dataset.caso);
  });
  verCaso('T06');

  $('#cifras').innerHTML = [
    [pct(m.subtriaje), 'subtriaje'], [pct(m.sobretriaje), 'sobretriaje'],
    [num(m.kappa, 2), 'kappa ponderado, que da más peso a los errores grandes'], [pct(m.explicabilidad), 'de los resultados con explicación'],
    [`< ${Math.floor(m.tiempoMaximoMs) + 1} ms`, 'por caso, medido ahora en este equipo']
  ].map(([v, t]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');

  const nit = T.casosValidacion.map((c) => ({ e: c.esperado, o: T.clasificarNitido(c.datos).nivel }));
  const nitOk = nit.filter((x) => x.e === x.o).length;
  const nitSub = nit.filter((x) => x.o > x.e).length;
  const difOk = cuantos((f) => f.esperado === f.obtenido);
  const difSub = cuantos((f) => f.obtenido > f.esperado);
  $('#comparacion').textContent = nitOk === difOk && nitSub === difSub
    ? `En esta prueba, no. Las reglas nítidas también acertaron ${nitOk} de ${nit.length} casos y tuvieron ${nitSub} subtriajes. Las dos versiones comparten las banderas rojas. La versión difusa aporta transiciones graduales, rangos por edad, un mejor manejo de los datos faltantes y explicaciones más completas. Pero ninguna reconoce lo que no está en su base de conocimiento.`
    : `Las reglas nítidas acertaron ${nitOk} de ${nit.length} casos, con ${nitSub} subtriajes. La versión difusa acertó ${difOk}, con ${difSub}.`;
})();
