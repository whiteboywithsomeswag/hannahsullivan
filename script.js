/* ===== SETTINGS ===== */
const CATEGORIES = {
  // page name : word used in the file name  (1-SPORT.jpg, 1-NATURE.jpg ...)
  sports: 'SPORT',
  nature: 'NATURE',
  performance: 'PERFORMANCE',
  portraits: 'PORTRAIT'
};
const FOLDER = 'images/';
const EXTENSIONS = ['jpg', 'JPG', 'jpeg', 'JPEG', 'png', 'PNG', 'webp'];
const MAX_NUMBER = 300;   // highest photo number to look for
const MAX_GAP = 10;       // stop looking after this many missing numbers in a row

/* ===== PAGE LAYOUTS =====
   Each photo number has its own spot: 1-SPORT always goes in spot 1.
   Values are [left, top, width, height] on a page 328 units wide, and
   everything scales to fit the screen. Every gap is exactly 10 units. */
const DESIGN_WIDTH = 328;
const LAYOUTS = {
  sports: {
     1: [0,       0, 159,    106],   2: [169,     0, 159,  106],
     3: [0,     116, 159,    114],   4: [169,   116,  74.5, 114],   5: [253.5, 116, 74.5, 114],
     6: [0,     240, 328,    219],                                   // full width
     7: [0,     469,  74.5,  106],   8: [84.5,  469,  74.5, 106],   9: [169,   469, 159,  106],
    10: [0,     585, 159,    246],  11: [169,   585, 159,   123],
                                    12: [169,   718, 159,   113],
    13: [0,     841, 328,    228],                                   // full width
    14: [0,    1079, 159,    107],  15: [169,  1079, 159,   107]
  },
  nature: {
     1: [0,       0, 328,    219],                                   // full width
     2: [0,     229, 153.2,  229.8],  3: [163.2, 229, 164.8, 109.9], // tall + two stacked
                                      4: [163.2, 348.9, 164.8, 109.9]
  },
  performance: {
     1: [0,       0, 328,    219],                                   // full width
     2: [0,     229, 153.2,  229.8],  3: [163.2, 229, 164.8, 109.9], // tall + two stacked
                                      4: [163.2, 348.9, 164.8, 109.9],
     5: [0,   468.8, 328,    219],                                   // full width
     6: [0,   697.8, 328,    219]                                    // full width
  },
  portraits: {
     1: [0,       0, 328,    219],                                   // full width
     2: [0,     229, 159,    238.5],  3: [169,   229, 159,   238.5],
     4: [0,   477.5, 328,    219],                                   // full width
     5: [0,   706.5, 102.667, 154],   6: [112.667, 706.5, 102.666, 154],
     7: [225.333, 706.5, 102.667, 154]
  }
};

/* ===== FINDING PHOTOS =====
   A web page can't list a folder, so we try 1-SPORT, 2-SPORT, 3-SPORT ... */
