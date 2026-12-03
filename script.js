/* TOMORI LP — 実テキスト版の動き
   ・FV登場＋スローズーム（Ken Burns はCSS）
   ・スクロールでセクションごとに違う現れ方（blur / zoom / left / right / fade-up）
   ・写真のゆるいパララックス
   ・予約ボタンに数秒おきに薄い光（CSS）
   ・火の粉オーバーレイ
   ・prefers-reduced-motion では全て無効 */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!/\bjs\b/.test(root.className) || reduce) return;
  root.className += ' motion';

  /* --- 出現（IntersectionObserver） --- */
  var targets = Array.prototype.slice.call(document.querySelectorAll('.rv'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('is-in'); });
  }
  /* FVは読み込み直後に登場 */
  var fvBody = document.querySelector('.fv__body');
  if (fvBody) requestAnimationFrame(function () { fvBody.classList.add('is-in'); });

  /* --- 写真のゆるいパララックス --- */
  var pxItems = [];
  document.querySelectorAll('[data-px] img').forEach(function (img) {
    img.style.transform = 'scale(1.09)';
    pxItems.push(img);
  });
  var ticking = false;
  function parallax() {
    ticking = false;
    var vh = window.innerHeight;
    pxItems.forEach(function (img) {
      var r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) return;
      var p = (r.top + r.height / 2 - vh / 2) / vh; /* -0.5..0.5 目安 */
      var y = Math.max(-10, Math.min(10, -p * 20));
      img.style.transform = 'scale(1.09) translate3d(0,' + y.toFixed(1) + 'px,0)';
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  parallax();

  /* --- 火の粉 --- */
  var cv = document.getElementById('embers');
  if (cv) {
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
  }
})();
