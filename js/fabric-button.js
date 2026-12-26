/* Cloth effect for links and buttons with class .fabric-btn: the fabric bulges toward the pointer. */
(function () {
  var NS = 'http://www.w3.org/2000/svg', N = 80;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function make(parent, name, attrs) {
    var el = document.createElementNS(NS, name);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return parent.appendChild(el);
  }

  document.querySelectorAll('.fabric-btn').forEach(function (btn, n) {
    var label = btn.querySelector('span'), id = 'felt' + n;
    var svg = make(btn, 'svg', { 'aria-hidden': 'true', focusable: 'false' });
    var defs = make(svg, 'defs', {});
    var grad = make(defs, 'linearGradient', { id: id + 'g', x1: 0, y1: 0, x2: 0, y2: 1 });
    make(grad, 'stop', { offset: 0, 'stop-color': '#1FA34E' });
    make(grad, 'stop', { offset: .55, 'stop-color': '#14803B' });
    make(grad, 'stop', { offset: 1, 'stop-color': '#0A4D23' });
    var f = make(defs, 'filter', { id: id, x: '-10%', y: '-30%', width: '120%', height: '160%', 'color-interpolation-filters': 'sRGB' });
    make(f, 'feTurbulence', { type: 'fractalNoise', baseFrequency: '.8', numOctaves: 2, seed: 3, result: 'grain' });
    make(f, 'feTurbulence', { type: 'fractalNoise', baseFrequency: '.02 .18', numOctaves: 2, seed: 8, result: 'crease' });
    make(f, 'feColorMatrix', { 'in': 'grain', type: 'saturate', values: 0, result: 'g' });
    make(f, 'feColorMatrix', { 'in': 'crease', type: 'matrix', values: '.33 .33 .34 0 0 .33 .33 .34 0 0 .33 .33 .34 0 0 0 0 0 0 .55', result: 'c' });
    make(f, 'feBlend', { 'in': 'SourceGraphic', in2: 'g', mode: 'soft-light', result: 'a' });
    make(f, 'feBlend', { 'in': 'a', in2: 'c', mode: 'soft-light', result: 'b' });
    make(f, 'feComposite', { 'in': 'b', in2: 'SourceAlpha', operator: 'in' });
    var shape = make(svg, 'path', { fill: 'url(#' + id + 'g)', filter: 'url(#' + id + ')' });
    var stitch = make(svg, 'path', { fill: 'none', stroke: '#B9F8CF', 'stroke-opacity': .35, 'stroke-width': 1 });

    var pts = [], W = 0, H = 0, pointer = null, running = false, lx = 0, ly = 0;

    /* points around the resting pill, each with the direction it can bulge */
    function layout() {
      W = btn.offsetWidth; H = btn.offsetHeight;
      if (!W) return;
      var R = H / 2, S = Math.max(W - H, 0), total = 2 * S + 2 * Math.PI * R;
      pts = [];
      for (var i = 0; i < N; i++) {
        var d = i / N * total, x, y, nx, ny, a;
        if (d < S) { x = R + d; y = 0; nx = 0; ny = -1; }
        else if ((d -= S) < Math.PI * R) { a = d / R - Math.PI / 2; nx = Math.cos(a); ny = Math.sin(a); x = R + S + R * nx; y = R + R * ny; }
        else if ((d -= Math.PI * R) < S) { x = R + S - d; y = H; nx = 0; ny = 1; }
        else { a = (d - S) / R + Math.PI / 2; nx = Math.cos(a); ny = Math.sin(a); x = R + R * nx; y = R + R * ny; }
        pts.push({ x: x, y: y, nx: nx, ny: ny, o: 0, v: 0 });
      }
      draw();
      btn.classList.add('is-cloth');
    }

    function path(inset) {
      var p = pts.map(function (q) { return [q.x + q.nx * (q.o - inset), q.y + q.ny * (q.o - inset)]; });
      function mid(a, b) { return ((a[0] + b[0]) / 2).toFixed(1) + ' ' + ((a[1] + b[1]) / 2).toFixed(1); }
      var s = 'M' + mid(p[N - 1], p[0]);
      for (var i = 0; i < N; i++) s += 'Q' + p[i][0].toFixed(1) + ' ' + p[i][1].toFixed(1) + ' ' + mid(p[i], p[(i + 1) % N]);
      return s + 'Z';
    }

    function draw() { shape.setAttribute('d', path(0)); stitch.setAttribute('d', path(5)); }

    function tick() {
      var moving = false, amp = H * .24, spread = 2 * Math.pow(H * .5, 2);
      pts.forEach(function (q) {
        var target = 0;
        if (pointer) { var dx = pointer.x - q.x, dy = pointer.y - q.y; target = amp * Math.exp(-(dx * dx + dy * dy) / spread); }
        q.v = (q.v + (target - q.o) * .12) * .8;
        q.o += q.v;
        if (Math.abs(q.v) > .02 || Math.abs(target - q.o) > .05) moving = true;
      });
      var tx = pointer ? (pointer.x - W / 2) * .04 : 0, ty = pointer ? (pointer.y - H / 2) * .1 : 0;
      lx += (tx - lx) * .15; ly += (ty - ly) * .15;
      label.style.transform = 'translate(' + lx.toFixed(2) + 'px,' + ly.toFixed(2) + 'px)';
      draw();
      if (moving || Math.abs(tx - lx) + Math.abs(ty - ly) > .05) requestAnimationFrame(tick);
      else running = false;
    }
    function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }

    layout();
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (btn.offsetWidth !== W || btn.offsetHeight !== H) layout();
    }).observe(btn);
    if (still) return;

    function move(e) {
      var r = svg.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      wake();
    }
    function leave() { pointer = null; wake(); }
    btn.addEventListener('pointermove', move);
    btn.addEventListener('pointerdown', move);
    btn.addEventListener('pointerleave', leave);
    btn.addEventListener('pointercancel', leave);
    btn.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') leave(); });
  });
})();
