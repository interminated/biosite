'use strict';

document.getElementById('year').textContent = String(new Date().getFullYear());

// Полупрозрачные волны становятся светлее там, где их складки сходятся.
function drawSilk(ctx, time) {
  const { width, height } = ctx.canvas;
  const phase = time * .24;
  const rows = 100;
  const columns = 90;

  ctx.clearRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#e1e6f4';
  ctx.lineWidth = height * .008;
  ctx.lineJoin = 'round';

  for (let i = 0; i < rows; i++) {
    const u = i / rows;
    const a = u * 4.7 + phase;
    const b = u * 3.2 + phase * .71;
    const c = u * 8.6 - phase * .6;
    ctx.globalAlpha = .038 + .058 * Math.sin(u * Math.PI);
    ctx.beginPath();
    for (let k = 0; k <= columns; k++) {
      const x = k / columns;
      const y = .51 - .115 * Math.cos(6.28 * x) - .055 * x
                + .135 * Math.sin(a + x * 7.4)
                + .097 * Math.cos(b - x * 12.6)
                + .049 * Math.cos(c + x * 15.3)
                + .043 * Math.sin(phase * .64 - 9 * x);
      ctx.lineTo(x * width, y * height);
    }
    ctx.stroke();
  }
}

// Центры полёта заданы в долях экрана. Длинные следы остаются по бокам.
const flights = [
  //   x,    y, период, фаза, длина следа, угол
  [.14, .19,  6.8, .26, 48, -.51],
  [.87, .33,  7.6, .05, 32, -.66],
  [.69, .91,  8.3, .56, 38, -.43],
  [.84, .12,  9.2, .79, 63, -.38],
  [.17, .72,  7.3, .45, 28, -.61],
  [.91, .78,  6.5, .27, 47, -.55],
  [.08, .51, 10.1, .81, 57, -.42]
];

function drawSparks(ctx, width, height, time) {
  const small = width < 760;
  const scale = small ? .68 : 1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (small ? 4 : flights.length); i++) {
    const [cx, cy, period, start, length, angle] = flights[i];
    const cycle = time / period + start;
    const t = (cycle % 1) / .64;
    if (t >= 1) continue;

    // Мягкое появление и затухание, каждый следующий пролёт немного смещён.
    const drift = Math.sin(Math.floor(cycle) * 2.4 + i * 1.7);
    const distance = (t - .5) * Math.min(width * .46, 620) * (1 + i % 3 * .12);
    const x = width * cx + distance * Math.cos(angle);
    const y = height * (cy + drift * .042) + distance * Math.sin(angle);
    const light = Math.sin(Math.PI * t) ** 1.4;
    const tail = length * scale;
    const r = (1.45 + length * .009) * scale;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = light * (small ? .7 : .88);

    // Тонкий сходящий на нет шлейф и мягкий ореол вокруг искры.
    const streak = ctx.createLinearGradient(-tail, 0, 0, 0);
    streak.addColorStop(0, 'rgba(204,220,255,0)');
    streak.addColorStop(.72, 'rgba(215,228,255,.32)');
    streak.addColorStop(1, 'rgba(248,251,255,.95)');
    ctx.fillStyle = streak;
    ctx.beginPath();
    ctx.moveTo(-tail, 0);
    ctx.lineTo(0, -r * .62);
    ctx.lineTo(0, r * .62);
    ctx.fill();

    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 7 * r);
    glow.addColorStop(0, '#f4f8ffcc');
    glow.addColorStop(.22, '#d7e5ff45');
    glow.addColorStop(1, '#bacfff00');
    ctx.fillStyle = glow;
    ctx.fillRect(-7 * r, -7 * r, 14 * r, 14 * r);

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.5, r * .84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function renderSky(silk, dust) {
  const waves = silk.getContext('2d');
  const stars = dust.getContext('2d');
  if (!waves || !stars) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, particles;
  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;

  function resize() {
    width = dust.clientWidth;
    height = dust.clientHeight;
    // Размытые волны считаются в меньшем разрешении даже на Retina.
    silk.width = Math.min(720, Math.round(silk.clientWidth * .6));
    silk.height = Math.min(460, Math.round(silk.clientHeight * .6));
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    dust.width = Math.round(width * scale);
    dust.height = Math.round(height * scale);
    stars.setTransform(scale, 0, 0, scale, 0, 0);

    const count = Math.min(230, Math.round(width * height / 5600));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: .34 + Math.random() ** 3 * .93,
      phase: Math.random() * 2 * Math.PI,
      speed: .32 + Math.random() * .52
    }));
    draw();
  }

  function draw() {
    drawSilk(waves, elapsed);
    stars.clearRect(0, 0, width, height);
    stars.fillStyle = '#f6f7ff';
    for (const star of particles) {
      const t = elapsed * star.speed + star.phase;
      const x = star.x + Math.sin(t * .35) * 7;
      const y = star.y + Math.cos(t * .27) * 10;
      const opacity = (.36 + Math.sin(t) * .22) * star.r;
      stars.globalAlpha = opacity;
      stars.beginPath();
      stars.arc(x, y, star.r, 0, Math.PI * 2);
      stars.fill();
      if (star.r > 1.15) {
        stars.globalAlpha = opacity * .3;
        stars.fillRect(x - .42, y - 3.8, .84, 7.6);
        stars.fillRect(x - 3.8, y - .42, 7.6, .84);
      }
    }
    if (!reducedMotion.matches) drawSparks(stars, width, height, elapsed);
  }

  function animate(now) {
    // Фон обновляется до 30 кадров в секунду, кнопки двигаются независимо.
    if (now - lastTime >= 1000 / 30 - 1) {
      elapsed += Math.min(now - lastTime, 100) / 1000;
      lastTime = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      draw();
    } else if (!document.hidden) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  resize();
  updateMotion();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', updateMotion);
  reducedMotion.addEventListener('change', updateMotion);
}

