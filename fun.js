/* Sky, sun, garden and scenery effects shared by every page.
   - The sky shifts from morning to night as you scroll.
   - A small sun sets on the right, then a moon rises.
   - A vine grows with scroll progress: down the left edge on wide screens, under the nav on narrow ones.
   - A solarpunk town sits above the footer.
   - On the homepage, the big sun can be clicked to charge its panel. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
  const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const svgEl = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  /* ---------- sky ---------- */
  // [scroll progress, top colour, horizon colour]
  const KEYS = [
    [0.00, '#fbf7ea', '#fbf7ea'],
    [0.30, '#fcf3dc', '#fbecc8'],
    [0.55, '#fde6b8', '#f9cf98'],
    [0.66, '#f8c99a', '#f2a47e'],
    [0.74, '#3d3566', '#8a4a6e'],
    [0.86, '#18233f', '#3a3560'],
    [1.00, '#0d1a2b', '#1a2d44'],
  ].map(([t, a, b]) => [t, hex(a), hex(b)]);
  const skyAt = t => {
    for (let i = 1; i < KEYS.length; i++) {
      if (t <= KEYS[i][0]) {
        const [t0, a0, b0] = KEYS[i - 1], [t1, a1, b1] = KEYS[i], u = (t - t0) / (t1 - t0);
        return [mix(a0, a1, u), mix(b0, b1, u)];
      }
    }
    const last = KEYS[KEYS.length - 1];
    return [mix(last[1], last[1], 0), mix(last[2], last[2], 0)];
  };

  const sky = el('div', 'sky');
  const stars = el('div', 'stars');
  const skySun = el('div', 'skysun');
  const moon = el('div', 'moon');
  sky.append(stars, skySun, moon);
  document.body.prepend(sky);
  for (let i = 0; i < 140; i++) {
    const s = el('i');
    s.style.cssText = `left:${(Math.random() * 100).toFixed(2)}%;top:${(Math.random() * 82).toFixed(2)}%;` +
      `--s:${(0.8 + Math.random() * 1.7).toFixed(1)}px;animation-duration:${(2 + Math.random() * 4).toFixed(1)}s;` +
      `animation-delay:${(-Math.random() * 6).toFixed(1)}s`;
    stars.append(s);
  }
  const SUN = { hi: [hex('#fff3c4'), hex('#ffc98a')], mid: [hex('#f7c948'), hex('#f2683a')], lo: [hex('#ef8f2b'), hex('#c93a3a')] };

  /* ---------- garden vine ---------- */
  const vineBox = el('div', 'vine');
  vineBox.setAttribute('aria-hidden', 'true');
  document.body.append(vineBox);
  let vine = null;

  function buildVine() {
    const wide = innerWidth >= 1240;
    const navH = document.querySelector('.nav')?.offsetHeight || 56;
    vineBox.className = 'vine ' + (wide ? 'v' : 'h');
    vineBox.style.top = navH + 'px';
    const W = wide ? 56 : innerWidth;
    const H = wide ? innerHeight - navH : 26;
    const L = wide ? H - 8 : W;
    // s runs along the growth direction: bottom-to-top on wide screens, left-to-right on narrow ones
    const pt = s => wide ? [W / 2 + 9 * Math.sin(s / 55), H - s] : [s, H / 2 + 4 * Math.sin(s / 45)];
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    let d = '';
    for (let s = 0; s <= L; s += 5) { const [x, y] = pt(s); d += (s ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
    const stem = svgEl('path', { d, class: 'stem' });
    svg.append(stem);
    const items = [];
    const step = wide ? 36 : 28, scale = wide ? 1 : 0.62;
    for (let s = 18, k = 0; s < L - 6; s += step, k++) {
      const [x, y] = pt(s), [x2, y2] = pt(s + 1);
      const dir = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI;
      const ang = dir + (k % 2 ? 62 : -62);
      const g = svgEl('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${scale})` });
      const leaf = svgEl('path', { d: 'M0 0C4-6 12-6 17 0C12 6 4 6 0 0Z', class: 'leaf' });
      g.append(leaf); svg.append(g); items.push([s, leaf]);
    }
    const flowerAt = wide ? [0.3, 0.55, 0.78, 0.97] : [0.25, 0.5, 0.75, 0.97];
    const colors = ['#f7a8c4', '#fff3c4', '#b9a8f7', '#f5b82e'];
    flowerAt.forEach((f, i) => {
      const s = f * L, [x, y] = pt(s), r = wide ? 5 : 3.6;
      const g = svgEl('g', { class: 'flower' });
      for (let p = 0; p < 5; p++) {
        const a = p * 72 * Math.PI / 180;
        g.append(svgEl('circle', { cx: (x + Math.cos(a) * r).toFixed(1), cy: (y + Math.sin(a) * r).toFixed(1), r: r * 0.72, fill: colors[i] }));
      }
      g.append(svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r * 0.55, fill: i === 3 ? '#6b3f17' : '#f5b82e' }));
      svg.append(g); items.push([s, g]);
    });
    vineBox.replaceChildren(svg);
    const len = stem.getTotalLength();
    stem.style.strokeDasharray = `${len} ${len}`;
    vine = { stem, len, L, items };
  }

  /* ---------- solarpunk town above the footer ---------- */
  const footer = document.querySelector('body > footer');
  if (footer) {
    const turbine = (x, y, h, dur) => `
      <path d="M${x - 2.2} ${y + 6}L${x - 0.8} ${y - h}H${x + 0.8}L${x + 2.2} ${y + 6}Z" fill="#cfe0d8" opacity=".85"/>
      <g transform="translate(${x} ${y - h})"><g class="blades" style="animation-duration:${dur}s">
        <path d="M0 0L-2.2-4L0-34L2.2-4Z"/><path d="M0 0L-2.2-4L0-34L2.2-4Z" transform="rotate(120)"/><path d="M0 0L-2.2-4L0-34L2.2-4Z" transform="rotate(240)"/>
      </g><circle r="2.6" fill="#e6efe9"/></g>`;
    const panels = Array.from({ length: 6 }, (_, i) => {
      const x = 462 + i * 36;
      return `<path d="M${x + 16} 176v9" stroke="#6f857b" stroke-width="2"/>
        <path d="M${x} 172l30-9l4 7l-30 9Z" fill="url(#pv)" stroke="#9cc9e6" stroke-width=".8"/>
        <path d="M${x + 9} 169.5l18-5.5" stroke="#cde7f5" stroke-width=".7" opacity=".6"/>`;
    }).join('');
    const sunflower = (x, top) => `<path d="M${x} 236V${top}" stroke="#3f7d4f" stroke-width="2"/>
      <path d="M${x} ${top + 14}c5-5 10-5 12-2c-5 3-9 4-12 2Z" fill="#3f7d4f"/>
      <circle cx="${x}" cy="${top}" r="6.5" fill="#f5b82e"/><circle cx="${x}" cy="${top}" r="2.8" fill="#6b3f17"/>`;
    const flies = Array.from({ length: 16 }, () => {
      const x = (360 + Math.random() * 760).toFixed(0), y = (140 + Math.random() * 75).toFixed(0);
      return `<circle class="firefly" cx="${x}" cy="${y}" r="1.9" style="animation-delay:${(-Math.random() * 6).toFixed(1)}s,${(-Math.random() * 3).toFixed(1)}s"/>`;
    }).join('');
    const land = el('div', 'land');
    land.setAttribute('aria-hidden', 'true');
    land.innerHTML = `
    <svg class="scene" viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice">
      <defs>
        <radialGradient id="glowW"><stop offset="0" stop-color="#ffd479" stop-opacity=".85"/><stop offset="1" stop-color="#ffd479" stop-opacity="0"/></radialGradient>
        <radialGradient id="glowP"><stop offset="0" stop-color="#e59ad6" stop-opacity=".7"/><stop offset="1" stop-color="#e59ad6" stop-opacity="0"/></radialGradient>
        <linearGradient id="pv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a92bd"/><stop offset="1" stop-color="#23476a"/></linearGradient>
      </defs>
      <path fill="#2a4f4a" d="M0 150C180 112 360 122 540 138S900 100 1100 122S1340 112 1440 126V260H0Z"/>
      <g fill="#e6efe9">${turbine(270, 124, 78, 7)}${turbine(812, 128, 70, 5.5)}${turbine(1307, 127, 64, 8)}</g>
      <g>
        <ellipse cx="602" cy="136" rx="34" ry="18" fill="url(#glowP)" opacity=".8"/>
        <rect x="566" y="144" width="72" height="9" rx="2" fill="#284b40"/>
        <ellipse class="plasma" cx="602" cy="136" rx="17" ry="4.5" fill="none" stroke="#ff9bd5" stroke-width="3"/>
        <path d="M570 145A32 24 0 0 1 634 145Z" fill="rgba(160,200,230,.16)" stroke="#9cc9e6" stroke-width="1.2"/>
        <path d="M586 145A16 24 0 0 1 618 145M602 121V145" fill="none" stroke="#9cc9e6" stroke-width=".7" opacity=".6"/>
      </g>
      <path fill="#1f4038" d="M0 190C220 160 420 172 640 180S1000 154 1240 170S1400 164 1440 168V260H0Z"/>
      ${panels}
      <ellipse cx="368" cy="168" rx="46" ry="26" fill="url(#glowP)"/>
      <path d="M330 181A38 30 0 0 1 406 181Z" fill="rgba(170,230,200,.2)" stroke="#a8dcc0" stroke-width="1.4"/>
      <path d="M349 181A19 30 0 0 1 387 181M368 151V181M334 170H402" fill="none" stroke="#a8dcc0" stroke-width=".9" opacity=".7"/>
      <g fill="#7cc77a"><circle cx="350" cy="178" r="3"/><circle cx="362" cy="177" r="3.5"/><circle cx="376" cy="178" r="3"/><circle cx="388" cy="177.5" r="3.2"/></g>
      <g>
        <circle cx="866" cy="166" r="26" fill="url(#glowW)" opacity=".55"/>
        <rect x="846" y="160" width="40" height="26" rx="2" fill="#284b40"/>
        <rect x="852" y="167" width="7" height="8" fill="#ffd479"/><rect x="872" y="167" width="7" height="8" fill="#ffd479" opacity=".5"/>
        <circle cx="851" cy="157" r="5" fill="#3d7a52"/><circle cx="862" cy="156" r="6" fill="#4b8f5f"/><circle cx="876" cy="157" r="5" fill="#3d7a52"/>
        <circle cx="912" cy="150" r="34" fill="url(#glowW)" opacity=".5"/>
        <rect x="894" y="128" width="38" height="58" rx="2" fill="#2c5246"/>
        <g fill="#ffd479"><rect x="900" y="136" width="6" height="7"/><rect x="913" y="136" width="6" height="7" opacity=".45"/><rect x="900" y="150" width="6" height="7" opacity=".45"/><rect x="913" y="150" width="6" height="7"/><rect x="900" y="164" width="6" height="7"/><rect x="920" y="164" width="6" height="7" opacity=".45"/></g>
        <circle cx="899" cy="125" r="5" fill="#4b8f5f"/><circle cx="910" cy="123" r="6.5" fill="#3d7a52"/><circle cx="924" cy="125" r="5.5" fill="#4b8f5f"/>
        <rect x="940" y="164" width="42" height="22" rx="2" fill="#284b40"/>
        <path d="M942 163l18-8h2l-18 8Z M962 163l18-8h2l-18 8Z" fill="url(#pv)" stroke="#9cc9e6" stroke-width=".6"/>
        <rect x="948" y="170" width="7" height="8" fill="#ffd479" opacity=".6"/><rect x="966" y="170" width="7" height="8" fill="#ffd479"/>
      </g>
      <g transform="translate(96 -4)">
        <path d="M48 170L44 142H60L56 170Z M70 170L67 148H79L76 170Z" fill="#3a5f55"/>
        <rect x="38" y="168" width="48" height="22" rx="2" fill="#284b40"/>
        <rect x="45" y="175" width="6" height="7" fill="#ffd479" opacity=".75"/><rect x="72" y="175" width="6" height="7" fill="#ffd479" opacity=".4"/>
        <g fill="#e9f1ee"><circle class="puff" cx="52" cy="136" r="5"/><circle class="puff" cx="52" cy="136" r="5" style="animation-delay:-1.4s"/><circle class="puff" cx="52" cy="136" r="5" style="animation-delay:-2.8s"/>
          <circle class="puff" cx="73" cy="142" r="4" style="animation-delay:-.7s"/><circle class="puff" cx="73" cy="142" r="4" style="animation-delay:-2.1s"/><circle class="puff" cx="73" cy="142" r="4" style="animation-delay:-3.5s"/></g>
      </g>
      <g transform="translate(-64 0)">
        <path d="M1388 150H1520V204H1396Z" fill="#2c6a8a"/>
        <path d="M1388 152H1520" stroke="#9fd3ea" stroke-width="1" opacity=".6"/>
        <path d="M1374 148H1388L1398 204H1360Z" fill="#8aa39a"/>
        <path class="falls" d="M1372 152L1362 200M1367 152L1356 200M1377 152L1368 200" stroke="#9fd3ea" stroke-width="2.2" stroke-dasharray="7 5" fill="none"/>
        <rect x="1330" y="190" width="26" height="14" rx="2" fill="#284b40"/><rect x="1336" y="194" width="6" height="6" fill="#ffd479"/>
      </g>
      <g fill="#24503c">
        <rect x="70" y="170" width="3" height="16" fill="#1a3a2c"/><circle cx="71" cy="164" r="13"/><circle cx="60" cy="172" r="9"/>
        <rect x="222" y="164" width="3" height="18" fill="#1a3a2c"/><circle cx="223" cy="157" r="15"/>
        <rect x="1104" y="160" width="3" height="16" fill="#1a3a2c"/><circle cx="1105" cy="153" r="14"/><circle cx="1118" cy="160" r="9"/>
        <rect x="1180" y="162" width="3" height="14" fill="#1a3a2c"/><circle cx="1181" cy="156" r="11"/>
      </g>
      <path fill="#13291f" d="M0 222C300 206 700 230 1000 214S1300 220 1440 210V260H0Z"/>
      <g>${sunflower(560, 196)}${sunflower(584, 190)}${sunflower(606, 199)}${sunflower(640, 193)}${sunflower(132, 198)}${sunflower(1236, 196)}</g>
      <g fill="#2f6b4a"><rect x="700" y="222" width="70" height="6" rx="2"/><rect x="782" y="220" width="70" height="6" rx="2"/></g>
      <g fill="#7cc77a"><path d="M710 222c0-6 3-8 5-8c0 4-2 7-5 8ZM728 222c0-6 3-8 5-8c0 4-2 7-5 8ZM746 222c0-6 3-8 5-8c0 4-2 7-5 8ZM792 220c0-6 3-8 5-8c0 4-2 7-5 8ZM812 220c0-6 3-8 5-8c0 4-2 7-5 8ZM832 220c0-6 3-8 5-8c0 4-2 7-5 8Z"/></g>
      <path d="M0 247H1440" stroke="#22412f" stroke-width="10"/>
      <path d="M0 247H1440" stroke="#5f8070" stroke-width="1" stroke-dasharray="14 12" opacity=".55"/>
      <path d="M1000 246V222" stroke="#9aa9a2" stroke-width="1.6"/>
      <path d="M997.3 209.5h5.4l3.8 3.8v5.4l-3.8 3.8h-5.4l-3.8-3.8v-5.4Z" fill="#d9443a" stroke="#fff" stroke-width=".8"/>
      <path d="M996.5 216h7" stroke="#fff" stroke-width="1.4"/>
      <g transform="translate(0 246)"><g class="rider">
        <path d="M23 -17l40 -6v12Z" fill="#fff3a0" opacity=".14"/>
        <g fill="none" stroke="#e6efe9" stroke-width="1.5" stroke-linejoin="round">
          <circle cx="0" cy="-6" r="6"/><circle cx="21" cy="-6" r="6"/>
          <path d="M0-6H9L6-16Z M9-6L17-16H6 M17-16L21-6 M15.5-18.5H19"/>
        </g>
        <path d="M6-17L12-27 M12-27L18-18.5 M6-17L12-12L9-6" fill="none" stroke="#f5b82e" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="14" cy="-31" r="3.2" fill="#e8c9a6"/><path d="M10.6-31.6A3.6 3.6 0 0 1 17.4-31.6Z" fill="#7cc77a"/>
        <circle cx="21" cy="-17.5" r="1.4" fill="#fff3a0"/>
      </g></g>
      <g fill="#fff1a0">${flies}</g>
    </svg>
    <div class="ground"></div>`;
    footer.before(land);
    land.querySelector('.ground').append(footer);
  }

  /* ---------- per-frame update ---------- */
  const heroSun = document.querySelector('.sun-wrap');
  function update() {
    const max = root.scrollHeight - innerHeight;
    const t = max > 0 ? clamp(scrollY / max) : 0;
    const [top, bot] = skyAt(t);
    sky.style.setProperty('--top', top);
    sky.style.setProperty('--bot', bot);
    sky.style.setProperty('--day', (1 - smooth(0.3, 0.66, t)).toFixed(3));
    stars.style.opacity = smooth(0.7, 0.92, t).toFixed(3);
    root.classList.toggle('is-night', t >= 0.7);

    // small sun on the right edge: follows you once the hero sun scrolls away, then sets
    const vw = innerWidth, vh = innerHeight;
    const gutter = Math.max(0, (vw - 1100) / 2);
    const cx = vw - Math.max(gutter / 2, 34);
    const st = clamp(t / 0.72);
    const sy = lerp(0.16, 1.1, st * st) * vh;
    const shown = heroSun ? smooth(60, -80, heroSun.getBoundingClientRect().bottom) : 1;
    skySun.style.transform = `translate(${cx}px, ${sy}px) translate(-50%, -50%) scale(${lerp(1, 1.45, st).toFixed(3)})`;
    skySun.style.opacity = (shown * (1 - smooth(0.68, 0.76, t))).toFixed(3);
    skySun.style.background = `radial-gradient(circle at 50% 42%, ${mix(...SUN.hi, st)}, ${mix(...SUN.mid, st)} 58%, ${mix(...SUN.lo, st)})`;
    const mt = smooth(0.72, 1, t);
    moon.style.transform = `translate(${cx}px, ${(lerp(1.1, 0.2, mt) * vh).toFixed(1)}px) translate(-50%, -50%)`;
    moon.style.opacity = smooth(0.72, 0.8, t).toFixed(3);

    if (vine) {
      const p = root.classList.contains('bloom') ? 1 : t;
      vine.stem.style.strokeDashoffset = (vine.len * (1 - p)).toFixed(1);
      const reach = p * vine.L;
      for (const [s, node] of vine.items) node.classList.toggle('on', s <= reach);
    }
  }
  let queued = false;
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', () => { buildVine(); request(); });
  addEventListener('load', request);
  buildVine();
  update();

  /* ---------- shooting stars ---------- */
  if (!reduce) {
    setInterval(() => {
      if (document.hidden || parseFloat(stars.style.opacity) < 0.6) return;
      const s = el('b', 'shoot');
      s.style.left = (30 + Math.random() * 60).toFixed(1) + '%';
      s.style.top = (Math.random() * 35).toFixed(1) + '%';
      stars.append(s);
      s.animate([
        { transform: 'rotate(-25deg) translateX(0)', opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: 'rotate(-25deg) translateX(-280px)', opacity: 0 },
      ], { duration: 1100, easing: 'ease-in' }).onfinish = () => s.remove();
    }, 4200);
  }

  /* ---------- interactive hero sun (homepage) ---------- */
  if (heroSun) {
    const btn = heroSun.querySelector('.sun-btn');
    const beam = heroSun.querySelector('.beam');
    const panel = heroSun.querySelector('.panel');
    const cap = heroSun.querySelector('.charge');
    let kwh = 0, clicks = 0;

    if (matchMedia('(pointer: fine)').matches) {
      addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = e.clientX - cx, dy = e.clientY - cy;
        beam.style.transform = `rotate(${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1)}deg)`;
        beam.style.opacity = '1';
        if (!reduce) btn.style.transform = `translate(${clamp(dx / innerWidth * 28, -12, 12).toFixed(1)}px, ${clamp(dy / innerHeight * 28, -12, 12).toFixed(1)}px)`;
      }, { passive: true });
      document.addEventListener('pointerleave', () => { beam.style.opacity = '0'; });
    }

    const burst = () => {
      const w = heroSun.getBoundingClientRect(), b = btn.getBoundingClientRect();
      const ox = b.left - w.left + b.width / 2, oy = b.top - w.top + b.height / 2;
      const cols = ['#f5b82e', '#ef8f2b', '#7cc77a', '#fff3c4'];
      for (let i = 0; i < 18; i++) {
        const s = el('i', 'spark');
        s.style.left = ox + 'px'; s.style.top = oy + 'px'; s.style.background = cols[i % 4];
        heroSun.append(s);
        const a = Math.random() * Math.PI * 2, d = b.width * (0.42 + Math.random() * 0.5);
        s.animate([
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
          { transform: `translate(calc(-50% + ${(Math.cos(a) * d).toFixed(0)}px), calc(-50% + ${(Math.sin(a) * d).toFixed(0)}px)) scale(.2)`, opacity: 0 },
        ], { duration: 700 + Math.random() * 450, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => s.remove();
      }
    };
    const floatText = text => {
      const f = el('span', 'gain mono');
      f.textContent = text;
      heroSun.append(f);
      f.animate([{ transform: 'translate(-50%, 0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'translate(-50%, -48px)', opacity: 0 }],
        { duration: 1100, easing: 'ease-out' }).onfinish = () => f.remove();
    };

    btn.addEventListener('click', () => {
      clicks++;
      const gain = 0.2 + Math.round(Math.random() * 4) / 10;
      kwh += gain;
      panel.classList.remove('zap'); void panel.getBoundingClientRect(); panel.classList.add('zap');
      if (!reduce) {
        burst();
        btn.querySelector('svg').animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
      }
      floatText(`+${gain.toFixed(1)} kWh`);
      if (clicks >= 10) {
        cap.textContent = `🌻 ${kwh.toFixed(1)} kWh, and the garden is in full bloom`;
        if (!root.classList.contains('bloom')) { root.classList.add('bloom'); update(); }
      } else {
        cap.textContent = `⚡ ${kwh.toFixed(1)} kWh generated`;
      }
    });
  }

  /* ---------- leaf-quill signature under a sun spotlight (homepage) ---------- */
  const word = document.querySelector('.hero .sunlit');
  if (heroSun && word) {
    const sunSvg = heroSun.querySelector('svg.sun');
    const leafy = sunSvg.querySelector('.leafy');
    const vein = sunSvg.querySelector('.vein');
    const swashP = word.querySelector('.swash path');
    const T = (x, y, r, sc) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r}deg) scale(${sc.toFixed(3)})`;
    const nibNow = () => {
      // the leaf's stem end (150,300 in the sun's 400×400 viewBox) is the quill's nib
      const r = sunSvg.getBoundingClientRect(), k = r.width / 400;
      return { x: r.left + 150 * k + scrollX, y: r.top + 300 * k + scrollY, k, cx: r.left + 200 * k, cy: r.top + 200 * k, rad: r.width * 0.3 };
    };
    // stroke path through "Neel": [fraction across the word, fraction down it]
    const STROKES = [
      [.03, .82], [.13, .14], [.21, .8], [.34, .12], [.31, .2],
      [.37, .62], [.47, .48], [.42, .42], [.37, .62], [.45, .8],
      [.53, .62], [.63, .48], [.58, .42], [.53, .62], [.61, .8],
      [.7, .56], [.86, .08], [.81, .05], [.74, .6], [.79, .82], [.9, .72], [1, .66],
    ];
    // turning the leaf about its own long axis (stem to tip runs at about -33°) shows it from different angles
    const TW = deg => `perspective(420px) rotate3d(.839, -.545, 0, ${deg}deg)`;
    let signing = false, veil = null;
    const dropVeil = () => { if (veil) veil.classList.remove('on'); };

    async function sign() {
      if (signing) return;
      signing = true;
      root.classList.remove('js-sign');
      word.style.clipPath = 'inset(0 100% 0 0)';
      swashP.style.strokeDashoffset = '1';

      const n0 = nibNow();
      const wr = word.getBoundingClientRect();
      const sx = scrollX, sy = scrollY;
      // trace the letters' own outline, not the padded box around them
      const ink = (() => {
        const cs = getComputedStyle(word), c = document.createElement('canvas').getContext('2d');
        c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const m = c.measureText(word.firstChild.textContent);
        const rg = document.createRange(); rg.selectNodeContents(word.firstChild);
        const t = rg.getBoundingClientRect(), base = t.top + m.fontBoundingBoxAscent;
        return { left: t.left - m.actualBoundingBoxLeft, right: t.left + m.actualBoundingBoxRight, top: base - m.actualBoundingBoxAscent, bottom: base + m.actualBoundingBoxDescent };
      })();
      const inkW = ink.right - ink.left, inkH = ink.bottom - ink.top;
      const wx = f => ink.left + sx + f * inkW;
      const wy = f => ink.top + sy + clamp((f - 0.1) / 0.72) * inkH;

      // the quill: a copy of the leaf with its nib at the wrapper's origin
      const W = 95 * n0.k, H = 67 * n0.k;
      const q = el('div', 'quill');
      q.innerHTML = `<svg viewBox="145 238 95 67" width="${W.toFixed(1)}" height="${H.toFixed(1)}" style="left:${(-5 * n0.k).toFixed(1)}px;top:${(-62 * n0.k).toFixed(1)}px">` +
        `<path d="${leafy.getAttribute('d')}" fill="url(#leaf)"/>${vein.outerHTML}</svg>`;
      q.style.transform = T(n0.x, n0.y, 0, 1);
      const qs = q.firstElementChild;
      qs.style.transformOrigin = `${(5 * n0.k).toFixed(1)}px ${(62 * n0.k).toFixed(1)}px`;
      document.body.append(q);
      leafy.style.opacity = vein.style.opacity = '0';

      // house lights down, with a cone of light from the sun onto the name
      // stage-light cone: wide at the sun, widening to just past the name
      const wc = { x: wr.left + wr.width / 2, y: wr.top + wr.height / 2 };
      const dl = Math.hypot(wc.x - n0.cx, wc.y - n0.cy) || 1;
      const d = [(wc.x - n0.cx) / dl, (wc.y - n0.cy) / dl], pp = [-d[1], d[0]];
      const half = Math.abs(pp[0]) * wr.width / 2 + Math.abs(pp[1]) * wr.height / 2 + wr.height * 0.8;
      const reachOut = Math.abs(d[0]) * wr.width / 2 + Math.abs(d[1]) * wr.height / 2 + 24;
      const at = (bx, by, along, side) => [bx + d[0] * along + pp[0] * side, by + d[1] * along + pp[1] * side];
      const cone = [at(n0.cx, n0.cy, 0, n0.rad * 0.22), at(wc.x, wc.y, reachOut, half), at(wc.x, wc.y, reachOut, -half), at(n0.cx, n0.cy, 0, -n0.rad * 0.22)]
        .map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
      const id = 'spot' + Date.now();
      veil = svgEl('svg', { class: 'stage', width: innerWidth, height: innerHeight, 'aria-hidden': 'true' });
      veil.innerHTML = `<defs>
          <filter id="${id}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
          <mask id="${id}m"><rect width="100%" height="100%" fill="#fff"/>
            <g filter="url(#${id}b)" fill="#000"><polygon points="${cone}"/>
              <ellipse cx="${wc.x.toFixed(1)}" cy="${wc.y.toFixed(1)}" rx="${(wr.width * .8).toFixed(1)}" ry="${(wr.height * 1.1).toFixed(1)}"/>
              <circle cx="${n0.cx.toFixed(1)}" cy="${n0.cy.toFixed(1)}" r="${(n0.rad * 1.5).toFixed(1)}"/></g></mask>
          <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${n0.cx.toFixed(1)}" y1="${n0.cy.toFixed(1)}" x2="${wc.x.toFixed(1)}" y2="${wc.y.toFixed(1)}">
            <stop offset="0" stop-color="#fff3c4" stop-opacity=".45"/><stop offset="1" stop-color="#ffe08a" stop-opacity=".28"/></linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="rgba(24, 18, 10, .42)" mask="url(#${id}m)"/>
        <polygon points="${cone}" fill="url(#${id}g)" filter="url(#${id}b)"/>`;
      document.body.append(veil);
      const myVeil = veil;
      requestAnimationFrame(() => myVeil.classList.add('on'));
      addEventListener('scroll', dropVeil, { passive: true, once: true });

      const sc = clamp(inkH * 1.5 / W, 0.35, 1);
      const p0 = [wx(0), wy(0.8)];
      try {
        // 1. lift off and fly to the start of the name
        const mid = [(n0.x + p0[0]) / 2, Math.min(n0.y, p0[1]) - 80];
        const flyIn = { duration: 900, delay: 250, easing: 'ease-in-out', fill: 'forwards' };
        qs.animate([{ transform: TW(0) }, { transform: TW(75), offset: 0.5 }, { transform: TW(20) }], flyIn);
        await q.animate([
          { transform: T(n0.x, n0.y, 0, 1) },
          { transform: T(mid[0], mid[1], -190, (1 + sc) / 2), offset: 0.5 },
          { transform: T(p0[0], p0[1], -370, sc) },
        ], flyIn).finished;

        // 2. write "Neel", revealing it just behind the nib
        let reach = 0;
        const last = STROKES.length - 1;
        const tilt = i => {
          const [ax, ay] = STROKES[Math.max(0, i - 1)], [bx, by] = STROKES[Math.min(last, i + 1)];
          const up = (by - ay) * inkH, across = (bx - ax) * inkW;
          return Math.round(clamp(-10 + up * 0.45 - across * 0.05, -32, 14));
        };
        const qk = STROKES.map(([fx, fy], i) => ({ transform: T(wx(fx), wy(fy), tilt(i), sc), offset: i / last }));
        qs.animate(STROKES.map((_, i) => ({ transform: TW(Math.round(20 + 38 * Math.sin(i * 1.15))), offset: i / last })), { duration: 1700, fill: 'forwards' });
        const ck = STROKES.map(([fx], i) => { reach = Math.max(reach, fx); const right = reach >= 1 ? -40 : wr.right - (ink.left + reach * inkW); return { clipPath: `inset(-20% ${right.toFixed(1)}px -40% -6%)`, offset: i / last }; });
        await Promise.all([
          q.animate(qk, { duration: 1700, fill: 'forwards' }).finished,
          word.animate(ck, { duration: 1700, fill: 'forwards' }).finished,
        ]);
        word.getAnimations().forEach(a => a.cancel());
        word.style.clipPath = '';

        // 3. signature flourish: the underline, drawn right to left
        const sr = word.querySelector('.swash').getBoundingClientRect();
        const map = (u, v) => [sr.left + sx + u / 100 * sr.width, sr.top + sy + v / 12 * sr.height];
        const bz = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
        const sk = [{ transform: T(wx(1), wy(0.66), tilt(last), sc) }];
        [0, .25, .5, .75, 1].forEach((t, i) => {
          const [x, y] = map(bz(t, 98, 72, 34, 3), bz(t, 3, 11, 12, 7));
          sk.push({ transform: T(x, y, -14, sc), offset: 0.15 + i * 0.85 / 4 });
        });
        const sw = swashP.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 1, offset: 0.15 }, { strokeDashoffset: 0 }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' });
        qs.animate([{ transform: TW(20) }, { transform: TW(-35), offset: 0.6 }, { transform: TW(0) }], { duration: 600, fill: 'forwards' });
        await Promise.all([sw.finished, q.animate(sk, { duration: 600, easing: 'ease-in-out', fill: 'forwards' }).finished]);
        swashP.style.strokeDashoffset = '0';
        sw.cancel();

        // 4. lights up, and the leaf flies home
        dropVeil();
        const n1 = nibNow();
        const [ex, ey] = map(3, 7);
        const flyHome = { duration: 900, easing: 'ease-in-out', fill: 'forwards' };
        qs.animate([{ transform: TW(0) }, { transform: TW(-70), offset: 0.5 }, { transform: TW(0) }], flyHome);
        await q.animate([
          { transform: T(ex, ey, -14, sc) },
          { transform: T((ex + n1.x) / 2, Math.min(ey, n1.y) - 90, 170, (1 + sc) / 2), offset: 0.5 },
          { transform: T(n1.x, n1.y, 360, 1) },
        ], flyHome).finished;
      } finally {
        word.getAnimations().forEach(a => a.cancel());
        word.style.clipPath = '';
        swashP.style.strokeDashoffset = '0';
        leafy.style.opacity = vein.style.opacity = '';
        q.remove();
        dropVeil();
        removeEventListener('scroll', dropVeil);
        setTimeout(() => myVeil.remove(), 600);
        signing = false;
      }
    }

    word.addEventListener('click', () => { if (!reduce) sign(); });
    if (root.classList.contains('js-sign')) {
      if (scrollY > 40) root.classList.remove('js-sign');
      else {
        try { sessionStorage.setItem('signed', '1'); } catch (e) {}
        (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(sign, 300));
      }
    }
  }
})();
