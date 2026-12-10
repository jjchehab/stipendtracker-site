// Homepage feature ring: a slowly turning, segmented ring. The section at the east (right) side is lit and its text is shown.
(function () {
  var root = document.getElementById('fr');
  if (!root) return;
  var $ = function (i) { return document.getElementById(i); };
  var NS = 'http://www.w3.org/2000/svg';
  var N = 8, STEP = 45, TILT = 38 * Math.PI / 180, SQ = 1 / Math.cos(TILT);
  var R_OUT = 440, R_IN = 262, R_ICON = 351, GAP = 2.2;
  var L = {
    en: { pause: 'Pause', play: 'Play', prev: 'Previous feature', next: 'Next feature', go: 'Show feature ' },
    es: { pause: 'Pausar', play: 'Reproducir', prev: 'Función anterior', next: 'Función siguiente', go: 'Ver función ' }
  };
  var G = [['#72A5F7', '#3F52E0'], ['#C79BFF', '#3F52E0'], ['#5ED6E8', '#3F52E0'], ['#C79BFF', '#8A8CF5'],
           ['#72A5F7', '#1E2FB3'], ['#5ED6E8', '#1E2FB3'], ['#8A8CF5', '#3F52E0'], ['#72A5F7', '#C79BFF']];
  var stage = $('fr-stage'), plane = $('fr-plane'), wheel = $('fr-wheel'), copy = $('fr-copy'), dots = $('fr-dots');
  var items = [].slice.call(copy.querySelectorAll('.fr-item'));
  if (items.length !== N) return;
  var icos = [], dotEls = [], vpaths = [], P = 1;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  function pt(r, deg) { var t = deg * Math.PI / 180; return (r * Math.cos(t)).toFixed(2) + ' ' + (r * Math.sin(t)).toFixed(2); }
  function arc(c) {
    var a0 = c - STEP / 2 + GAP / 2, a1 = c + STEP / 2 - GAP / 2, ro = R_OUT - 6, ri = R_IN + 6;
    return 'M' + pt(ro, a0) + 'A' + ro + ' ' + ro + ' 0 0 1 ' + pt(ro, a1) + 'L' + pt(ri, a1) + 'A' + ri + ' ' + ri + ' 0 0 0 ' + pt(ri, a0) + 'Z';
  }
  function mk(tag, at, parent) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); parent.appendChild(e); return e; }

  for (var i = 0; i < N; i++) {
    (function (k) {
      var g = G[k], c = -k * STEP;
      mk('path', { d: arc(c) }, $('fr-gseg'));
      var lg = mk('linearGradient', { id: 'fr-vg' + k, x1: 0, y1: 0, x2: 1, y2: 1 }, $('fr-gdefs'));
      mk('stop', { offset: 0, 'stop-color': g[0] }, lg); mk('stop', { offset: 1, 'stop-color': g[1] }, lg);
      vpaths.push(mk('path', { d: arc(c), fill: 'url(#fr-vg' + k + ')', stroke: 'url(#fr-vg' + k + ')' }, $('fr-vseg')));

      var icon = items[k].querySelector('.fr-chip svg').innerHTML;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'fr-ico'; b.setAttribute('style', '--ic:var(--ic' + k + ')');
      b.setAttribute('aria-labelledby', 'fr-h' + k);
      b.innerHTML = '<svg class="c" viewBox="0 0 24 24">' + icon + '</svg><svg class="w" viewBox="0 0 24 24">' + icon + '</svg>';
      b.addEventListener('click', function () { goTo(k); });
      plane.appendChild(b); icos.push(b);

      var d = document.createElement('button');
      d.type = 'button'; d.className = 'fr-dot';
      d.addEventListener('click', function () { goTo(k); });
      dots.appendChild(d); dotEls.push(d);
    })(i);
  }
  var dl = mk('g', { 'class': 'dl' }, $('fr-vseg').parentNode);
  for (var j = 0; j < N; j++) { var ba = -j * STEP - STEP / 2; mk('path', { d: 'M' + pt(R_IN, ba) + 'L' + pt(R_OUT, ba) }, dl); }

  var a = 0, speed = 0, target = null, paused = reduce, visible = true, active = -1, last = 0;
  function wrap(x) { return ((x % 360) + 360) % 360; }
  function measure() { P = plane.offsetWidth || 1; }
  function render() {
    var best = -1, bc = -2, u = P / 1000;
    wheel.style.transform = 'rotate(' + a.toFixed(3) + 'deg)';
    for (var i = 0; i < N; i++) {
      var th = (a - i * STEP) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
      var v = Math.max(0, Math.min(1, (c - .8) / .2)); v = v * v * (3 - 2 * v);
      var x = R_ICON * u * c, y = R_ICON * u * s, sc = 1 + .26 * v;
      icos[i].style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + (sc * SQ).toFixed(4) + ',' + sc.toFixed(4) + ')';
      icos[i].lastChild.style.opacity = v.toFixed(3);
      icos[i].firstChild.style.opacity = (1 - v).toFixed(3);
      vpaths[i].style.opacity = v.toFixed(3);
      if (c > bc) { bc = c; best = i; }
    }
    if (best !== active) setActive(best);
  }
  function setActive(k) {
    active = k;
    for (var i = 0; i < N; i++) {
      var on = i === k;
      items[i].classList.toggle('on', on); items[i].setAttribute('aria-hidden', on ? 'false' : 'true');
      dotEls[i].setAttribute('aria-current', on ? 'true' : 'false');
      icos[i].setAttribute('aria-current', on ? 'true' : 'false');
    }
  }
  function tick(t) {
    var dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (target !== null) {
      var diff = ((target - a + 540) % 360) - 180;
      if (Math.abs(diff) < .1) { a = target; target = null; } else a += diff * Math.min(1, dt * 3.4);
      speed = 0;
    } else if (!paused && visible) {
      var f = .3 + .7 * Math.abs(Math.sin(a * 4 * Math.PI / 180));
      speed += (10.5 * f - speed) * Math.min(1, dt * 4);
      a = wrap(a + speed * dt);
    } else { speed *= Math.max(0, 1 - dt * 5); }
    render();
    requestAnimationFrame(tick);
  }
  function goTo(k) {
    var base = wrap(k * STEP);
    if (reduce) { a = base; target = null; render(); return; }
    target = base;
  }
  function step(dir) { var cur = active < 0 ? 0 : active; goTo(((cur + dir) % N + N) % N); }
  $('fr-prev').addEventListener('click', function () { step(-1); });
  $('fr-next').addEventListener('click', function () { step(1); });
  function labels() {
    var t = L[document.documentElement.lang === 'es' ? 'es' : 'en'];
    $('fr-prev').setAttribute('aria-label', t.prev); $('fr-next').setAttribute('aria-label', t.next);
    $('fr-pp').setAttribute('aria-label', paused ? t.play : t.pause);
    for (var i = 0; i < N; i++) {
      var h = items[i].querySelector('h3');
      dotEls[i].setAttribute('aria-label', t.go + (i + 1) + ': ' + (h ? h.textContent : ''));
    }
  }
  function setPause(p) {
    paused = p;
    $('fr-ppi').innerHTML = p ? '<path d="M7 4.5v15l12-7.5z"/>' : '<path d="M8 5v14M16 5v14"/>';
    labels();
  }
  $('fr-pp').addEventListener('click', function () { setPause(!paused); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(stage);
  if ('ResizeObserver' in window) new ResizeObserver(function () { measure(); render(); }).observe(stage);
  else window.addEventListener('resize', function () { measure(); render(); });
  if ('MutationObserver' in window) new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  measure(); setPause(paused); render();
  requestAnimationFrame(tick);
})();
