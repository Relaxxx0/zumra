type Target = { x: number; y: number };

type Particle = {
  tx: number;
  ty: number;
  x: number;
  y: number;
  size: number;
  rot: number;
  vr: number;
  color: string;
  wob: number;
  ws: number;
  ease: number;
};

type Star = { x: number; y: number; r: number; ph: number; sp: number };

type Floater = {
  x: number;
  y: number;
  size: number;
  vy: number;
  phase: number;
  rot: number;
  vr: number;
  hue: number;
  alpha: number;
};

type Burst = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  life: number;
  decay: number;
  color: string;
  drag: number;
  grav: number;
};

type BurstOpts = { speed?: number; maxSize?: number };

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function initSite(): () => void {
  const canvas = byId<HTMLCanvasElement>('scene');
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const card = byId<HTMLElement>('card');
  const titleEl = byId<HTMLElement>('title');
  const p1 = byId<HTMLParagraphElement>('p1');
  const p2 = byId<HTMLParagraphElement>('p2');
  const p3 = byId<HTMLParagraphElement>('p3');
  const plea = byId<HTMLParagraphElement>('plea');
  const actions = byId<HTMLElement>('actions');
  const sign = byId<HTMLElement>('sign');
  const hint = byId<HTMLElement>('hint');
  const soundBtn = byId<HTMLButtonElement>('sound');
  const forgiveBtn = byId<HTMLButtonElement>('forgive');
  const stubbornBtn = byId<HTMLButtonElement>('stubborn');
  const stage = byId<HTMLElement>('stage');
  const heartZone = byId<HTMLElement>('heartZone');
  const tag = byId<HTMLElement>('tag');
  const gate = byId<HTMLElement>('gate');
  const gateBtn = byId<HTMLButtonElement>('gateBtn');
  const songEl = byId<HTMLAudioElement>('song');
  const miniVideo = byId<HTMLVideoElement>('miniVideo');
  const stubbornWrap = byId<HTMLElement>('stubbornWrap');
  const openTlBtn = byId<HTMLButtonElement>('openTl');

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HER_NAME = 'Zumra';
  const MY_NAME = 'Alperen';

  // ---------- temizlik (React StrictMode / sayfa kapanışı) ----------
  const ac = new AbortController();
  const { signal } = ac;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const intervals = new Set<ReturnType<typeof setInterval>>();
  let alive = true;
  let ro: ResizeObserver | null = null;

  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  const playSafe = (el: HTMLMediaElement) => {
    const pr: Promise<void> | undefined = el.play();
    if (pr && typeof pr.catch === 'function') pr.catch(() => {});
  };

  // ---------- boyutlar ----------
  let W = 0,
    H = 0,
    DPR = 1,
    cx = 0,
    cy = 0,
    heartSize = 0;
  let stars: Star[] = [];
  let last = performance.now();

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    stars = [];
    const nStars = W < 640 ? 60 : 100;
    for (let i = 0; i < nStars; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.7 + Math.random() * 1.6,
        ph: Math.random() * Math.PI * 2,
        sp: 0.4 + Math.random() * 1.1,
      });
    }
    initFloaters();
    layout();
  }

  // kalbi, kendisi için ayrılan alanın tam ortasına yerleştir
  function layout() {
    const zr = heartZone.getBoundingClientRect();
    if (zr.width < 10 || zr.height < 10) return;
    cx = zr.left + zr.width / 2;
    cy = zr.top + zr.height / 2;
    heartSize = Math.min(zr.width * 0.96, zr.height * 0.96);
    const hintTop = hint.getBoundingClientRect().top;
    const signBottom = sign.getBoundingClientRect().bottom;
    hint.classList.toggle('tucked', signBottom > hintTop - 6);
  }

  // ---------- kalp çizimi ----------
  function heartPath(c: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number, color: string) {
    const s = size / 24;
    c.save();
    c.translate(x, y);
    c.rotate(rot || 0);
    c.scale(s, s);
    c.beginPath();
    c.moveTo(0, -6);
    c.bezierCurveTo(0, -8, -3, -12, -7, -12);
    c.bezierCurveTo(-12, -12, -12, -6, -12, -6);
    c.bezierCurveTo(-12, -2, -8, 3, 0, 9);
    c.bezierCurveTo(8, 3, 12, -2, 12, -6);
    c.bezierCurveTo(12, -6, 12, -12, 7, -12);
    c.bezierCurveTo(3, -12, 0, -8, 0, -6);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.restore();
  }

  function drawHeart(x: number, y: number, size: number, rot: number, color: string) {
    heartPath(ctx, x, y, size, rot, color);
  }

  // ---------- büyük kalbin hedef noktaları ----------
  const palette = ['#ff5d8f', '#ff8fb8', '#ff3d77', '#ffb3c9', '#ffd27d', '#ff77aa', '#e84a7f'];
  const HEART_N = 150;
  const targets: Target[] = [];

  function heartCurve(t: number) {
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return { x, y: -y };
  }

  function buildTargets() {
    targets.length = 0;
    for (let i = 0; i < HEART_N; i++) {
      const t = (i / HEART_N) * Math.PI * 2 + (Math.random() - 0.5) * 0.02;
      const k = 0.965 + Math.random() * 0.07;
      const p = heartCurve(t);
      targets.push({ x: p.x * k, y: p.y * k });
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const p of targets) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
    const scale = Math.min(2 / (maxX - minX), 2 / (maxY - minY));
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    for (const p of targets) {
      p.x = (p.x - midX) * scale;
      p.y = (p.y - midY) * scale;
    }
  }

  // ---------- partiküller ----------
  const particles: Particle[] = [];

  function initParticles() {
    particles.length = 0;
    for (let i = 0; i < HEART_N; i++) {
      particles.push({
        tx: targets[i].x,
        ty: targets[i].y,
        x: cx + (Math.random() - 0.5) * W * 1.5,
        y: cy + (Math.random() - 0.5) * H * 1.5,
        size: 4 + Math.random() * 6 + (Math.random() < 0.1 ? 5 : 0),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 1.1,
        color: palette[(Math.random() * palette.length) | 0],
        wob: Math.random() * Math.PI * 2,
        ws: 0.6 + Math.random() * 1.2,
        ease: 0.035 + Math.random() * 0.03,
      });
    }
  }

  // ---------- arka planda süzülen kalpler ----------
  let floaters: Floater[] = [];

  function newFloater(anywhere: boolean): Floater {
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 50,
      size: 10 + Math.random() * 30,
      vy: -(8 + Math.random() * 20),
      phase: Math.random() * Math.PI * 2,
      rot: (Math.random() - 0.5) * 0.6,
      vr: (Math.random() - 0.5) * 0.4,
      hue: 325 + Math.random() * 35,
      alpha: 0.07 + Math.random() * 0.16,
    };
  }

  function initFloaters() {
    floaters = [];
    const n = W < 640 ? 12 : 18;
    for (let i = 0; i < n; i++) floaters.push(newFloater(true));
  }

  // ---------- uçuşan geçici kalpler ----------
  const bursts: Burst[] = [];

  function spawnBurst(x: number, y: number, n: number, opts?: BurstOpts) {
    opts = opts || {};
    const maxSize = opts.maxSize || 24;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed || 130) * (0.35 + Math.random());
      bursts.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 45,
        size: 8 + Math.random() * maxSize,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 4,
        life: 1,
        decay: 0.45 + Math.random() * 0.45,
        color: palette[(Math.random() * palette.length) | 0],
        drag: 2.2,
        grav: -35,
      });
    }
    if (bursts.length > 420) bursts.splice(0, bursts.length - 420);
  }

  function spawnRain() {
    bursts.push({
      x: Math.random() * W,
      y: -30,
      vx: (Math.random() - 0.5) * 36,
      vy: 50 + Math.random() * 110,
      size: 8 + Math.random() * 16,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 3,
      life: 1,
      decay: 0.16 + Math.random() * 0.14,
      color: palette[(Math.random() * palette.length) | 0],
      drag: 0.6,
      grav: 18,
    });
    if (bursts.length > 420) bursts.splice(0, bursts.length - 420);
  }

  // ---------- ışıltılı imleç izi ----------
  let lastTrail = 0;
  let mouseX = 0,
    mouseY = 0,
    hasMouse = false;

  function pointerHeart(x: number, y: number) {
    const now = performance.now();
    if (now - lastTrail < 85) return;
    lastTrail = now;
    bursts.push({
      x: x + (Math.random() - 0.5) * 16,
      y: y + (Math.random() - 0.5) * 16,
      vx: (Math.random() - 0.5) * 26,
      vy: -12 - Math.random() * 22,
      size: 4 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 3,
      life: 1,
      decay: 1.15,
      color: palette[(Math.random() * palette.length) | 0],
      drag: 2.6,
      grav: -14,
    });
  }

  // ---------- ses ----------
  type AudioCtor = typeof AudioContext;
  let actx: AudioContext | null = null;
  let soundOn = true;

  function audioCtx() {
    if (!actx) {
      const AC: AudioCtor | undefined =
        window.AudioContext || (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }

  function pluck(freq: number, delay?: number, dur?: number, vol?: number, type?: OscillatorType) {
    if (!soundOn) return;
    try {
      const audio = audioCtx();
      if (!audio) return;
      const t = audio.currentTime + (delay || 0);
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.9));
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + (dur || 0.9) + 0.05);
    } catch {
      /* sessiz geç */
    }
  }

  function chime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => pluck(f, i * 0.11, 1.15, 0.1));
  }

  soundBtn.addEventListener(
    'click',
    () => {
      soundOn = !soundOn;
      soundBtn.textContent = soundOn ? '🔊' : '🔇';
      songEl.muted = !soundOn;
      if (soundOn) {
        playSafe(songEl);
        pluck(784, 0, 0.6, 0.07);
      }
    },
    { signal }
  );

  // ---------- açılış ekranı + müzik ----------
  let opened = false;
  let lastSongT = 0;

  function startVideo() {
    miniVideo.currentTime = 0;
    playSafe(miniVideo);
  }

  // şarkı her başa döndüğünde videoyu da baştan başlat (senkron)
  songEl.addEventListener(
    'timeupdate',
    () => {
      if (songEl.currentTime + 1 < lastSongT) startVideo();
      lastSongT = songEl.currentTime;
    },
    { signal }
  );

  function openSite() {
    if (opened) return;
    opened = true;
    gate.classList.add('hide');
    later(() => {
      gate.style.display = 'none';
    }, 900);
    hint.classList.remove('gone');
    songEl.muted = !soundOn;
    playSafe(songEl);
    lastSongT = 0;
    startVideo();
    intro();
  }

  gateBtn.addEventListener(
    'click',
    (e) => {
      e.stopPropagation();
      openSite();
    },
    { signal }
  );
  gate.addEventListener('click', openSite, { signal });

  // ---------- çizim döngüsü ----------
  let loved = false;

  function frame(now: number) {
    if (!alive) return;
    const t = now / 1000;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;

    ctx.clearRect(0, 0, W, H);

    // yıldızlar
    ctx.globalCompositeOperation = 'lighter';
    for (const s of stars) {
      const a = 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffd9ec';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // süzülen arka plan kalpleri
    for (let i = 0; i < floaters.length; i++) {
      const f = floaters[i];
      f.y += f.vy * dt;
      f.rot += f.vr * dt;
      const sway = Math.sin(t * 0.5 + f.phase) * 16;
      if (f.y < -60) {
        floaters[i] = newFloater(false);
        continue;
      }
      ctx.globalAlpha = f.alpha * (0.7 + 0.3 * Math.sin(t * 0.9 + f.phase));
      drawHeart(f.x + sway, f.y, f.size, f.rot, 'hsl(' + f.hue + ', 88%, 68%)');
    }
    ctx.globalAlpha = 1;

    // ortadaki ışık
    const pulse = loved
      ? 1 + 0.075 * (Math.sin(t * 3.1) + 0.45 * Math.sin(t * 6.2 + 0.8))
      : 1 + 0.05 * (Math.sin(t * 2.2) + 0.45 * Math.sin(t * 4.4));
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, heartSize * 0.85);
    glow.addColorStop(0, loved ? 'rgba(255,120,170,0.26)' : 'rgba(255,80,140,0.18)');
    glow.addColorStop(0.55, 'rgba(255,60,120,0.07)');
    glow.addColorStop(1, 'rgba(255,60,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // ana kalp
    const tilt = hasMouse ? (mouseX / W - 0.5) * 0.06 : 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.translate(-cx, -cy);
    for (const p of particles) {
      const gx = cx + p.tx * heartSize * 0.5 * pulse;
      const gy = cy + p.ty * heartSize * 0.5 * pulse;
      p.x += (gx - p.x) * p.ease;
      p.y += (gy - p.y) * p.ease;
      const wob = Math.sin(t * p.ws + p.wob) * 1.6;
      const a = 0.55 + 0.22 * Math.sin(t * 2.6 + p.wob);
      ctx.globalAlpha = Math.max(0.3, Math.min(0.85, a));
      drawHeart(p.x + wob, p.y - wob, p.size * (0.92 + 0.08 * Math.sin(t * 3 + p.wob)), p.rot + t * 0.3, p.color);
      p.rot += p.vr * dt;
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // uçuşan kalpler
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life -= b.decay * dt;
      if (b.life <= 0 || b.y > H + 90 || b.y < -120 || b.x < -90 || b.x > W + 90) {
        bursts.splice(i, 1);
        continue;
      }
      b.vy += b.grav * dt;
      const d = Math.max(0, 1 - b.drag * dt);
      b.vx *= d;
      b.vy *= Math.max(0, 1 - b.drag * dt * 0.45);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      ctx.globalAlpha = Math.max(0, Math.min(1, b.life)) * 0.85;
      drawHeart(b.x, b.y, b.size, b.rot, b.color);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    requestAnimationFrame(frame);
  }

  // ---------- yazı animasyonu ----------
  const MSG = {
    p1: 'Biliyorum, saçma bir sebeple küs kaldık. Ama her sessiz gün, seni bir kat daha özledim.',
    p2: 'Sen gülerken dünya güzel — sen kızgınken bile dünyanın en güzelisin.',
    p3: 'Bu kalpler senin için atıyor. Tıpkı benimki gibi… sensiz ritmini bulamıyor.',
  };

  let token = 0;
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  function typeLine(el: HTMLElement, text: string, speed: number) {
    return new Promise<void>((resolve) => {
      const tok = token;
      el.textContent = '';
      el.classList.add('typing');
      let i = 0;
      (function step() {
        if (tok !== token || !alive) {
          el.classList.remove('typing');
          resolve();
          return;
        }
        if (i <= text.length) {
          el.textContent = text.slice(0, i);
          i++;
          setTimeout(step, speed + Math.random() * 12);
        } else {
          el.classList.remove('typing');
          resolve();
        }
      })();
    });
  }

  async function intro() {
    const tok = ++token;
    if (reduceMotion) {
      p1.textContent = MSG.p1;
      p2.textContent = MSG.p2;
      p3.textContent = MSG.p3;
      return;
    }
    await wait(500);
    if (tok !== token || !alive) return;
    await typeLine(p1, MSG.p1, 15);
    if (tok !== token || !alive) return;
    await wait(160);
    await typeLine(p2, MSG.p2, 15);
    if (tok !== token || !alive) return;
    await wait(160);
    await typeLine(p3, MSG.p3, 15);
  }

  // ---------- etkileşimler ----------
  const pleas = [
    'Haklısın… ama bak, kalbim hâlâ senin için atıyor. 💔',
    'Tamam, ben salağım. Ama bu kalpler bitmedi, ben de bitmedim. 🥺',
    'Bir şans daha? Sadece bir tane. Söz, uslu duracağım. 🙏',
    'Peki… en sevdiğin çiçek hangisiydi? Çünkü özür dilemeye onunla geleceğim. 🌷',
    'Tamam tamam, pes! Butonu da küçülttün, beni de… Sen kazandın. 🏳️',
  ];
  let pleaIdx = 0;

  stubbornBtn.addEventListener(
    'click',
    () => {
      if (loved) return;
      stage.classList.add('pleading');
      pluck(329.63, 0, 0.7, 0.08, 'triangle');
      pluck(392, 0.13, 0.8, 0.07, 'triangle');
      plea.hidden = false;
      plea.textContent = pleas[Math.min(pleaIdx, pleas.length - 1)];
      plea.classList.remove('anim');
      void plea.offsetWidth;
      plea.classList.add('anim');
      const r = stubbornBtn.getBoundingClientRect();
      spawnBurst(r.left + r.width / 2, r.top + r.height / 2, 14, { speed: 110, maxSize: 15 });
      pleaIdx++;
      if (pleaIdx >= 2) forgiveBtn.classList.add('nudge');

      if (pleaIdx >= pleas.length) {
        stubbornWrap.classList.add('poof');
        later(() => {
          stubbornWrap.style.display = 'none';
        }, 360);
      } else {
        stubbornWrap.style.transform = 'scale(' + Math.pow(0.8, pleaIdx).toFixed(3) + ')';
      }
    },
    { signal }
  );

  forgiveBtn.addEventListener(
    'click',
    () => {
      if (loved) return;
      loved = true;
      token++;
      hint.classList.add('gone');
      chime();

      spawnBurst(cx, cy, 90, { speed: 280, maxSize: 30 });
      spawnBurst(cx, cy, 60, { speed: 160, maxSize: 22 });

      card.classList.add('loved');
      stage.classList.remove('pleading');
      tag.textContent = 'mutlu son';
      titleEl.innerHTML = 'Seni seviyorum.<br /><span>her gün biraz daha.</span>';
      p1.textContent = 'Bunu okurken gülümsediysen, görev tamamlandı. 😌';
      p2.textContent = 'Söz: bir daha saçma bir şey yüzünden bu kadar susmayacağım.';
      p3.textContent = 'Bu kalpler artık hiç durmayacak… tıpkı sana olan sevgim gibi.';
      [p1, p2, p3].forEach((el) => el.classList.remove('typing'));
      plea.hidden = true;
      actions.innerHTML = '<div class="final-note">bugün de sana aşık oldum 💗</div>';
      sign.textContent = '— sonsuza kadar senin, ' + MY_NAME + "'in 🤍";

      let n = 0;
      const rain = setInterval(() => {
        for (let i = 0; i < 5; i++) spawnRain();
        if (++n > 26) {
          clearInterval(rain);
          intervals.delete(rain);
        }
      }, 320);
      intervals.add(rain);

      let m = 0;
      const burstsTimer = setInterval(() => {
        spawnBurst(W * (0.2 + Math.random() * 0.6), H * (0.25 + Math.random() * 0.4), 26, { speed: 170, maxSize: 22 });
        if (++m > 5) {
          clearInterval(burstsTimer);
          intervals.delete(burstsTimer);
        }
      }, 900);
      intervals.add(burstsTimer);
    },
    { signal }
  );

  window.addEventListener(
    'pointermove',
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      hasMouse = true;
      pointerHeart(e.clientX, e.clientY);
    },
    { passive: true, signal }
  );

  window.addEventListener(
    'pointerdown',
    (e) => {
      const t = e.target as Element | null;
      if (t && t.closest && t.closest('button')) return;
      hint.classList.add('gone');
      spawnBurst(e.clientX, e.clientY, 16, { speed: 150, maxSize: 17 });
    },
    { passive: true, signal }
  );

  window.addEventListener('resize', resize, { signal });
  window.addEventListener('scroll', layout, { passive: true, signal });
  if (window.ResizeObserver) {
    ro = new ResizeObserver(layout);
    ro.observe(stage);
    ro.observe(heartZone);
  }

  // ---------- anılar & zaman çizelgesi ----------
  const tlOverlay = byId<HTMLElement>('tlOverlay');
  const tlCanvas = byId<HTMLCanvasElement>('tlCanvas');
  const tlCtx = tlCanvas.getContext('2d') as CanvasRenderingContext2D;
  const tlDay = byId<HTMLElement>('tlDay');
  const tlMonth = byId<HTMLElement>('tlMonth');
  const tlStatus = byId<HTMLElement>('tlStatus');
  const tlCount = byId<HTMLElement>('tlCount');
  const tlFill = byId<HTMLElement>('tlFill');
  const tlMarker = byId<HTMLElement>('tlMarker');
  const tlNode2 = byId<HTMLElement>('tlNode2');
  const tlCard1 = byId<HTMLElement>('tlCard1');
  const tlCard2 = byId<HTMLElement>('tlCard2');
  const tlCard3 = byId<HTMLElement>('tlCard3');
  const tlDesc2 = byId<HTMLElement>('tlDesc2');
  const tlWhen3 = byId<HTMLElement>('tlWhen3');
  const tlDesc3 = byId<HTMLElement>('tlDesc3');
  const tlReplay = byId<HTMLButtonElement>('tlReplay');

  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const DAY_MS = 86400000;
  const MEET_DATE = new Date(2026, 9, 28); // 28 Ekim
  const LOVE_DATE = new Date(2026, 10, 19); // 19 Kasım

  const dayDiff = (a: Date, b: Date) => Math.max(0, Math.round((b.getTime() - a.getTime()) / DAY_MS));
  const datePlus = (base: Date, k: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + k);
  const todayDate = () => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  };

  let tlOpen = false;
  let tlToken = 0;
  let tlW = 0,
    tlH = 0;
  let tlLast = performance.now();
  const tlHearts: Burst[] = [];

  function resizeTl() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    tlW = window.innerWidth;
    tlH = window.innerHeight;
    tlCanvas.width = Math.round(tlW * dpr);
    tlCanvas.height = Math.round(tlH * dpr);
    tlCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnTlBurst(x: number, y: number, n: number, speed?: number, maxSize?: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (speed || 200) * (0.3 + Math.random());
      tlHearts.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        size: 7 + Math.random() * (maxSize || 20),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 4,
        life: 1,
        decay: 0.5 + Math.random() * 0.5,
        color: palette[(Math.random() * palette.length) | 0],
        drag: 2,
        grav: -40,
      });
    }
    if (tlHearts.length > 320) tlHearts.splice(0, tlHearts.length - 320);
  }

  function tickerHeart() {
    const r = tlDay.getBoundingClientRect();
    spawnTlBurst(r.left + r.width / 2 + (Math.random() - 0.5) * 150, r.top + r.height * 0.55, 2, 100, 11);
  }

  function tlFrame(now: number) {
    if (!alive || !tlOpen) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - tlLast) / 1000));
    tlLast = now;
    tlCtx.clearRect(0, 0, tlW, tlH);
    tlCtx.globalCompositeOperation = 'lighter';
    for (let i = tlHearts.length - 1; i >= 0; i--) {
      const b = tlHearts[i];
      b.life -= b.decay * dt;
      if (b.life <= 0 || b.y > tlH + 90 || b.y < -120 || b.x < -90 || b.x > tlW + 90) {
        tlHearts.splice(i, 1);
        continue;
      }
      b.vy += b.grav * dt;
      const d = Math.max(0, 1 - b.drag * dt);
      b.vx *= d;
      b.vy *= Math.max(0, 1 - b.drag * dt * 0.45);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      tlCtx.globalAlpha = Math.max(0, Math.min(1, b.life)) * 0.85;
      heartPath(tlCtx, b.x, b.y, b.size, b.rot, b.color);
    }
    tlCtx.globalAlpha = 1;
    tlCtx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(tlFrame);
  }

  function tween(dur: number, ease: (p: number) => number, onFrame: (e: number, p: number) => void) {
    return new Promise<void>((res) => {
      const t0 = performance.now();
      function step(now: number) {
        if (!alive) {
          res();
          return;
        }
        const p = Math.min(1, (now - t0) / dur);
        onFrame(ease(p), p);
        if (p < 1) requestAnimationFrame(step);
        else res();
      }
      requestAnimationFrame(step);
    });
  }
  const easeInOut = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

  async function runTimeline() {
    const tok = ++tlToken;
    const now = todayDate();
    const total1 = Math.max(1, dayDiff(MEET_DATE, LOVE_DATE));
    const total2 = Math.max(0, dayDiff(LOVE_DATE, now));
    const span = total1 + total2;
    const x2 = total2 > 0 ? (total1 / span) * 100 : 100;
    tlNode2.style.left = x2.toFixed(2) + '%';

    tlDesc2.textContent = total1 + ' gün sonra resmiyet kazandı: artık sen benim sevgilimsin.';
    tlWhen3.textContent = 'Bugün · ' + now.getDate() + ' ' + MONTHS[now.getMonth()];
    tlDesc3.textContent = total2 + ' gündür sevgiliyiz ve sana her gün biraz daha aşığım.';

    [tlCard1, tlCard2, tlCard3].forEach((c) => c.classList.remove('show'));
    tlFill.style.width = '0%';
    tlMarker.style.left = '0%';
    tlStatus.classList.remove('milestone');
    tlStatus.textContent = "her şey 28 Ekim'de başladı 💬";
    tlCount.innerHTML = 'konuşmaya başlayalı <b>1 gün</b>';

    let lastK = 0;
    const setDate = (d: Date, pop: boolean) => {
      tlDay.textContent = String(d.getDate());
      tlMonth.textContent = MONTHS[d.getMonth()];
      if (pop) {
        if (typeof tlDay.animate === 'function') {
          tlDay.animate(
            [
              { transform: 'translateY(-10px) scale(1.07)', opacity: 0.35 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 150, easing: 'ease-out' }
          );
        }
        tickerHeart();
      }
    };

    setDate(MEET_DATE, false);
    tlCard1.classList.add('show');
    await wait(500);
    if (tok !== tlToken || !alive) return;

    // 28 Ekim → 19 Kasım: günler hızla akıyor
    await tween(2300, easeInOut, (e, p) => {
      if (tok !== tlToken) return;
      const k = Math.round(e * total1);
      if (k !== lastK) {
        lastK = k;
        setDate(datePlus(MEET_DATE, k), k > 0);
        tlCount.innerHTML = 'konuşmaya başlayalı <b>' + Math.min(total1, k + 1) + ' gün</b>';
      }
      tlFill.style.width = p * x2 + '%';
      tlMarker.style.left = p * x2 + '%';
    });
    if (tok !== tlToken || !alive) return;

    // 19 Kasım: sevgili olduk
    setDate(LOVE_DATE, false);
    tlStatus.textContent = 've 19 Kasım… sevgili olduk 💗';
    tlStatus.classList.add('milestone');
    tlCount.innerHTML = 'sevgili olduğumuz gün 🥹';
    const inner = (tlOverlay.querySelector('.tl-inner') as HTMLElement).getBoundingClientRect();
    spawnTlBurst(tlW / 2, Math.min(inner.top + inner.height * 0.3, tlH * 0.4), 60, 260, 26);
    tickerHeart();
    tlCard2.classList.add('show');
    await wait(1250);
    if (tok !== tlToken || !alive) return;
    tlStatus.classList.remove('milestone');

    // 19 Kasım → bugün
    tlStatus.textContent = 'sonra… bugüne doğru 💞';
    lastK = 0;
    if (total2 > 0) {
      await tween(1700, easeInOut, (e, p) => {
        if (tok !== tlToken) return;
        const j = Math.round(e * total2);
        if (j !== lastK) {
          lastK = j;
          setDate(datePlus(LOVE_DATE, j), j > 0);
          tlCount.innerHTML = 'sevgiliyiz: <b>' + Math.max(1, j) + ' gün</b>';
        }
        const pct = x2 + (100 - x2) * p;
        tlFill.style.width = pct + '%';
        tlMarker.style.left = pct + '%';
      });
      if (tok !== tlToken || !alive) return;
    } else {
      tlFill.style.width = '100%';
      tlMarker.style.left = '100%';
    }

    // bugün
    setDate(now, false);
    tlFill.style.width = '100%';
    tlMarker.style.left = '100%';
    tlStatus.textContent = total2 + ' gündür sevgiliyiz ✨';
    tlStatus.classList.add('milestone');
    tlCount.innerHTML = 've hâlâ ilk günkü heyecanla 💗';
    spawnTlBurst(tlW / 2, tlH * 0.4, 70, 280, 26);
    spawnTlBurst(tlW / 2, tlH * 0.4, 40, 160, 20);
    tlCard3.classList.add('show');
  }

  function openTimeline() {
    tlOverlay.classList.add('open');
    tlOverlay.setAttribute('aria-hidden', 'false');
    tlOpen = true;
    tlLast = performance.now();
    resizeTl();
    requestAnimationFrame(tlFrame);
    runTimeline();
  }

  function closeTimeline() {
    tlOverlay.classList.remove('open');
    tlOverlay.setAttribute('aria-hidden', 'true');
    tlOpen = false;
    tlToken++;
  }

  openTlBtn.addEventListener('click', openTimeline, { signal });
  tlReplay.addEventListener('click', () => runTimeline(), { signal });
  byId<HTMLButtonElement>('tlClose').addEventListener('click', closeTimeline, { signal });
  byId<HTMLButtonElement>('tlX').addEventListener('click', closeTimeline, { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && tlOpen) closeTimeline();
    },
    { signal }
  );
  window.addEventListener(
    'resize',
    () => {
      if (tlOpen) resizeTl();
    },
    { passive: true, signal }
  );

  // ---------- başlat ----------
  if (HER_NAME) sign.textContent = '— ' + MY_NAME + "'den " + HER_NAME + "'ya 💌";
  resize();
  buildTargets();
  initParticles();
  requestAnimationFrame(frame);

  return () => {
    alive = false;
    ac.abort();
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
    intervals.forEach((id) => clearInterval(id));
    intervals.clear();
    if (ro) ro.disconnect();
    token++;
    tlToken++;
    tlOpen = false;
    if (actx) {
      actx.close().catch(() => {});
      actx = null;
    }
    songEl.pause();
    miniVideo.pause();
  };
}
