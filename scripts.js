'use strict';

let lightMode = false;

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
    // При нехватке кадров в первую очередь экономим на размытой подложке.
    const interval = lightMode ? 150 : 1000/30;
    if (now - lastTime >= interval - 1) {
      elapsed += Math.min(now - lastTime, 240) / 1000;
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

// Скульптура из полированного металла. Сетка и освещение работают в Canvas 2D,
// в том числе в браузерах, где нет аппаратного ускорения или WebGL.
function makeKnot(rings) {
  const tau = Math.PI * 2;
  const sides = 112;
  const count = rings * sides;
  const points = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const shade = new Float32Array(count);
  const centers = [];

  // Замкнутый трилистник. Поперечное сечение ленты закручено вдоль касательной.
  for (let i = 0; i < rings; i++) {
    const t = tau * i / rings;
    const x = 1.12 * Math.sin(t) + 2 * Math.sin(2*t);
    const y = 1.12 * Math.cos(t) - 2 * Math.cos(2*t);
    const z = 1.08 * Math.sin(3*t);
    centers.push([x, y, z]);
    const tx = 1.12 * Math.cos(t) + 4 * Math.cos(2*t);
    const ty = -1.12 * Math.sin(t) + 4 * Math.sin(2*t);
    const tz = 3.24 * Math.cos(3*t);
    const len = Math.hypot(tx, ty, tz);
    const flat = Math.hypot(tx, ty);
    const nx = ty / flat, ny = -tx / flat;
    const bx = -ny * tz / len, by = nx * tz / len, bz = -flat / len;
    const twist = t * 3 + .7 * Math.sin(t * 3) + .5;
    const co = Math.cos(twist), si = Math.sin(twist);
    for (let j = 0; j < sides; j++) {
      const a = tau * j / sides;
      const r = (1 + .058 * Math.cos(4*a + .4)) * (1 - .085*Math.cos(3*t));
      const u = .72 * Math.cos(a) * r;
      const v = .48 * Math.sin(a) * r;
      const h = u * co - v * si, k = u * si + v * co;
      const p = 3 * (i * sides + j);
      points[p] = x + nx * h + bx * k;
      points[p+1] = y + ny * h + by * k;
      points[p+2] = z + bz * k;
    }
  }

  // Касательные в двух направлениях задают нормаль. На пересечениях
  // металл немного темнее из-за соседних витков.
  for (let i = 0; i < count; i++) {
    const p = i*3, j = i%sides;
    const a = 3*((i+sides)%count), b = 3*((i+count-sides)%count);
    const c = 3*(j === sides-1 ? i+1-sides : i+1), d = 3*(j === 0 ? i+sides-1 : i-1);
    const ux = points[a]-points[b], uy = points[a+1]-points[b+1], uz = points[a+2]-points[b+2];
    const vx = points[c]-points[d], vy = points[c+1]-points[d+1], vz = points[c+2]-points[d+2];
    const x = vy*uz-vz*uy, y = vz*ux-vx*uz, z = vx*uy-vy*ux;
    const size = Math.hypot(x,y,z);
    normals[p] = x/size;
    normals[p+1] = y/size;
    normals[p+2] = z/size;
    let shadow = 0;
    for (let n = 0; n < rings; n += rings/48) {
      const dx = centers[n][0]-points[p], dy = centers[n][1]-points[p+1], dz = centers[n][2]-points[p+2];
      const facing = (x*dx+y*dy+z*dz)/size;
      if (facing > 0) shadow += facing / (1 + (dx*dx+dy*dy+dz*dz)**2);
    }
    const groove = j%28;
    const ribs = groove === 0 ? .27 : groove === 1 ? 1.12 : (groove>1 && groove<12 && j%2 === 0) ? .65 : 1;
    shade[i] = ribs/(1+.24*shadow);
  }
  return {points, normals, shade, centers, count, sides};
}

// Студийные отражения для всех ориентаций поверхности. Таблица строится один раз.
function silverLight() {
  const table = new Float32Array(512*512);
  const soft = (d, w) => Math.exp(-((d/w)**2));
  for (let v=0; v<512; v++) {
    for (let u=0; u<512; u++) {
      const x = (u-255.5)/255.5, y = (v-255.5)/255.5;
      const z = Math.sqrt(Math.max(0, 1-x*x-y*y));
      const rx = 2*x*z, ry = 2*y*z, rz = 2*z*z-1;
      const panel = ry+.32*rx+.15*rz;
      const stripe = rx-.22*ry+.25*rz;
      const key = .86 * soft(panel+.62, .32) + .30 * soft(panel+.4, .045);
      const side = .82 * soft(stripe+.84, .075) + .62 * soft(stripe-.64, .045);
      const fill = .38 * soft(panel-.75,.28) + .75 * soft(panel-.88,.075);
      const edge = .9 * Math.pow(1-z, 5);
      const rim = .74*soft(z-.23,.074);
      table[v*512+u] = .044 + key + side + fill + edge + rim + .08*soft(rx+.5,.4);
    }
  }
  return table;
}

function knotRenderer(canvas, lights) {
  const ctx = canvas.getContext('2d');
  const fx = lights.getContext('2d');
  if (!ctx || !fx) return null;
  let {points, normals, shade, centers, count, sides} = makeKnot(288);
  const light = silverLight();
  const screenX = new Float32Array(count), screenY = new Float32Array(count);
  const depth = new Float32Array(count), value = new Float32Array(count);
  let size, pixels, zbuffer, buffer;
  const tones = new Uint8ClampedArray(256*4);
  for (let i=0; i<256; i++) {
    const blue = Math.sin(Math.PI * i / 255);
    tones.set([i-blue*9, i-blue*3, i+blue*10+2, 255], i*4);
  }
  const palette = new Uint32Array(tones.buffer);

  function resize() {
    const width = canvas.clientWidth;
    const px = Math.round(lightMode ? Math.min(640, width*1.5) : Math.min(864, width*(width<300 ? 2 : 1.8)));
    if (px===size || !px) return false;
    size = px;
    canvas.width = canvas.height = lights.width = lights.height = size;
    buffer = ctx.createImageData(size, size);
    pixels = new Uint32Array(buffer.data.buffer);
    zbuffer = new Float32Array(size*size);
    return true;
  }

  // Линейная интерполяция глубины и света внутри треугольника.
  function triangle(a,b,c) {
    if (screenY[a]>screenY[b]) { const k=a; a=b; b=k; }
    if (screenY[b]>screenY[c]) { const k=b; b=c; c=k; }
    if (screenY[a]>screenY[b]) { const k=a; a=b; b=k; }
    const x0=screenX[a], y0=screenY[a], z0=depth[a];
    // Освещённый контур в местах, где поверхность отворачивается от камеры.
    const v0=value[a]<0 ? 220 : value[a];
    const v1=value[b]<0 ? 220 : value[b];
    const v2=value[c]<0 ? 220 : value[c];
    const x1=screenX[b], y1=screenY[b], y2=screenY[c];
    const height=y2-y0;
    const start=Math.ceil(y0), end=Math.ceil(y2);
    if (start===end) return;
    const slope=(screenX[c]-x0)/height;
    const dz=(depth[c]-z0)/height, dv=(v2-v0)/height;
    const span=x1-x0-slope*(y1-y0);
    if (Math.abs(span)<.00001) return;
    const dzdx=(depth[b]-z0-dz*(y1-y0))/span;
    const dvdx=(v1-v0-dv*(y1-y0))/span;
    const top=(x1-x0)/(y1-y0 || 1), bottom=(screenX[c]-x1)/(y2-y1 || 1);
    for (let y=start; y<end; y++) {
      const left=x0+(y-y0)*slope;
      const right=y<y1 ? x0+(y-y0)*top : x1+(y-y1)*bottom;
      const from=Math.ceil(Math.min(left,right)), to=Math.ceil(Math.max(left,right));
      let z=z0+dz*(y-y0)+dzdx*(from-left);
      let v=v0+dv*(y-y0)+dvdx*(from-left);
      let p=y*size+from;
      for (let x=from; x<to; x++,p++,z+=dzdx,v+=dvdx) {
        if (z>zbuffer[p]) {
          pixels[p]=palette[Math.max(0,Math.min(255,v|0))];
          zbuffer[p]=z;
        }
      }
    }
  }

  function draw(time, turn, tilt) {
    if (!size) return;
    const spin = -.33 + .15*time;
    const yaw = turn + .26*Math.sin(time*.49+.6);
    const pitch = tilt + .34*Math.sin(time*.39-.5);
    const cx=Math.cos(pitch), sx=Math.sin(pitch), cy=Math.cos(yaw), sy=Math.sin(yaw);
    const cz=Math.cos(spin), sz=Math.sin(spin);
    const xx=cy*cz, xy=-cy*sz, xz=sy;
    const yx=cx*sz+sx*sy*cz, yy=cx*cz-sx*sy*sz, yz=-sx*cy;
    const zx=sx*sz-cx*sy*cz, zy=sx*cz+cx*sy*sz, zz=cx*cy;
    const scale=size/8.1;
    const shift=.085*Math.sin(time*1.14);
    pixels.fill(0);
    zbuffer.fill(-10);
    const offset=time*.093+.04;
    let wave=0;
    for (let i=0; i<count; i++) {
      const p=i*3, x=points[p], y=points[p+1], z=points[p+2];
      const u=normals[p], v=normals[p+1], w=normals[p+2];
      screenX[i]=size*.5+scale*(xx*x+xy*y+xz*z);
      screenY[i]=size*.5+scale*(yx*x+yy*y+yz*z+shift);
      depth[i]=zx*x+zy*y+zz*z;
      const nx=xx*u+xy*v+xz*w, ny=yx*u+yy*v+yz*w;
      const nz=zx*u+zy*v+zz*w;
      if (i%sides===0) wave=(.5+.5*Math.cos((i/count-offset)*6*Math.PI))**6;
      if (nz<-.001) { value[i]=-1; continue; }
      const col=(255.5+255.5*nx)|0, row=(255.5+255.5*ny)|0;
      const brightness=light[512*row+col]*shade[i]*(.9+depth[i]*.09);
      value[i]=255*(brightness+wave*(i%28===2 ? .85 : .125)*shade[i]);
    }
    for (let i=0; i<count; i++) {
      const b=i%sides===sides-1 ? i+1-sides : i+1;
      const c=(i+sides)%count, d=(b+sides)%count;
      if (value[i]<0 && value[b]<0 && value[c]<0 && value[d]<0) continue;
      triangle(i,b,c);
      triangle(b,c,d);
    }
    ctx.putImageData(buffer,0,0);
    fx.clearRect(0,0,size,size);
    fx.globalCompositeOperation='lighter';
    // Три световых импульса проходят вдоль кромки, скрываясь за ближними витками.
    for (let n=0; n<3; n++) {
      const k=(offset + n/3)%1*centers.length;
      const i=Math.floor(k), t=k-i;
      const a=i*sides+30, b=((i+1)%centers.length)*sides+30;
      const x=screenX[a]+(screenX[b]-screenX[a])*t;
      const y=screenY[a]+(screenY[b]-screenY[a])*t;
      const z=depth[a]+(depth[b]-depth[a])*t;
      const occ=zbuffer[Math.round(y)*size+Math.round(x)]-z;
      if (occ>.14 || value[a]<0) continue;
      const r=size*.078;
      const flare=fx.createRadialGradient(x,y,0,x,y,r);
      flare.addColorStop(0,'#ffffff');
      flare.addColorStop(.055,'#f7faffdf');
      flare.addColorStop(.18,'#d8e6ff5e');
      flare.addColorStop(.5,'#c7d7ff21');
      flare.addColorStop(1,'#c7d7ff00');
      fx.globalAlpha=Math.max(0,Math.min(1,1-occ*7))*(.8+.2*Math.sin(time*2.7+n));
      fx.fillStyle=flare;
      fx.fillRect(x-r,y-r,2*r,2*r);
      fx.fillStyle='#f9fbff9c';
      fx.beginPath();
      fx.ellipse(x,y,r*.54,r*.016,-.3,0,2*Math.PI);
      fx.ellipse(x,y,r*.014,r*.47,-.3,0,2*Math.PI);
      fx.fill();
    }
  }
  function simplify() {
    ({points, normals, shade, centers, count, sides} = makeKnot(144));
    resize();
  }
  return {resize, draw, simplify};
}

function setupSculpture() {
  const button = document.querySelector('.sculpture');
  const renderer = knotRenderer(document.getElementById('knot'), document.getElementById('lights'));
  if (!renderer) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches, visible = true, frame = 0, prev = 0;
  let time=0, turn=0, tilt=0, drag=null, dragged=false;
  button.disabled=false;

  let pendingPaint=0;
  function paint() {
    pendingPaint=0;
    renderer.draw(time,turn,tilt);
  }
  function requestPaint() {
    if (!pendingPaint) pendingPaint=requestAnimationFrame(paint);
  }
  function resize() { if (renderer.resize()) paint(); }
  // Оцениваем кадры в активной вкладке, пропуская первый запуск и паузы.
  let previousTick=0, measured=0, slow=0;
  function tick(now) {
    if (!lightMode && previousTick) {
      const ms=now-previousTick;
      if (ms>50) slow++;
      if (++measured>=18) {
        if (slow>=12) {
          lightMode=true;
          document.documentElement.classList.add('light-motion');
          renderer.simplify();
        }
        measured=slow=0;
      }
    }
    previousTick=now;
    if (now-prev>=1000/30-1) {
      const dt=Math.min(.07,(now-prev)/1000);
      prev=now;
      time+=dt;
      turn*=Math.exp(-dt*1.4);
      tilt*=Math.exp(-dt*1.4);
      paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    button.setAttribute('aria-label', paused ? 'Запустить вращение' : 'Приостановить вращение');
    if (!paused && visible && !document.hidden && !drag) {
      previousTick=0;
      prev=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }

  button.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    button.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,turn,tilt};
    dragged=false;
    sync();
  });
  button.addEventListener('pointermove', e => {
    if (!drag || drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!dragged && Math.hypot(dx,dy)<5) return;
    dragged=true;
    const speed=4/button.clientWidth;
    turn=drag.turn+dx*speed;
    tilt=drag.tilt-dy*speed;
    requestPaint();
  });
  function release(e) {
    if (drag && drag.id===e.pointerId) { drag=null; sync(); }
  }
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('click', e => {
    if (dragged && e.detail) return;
    paused=!paused;
    sync();
  });
  button.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    turn+=.25*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
    tilt+=.25*((e.key==='ArrowUp')-(e.key==='ArrowDown'));
    paint();
  });
  reduced.addEventListener('change', () => { paused=reduced.matches; sync(); });
  document.addEventListener('visibilitychange',sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; sync(); }).observe(button);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(button);
  else window.addEventListener('resize',resize);
  resize();
  sync();
}

setupSculpture();
