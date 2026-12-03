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
