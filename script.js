/* TOMORI LP — モーション
   1. FVの登場  2. スクロール連動の出現  3. ゆるやかなパララックス
   <html> に .motion が付いている時だけ動く（JS無効・reduced-motion では何もしない）。 */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!/\bmotion\b/.test(root.className)) return;

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var sections = Array.prototype.slice.call(document.querySelectorAll('.sec'));

  /* ---- 1. FVの登場：画像の読み込みを待ってから表示 ---- */
  var fv = document.querySelector('.sec--fv');
  if (fv) {
    var fvImg = fv.querySelector('img');
    var showFv = function () {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { fv.classList.add('is-in'); });
      });
    };
    if (!fvImg || fvImg.complete) showFv();
    else {
      fvImg.addEventListener('load', showFv, { once: true });
      fvImg.addEventListener('error', showFv, { once: true });
    }
  }

  /* ---- 2. スクロール連動の出現 ---- */
  if ('IntersectionObserver' in window) {
    var vh0 = window.innerHeight || root.clientHeight;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-shown');
        el.classList.remove('is-pending');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });

    Array.prototype.forEach.call(document.querySelectorAll('[data-reveal]'), function (el) {
      if (el.getBoundingClientRect().top < vh0) return; // 初期表示内のセクションは隠さない
      el.classList.add('is-pending');
      io.observe(el);
    });
  }

  /* ---- 3. ゆるやかなパララックス ----
     .sec__px は CSS で scale(1.06) → 上下にそれぞれ高さの3%の余白がある。
     ずらし量は「最大10px」かつ「余白 − 1px」を超えないようにし、継ぎ目に隙間を出さない。
     .sec--nopsx（FV・MENU）は対象外。 */
  var layers = sections.map(function (sec) {
    return { sec: sec, px: sec.querySelector('.sec__px'), last: null };
  }).filter(function (l) { return l.px && !l.sec.classList.contains('sec--nopsx'); });

  var MAX_SHIFT = 10;
  var SCALE = 1.06;
  var ticking = false;

  function update() {
    ticking = false;
    var reduce = mq && mq.matches;
    var vh = window.innerHeight || root.clientHeight;
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      var r = l.sec.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) continue;
      var y = 0;
      if (!reduce && r.height > 0) {
        var p = ((r.top + r.height / 2) - vh / 2) / ((vh + r.height) / 2);
        if (p > 1) p = 1; else if (p < -1) p = -1;
        var room = r.height * (SCALE - 1) / 2 - 1;
        var max = Math.max(0, Math.min(MAX_SHIFT, room));
        y = Math.round(-p * max * 10) / 10;
      }
      if (y !== l.last) {
        l.px.style.transform = reduce ? '' : 'translate3d(0,' + y + 'px,0) scale(' + SCALE + ')';
        l.last = y;
      }
    }
  }

  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);
  window.addEventListener('load', requestTick);
  if (mq) {
    var onChange = function () { if (mq.matches) { layers.forEach(function (l) { l.px.style.transform = ''; l.last = null; }); } requestTick(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  }
  requestTick();
})();

/* 火の粉：画面下から小さな橙の粒がゆっくり舞い上がる（控えめ） */
(function () {
  var root = document.documentElement;
  if (!/\bmotion\b/.test(root.className)) return;
  var cv = document.getElementById('embers');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  var W, H, ps = [];
  var N = 22;
  function resize() { W = cv.width = window.innerWidth; H = cv.height = window.innerHeight; }
  function spawn(p) {
    p.x = Math.random() * W;
    p.y = H + 6 + Math.random() * H * 0.25;
    p.r = 0.8 + Math.random() * 1.7;
    p.vy = 0.22 + Math.random() * 0.45;
    p.ph = Math.random() * Math.PI * 2;
    p.sw = 0.25 + Math.random() * 0.6;
    p.a = 0.25 + Math.random() * 0.45;
    return p;
  }
  for (var i = 0; i < N; i++) { var p = spawn({}); p.y = Math.random() * H; ps.push(p); }
  resize();
  window.addEventListener('resize', resize);
  var t = 0;
  (function loop() {
    t += 0.016;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < ps.length; i++) {
      var q = ps[i];
      q.y -= q.vy;
      q.x += Math.sin(t * 1.4 + q.ph) * q.sw * 0.4;
      if (q.y < -8) spawn(q);
      var fl = 0.72 + 0.28 * Math.sin(t * 3.1 + q.ph * 2.7);
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,' + (140 + Math.floor(60 * fl)) + ',60,' + (q.a * fl).toFixed(3) + ')';
      ctx.shadowColor = 'rgba(255,120,40,.8)';
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(loop);
  })();
})();
