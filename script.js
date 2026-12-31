(function () {
  'use strict';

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

  navDots.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.dataset.target);
      if (target) goToScene(target);
    });
  });

  // Scene 1
  sceneModules[1] = (function () {
    const roadPath = document.getElementById('s1-road-path');
    const coupleGroup = document.getElementById('s1-couple-group');
    const totalLength = roadPath ? roadPath.getTotalLength() : 0;
    let rafId = null, running = false, progress = 0.04, lastTs = null, timer = null;

    function tick(ts) {
      if (!running) return;
      const dt = Math.min(40, ts - (lastTs || ts));
      lastTs = ts;
      progress = Math.min(1, progress + dt / 5600);
      if (roadPath && coupleGroup) {
        const pt = roadPath.getPointAtLength(progress * totalLength);
        coupleGroup.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
      }
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        timer = setTimeout(() => running && goToScene(2), 900);
      }
    }

    return {
      start() { running = true; progress = 0.04; lastTs = null; rafId = requestAnimationFrame(tick); },
      pause() { running = false; clearTimeout(timer); cancelAnimationFrame(rafId); }
    };
  })();

  // Scene 2
  sceneModules[2] = (function () {
    const frame = document.getElementById('s2-content-frame');
    const btn = document.getElementById('s2-continue-btn');
    const onClick = () => goToScene(3);
    btn?.addEventListener('click', onClick);
    return {
      start() { frame?.classList.add('s2-scene-active'); },
      pause() { frame?.classList.remove('s2-scene-active'); }
    };
  })();

  // Scene 3
  sceneModules[3] = (function () {
    const stage = document.getElementById('s3-unwrap-stage');
    const packet = document.getElementById('s3-keepsake-packet');
    const btn = document.getElementById('s3-surprise-btn');
    let timer = null;
    packet?.addEventListener('click', () => {
      stage?.classList.add('revealed');
      timer = setTimeout(() => btn?.classList.add('visible'), 500);
    });
    btn?.addEventListener('click', () => goToScene(4));
    return { start() {}, pause() { clearTimeout(timer); } };
  })();

  // Scene 4 (Particle Heart + Chrome safe-area overlay)
  sceneModules[4] = (function () {
    const canvas = document.getElementById('s4-heart-canvas');
    const ctx = canvas.getContext('2d');
    const msg1 = document.getElementById('s4-msg-line-1');
    const msg2 = document.getElementById('s4-msg-line-2');
    const nextBtn = document.getElementById('s4-next-btn');
    const hintEl = document.getElementById('s4-interaction-hint');

    let width = 0, height = 0, dpr = 1, particles = [], dust = [], revealTimers = [];
    let running = false, rafId = null, startTime = 0, hasInteracted = false;
    let center = { x: 0, y: 0 }, scale = 11;
    const pointer = { x: -9999, y: -9999, active: false, radius: 78 };
    const colors = ['#ffd6e4', '#ff9ec2', '#ff6fa5', '#ffe7a3', '#ffffff'];

    const heartPt = (t, s) => ({
      x: 16 * Math.pow(Math.sin(t), 3) * s,
      y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) - 2.2) * s
    });

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const overlayH = document.querySelector('#scene-4 .s4-message-overlay')?.getBoundingClientRect().height || 138;
      const reserveBottom = overlayH + 92;
      const usableH = Math.max(200, height - reserveBottom - 44);
      scale = Math.max(5.5, Math.min(14.5, Math.min((width * 0.86) / 34, usableH / 30)));
      center = { x: width * 0.5, y: Math.max(115, Math.min(height * 0.41, (height - reserveBottom) * 0.52)) };

      dust = Array.from({ length: 42 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.5 + 0.4,
        vy: -(Math.random() * 0.2 + 0.05)
      }));

      for (const p of particles) {
        const pt = heartPt(p.t, scale * p.layer);
        p.tx = center.x + pt.x;
        p.ty = center.y + pt.y;
      }
    }

    function initParticles() {
      const count = Math.min(480, Math.max(260, Math.floor((width * height) / 1500)));
      particles = Array.from({ length: count }, (_, i) => {
        const t = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.08;
        const layer = i % 3 !== 0 ? 0.95 + Math.random() * 0.07 : 0.3 + Math.random() * 0.6;
        const pt = heartPt(t, scale * layer);
        return {
          t, layer,
          x: Math.random() * width, y: Math.random() * height,
          tx: center.x + pt.x, ty: center.y + pt.y,
          vx: 0, vy: 0,
          size: Math.random() * 1.8 + 0.9,
          color: colors[i % colors.length],
          delay: Math.min(850, (i / count) * 700)
        };
      });
    }

    function scheduleReveal() {
      revealTimers.forEach(clearTimeout);
      revealTimers = [];
      [msg1, msg2, nextBtn, hintEl].forEach((el) => el?.classList.remove('visible', 'hidden'));
      revealTimers.push(
        setTimeout(() => running && msg1?.classList.add('visible'), 500),
        setTimeout(() => running && msg2?.classList.add('visible'), 1000),
        setTimeout(() => running && nextBtn?.classList.add('visible'), 1500),
        setTimeout(() => { if (running && !hasInteracted) hintEl?.classList.add('visible'); }, 1900)
      );
    }

    function animate(now) {
      if (!running) return;
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const pulse = 1 + Math.sin(now * 0.0032) * 0.025;

      ctx.clearRect(0, 0, width, height);

      for (const d of dust) {
        d.y += d.vy;
        if (d.y < -10) d.y = height + 10;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#ffe9f2';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of particles) {
        const gx = center.x + (p.tx - center.x) * pulse;
        const gy = center.y + (p.ty - center.y) * pulse;
        if (elapsed > p.delay) {
          p.vx = (p.vx + (gx - p.x) * 0.042) * 0.86;
          p.vy = (p.vy + (gy - p.y) * 0.042) * 0.86;
          if (pointer.active) {
            const dx = p.x - pointer.x, dy = p.y - pointer.y, dist = Math.hypot(dx, dy);
            if (dist > 0.001 && dist < pointer.radius) {
              const f = (1 - dist / pointer.radius) * 3.8;
              p.vx += (dx / dist) * f;
              p.vy += (dy / dist) * f;
            }
          }
          p.x += p.vx;
          p.y += p.vy;
        }
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(animate);
    }

    function onPointer(e) {
      const pt = e.touches ? e.touches[0] : e;
      if (!pt) return;
      pointer.x = pt.clientX;
      pointer.y = pt.clientY;
      pointer.active = true;
      if (!hasInteracted) {
        hasInteracted = true;
        hintEl?.classList.remove('visible');
        hintEl?.classList.add('hidden');
      }
    }

    function clearPointer() { pointer.active = false; }

    canvas.addEventListener('pointermove', onPointer, { passive: true });
    canvas.addEventListener('pointerdown', onPointer, { passive: true });
    canvas.addEventListener('pointerup', clearPointer, { passive: true });
    canvas.addEventListener('touchmove', onPointer, { passive: true });
    canvas.addEventListener('touchstart', onPointer, { passive: true });
    canvas.addEventListener('touchend', clearPointer, { passive: true });
    nextBtn?.addEventListener('click', () => goToScene(5));
    window.addEventListener('resize', () => running && resize());

    return {
      start() {
        running = true; startTime = 0; hasInteracted = false;
        resize(); initParticles(); scheduleReveal();
        cancelAnimationFrame(rafId); rafId = requestAnimationFrame(animate);
      },
      pause() {
        running = false;
        revealTimers.forEach(clearTimeout); revealTimers = [];
        cancelAnimationFrame(rafId);
      }
    };
  })();

  // Scene 5
  sceneModules[5] = (function () {
    const canvas = document.getElementById('s5-lake-canvas');
    const ctx = canvas.getContext('2d');
    const btn = document.getElementById('s5-celebrate-btn');
    let running = false, rafId = null, bursts = [], timers = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function burst() {
      const x = window.innerWidth * (0.2 + Math.random() * 0.6);
      const y = window.innerHeight * (0.16 + Math.random() * 0.24);
      for (let i = 0; i < 36; i++) {
        const a = (Math.PI * 2 * i) / 36, sp = 1.5 + Math.random() * 3;
        bursts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 45 });
      }
    }

    function loop() {
      if (!running) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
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
