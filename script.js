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
      canvas.height 7, 26, 0.24)';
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
      canvas.height 7, 26, 0.24)';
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
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      pointer.radius = Math.max(58, Math.min(92, Math.min(width, height) * 0.12));
      heartCenter = { x: width * 0.5, y: height * 0.42 };
      heartScale = Math.max(9.5, Math.min(20.5, Math.min(width, height) * 0.0275));

      ambientDust = Array.from({ length: 85 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.4 + 0.4,
        alpha: Math.random() * 0.35 + 0.1,
        vy: -(Math.random() * 0.08 + 0.02)
      }));
    }

    function initParticles() {
      const count = width < 520 ? 1500 : 2100;
      const rimCount = Math.floor(count * 0.32);

      particles = Array.from({ length: count }, (_, i) => {
        const isRim = i < rimCount;
        const t = Math.random() * Math.PI * 2;
        const fill = isRim ? 0.97 + Math.random() * 0.03 : Math.pow(Math.random(), 0.48) * 0.93;
        const hp = getHeartPoint(t, heartScale * fill);
        const tx = heartCenter.x + hp.x + (Math.random() - 0.5) * (isRim ? 1.1 : 2.4);
        const ty = heartCenter.y + hp.y + (Math.random() - 0.5) * (isRim ? 1.1 : 2.4);

        const light = Math.max(0, Math.min(1, 0.65 - (hp.x * 0.015 + hp.y * 0.02) / heartScale));

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: 0, vy: 0,
          sx: Math.random() * width,
          sy: Math.random() * height,
          tx, ty,
          relX: tx - heartCenter.x,
          relY: ty - heartCenter.y,
          isRim,
          color: isRim
            ? (light > 0.65 ? '#fff3f7' : '#ff7aa2')
            : (light > 0.72 ? '#ffe5ee' : (light > 0.35 ? '#ff5c8d' : '#c92a5d')),
          size: isRim ? (Math.random() * 1.1 + 0.9) : (Math.random() * 1.35 + 0.55),
          alpha: isRim ? 0.92 : (0.35 + light * 0.48),
          phase: Math.random() * Math.PI * 2,
          speed: 0.002 + Math.random() * 0.003,
          swirlDir: Math.random() < 0.5 ? 1 : -1,
          swirlAmp: 16 + Math.random() * 38,
          delay: Math.random() * 0.35
        };
      });
    }

    function animate(now) {
      if (!running) return;
      const elapsed = (now - startTime) / 1000;

      ctx.clearRect(0, 0, width, height);

      for (const d of ambientDust) {
        d.y += d.vy;
        if (d.y < -6) d.y = height + 6;
        ctx.globalAlpha = d.alpha;
        ctx.fillStyle = '#ffd6e6';
        ctx.fillRect(d.x, d.y, d.r, d.r);
      }

      if (elapsed >= 4.6) msg1.classList.add('visible');
      if (elapsed >= 5.4) { msg2.classList.add('visible'); nextBtn.classList.add('visible'); }
      if (elapsed >= 4.0 && !hasInteracted) hintEl.classList.add('visible');

      const beat = elapsed >= 4.0 ? 1 + Math.pow(Math.max(0, Math.sin(elapsed * 2.5)), 6) * 0.04 : 1;

      for (const p of particles) {
        if (elapsed < 1.3) {
          p.x = p.sx + Math.sin(now * 0.001 + p.phase) * 10;
          p.y = p.sy + Math.cos(now * 0.0009 + p.phase) * 10;
        } else if (elapsed < 3.8) {
          const rawT = Math.max(0, Math.min(1, (elapsed - 1.3 - p.delay * 0.4) / (2.5 - p.delay)));
          const ease = rawT < 0.5 ? 4 * rawT ** 3 : 1 - (-2 * rawT + 2) ** 3 / 2;
          const swirl = Math.sin(rawT * Math.PI) * p.swirlAmp;
          const a = Math.atan2(p.ty - p.sy, p.tx - p.sx) + Math.PI * 0.5 * p.swirlDir;
          p.x = p.sx + (p.tx - p.sx) * ease + Math.cos(a) * swirl;
          p.y = p.sy + (p.ty - p.sy) * ease + Math.sin(a) * swirl;
        } else {
          const targetX = heartCenter.x + p.relX * beat;
          const targetY = heartCenter.y + p.relY * beat;
          p.vx += (targetX - p.x) * 0.1;
          p.vy += (targetY - p.y) * 0.1;

          if (pointer.active) {
            const dx = p.x - pointer.x, dy = p.y - pointer.y, dist = Math.hypot(dx, dy);
            if (dist < pointer.radius && dist > 0.001) {
              const f = (1 - dist / pointer.radius) ** 2 * 20;
              p.vx += (dx / dist) * f;
              p.vy += (dy / dist) * f;
            }
          }
          p.vx *= 0.8; p.vy *= 0.8;
          p.x += p.vx; p.y += p.vy;
        }

        const tw = 0.82 + 0.18 * Math.sin(now * p.speed + p.phase);
        ctx.globalAlpha = Math.min(1, p.alpha * tw);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(animate);
    }

    canvas.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX; pointer.y = e.clientY;
      pointer.active = true; hasInteracted = true; hintEl.classList.add('hidden');
    });
    canvas.addEventListener('pointerdown', (e) => {
      pointer.x = e.clientX; pointer.y = e.clientY;
      pointer.active = true; hasInteracted = true; hintEl.classList.add('hidden');
    });
    canvas.addEventListener('pointerleave', () => { pointer.active = false; });
    nextBtn.addEventListener('click', () => goToScene(5));
    window.addEventListener('resize', () => running && (resize(), initParticles()));

    return {
      start() {
        running = true;
        resize();
        if (!initialized) {
          initialized = true;
          startTime = performance.now();
          ctx.clearRect(0, 0, width, height);
          initParticles();
        }
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(animate);
      },
      pause() { running = false; cancelAnimationFrame(rafId); }
    };
  })();

  // ==================== [SCENE 5] MOONLIT MIRROR LAKE ====================
  sceneModules[5] = (function () {
    const stage = document.getElementById('scene-5');
    const canvas = document.getElementById('s5-lake-canvas');
    const ctx = canvas.getContext('2d');
    const els = [
      document.getElementById('s5-kicker'),
      document.getElementById('s5-main-heading'),
      document.getElementById('s5-year-badge'),
      document.getElementById('s5-subtitle'),
      document.getElementById('s5-celebrate-btn'),
      document.getElementById('s5-tap-hint')
    ];

    const FIREWORK_PALETTES = [
      { main: '#ffd166', secondary: '#ff9e44', core: '#fffdf2', reflect: '255, 214, 125' },
      { main: '#ff8fab', secondary: '#ffc2d4', core: '#fff5f8', reflect: '255, 143, 171' },
      { main: '#72efdd', secondary: '#64dfdf', core: '#f0ffff', reflect: '114, 239, 221' },
      { main: '#c77dff', secondary: '#f3d5ff', core: '#faf5ff', reflect: '199, 125, 255' }
    ];

    const FLOWER_PALETTES = [
      { petal: '#ffd6e6', inner: '#fff3a8', leaf: '#2d5a4c' },
      { petal: '#fff0d4', inner: '#f4a261', leaf: '#264d42' },
      { petal: '#f7b2d9', inner: '#ffe89e', leaf: '#326354' }
    ];

    let width = 0, height = 0, horizonY = 0, moonX = 0, moonR = 54, moonYTarget = 0;
    let moonSprite = null, stars = [], ripples = [], particles = [], reflectionBands = [], flowers = [];
    let rockets = [], sparks = [], flashes = [], shootingStars = [], timers = [];
    let lastTime = 0, fireworkTimer = 0, shootingStarTimer = 0, initialized = false, running = false, rafId = null;

    function buildMoonSprite(radius) {
      const size = Math.ceil(radius * 3.1);
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const g = c.getContext('2d');
      const cx = size * 0.5, cy = size * 0.5;

      const halo = g.createRadialGradient(cx, cy, radius * 0.68, cx, cy, radius * 1.5);
      halo.addColorStop(0, 'rgba(232, 240, 255, 0.28)');
      halo.addColorStop(0.5, 'rgba(165, 188, 232, 0.09)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, radius * 1.5, 0, Math.PI * 2); g.fill();

      const texSize = Math.max(150, Math.ceil(radius * 2.1));
      const texCanvas = document.createElement('canvas');
      texCanvas.width = texSize; texCanvas.height = texSize;
      const tg = texCanvas.getContext('2d');
      const img = tg.createImageData(texSize, texSize);
      const data = img.data;

      const hash2 = (x, y) => {
        const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
        return s - Math.floor(s);
      };
      const smoothNoise = (x, y, scale) => {
        const sx = x / scale, sy = y / scale;
        const ix = Math.floor(sx), iy = Math.floor(sy);
        const fx = sx - ix, fy = sy - iy;
        const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
        const a = hash2(ix, iy), b = hash2(ix + 1, iy), c0 = hash2(ix, iy + 1), d0 = hash2(ix + 1, iy + 1);
        return (a * (1 - ux) + b * ux) * (1 - uy) + (c0 * (1 - ux) + d0 * ux) * uy;
      };

      for (let y = 0; y < texSize; y++) {
        for (let x = 0; x < texSize; x++) {
          const nx = (x / texSize) * 2 - 1, ny = (y / texSize) * 2 - 1;
          const dist = Math.hypot(nx, ny);
          const idx = (y * texSize + x) * 4;
          if (dist > 1) { data[idx + 3] = 0; continue; }
          const fbm = smoothNoise(x, y, texSize * 0.36) * 0.55 + smoothNoise(x, y, texSize * 0.14) * 0.3 + smoothNoise(x, y, texSize * 0.045) * 0.15;
          const mariaMask = Math.max(0, 1 - Math.hypot(nx + 0.25, ny + 0.12) * 1.35) * 0.24 + Math.max(0, 1 - Math.hypot(nx - 0.34, ny + 0.28) * 1.65) * 0.18;
          const sphere = Math.sqrt(Math.max(0, 1 - dist * dist));
          const shade = (0.35 + sphere * 0.65) * (0.72 + fbm * 0.44) - mariaMask;
          data[idx] = Math.max(35, Math.min(248, 208 * shade + 24));
          data[idx + 1] = Math.max(38, Math.min(250, 214 * shade + 26));
          data[idx + 2] = Math.max(46, Math.min(255, 228 * shade + 30));
          data[idx + 3] = 255;
        }
      }
      tg.putImageData(img, 0, 0);

      g.save();
      g.beginPath(); g.arc(cx, cy, radius, 0, Math.PI * 2); g.clip();
      g.drawImage(texCanvas, cx - radius, cy - radius, radius * 2, radius * 2);
      const sunGrad = g.createRadialGradient(cx - radius * 0.46, cy - radius * 0.42, radius * 0.08, cx + radius * 0.22, cy + radius * 0.22, radius * 1.35);
      sunGrad.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
      sunGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
      sunGrad.addColorStop(0.82, 'rgba(10, 14, 28, 0.36)');
      sunGrad.addColorStop(1, 'rgba(7, 10, 22, 0.78)');
      g.fillStyle = sunGrad; g.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      g.restore();
      return c;
    }

    function initFlowers() {
      const lakeH = Math.max(80, height - horizonY);
      const count = width < 520 ? 18 : 26;
      flowers = Array.from({ length: count }, (_, i) => {
        const depth = (i + 0.5) / count;
        const pal = FLOWER_PALETTES[i % FLOWER_PALETTES.length];
        return {
          x: width * (0.04 + Math.random() * 0.92),
          baseY: horizonY + lakeH * (0.08 + depth * 0.86),
          scale: 0.44 + depth * 0.74,
          driftX: (Math.random() - 0.5) * 0.22,
          phase: Math.random() * Math.PI * 2,
          speed: 0.0013 + Math.random() * 0.0013,
          petals: 6 + (i % 3),
          pal
        };
      });
    }

    function resize() {
      width = window.innerWidth; height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      horizonY = height * 0.58;
      moonR = Math.max(38, Math.min(68, Math.min(width, height) * 0.082));
      moonX = width * (width < 520 ? 0.78 : 0.76);
      moonYTarget = Math.max(moonR * 1.65, Math.min(horizonY - moonR * 1.35, height * 0.22));
      moonSprite = buildMoonSprite(moonR);

      stars = Array.from({ length: Math.max(100, Math.min(220, Math.floor((width * horizonY) / 2700))) }, () => ({
        x: Math.random() * width, y: Math.random() * (horizonY - 10), r: 0.4 + Math.random() * 1.3,
        baseAlpha: 0.25 + Math.random() * 0.65, phase: Math.random() * Math.PI * 2, speed: 0.0009 + Math.random() * 0.0022
      }));

      const lakeH = Math.max(60, height - horizonY);
      const rows = Math.max(44, Math.floor(lakeH / 5));
      reflectionBands = Array.from({ length: rows }, (_, i) => {
        const ratio = i / rows;
        return {
          yOffset: ratio * lakeH, baseW: moonR * (1.2 + Math.pow(ratio, 1.2) * 1.95),
          h: 1.4 + ratio * 3.8, phase: Math.random() * Math.PI * 2, speed: 0.0015 + Math.random() * 0.002,
          amp: 4 + ratio * 18, alpha: (1 - ratio * 0.74) * (0.25 + Math.random() * 0.3)
        };
      });
      initFlowers();
    }

    function spawnFirework(x, y, palette) {
      const pal = palette || FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      const fx = x ?? width * (0.12 + Math.random() * 0.68);
      const fy = y ?? horizonY * (0.18 + Math.random() * 0.42);
      const shell = ['peony', 'willow', 'ring', 'crackle'][Math.floor(Math.random() * 4)];
      rockets.push({
        x: fx + (Math.random() - 0.5) * 32,
        y: horizonY - 2,
        targetX: fx,
        targetY: fy,
        palette: pal,
        shell,
        trail: []
      });
    }

    function burstFirework(x, y, palette, shell = 'peony') {
      flashes.push({ x, y, r: 8, maxR: Math.min(width, height) * 0.22, alpha: 0.24, color: palette.main });
      const count = shell === 'willow' ? 86 : shell === 'crackle' ? 72 : 66;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        let speed = 1.4 + Math.random() * 3.4;
        let drag = 0.964;
        let gravity = 0.046;
        let maxLife = 54 + Math.random() * 34;

        if (shell === 'ring') {
          speed = i % 4 === 0 ? 1.3 + Math.random() * 1.0 : 3.2 + (Math.random() - 0.5) * 0.32;
          drag = 0.972;
        } else if (shell === 'willow') {
          speed = 1.2 + Math.random() * 2.9;
          drag = 0.954;
          gravity = 0.085;
          maxLife = 82 + Math.random() * 38;
        } else if (shell === 'crackle') {
          speed = 1.8 + Math.random() * 3.6;
          drag = 0.961;
        }

        sparks.push({
          x, y, prevX: x, prevY: y,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          drag, gravity, life: 0, maxLife,
          color: i % 7 === 0 ? palette.core : (i % 2 === 0 ? palette.main : palette.secondary),
          reflectRgb: palette.reflect,
          width: shell === 'willow' ? 1.3 : (i % 5 === 0 ? 2.3 : 1.45),
          crackle: shell === 'crackle' && i % 3 === 0
        });
      }
    }

    function spawnShootingStar() {
      shootingStars.push({
        x: width * (0.08 + Math.random() * 0.42), y: horizonY * (0.14 + Math.random() * 0.22),
        vx: 5.2 + Math.random() * 3.2, vy: 1.6 + Math.random() * 1.4, life: 0, maxLife: 34
      });
    }

    function spawnRipple(x, y, power = 1) {
      const ry = Math.max(horizonY + 8, y);
      for (let i = 0; i < 3; i++) ripples.push({ x, y: ry, rx: (8 + i * 10) * power, maxRx: (110 + i * 36) * power, alpha: 0.82 - i * 0.18 });
      for (let i = 0; i < Math.round(12 * power); i++) {
        const a = -Math.PI * (0.12 + Math.random() * 0.76);
        const sp = (1.4 + Math.random() * 2.6) * power;
        particles.push({ x, y: ry, vx: Math.cos(a) * sp * 0.8, vy: Math.sin(a) * sp - 0.5, size: 1.4 + Math.random() * 1.8, color: i % 2 ? '#ffd6e6' : '#ffe8b3', life: 0, maxLife: 42 + Math.random() * 24 });
      }
    }

    function drawFloatingFlower(f, now) {
      const bobY = Math.sin(now * f.speed + f.phase) * 3.2;
      const swayX = Math.cos(now * f.speed * 0.7 + f.phase) * 4.5;
      f.x += f.driftX;
      if (f.x < -30) f.x = width + 30;
      if (f.x > width + 30) f.x = -30;

      const x = f.x + swayX;
      const y = f.baseY + bobY;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(f.scale, f.scale * 0.58);

      // Gentle water halo
      ctx.beginPath();
      ctx.ellipse(0, 3, 25, 14, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 236, 194, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath(); ctx.ellipse(0, 2, 20, 12, 0, 0.25, Math.PI * 2 - 0.25);
      ctx.fillStyle = f.pal.leaf; ctx.globalAlpha = 0.74; ctx.fill();
      ctx.globalAlpha = 0.95;
      for (let i = 0; i < f.petals; i++) {
        const a = (Math.PI * 2 * i) / f.petals + Math.sin(now * 0.0008 + f.phase) * 0.08;
        ctx.save(); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, -8.5, 5.2, 9.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = f.pal.petal; ctx.fill(); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = f.pal.inner; ctx.fill();
      ctx.restore();
    }

    function revealOnce() {
      [450, 750, 1050, 1350, 1650, 1900].forEach((d, i) => {
        const el = els[i];
        if (!el) return;
        timers.push(setTimeout(() => { el.classList.add('visible'); el.dataset.locked = '1'; }, d));
      });
      timers.push(setTimeout(() => running && spawnFirework(width * 0.22, horizonY * 0.34), 600));
      timers.push(setTimeout(() => running && spawnFirework(width * 0.52, horizonY * 0.28), 1100));
    }

    function animate(now) {
      if (!running) return;
      const dt = Math.min((typeof now === 'number' ? now : performance.now()) - (lastTime || now), 50);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      const skyGrad = ctx.createRadialGradient(moonX, moonYTarget, moonR * 0.35, moonX, horizonY * 0.45, Math.max(width, height) * 0.92);
      skyGrad.addColorStop(0, '#2e1a58'); skyGrad.addColorStop(0.58, '#120826'); skyGrad.addColorStop(1, '#090516');
      ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, width, horizonY + 2);

      for (const s of stars) {
        const tw = Math.sin(now * s.speed + s.phase) * 0.36 + 0.64;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(248, 234, 198, ${(s.baseAlpha * tw).toFixed(3)})`; ctx.fill();
      }

      if ((shootingStarTimer += dt) > 4800 + Math.random() * 3400) { shootingStarTimer = 0; spawnShootingStar(); }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i]; ss.life++;
        if (ss.life >= ss.maxLife) { shootingStars.splice(i, 1); continue; }
        const px = ss.x - ss.vx * 5, py = ss.y - ss.vy * 5;
        ss.x += ss.vx; ss.y += ss.vy;
        const grad = ctx.createLinearGradient(px, py, ss.x, ss.y);
        grad.addColorStop(0, 'rgba(255,248,220,0)'); grad.addColorStop(1, `rgba(255,248,220,${(1 - ss.life / ss.maxLife).toFixed(2)})`);
        ctx.strokeStyle = grad; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ss.x, ss.y); ctx.stroke();
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.r += (f.maxR - f.r) * 0.14;
        f.alpha *= 0.86;
        if (f.alpha < 0.01) { flashes.splice(i, 1); continue; }
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        grad.addColorStop(0, f.color); grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = f.alpha; ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;

      if ((fireworkTimer += dt) > 1250 + Math.random() * 950) { fireworkTimer = 0; spawnFirework(); }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]; r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 14) r.trail.shift();
        r.x += (r.targetX - r.x) * 0.08; r.y -= (r.y - r.targetY) * 0.11 + 2.6;
        ctx.beginPath(); r.trail.forEach((p, idx) => (idx ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.strokeStyle = r.palette.main; ctx.lineWidth = 1.8; ctx.stroke();
        if (Math.abs(r.y - r.targetY) < 12) { burstFirework(r.targetX, r.targetY, r.palette, r.shell); rockets.splice(i, 1); }
      }

      ctx.lineCap = 'round';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]; s.prevX = s.x; s.prevY = s.y; s.vx *= s.drag; s.vy = s.vy * s.drag + s.gravity; s.x += s.vx; s.y += s.vy; s.life++;
        if (s.life >= s.maxLife) { sparks.splice(i, 1); continue; }
        const p = s.life / s.maxLife;
        const alpha = 1 - Math.pow(p, 1.45);
        ctx.globalAlpha = Math.max(0, alpha); ctx.strokeStyle = s.color; ctx.lineWidth = s.width * (1 - p * 0.35);
        ctx.beginPath(); ctx.moveTo(s.prevX, s.prevY); ctx.lineTo(s.x, s.y); ctx.stroke();
        if (s.crackle && p > 0.58 && Math.random() < 0.2) {
          ctx.beginPath(); ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff'; ctx.fill();
        }
        const ry = horizonY + Math.max(6, (horizonY - s.y) * 0.62);
        if (ry < height) { ctx.fillStyle = `rgba(${s.reflectRgb}, ${(alpha * 0.28).toFixed(3)})`; ctx.fillRect(s.x - 3.5, ry, 7, 2.2); }
      }
      ctx.globalAlpha = 1;

      if (moonSprite) ctx.drawImage(moonSprite, moonX - moonSprite.width * 0.5, moonYTarget - moonSprite.height * 0.5);

      const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      lakeGrad.addColorStop(0, '#27144d'); lakeGrad.addColorStop(0.3, '#14092d'); lakeGrad.addColorStop(1, '#060312');
      ctx.fillStyle = lakeGrad; ctx.fillRect(0, horizonY, width, height - horizonY);

      for (const b of reflectionBands) {
        const y = horizonY + b.yOffset, w = b.baseW;
        const xLeft = moonX - w * 0.5 + Math.sin(now * b.speed + b.phase) * b.amp;
        const grad = ctx.createLinearGradient(xLeft, y, xLeft + w, y);
        grad.addColorStop(0, 'rgba(246, 226, 179, 0)'); grad.addColorStop(0.5, `rgba(255, 245, 214, ${(b.alpha * 0.7).toFixed(3)})`); grad.addColorStop(1, 'rgba(246, 226, 179, 0)');
        ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(xLeft, y, w, b.h, 999); ctx.fill();
      }

      for (const f of flowers) drawFloatingFlower(f, now);

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]; r.rx += (r.maxRx - r.rx) * 0.045 + 0.9; r.alpha *= 0.962;
        if (r.alpha < 0.02) { ripples.splice(i, 1); continue; }
        ctx.beginPath(); ctx.ellipse(r.x, r.y, r.rx, r.rx * 0.22, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 236, 188, ${r.alpha.toFixed(3)})`; ctx.lineWidth = 1.5; ctx.stroke();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.life++;
        if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
        p.x += p.vx; p.y += p.vy; p.vy += 0.065;
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(animate);
    }

    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      spawnRipple(e.clientX, e.clientY, 1.05);
      if (e.clientY < horizonY) spawnFirework(e.clientX, e.clientY);
    });

    document.getElementById('s5-celebrate-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      spawnRipple(moonX, horizonY + (height - horizonY) * 0.35, 1.45);
      spawnFirework(width * 0.18, horizonY * 0.34, FIREWORK_PALETTES[0]);
      spawnFirework(width * 0.42, horizonY * 0.24, FIREWORK_PALETTES[1]);
      spawnFirework(width * 0.66, horizonY * 0.32, FIREWORK_PALETTES[2]);
      spawnFirework(width * 0.84, horizonY * 0.26, FIREWORK_PALETTES[3]);
    });

    window.addEventListener('resize', resize);

    return {
      start() {
        running = true; lastTime = 0; resize();
        if (!initialized) { initialized = true; revealOnce(); }
        cancelAnimationFrame(rafId); rafId = requestAnimationFrame(animate);
      },
      pause() { running = false; cancelAnimationFrame(rafId); }
    };
  })();

  goToScene(1);
})();