function tryLoad(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve({ src, ratio: img.naturalWidth / img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function findOne(number, word) {
  for (const ext of EXTENSIONS) {
    const photo = await tryLoad(`${FOLDER}${number}-${word}.${ext}`);
    if (photo) return { ...photo, number, label: `${number}-${word}` };
  }
  return null;
}

const cache = {};
function findPhotos(word) {
  return cache[word] ||= (async () => {
    const found = [];
    let misses = 0;
    for (let start = 1; start <= MAX_NUMBER && misses < MAX_GAP; start += MAX_GAP) {
      const batch = await Promise.all(
        Array.from({ length: MAX_GAP }, (_, i) => findOne(start + i, word))
      );
      for (const photo of batch) {
        if (photo) { found.push(photo); misses = 0; }
        else if (++misses >= MAX_GAP) break;
      }
    }
    return found;   // already in number order
  })();
}

const gallery = document.getElementById('gallery');
const statusText = document.getElementById('status');
let shown = [];
let spots = null;         // layout for the current page

function layout() {
  const width = gallery.clientWidth;
  if (!width || !spots) return;
  const unit = width / DESIGN_WIDTH;
  let bottom = 0;
  for (const el of gallery.children) {
    const [x, y, w, h] = spots[el.dataset.spot];
    Object.assign(el.style, {
      left: `${x * unit}px`, top: `${y * unit}px`,
      width: `${w * unit}px`, height: `${h * unit}px`
    });
    bottom = Math.max(bottom, y + h);
  }
  gallery.style.height = `${bottom * unit}px`;
}

/* ===== HOVER =====
   The hovered photo grows, and nearby photos shrink and move aside.
   The amounts are calculated from each photo's size and distance. */
const centre = el => ({
  x: el.offsetLeft + el.offsetWidth / 2,
  y: el.offsetTop + el.offsetHeight / 2
});

function setMotion(el, x, y, s) {
  el.style.setProperty('--x', `${x}px`);
  el.style.setProperty('--y', `${y}px`);
  el.style.setProperty('--s', s);
}

function hover(target) {
  const grow = 24;   // extra pixels on the longest side
  const from = centre(target);
  for (const { el } of shown) {
    const active = el === target;
    el.classList.toggle('lifted', active);
    el.classList.toggle('dimmed', !active);
    if (active) {
      setMotion(el, 0, 0, 1 + grow / Math.max(el.offsetWidth, el.offsetHeight));
      continue;
    }
    const to = centre(el);
    const dx = to.x - from.x, dy = to.y - from.y;
    const distance = Math.hypot(dx, dy) || 1;
    const force = Math.max(0, 1 - distance / (gallery.clientWidth * 0.9));
    setMotion(el, dx / distance * force * 14, dy / distance * force * 14, 1 - force * 0.025);
  }
}

function unhover() {
  for (const { el } of shown) {
    el.classList.remove('lifted', 'dimmed');
    setMotion(el, 0, 0, 1);
  }
}

/* ===== FULL SIZE VIEW ===== */
const box = document.getElementById('lightbox');
const big = document.getElementById('lightbox-img');
const label = document.getElementById('lightbox-label');
let current = -1;
let closeTimer;

function setRect(r) {
  Object.assign(big.style, {
    left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`
  });
}

function fullRect(ratio) {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  let width = vw - 32, height = width / ratio;
  if (height > vh - 72) { height = vh - 72; width = height * ratio; }
  return { width, height, left: (vw - width) / 2, top: (vh - height) / 2 };
}

function show(index) {
  current = (index + shown.length) % shown.length;
  const photo = shown[current];
  big.src = photo.src;
  big.alt = label.textContent = photo.label;
}

function openBox(index) {
  clearTimeout(closeTimer);
  unhover();
  show(index);
  const start = shown[current].el.getBoundingClientRect();
  box.hidden = false;
  document.body.classList.add('locked');
  big.style.transition = 'none';
  setRect(start);
  big.getBoundingClientRect();   // apply the start position before animating
  big.style.transition = '';
  box.classList.add('open');
  setRect(fullRect(shown[current].ratio));
  box.focus({ preventScroll: true });
}

function closeBox(instant) {
  if (current < 0) return;
  const el = shown[current].el;
  current = -1;
  box.classList.remove('open');
  const finish = () => {
    box.hidden = true;
    document.body.classList.remove('locked');
    if (!instant) el.focus({ preventScroll: true });
  };
  if (instant) return finish();
  setRect(el.getBoundingClientRect());
  closeTimer = setTimeout(finish, 400);
}

box.addEventListener('click', () => closeBox());
document.addEventListener('keydown', e => {
  if (current < 0) return;
  if (e.key === 'Escape') closeBox();
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    show(current + (e.key === 'ArrowRight' ? 1 : -1));
    setRect(fullRect(shown[current].ratio));
  }
  if (e.key === 'Tab') e.preventDefault();
});

/* ===== PAGES ===== */
let visit = 0;

async function route() {
  const hash = location.hash.slice(1);
  const page = hash in CATEGORIES || ['about', 'contact'].includes(hash) ? hash : 'sports';
  const thisVisit = ++visit;

  closeBox(true);
  document.querySelectorAll('nav a').forEach(a =>
    a.classList.toggle('active', a.hash === `#${page}`));
  document.querySelectorAll('.text-page').forEach(s => s.hidden = s.id !== page);
  shown = [];
  spots = null;
  gallery.replaceChildren();
  gallery.style.height = '0px';
  gallery.hidden = !(page in CATEGORIES);
  statusText.textContent = '';
  window.scrollTo(0, 0);
  if (!(page in CATEGORIES)) return;

  const word = CATEGORIES[page];
  statusText.textContent = 'Loading photos…';
  const photos = await findPhotos(word);
  if (thisVisit !== visit) return;   // visitor already clicked elsewhere

  statusText.textContent = '';
  spots = LAYOUTS[page];

  // Only numbers that have a spot in this page's layout are shown
  shown = photos.filter(p => p.number in spots);

  shown.forEach((photo, i) => {
    if (!photo.el) {
      const el = photo.el = document.createElement('button');
      el.className = 'tile';
      el.type = 'button';
      el.setAttribute('aria-label', `View ${photo.label} full size`);
      const img = document.createElement('img');
      img.src = photo.src;
      img.alt = photo.label;
      el.append(img);
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover(el); });
      el.addEventListener('pointerleave', unhover);
      el.addEventListener('click', () => openBox(i));
    }
    setMotion(photo.el, 0, 0, 1);
    photo.el.classList.remove('lifted', 'dimmed');
    photo.el.dataset.spot = photo.number;
    gallery.append(photo.el);
  });

  // Empty spots show which file is missing
  for (const number in spots) {
    if (shown.some(p => p.number === Number(number))) continue;
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.dataset.spot = number;
    empty.textContent = `${number}-${word}`;
    gallery.append(empty);
  }
  layout();
}

window.addEventListener('hashchange', route);
new ResizeObserver(() => {
  layout();
  if (current >= 0) setRect(fullRect(shown[current].ratio));
}).observe(gallery);
window.addEventListener('resize', () => {
  if (current >= 0) setRect(fullRect(shown[current].ratio));
});
route();
