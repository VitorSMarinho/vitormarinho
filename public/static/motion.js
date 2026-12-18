/* Camada de movimento (Motion One + rAF). Liga só sem prefers-reduced-motion. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var M = window.Motion || null;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var css = getComputedStyle(document.documentElement);

  /* ---------- cena 3D do pipeline ---------- */
  var scene = document.querySelector('.scene');
  var rig = scene && scene.querySelector('.rig');
  if (scene && !reduce) {
    var cur = { rx: 58, rz: -38, gap: 0 }, tgt = { rx: 58, rz: -38, gap: 70 };
    var baseGap = window.innerWidth < 980 ? 52 : 70;
    tgt.gap = baseGap;
    var drops = [], N = 14;
    var colors = ['--bronze', '--silver', '--gold'];
    for (var i = 0; i < N; i++) {
      var d = document.createElement('i');
      d.className = 'drop';
      rig.appendChild(d);
      drops.push({ el: d, z: -1.7 + Math.random() * 3.2, x: (Math.random() - 0.5) * 150, y: (Math.random() - 0.5) * 150, v: 0.0035 + Math.random() * 0.004 });
    }
    window.addEventListener('pointermove', function (e) {
      var nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      tgt.rz = -38 + nx * 34;
      tgt.rx = 58 - ny * 22;
    }, { passive: true });
    function onScroll() {
      var r = scene.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, 1 - (r.bottom / (window.innerHeight + r.height))));
      tgt.gap = baseGap + p * 90; /* as camadas se abrem ao rolar */
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    var t0 = performance.now();
    (function loop(now) {
      var k = 0.08;
      cur.rx += (tgt.rx - cur.rx) * k; cur.rz += (tgt.rz - cur.rz) * k; cur.gap += (tgt.gap - cur.gap) * k;
      var idle = Math.sin((now - t0) / 2600) * 3; /* respiração leve quando o mouse para */
      rig.style.setProperty('--rx', (cur.rx + idle * 0.5) + 'deg');
      rig.style.setProperty('--rz', (cur.rz + idle) + 'deg');
      rig.style.setProperty('--gap', cur.gap + 'px');
      drops.forEach(function (o) {
        o.z += o.v;
        if (o.z > 1.5) { o.z = -1.7; o.x = (Math.random() - 0.5) * 150; o.y = (Math.random() - 0.5) * 150; }
        var layer = o.z < -0.5 ? 0 : o.z < 0.5 ? 1 : 2;
        var c = css.getPropertyValue(colors[layer]);
        o.el.style.background = c; o.el.style.color = c;
        o.el.style.opacity = String(Math.min(1, (1.5 - o.z) * 2, (o.z + 1.7) * 3));
        o.el.style.transform = 'translate3d(' + o.x + 'px,' + o.y + 'px,' + (o.z * cur.gap) + 'px)';
      });
      requestAnimationFrame(loop);
    })(t0);
  }

  if (reduce) return;
  document.documentElement.classList.add('motion');

  /* ---------- entrada do nome e do hero ---------- */
  var h1 = document.querySelector('.hero h1');
  if (h1) {
    h1.innerHTML = h1.innerHTML.split('<br>').map(function (part) { return '<span class="ln"><span>' + part + '</span></span>'; }).join('<br>');
  }
  var heroBits = Array.prototype.slice.call(document.querySelectorAll('.hero .status, .hero .role, .hero .lede, .hero .facts li, .hero .ctas .btn, .scene'));
  heroBits.forEach(function (el) { el.setAttribute('data-rv', ''); });

  function show(el, delay) {
    if (M && M.animate) {
      M.animate(el, { opacity: [0, 1], transform: ['translateY(26px)', 'translateY(0px)'] }, { delay: delay || 0, type: 'spring', stiffness: 120, damping: 18 });
    } else {
      el.style.transition = 'opacity .7s ease ' + (delay || 0) + 's, transform .7s cubic-bezier(.2,.8,.2,1) ' + (delay || 0) + 's';
      requestAnimationFrame(function () { el.style.opacity = 1; el.style.transform = 'none'; });
    }
  }
  var lines = Array.prototype.slice.call(document.querySelectorAll('.hero h1 .ln > span'));
  lines.forEach(function (s, i) {
    if (M && M.animate) M.animate(s, { transform: ['translateY(105%)', 'translateY(0%)'] }, { delay: 0.1 + i * 0.12, type: 'spring', stiffness: 90, damping: 16 });
    else { s.style.transition = 'transform .9s cubic-bezier(.2,.8,.2,1) ' + (0.1 + i * 0.12) + 's'; requestAnimationFrame(function () { s.style.transform = 'none'; }); }
  });
  heroBits.forEach(function (el, i) { show(el, 0.35 + i * 0.04); });

  /* ---------- revelação em cascata nas seções ---------- */
  var groups = ['.sec-head', '#experiencia .wrap > *:not(.sec-head)', '.group', '.cases', '#stack .wrap > *:not(.sec-head)', '#formacao .wrap > *:not(.sec-head)', '#contato .wrap > *'];
  var items = [];
  groups.forEach(function (sel) {
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
      if (el.classList.contains('cases')) {
        Array.prototype.forEach.call(el.children, function (c, i) { c.setAttribute('data-rv', ''); c.dataset.i = i % 2; items.push(c); });
      } else { el.setAttribute('data-rv', ''); el.dataset.i = 0; items.push(el); }
    });
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      show(en.target, (+en.target.dataset.i || 0) * 0.08);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(function (el) { io.observe(el); });

  if (!fine) return;

  /* ---------- cards com inclinação 3D ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.case'), function (card) {
    var g = document.createElement('span'); g.className = 'glare'; card.appendChild(g);
    var rx = 0, ry = 0, trx = 0, tryy = 0, raf = 0, lift = 0, tl = 0;
    function tick() {
      rx += (trx - rx) * 0.12; ry += (tryy - ry) * 0.12; lift += (tl - lift) * 0.12;
      card.style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateZ(' + lift + 'px)';
      if (Math.abs(trx - rx) + Math.abs(tryy - ry) + Math.abs(tl - lift) > 0.01) raf = requestAnimationFrame(tick); else raf = 0;
    }
    function go() { if (!raf) raf = requestAnimationFrame(tick); }
    var max = card.classList.contains('lead') || card.classList.contains('wide') ? 3 : 6;
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      tryy = (px - 0.5) * max * 2; trx = (0.5 - py) * max * 2; tl = 14;
      card.style.setProperty('--gx', px * 100 + '%'); card.style.setProperty('--gy', py * 100 + '%');
      go();
    });
    card.addEventListener('pointerleave', function () { trx = 0; tryy = 0; tl = 0; go(); });
  });

  /* ---------- botões magnéticos ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.ctas .btn, .nav-cv'), function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * 0.25 + 'px,' + (e.clientY - r.top - r.height / 2) * 0.35 + 'px)';
    });
    b.addEventListener('pointerleave', function () {
      if (M && M.animate) M.animate(b, { transform: 'translate(0px,0px)' }, { type: 'spring', stiffness: 300, damping: 12 });
      else b.style.transform = '';
    });
  });
})();
