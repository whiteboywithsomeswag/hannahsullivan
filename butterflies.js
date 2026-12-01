/* Butterflies on click */
(function () {
  // Slightly deeper than the app's pastels so they show up on the light page
  const COLORS = ['#8fa6d1', '#d095aa', '#a598cf', '#85b5a1', '#d3a97c', '#bfb264', '#92adb8'];
  const TARGETS = 'body, a, button, input, textarea, #lightbox';
  const SHAPE = 'M11 9C5-1 0 2 2 8c1 4 5 5 9 2Zm2 0C19-1 24 2 22 8c-1 4-5 5-9 2ZM11 9C6 12 7 18 10 16c1-1 2-3 2-7Zm2 0c5 3 4 9 1 7-1-1-2-3-2-7Z';

  const style = document.createElement('style');
  style.textContent = `
    #butterfly-layer { position: fixed; inset: 0; z-index: 60; pointer-events: none; overflow: hidden; }
    .butterfly { position: absolute; animation: butterfly-flight var(--duration) ease-out forwards; }
    .butterfly svg { display: block; width: 100%; height: 100%; overflow: visible; fill: var(--wing);
                     animation: wing-flap .22s ease-in-out infinite alternate; }
    @keyframes butterfly-flight {
      0%   { transform: translate(0, 0) rotate(0deg); opacity: 0; }
      10%  { opacity: .8; }
      38%  { transform: translate(var(--mx), calc(var(--dy) * .34)) rotate(calc(var(--rot) * .25)); opacity: .8; }
      68%  { transform: translate(var(--mx2), calc(var(--dy) * .7)) rotate(calc(var(--rot) * .65)); opacity: .48; }
      100% { transform: translate(var(--dx), var(--dy)) rotate(var(--rot)); opacity: 0; }
    }
    @keyframes wing-flap { from { transform: scaleX(.7); } to { transform: scaleX(1); } }
  `;
  document.head.append(style);

  const layer = document.createElement('div');
  layer.id = 'butterfly-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const spread = range => (Math.random() - .5) * range;

  function burst(x, y) {
    const count = 2 + Math.floor(Math.random() * 3);   // 2 to 4 butterflies
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      const size = 7 + Math.random() * 8;
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      el.className = 'butterfly';
      el.style.cssText = `left:${x + spread(12)}px; top:${y + spread(12)}px;
        width:${size}px; height:${size * .8}px;
        --dx:${spread(100)}px; --mx:${spread(50)}px; --mx2:${spread(70)}px;
        --dy:${-65 - Math.random() * 85}px; --rot:${spread(90)}deg;
        --duration:${1.45 + Math.random() * .55}s; --wing:${color}`;
      el.innerHTML = `<svg viewBox="0 0 24 18"><path d="${SHAPE}"/></svg>`;
      layer.append(el);
      setTimeout(() => el.remove(), 2200);
    }
  }

  // "click" rather than "pointerdown", so scrolling on a phone doesn't set them off
  document.addEventListener('click', e => {
    const target = e.target.closest(TARGETS);
    if (!target || reduceMotion.matches) return;
    let x = e.clientX, y = e.clientY;
    if (e.detail === 0) {                 // keyboard "click": use the element's centre
      const r = target.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    }
    burst(x, y);
  }, true);
})();