renderSky(document.getElementById('silk'), document.getElementById('dust'));

// Подсветка стекла следует за мышью. Контур не перекрывает ссылку.
function setupGlass() {
  for (const link of document.querySelectorAll('.glass')) {
    const rim = document.createElement('span');
    rim.className = 'light-rim';
    rim.setAttribute('aria-hidden', 'true');
    link.append(rim);

    function locateLight(event) {
      const box = link.getBoundingClientRect();
      link.style.setProperty('--light-x', (event.clientX - box.left) + 'px');
      link.style.setProperty('--light-y', (event.clientY - box.top) + 'px');
    }

    link.addEventListener('pointerenter', locateLight);
    link.addEventListener('pointermove', locateLight, { passive: true });
    link.addEventListener('pointerdown', locateLight, { passive: true });
  }
}

// Серебристый шлейф поверх фона. Слой создаётся только при движении мыши.
function setupTrail() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-trail';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const points = Array.from({ length: 19 }, () => ({ x: 0, y: 0 }));
  const flecks = [];
  let frame = 0;
  let previous = 0;
  let moved = 0;
  let distance = 0;
  let x = 0, y = 0;

  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * scale);
    canvas.height = Math.round(window.innerHeight * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    distance = 0;
    flecks.length = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function move(event) {
    if (event.pointerType !== 'mouse' || reduced.matches || document.hidden) return;
    if (!canvas.isConnected) {
      document.body.append(canvas);
      resize();
    }
    x = event.clientX;
    y = event.clientY;
    moved = performance.now();
    if (!frame) {
      for (const point of points) {
        point.x = x;
        point.y = y;
      }
      frame = requestAnimationFrame(paint);
    }
  }

  function scatter(now, dx, dy) {
    const length = Math.hypot(dx, dy);
    if (!length) return;
    distance += Math.min(length, 85);
    while (distance >= 12) {
      distance -= 12;
      const t = Math.min(distance / length, 1);
      flecks.push({
        x: x - dx * t, y: y - dy * t, born: now,
        vx: (Math.random() - .5) * 32,
        vy: (Math.random() - .55) * 38,
        size: .6 + Math.random() * 1.05,
        life: 320 + Math.random() * 310
      });
    }
    if (flecks.length > 42) flecks.splice(0, flecks.length - 42);
  }

  function paint(now) {
    const dt = previous ? Math.min(50, now - previous) : 16;
    previous = now;
    const age = Math.max(0, now - moved);
    if (age > 680) {
      clear();
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';
    const fade = Math.max(0, 1 - age / 300);
    const head = points[0];
    scatter(now, x - head.x, y - head.y);
    head.x = x;
    head.y = y;

    // Соседние точки плавно догоняют друг друга, сглаживая повороты.
    const blend = dt / (dt + 12);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e6eeff';
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const dx = a.x - b.x, dy = a.y - b.y;
      const follow = Math.max(blend, 1 - 15 / (Math.hypot(dx, dy) || 1));
      b.x += dx * follow;
      b.y += dy * follow;
      const strength = (1 - i / points.length) * fade;
      if (strength < .015 || Math.hypot(a.x - b.x, a.y - b.y) < .25) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineWidth = 7 * strength;
      ctx.globalAlpha = .085 * strength;
      ctx.stroke();
      ctx.lineWidth = 1.65 * strength;
      ctx.globalAlpha = .89 * strength;
      ctx.stroke();
    }

    ctx.fillStyle = '#edf3ff';
    for (let i = flecks.length - 1; i >= 0; i--) {
      const p = flecks[i];
      const t = (now - p.born) / p.life;
      if (t >= 1) {
        flecks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.pow(1 - t, 1.6) * .92;
      ctx.beginPath();
      ctx.arc(p.x + p.vx * t, p.y + p.vy * t, p.size * (1 - .5 * t), 0, Math.PI * 2);
      ctx.fill();
    }
    if (fade > 0) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 19);
      glow.addColorStop(0, '#f4f9ffdf');
      glow.addColorStop(.15, '#deeaff56');
      glow.addColorStop(1, '#c6d6ff00');
      ctx.globalAlpha = fade;
      ctx.fillStyle = glow;
      ctx.fillRect(x - 19, y - 19, 38, 38);
    }
    frame = requestAnimationFrame(paint);
  }

  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('resize', () => {
    clear();
    if (canvas.isConnected) resize();
  });
  document.documentElement.addEventListener('pointerleave', clear);
  document.addEventListener('visibilitychange', clear);
  window.addEventListener('blur', clear);
  reduced.addEventListener('change', clear);
}

setupGlass();
setupTrail();
