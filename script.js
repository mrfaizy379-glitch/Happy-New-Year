(function () {
  'use strict';

  // ==================== [ROUTER] ====================
  let currentScene = 1;
  const sceneModules = {};
  const navDots = document.querySelectorAll('.nav-dot');
  const scenes = document.querySelectorAll('.scene');

  function goToScene(num) {
    if (num < 1 || num > 5) return;
    sceneModules[currentScene]?.pause?.();
    currentScene = num;
    document.body.classList.toggle('scene-5-active', num === 5);
    scenes.forEach((el) => el.classList.toggle('active', el.id === `scene-${num}`));
    navDots.forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.target) === num));
    sceneModules[num]?.start?.();
  }

  // ==================== [SCENE 1] THE JOURNEY ====================
  sceneModules[1] = (function () {
    const stage = document.getElementById('scene-1');
    const canvas = document.getElementById('s1-stars-canvas');
    const ctx = canvas.getContext('2d');
    const roadPath = document.getElementById('s1-road-path');
    const coupleGroup = document.getElementById('s1-couple-group');
    const heartsLayer = document.getElementById('s1-hearts-layer');

    const totalLength = roadPath.getTotalLength();
    const DURATION_MS = 5600;
    const heartColors = ['#ffb3c6', '#ffd6a5', '#ffc4d9', '#f7a8b8', '#ffe2b8'];

    let stars = [], activeHearts = [], rafId = null, running = false, transitionTimer = null;
    let progress = 0.04, lastTimestamp = null, hasArrived = false, doorOpened = false;

    function initStars() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(85, Math.min(220, Math.floor((window.innerWidth * window.innerHeight) / 6500)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 1.45 + 0.45,
        baseAlpha: Math.random() * 0.55 + 0.25,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.018 + 0.008,
        color: Math.random() < 0.35 ? '255, 236, 179' : '240, 235, 255'
      }));
    }

    function createHeart(x, y) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M 0 -4 C -2.5 -8, -9 -6, -9 -0.5 C -9 4.5, 0 9.5, 0 9.5 C 0 9.5, 9 4.5, 9 -0.5 C 9 -6, 2.5 -8, 0 -4 Z');
      path.setAttribute('fill', heartColors[Math.floor(Math.random() * heartColors.length)]);
      g.appendChild(path);
      heartsLayer.appendChild(g);
      activeHearts.push({
        el: g, x: x + (Math.random() - 0.5) * 48, y: y + (Math.random() - 0.5) * 14,
        vy: -(0.35 + Math.random() * 0.48), vx: (Math.random() - 0.5) * 0.25,
        swayPhase: Math.random() * Math.PI * 2, scale: 0.45 + Math.random() * 0.55,
        life: 0, maxLife: 2400 + Math.random() * 1400
      });
    }

    function positionCouple(p) {
      const clamped = Math.max(0, Math.min(1, p));
      const point = roadPath.getPointAtLength(clamped * totalLength);
      const scale = 1.68 - clamped * 0.78;
      const portalFade = clamped > 0.94 ? 1 - ((clamped - 0.94) / 0.06) * 0.22 : 1;
      coupleGroup.setAttribute('transform', `translate(${point.x.toFixed(2)}, ${point.y.toFixed(2)}) scale(${scale.toFixed(3)})`);
      coupleGroup.setAttribute('opacity', portalFade.toFixed(3));
    }

    function animate(timestamp) {
      if (!running) return;
      const dt = Math.min(timestamp - (lastTimestamp ?? timestamp), 50);
      lastTimestamp = timestamp;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const s of stars) {
        const twinkle = Math.sin(timestamp * s.speed * 0.08 + s.phase) * 0.35 + 0.65;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.color}, ${(s.baseAlpha * twinkle).toFixed(3)})`; ctx.fill();
      }

      if (progress < 1) {
        progress = Math.min(1, progress + dt / DURATION_MS);
        positionCouple(progress);
        if (!doorOpened && progress >= 0.82) {
          doorOpened = true;
          stage.classList.add('door-open');
          for (let i = 0; i < 6; i++) setTimeout(() => running && createHeart(200, 205), i * 85);
        }
      } else if (!hasArrived) {
        hasArrived = true;
        coupleGroup.classList.remove('walking');
        for (let i = 0; i < 8; i++) setTimeout(() => running && createHeart(200, 195), i * 110);
        transitionTimer = setTimeout(() => running && goToScene(2), 1250);
      }

      for (let i = activeHearts.length - 1; i >= 0; i--) {
        const h = activeHearts[i]; h.life += dt;
        if (h.life >= h.maxLife) { h.el.remove(); activeHearts.splice(i, 1); continue; }
        const t = h.life / h.maxLife;
        h.y += h.vy * dt * 0.06;
        h.x += (Math.sin(h.life * 0.004 + h.swayPhase) * 0.3 + h.vx) * dt * 0.05;
        h.el.setAttribute('transform', `translate(${h.x.toFixed(1)}, ${h.y.toFixed(1)}) scale(${(h.scale * (0.85 + Math.sin(t * Math.PI) * 0.25)).toFixed(2)})`);
        h.el.setAttribute('opacity', Math.max(0, t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85).toFixed(3));
      }
      rafId = requestAnimationFrame(animate);
    }

    window.addEventListener('resize', initStars);

    return {
      start() {
        clearTimeout(transitionTimer);
        running = true; lastTimestamp = null; progress = 0.04; hasArrived = false; doorOpened = false;
        stage.classList.remove('door-open');
        coupleGroup.classList.add('walking');
        initStars(); positionCouple(progress);
        cancelAnimationFrame(rafId); rafId = requestAnimationFrame(animate);
      },
      pause() { running = false; clearTimeout(transitionTimer); cancelAnimationFrame(rafId); }
    };
  })();

  // ==================== [SCENE 2] WELCOME 2027 ====================
  sceneModules[2] = (function () {
    const stage = document.getElementById('scene-2');
    const canvas = document.getElementById('s2-sky-canvas');
    const ctx = canvas.getContext('2d');
    const contentFrame = document.getElementById('s2-content-frame');
    const PALETTES = [
      { main: '#ffd166', secondary: '#ff7b54', core: '#fff9e6' },
      { main: '#ff85b3', secondary: '#ffd6e7', core: '#ffffff' },
      { main: '#72efdd', secondary: '#64dfdf', core: '#e9ffff' },
      { main: '#c77dff', secondary: '#f3d5ff', core: '#fff5ff' },
      { main: '#ffbe0b', secondary: '#fb5607', core: '#fff3b0' }
    ];

    let width = 0, height = 0, rafId = null, running = false, lastTime = 0, launchTimer = 0;
    let stars = [], rockets = [], sparks = [], flashes = [], introTimers = [];

    function resize() {
      width = window.innerWidth; height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.max(80, Math.min(200, Math.floor((width * height) / 6800))) }, () => ({
        x: Math.random() * width, y: Math.random() * height, r: Math.random() * 1.3 + 0.3,
        alpha: Math.random() * 0.6 + 0.2, phase: Math.random() * Math.PI * 2, speed: Math.random() * 0.002 + 0.0008, warm: Math.random() < 0.35
      }));
    }

    const pickPalette = () => PALETTES[Math.floor(Math.random() * PALETTES.length)];

    function spawnRocket(targetX, targetY) {
      const palette = pickPalette();
      rockets.push({
        x: targetX ?? width * (0.08 + Math.random() * 0.84),
        y: height + 14,
        vx: (Math.random() - 0.5) * 1.3,
        targetY: targetY ?? height * (0.1 + Math.random() * 0.36),
        speed: 6.2 + Math.random() * 2.8,
        palette,
        shellType: ['peony', 'ring', 'willow', 'crackle'][Math.floor(Math.random() * 4)],
        trail: []
      });
    }

    function createBurst(x, y, palette = pickPalette(), shellType = 'peony') {
      flashes.push({ x, y, radius: 18, maxRadius: Math.min(width, height) * 0.34, alpha: 0.22, color: palette.main });

      const count = shellType === 'willow' ? 95 : shellType === 'crackle' ? 80 : 72;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        let spd = 1.8 + Math.random() * 3.8;
        let drag = 0.966;
        let gravity = 0.045;
        let maxLife = 68 + Math.random() * 40;

        if (shellType === 'ring') {
          spd = i % 3 === 0 ? 1.5 + Math.random() * 1.1 : 3.4 + (Math.random() - 0.5) * 0.35;
          drag = 0.972;
        } else if (shellType === 'willow') {
          spd = 1.4 + Math.random() * 3.3;
          drag = 0.955;
          gravity = 0.082;
          maxLife = 92 + Math.random() * 44;
        } else if (shellType === 'crackle') {
          spd = 2.0 + Math.random() * 4.1;
          drag = 0.962;
        }

        sparks.push({
          x, y, prevX: x, prevY: y,
          vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd,
          drag, gravity, life: 0, maxLife,
          color: i % 7 === 0 ? palette.core : (i % 2 === 0 ? palette.main : palette.secondary),
          width: shellType === 'willow' ? 1.4 : (i % 5 === 0 ? 2.4 : 1.55),
          crackle: shellType === 'crackle' && i % 3 === 0,
          sparkle: Math.random() < 0.45
        });
      }
    }

    function launchSalvo() {
      const spots = [0.16, 0.34, 0.52, 0.7, 0.86];
      spots.forEach((ratio, idx) => {
        introTimers.push(setTimeout(() => {
          if (!running) return;
          spawnRocket(width * ratio, height * (0.14 + Math.random() * 0.24));
        }, idx * 240));
      });
    }

    function animate(time) {
      if (!running) return;
      const dt = Math.min(time - (lastTime || time), 50);
      lastTime = time;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(11, 7, 26, 0.24)';
      ctx.fillRect(0, 0, width, height);

      for (const s of stars) {
        const tw = Math.sin(time * s.speed + s.phase) * 0.35 + 0.65;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.warm ? `rgba(255,236,185,${(s.alpha * tw).toFixed(3)})` : `rgba(236,228,255,${(s.alpha * tw).toFixed(3)})`;
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.radius += (f.maxRadius - f.radius) * 0.14;
        f.alpha *= 0.88;
        if (f.alpha < 0.01) { flashes.splice(i, 1); continue; }
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
        grad.addColorStop(0, f.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2); ctx.fill();
      }

      if ((launchTimer += dt) > 520 + Math.random() * 480) {
        launchTimer = 0;
        spawnRocket();
        if (Math.random() < 0.45) spawnRocket();
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 18) r.trail.shift();
        r.x += r.vx;
        r.y -= r.speed;
        r.speed *= 0.992;

        ctx.beginPath();
        r.trail.forEach((p, j) => {
          if (j === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.strokeStyle = r.palette.main;
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.72;
        ctx.stroke();

        ctx.beginPath(); ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = r.palette.core; ctx.globalAlpha = 1; ctx.fill();

        if (r.y <= r.targetY || r.speed < 2.2) {
          createBurst(r.x, r.y, r.palette, r.shellType);
          rockets.splice(i, 1);
        }
      }

      ctx.lineCap = 'round';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.prevX = s.x; s.prevY = s.y;
        s.vx *= s.drag; s.vy = s.vy * s.drag + s.gravity;
        s.x += s.vx; s.y += s.vy; s.life++;

        if (s.life >= s.maxLife) { sparks.splice(i, 1); continue; }
        const p = s.life / s.maxLife;
        let alpha = 1 - Math.pow(p, 1.45);
        if (s.sparkle && p > 0.35) alpha *= 0.4 + 0.6 * Math.abs(Math.sin(s.life * 0.85));

        ctx.beginPath(); ctx.moveTo(s.prevX, s.prevY); ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width * (1 - p * 0.4);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.stroke();

        if (s.crackle && p > 0.55 && Math.random() < 0.22) {
          ctx.beginPath(); ctx.arc(s.x, s.y, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.9; ctx.fill();
        }
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(animate);
    }

    function playReveal() {
      introTimers.forEach(clearTimeout); introTimers = [];
      contentFrame.classList.remove('s2-scene-active');
      void contentFrame.offsetWidth;
      contentFrame.classList.add('s2-scene-active');
      launchSalvo();
    }

    stage.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      createBurst(e.clientX, e.clientY, pickPalette(), ['peony', 'ring', 'willow', 'crackle'][Math.floor(Math.random() * 4)]);
    });
    document.getElementById('s2-continue-btn').addEventListener('click', () => goToScene(3));
    window.addEventListener('resize', resize);

    return {
      start() {
        running = true; lastTime = 0; rockets = []; sparks = []; flashes = [];
        resize(); ctx.clearRect(0, 0, width, height); playReveal();
        cancelAnimationFrame(rafId); rafId = requestAnimationFrame(animate);
      },
      pause() {
        running = false; introTimers.forEach(clearTimeout); introTimers = [];
        cancelAnimationFrame(rafId);
      }
    };
  })();

  // ==================== [SCENE 3] A LETTER FOR YOU ====================
  sceneModules[3] = (function () {
    const skyCanvas = document.getElementById('s3-sky-canvas');
    const skyCtx = skyCanvas.getContext('2d');
    const fxCanvas = document.getElementById('s3-fx-canvas');
    const fxCtx = fxCanvas.getContext('2d');
    const unwrapStage = document.getElementById('s3-unwrap-stage');
    const waxSeal = document.getElementById('s3-wax-seal');
    const shockwave = document.getElementById('s3-shockwave-ring');
    const letterCard = document.getElementById('s3-letter-card');
    const subtitle = document.getElementById('s3-subtitle');
    const surpriseBtn = document.getElementById('s3-surprise-btn');

    let stars = [], dust = [], particles = [], isRevealed = false, isAnimating = false, running = false, rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth, h = window.innerHeight;
      skyCanvas.width = fxCanvas.width = w * dpr;
      skyCanvas.height = fxCanvas.height = h * dpr;
      skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.max(85, Math.min(180, Math.floor((w * h) / 6800))) }, () => ({
        x: Math.random() * w, y: Math.random() * h, radius: Math.random() * 1.3 + 0.35,
        baseAlpha: Math.random() * 0.52 + 0.2, phase: Math.random() * Math.PI * 2, speed: Math.random() * 0.002 + 0.0007
      }));
      dust = Array.from({ length: 28 }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.8 + 0.6,
        vy: -(0.08 + Math.random() * 0.16), vx: (Math.random() - 0.5) * 0.12, alpha: Math.random() * 0.26 + 0.08
      }));
    }

    function spawnBurst(x, y) {
      const colors = ['#fff6d6', '#ffe194', '#f4c56a', '#ffbad2', '#ffffff'];
      for (let i = 0; i < 88; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 4.4;
        particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.9,
          drag: 0.966, gravity: 0.022, size: 1.2 + Math.random() * 3.1,
          color: colors[i % colors.length], life: 0, maxLife: 68 + Math.random() * 48
        });
      }
    }

    function renderLoop(time) {
      if (!running) return;
      const w = window.innerWidth, h = window.innerHeight;
      skyCtx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const tw = Math.sin(time * s.speed + s.phase) * 0.35 + 0.65;
        skyCtx.beginPath(); skyCtx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        skyCtx.fillStyle = `rgba(255,236,188,${(s.baseAlpha * tw).toFixed(3)})`; skyCtx.fill();
      }
      for (const d of dust) {
        d.y += d.vy; d.x += d.vx;
        if (d.y < -10) { d.y = h + 10; d.x = Math.random() * w; }
        skyCtx.beginPath(); skyCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        skyCtx.fillStyle = `rgba(255,228,186,${d.alpha.toFixed(3)})`; skyCtx.fill();
      }

      fxCtx.clearRect(0, 0, w, h);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.life++;
        if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.gravity; p.x += p.vx; p.y += p.vy;
        const alpha = 1 - Math.pow(p.life / p.maxLife, 1.5);
        fxCtx.globalAlpha = Math.max(0, alpha); fxCtx.fillStyle = p.color;
        fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2); fxCtx.fill();
      }
      fxCtx.globalAlpha = 1;
      rafId = requestAnimationFrame(renderLoop);
    }

    function unwrap() {
      if (isRevealed || isAnimating) return;
      isAnimating = true;
      const rect = waxSeal.getBoundingClientRect();
      shockwave.classList.remove('fire'); void shockwave.offsetWidth; shockwave.classList.add('fire');
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      unwrapStage.classList.add('unwrapping');
      setTimeout(() => { unwrapStage.classList.add('revealed'); letterCard.setAttribute('aria-hidden', 'false'); subtitle.textContent = 'Every word comes straight from my heart ♡'; }, 180);
      setTimeout(() => { surpriseBtn.classList.add('visible'); surpriseBtn.setAttribute('aria-hidden', 'false'); isRevealed = true; isAnimating = false; }, 1480);
    }

    document.getElementById('s3-keepsake-packet').addEventListener('click', unwrap);
    surpriseBtn.addEventListener('click', () => goToScene(4));
    window.addEventListener('resize', resize);

    return {
      start() { running = true; resize(); cancelAnimationFrame(rafId); rafId = requestAnimationFrame(renderLoop); },
      pause() { running = false; cancelAnimationFrame(rafId); }
    };
  })();

  // ==================== [SCENE 4] CRISP 3D PARTICLE HEART ====================
  sceneModules[4] = (function () {
    const canvas = document.getElementById('s4-heart-canvas');
    const ctx = canvas.getContext('2d');
    const msg1 = document.getElementById('s4-msg-line-1');
    const msg2 = document.getElementById('s4-msg-line-2');
    const nextBtn = document.getElementById('s4-next-btn');
    const hintEl = document.getElementById('s4-interaction-hint');

    let width = 0, height = 0, ambientDust = [], particles = [];
    let startTime = 0, hasInteracted = false, initialized = false, running = false, rafId = null;
    let heartCenter = { x: 0, y: 0 }, heartScale = 14;
    const pointer = { x: -9999, y: -9999, active: false, radius: 74 };

    const getHeartPoint = (t, scale) => ({
      x: 16 * Math.pow(Math.sin(t), 3) * scale,
      y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) - 2.2) * scale
    });

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height w.innerWidth, window.innerHeight);
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]; b.life++; b.x += b.vx; b.y += b.vy; b.vy += 0.04;
        if (b.life >= b.max) { bursts.splice(i, 1); continue; }
        ctx.globalAlpha = 1 - b.life / b.max;
        ctx.fillStyle = '#ffe5a3';
        ctx.beginPath(); ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(loop);
    }

    btn?.addEventListener('click', burst);
    window.addEventListener('resize', () => running && resize());

    return {
      start() {
        running = true; resize(); burst();
        ['s5-kicker', 's5-main-heading', 's5-year-badge', 's5-subtitle', 's5-celebrate-btn', 's5-tap-hint']
          .forEach((id, idx) => timers.push(setTimeout(() => running && document.getElementById(id)?.classList.add('visible'), idx * 250)));
        rafId = requestAnimationFrame(loop);
      },
      pause() { running = false; timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(rafId); }
    };
  })();

  const initialScene = Number(document.querySelector('.scene.active')?.id?.replace('scene-', '')) || 4;
  goToScene(initialScene);
})();
          width: shellType === 'willow' ? 1.4 : (i % 5 === 0 ? 2.4 : 1.55),
          crackle: shellType === 'crackle' && i % 3 === 0,
          sparkle: Math.random() < 0.45
        });
      }
    }

    function launchSalvo() {
      const spots = [0.16, 0.34, 0.52, 0.7, 0.86];
      spots.forEach((ratio, idx) => {
        introTimers.push(setTimeout(() => {
          if (!running) return;
          spawnRocket(width * ratio, height * (0.14 + Math.random() * 0.24));
        }, idx * 240));
      });
    }

    function animate(time) {
      if (!running) return;
      const dt = Math.min(time - (lastTime || time), 50);
      lastTime = time;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(11, 7, 26, 0.24)';
      ctx.fillRect(0, 0, width, height);

      for (const s of stars) {
        const tw = Math.sin(time * s.speed + s.phase) * 0.35 + 0.65;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.warm ? `rgba(255,236,185,${(s.alpha * tw).toFixed(3)})` : `rgba(236,228,255,${(s.alpha * tw).toFixed(3)})`;
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.radius += (f.maxRadius - f.radius) * 0.14;
        f.alpha *= 0.88;
        if (f.alpha < 0.01) { flashes.splice(i, 1); continue; }
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
        grad.addColorStop(0, f.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if ((launchTimer += dt) > 520 + Math.random() * 480) {
        launchTimer = 0;
        spawnRocket();
        if (Math.random() < 0.45) spawnRocket();
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 18) r.trail.shift();
        r.x += r.vx;
        r.y -= r.speed;
        r.speed *= 0.992;

        ctx.beginPath();
        r.trail.forEach((p, j) => (j === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = r.palette.main;
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.72;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = r.palette.core;
        ctx.globalAlpha = 1;
        ctx.fill();

        if (r.y <= r.targetY || r.speed < 2.2) {
          createBurst(r.x, r.y, r.palette, r.shellType);
          rockets.splice(i, 1);
        }
      }

      ctx.lineCap = 'round';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.prevX = s.x; s.prevY = s.y;
        s.vx *= s.drag; s.vy = s.vy * s.drag + s.gravity;
        s.x += s.vx; s.y += s.vy; s.life++;

        if (s.life >= s.maxLife) { sparks.splice(i, 1); continue; }
        const p = s.life / s.maxLife;
        let alpha = 1 - Math.pow(p, 1.45);
        if (s.sparkle && p > 0.35) alpha *= 0.4 + 0.6 * Math.abs(Math.sin(s.life * 0.85));

        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width * (1 - p * 0.4);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.stroke();

        if (s.crackle && p > 0.55 && Math.random() < 0.22) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.9;
          ctx.fill();
        }
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(animate);
    }

    function playReveal() {
      introTimers.forEach(clearTimeout);
      introTimers = [];
      contentFrame.classList.remove('s2-scene-active');
      void contentFrame.offsetWidth;
      contentFrame.classList.add('s2-scene-active');
      launchSalvo();
    }

    stage.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      createBurst(e.clientX, e.clientY, pickPalette(), ['peony', 'ring', 'willow', 'crackle'][Math.floor(Math.random() * 4)]);
    });
    document.getElementById('s2-continue-btn').addEventListener('click', () => goToScene(3));
    window.addEventListener('resize', () => running && resize());

    return {
      start() {
        running = true;
        lastTime = 0;
        rockets = []; sparks = []; flashes = [];
        resize();
        ctx.clearRect(0, 0, width, height);
        playReveal();
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(animate);
      },
      pause() {
        running = false;
        introTimers.forEach(clearTimeout);
        introTimers = [];
        cancelAnimationFrame(rafId);
      }
    };
  })();

  // ==================== [SCENE 3] A LETTER FOR YOU ====================
  sceneModules[3] = (function () {
    const skyCanvas = document.getElementById('s3-sky-canvas');
    const skyCtx = skyCanvas.getContext('2d');
    const fxCanvas = document.getElementById('s3-fx-canvas');
    const fxCtx = fxCanvas.getContext('2d');
    const unwrapStage = document.getElementById('s3-unwrap-stage');
    const waxSeal = document.getElementById('s3-wax-seal');
    const shockwave = document.getElementById('s3-shockwave-ring');
    const letterCard = document.getElementById('s3-letter-card');
    const subtitle = document.getElementById('s3-subtitle');
    const surpriseBtn = document.getElementById('s3-surprise-btn');

    let stars = [], dust = [], particles = [], unwrapTimers = [];
    let isRevealed = false, isAnimating = false, running = false, rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth, h = window.innerHeight;
      skyCanvas.width = fxCanvas.width = Math.round(w * dpr);
      skyCanvas.height = fxCanvas.height = Math.round(h * dpr);
      skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.max(85, Math.min(180, Math.floor((w * h) / 6800))) }, () => ({
        x: Math.random() * w, y: Math.random() * h, radius: Math.random() * 1.3 + 0.35,
        baseAlpha: Math.random() * 0.52 + 0.2, phase: Math.random() * Math.PI * 2, speed: Math.random() * 0.002 + 0.0007
      }));
      dust = Array.from({ length: 28 }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.8 + 0.6,
        vy: -(0.08 + Math.random() * 0.16), vx: (Math.random() - 0.5) * 0.12, alpha: Math.random() * 0.26 + 0.08
      }));
    }

    function spawnBurst(x, y) {
      const colors = ['#fff6d6', '#ffe194', '#f4c56a', '#ffbad2', '#ffffff'];
      for (let i = 0; i < 88; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 4.4;
        particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.9,
          drag: 0.966, gravity: 0.022, size: 1.2 + Math.random() * 3.1,
          color: colors[i % colors.length], life: 0, maxLife: 68 + Math.random() * 48
        });
      }
    }

    function renderLoop(time) {
      if (!running) return;
      const w = window.innerWidth, h = window.innerHeight;
      skyCtx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const tw = Math.sin(time * s.speed + s.phase) * 0.35 + 0.65;
        skyCtx.beginPath(); skyCtx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        skyCtx.fillStyle = `rgba(255,236,188,${(s.baseAlpha * tw).toFixed(3)})`; skyCtx.fill();
      }
      for (const d of dust) {
        d.y += d.vy; d.x += d.vx;
        if (d.y < -10) { d.y = h + 10; d.x = Math.random() * w; }
        skyCtx.beginPath(); skyCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        skyCtx.fillStyle = `rgba(255,228,186,${d.alpha.toFixed(3)})`; skyCtx.fill();
      }

      fxCtx.clearRect(0, 0, w, h);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.life++;
        if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.gravity; p.x += p.vx; p.y += p.vy;
        const alpha = 1 - Math.pow(p.life / p.maxLife, 1.5);
        fxCtx.globalAlpha = Math.max(0, alpha); fxCtx.fillStyle = p.color;
        fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2); fxCtx.fill();
      }
      fxCtx.globalAlpha = 1;
      rafId = requestAnimationFrame(renderLoop);
    }

    function unwrap() {
      if (isRevealed || isAnimating) return;
      isAnimating = true;
      const rect = waxSeal.getBoundingClientRect();
      shockwave.classList.remove('fire');
      void shockwave.offsetWidth;
      shockwave.classList.add('fire');
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      unwrapStage.classList.add('unwrapping');
      unwrapTimers.push(
        setTimeout(() => {
          unwrapStage.classList.add('revealed');
          letterCard.setAttribute('aria-hidden', 'false');
          subtitle.textContent = 'Every word comes straight from my heart ♡';
        }, 180),
        setTimeout(() => {
          surpriseBtn.classList.add('visible');
          surpriseBtn.setAttribute('aria-hidden', 'false');
          isRevealed = true;
          isAnimating = false;
        }, 1480)
      );
    }

    document.getElementById('s3-keepsake-packet').addEventListener('click', unwrap);
    surpriseBtn.addEventListener('click', () => goToScene(4));
    window.addEventListener('resize', () => running && resize());

    return {
      start() {
        running = true;
        resize();
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(renderLoop);
      },
      pause() {
        running = false;
        unwrapTimers.forEach(clearTimeout);
        unwrapTimers = [];
        cancelAnimationFrame(rafId);
      }
    };
  })();

  // Initial boot
  const activeEl = document.querySelector('.scene.active');
  const initialNum = activeEl ? Number(activeEl.id.replace('scene-', '')) : 1;
  goToScene(Number.isFinite(initialNum) && initialNum >= 1 ? initialNum : 1);
})();
