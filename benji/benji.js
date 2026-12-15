// Draws Benji's faces from the app's own avatar files (faces-data.js), and
// brings the page's Benjis to life: they blink, look at the pointer, and the
// gallery puts a new face in the notch.
(() => {
  // The Christmas faces show in November and December only, as in the app.
  const CHRISTMAS = ['christmas-tree', 'snowman', 'gingerbread', 'santa-hat', 'present'];
  const season = [10, 11].includes(new Date().getMonth());
  const FACES = (window.BENJI_FACES || []).filter((f) => season || !CHRISTMAS.includes(f.id));
  if (!season) {
    // Out of season the Christmas faces on the page wear others, and the
    // words about them hide.
    const others = ['cat', 'bear', 'ghost', 'rocket', 'bunny'];
    document.querySelectorAll('[data-face]').forEach((host) => {
      if (CHRISTMAS.includes(host.dataset.face)) host.dataset.face = others.shift() || 'fox';
    });
    document.querySelectorAll('[data-season="christmas"]').forEach((n) => n.remove());
  }
  const byId = Object.fromEntries(FACES.map((f) => [f.id, f]));
  const NS = 'http://www.w3.org/2000/svg';
  // The eye pill's size at scale 1, as avatar.rs draws it.
  const EYE_W = 9.4, EYE_H = 25.86;
  const STATUS = { thinking: '#b48cff', working: '#5aa9ff', needs: '#ffb340', done: '#4cd964', failed: '#ff453a' };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const el = (name, attrs = {}) => {
    const n = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };

  // A face as an SVG: the shade behind the body, the body, its marks, then
  // the eyes. `mood` changes the eyes: happy arcs, crosses, or the pills.
  function face(id, { mood = 'rest', status } = {}) {
    const f = byId[id] || FACES[0];
    const svg = el('svg', { viewBox: '0 0 100 100', class: 'face', 'aria-hidden': 'true' });
    svg.append(el('path', { d: f.body, fill: shade(f.color), transform: 'translate(2.5 3)' }));
    svg.append(el('path', { d: f.body, fill: f.color }));
    for (const [d, c] of f.marks) svg.append(el('path', { d, fill: c }));
    const eyes = el('g', { class: 'eyes' });
    const eye = f.eye || '#151515';
    const { x, y, spacing, scale } = f.eyes;
    const w = EYE_W * scale, h = EYE_H * scale;
    for (const side of [-1, 1]) {
      const cx = x + (side * spacing) / 2;
      if (mood === 'done') {
        const r = Math.min(w * 1.1, spacing * 0.36);
        eyes.append(el('path', { d: `M${cx - r} ${y + r * 0.4} A${r} ${r} 0 0 1 ${cx + r} ${y + r * 0.4}`, fill: 'none', stroke: eye, 'stroke-width': Math.min(w * 0.7, r * 0.6), 'stroke-linecap': 'round' }));
      } else if (mood === 'failed') {
        const r = Math.min(w * 0.95, spacing * 0.3);
        eyes.append(el('path', { d: `M${cx - r} ${y - r}L${cx + r} ${y + r}M${cx + r} ${y - r}L${cx - r} ${y + r}`, stroke: eye, 'stroke-width': Math.min(w * 0.55, r * 0.55), 'stroke-linecap': 'round' }));
      } else {
        const open = mood === 'waiting' ? h * 0.5 : h;
        eyes.append(el('rect', { class: 'eye', x: cx - w / 2, y: y - open / 2, width: w, height: open, rx: w / 2, fill: eye }));
      }
    }
    svg.append(eyes);
    if (status) svg.append(el('circle', { cx: 90, cy: 14, r: 7.5, fill: STATUS[status], stroke: '#0b0b0d', 'stroke-width': 3 }));
    return svg;
  }

  function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const k = 0.62;
    return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
  }

  // Every [data-face] element gets its face.
  document.querySelectorAll('[data-face]').forEach((host) => {
    host.prepend(face(host.dataset.face, { mood: host.dataset.mood, status: host.dataset.status }));
  });

  // The gallery: one button per face; a click puts that face in the notch.
  const notch = document.getElementById('notch-face');
  const gallery = document.getElementById('gallery');
  if (gallery) {
    for (const f of FACES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pick' + (f.id === 'fox' ? ' on' : '');
      b.setAttribute('aria-label', `Put the ${f.name} in the notch`);
      b.append(face(f.id));
      const name = document.createElement('span');
      name.textContent = f.name;
      b.append(name);
      b.addEventListener('click', () => {
        gallery.querySelectorAll('.pick').forEach((p) => p.classList.toggle('on', p === b));
        if (!notch) return;
        notch.replaceChildren(face(f.id));
        notch.classList.remove('hop');
        void notch.offsetWidth;
        notch.classList.add('hop');
      });
      gallery.append(b);
    }
  }
  if (notch) notch.replaceChildren(face('fox'));

  // The film plays the fallback clip until its own file is there; a clip
  // whose file isn't there yet is left out of the page.
  const missing = (v, then) => {
    if (v.error || v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) then();
    else v.addEventListener('error', then, { once: true });
  };
  const film = document.getElementById('film');
  if (film) missing(film, () => {
    film.poster = film.dataset.fallbackPoster;
    film.src = film.dataset.fallback;
    film.play().catch(() => {});
  });
  document.querySelectorAll('video[data-clip]').forEach((v) => missing(v, () => v.closest('figure').remove()));
  // Videos play while seen, and rest off screen.
  const io = new IntersectionObserver((seen) => seen.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())), { threshold: 0.25 });
  document.querySelectorAll('video').forEach((v) => io.observe(v));

  if (reduced) return;

  // Blinking: now and then, each face closes its eyes for a moment.
  setInterval(() => {
    const faces = [...document.querySelectorAll('.face')].filter((f) => f.querySelector('.eye'));
    const f = faces[Math.floor(Math.random() * faces.length)];
    if (!f) return;
    f.classList.add('blink');
    setTimeout(() => f.classList.remove('blink'), 160);
  }, 900);

  // The notch Benji's eyes follow the pointer a little.
  addEventListener('pointermove', (e) => {
    const svg = notch && notch.querySelector('.face');
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 500));
    const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 400));
    svg.querySelector('.eyes').style.transform = `translate(${dx * 4}px, ${dy * 3}px)`;
  }, { passive: true });
})();
