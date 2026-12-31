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

  // ==================== [SCENE 4] CRISP 3D PARTICLE HEART ====================
  sceneModules[4] = (function () {
    const canvas = document.getElementById('s4-heart-canvas');
    const ctx = canvas.getContext('2d');
    const msg1 = document.getElementById('s4-msg-line-1');
    const msg2 = document.getElementById('s4-msg-line-2');
    const nextBtn = document.getElementById('s4-next-btn');
    const hintEl = document.getElementById('s4-interaction-hint');

    let width = 0;
    let height = 0;
    let dpr = 1;
    let ambientDust = [];
    let particles = [];
    let revealTimers = [];
    let startTime = 0;
    let lastTime = 0;
    let hasInteracted = false;
    let initialized = false;
    let running = false;
    let rafId = null;

    let heartCenter = { x: 0, y: 0 };
    let heartScale = 11;
    const pointer = { x: -9999, y: -9999, active: false, radius: 78 };

    const COLORS = ['#ffd6e4', '#ff9ec2', '#ff6fa5', '#ffe7a3', '#ffffff'];

    const getHeartPoint = (t, scale) => ({
      x: 16 * Math.pow(Math.sin(t), 3) * scale,
      y: -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t) -
        2.2
      ) * scale
    });

    function getOverlayReservePx() {
      const overlay = document.querySelector('#scene-4 .s4-message-overlay');
      const rect = overlay ? overlay.getBoundingClientRect() : null;
      const overlayHeight = rect && rect.height > 0 ? rect.height : 140;
      return overlayHeight + 88;
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const reserveBottom = getOverlayReservePx();
      const usableHeight = Math.max(220, height - reserveBottom - 44);
      const maxScaleW = (width * 0.86) / 34;
      const maxScaleH = usableHeight / 30;
      heartScale = Math.max(5.5, Math.min(14.5, Math.min(maxScaleW, maxScaleH)));

      heartCenter = {
        x: width * 0.5,
        y: Math.max(120, Math.min(height * 0.42, (height - reserveBottom) * 0.52))
      };

      ambientDust = Array.from({ length: 46 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.6 + 0.4,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -(Math.random() * 0.22 + 0.06),
        alpha: Math.random() * 0.45 + 0.15,
        phase: Math.random() * Math.PI * 2
      }));

      if (initialized) {
        for (const p of particles) {
          const pt = getHeartPoint(p.t, heartScale * p.layerScale);
          p.tx = heartCenter.x + pt.x;
          p.ty = heartCenter.y + pt.y + p.z * 0.18;
        }
      }
    }

    function initParticles() {
      particles = [];
      const total = Math.min(520, Math.max(280, Math.floor((width * height) / 1400)));

      for (let i = 0; i < total; i++) {
        const t = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.08;
        const isEdge = i % 3 !== 0;
        const layerScale = isEdge
          ? 0.94 + Math.random() * 0.08
          : 0.25 + Math.pow(Math.random(), 0.65) * 0.68;
        const z = (Math.random() - 0.5) * 60;
        const pt = getHeartPoint(t, heartScale * layerScale);
        const tx = heartCenter.x + pt.x;
        const ty = heartCenter.y + pt.y + z * 0.18;

        particles.push({
          t,
          layerScale,
          z,
          x: Math.random() * width,
          y: Math.random() * height,
          tx,
          ty,
          vx: 0,
          vy: 0,
          size: isEdge ? Math.random() * 2.1 + 1.1 : Math.random() * 1.6 + 0.7,
          color: COLORS[i % COLORS.length],
          phase: Math.random() * Math.PI * 2,
          delay: Math.min(900, (i / total) * 750)
        });
      }
      initialized = true;
    }

    function scheduleReveal() {
      revealTimers.forEach(clearTimeout);
      revealTimers = [];

      msg1.classList.remove('visible');
      msg2.classList.remove('visible');
      nextBtn.classList.remove('visible');
      hintEl.classList.remove('visible', 'hidden');

      revealTimers.push(
        setTimeout(() => running && msg1.classList.add('visible'), 650),
        setTimeout(() => running && msg2.classList.add('visible'), 1250),
        setTimeout(() => running && nextBtn.classList.add('visible'), 1850),
        setTimeout(() => {
          if (running && !hasInteracted) hintEl.classList.add('visible');
        }, 2350)
      );
    }

    function animate(now) {
      if (!running) return;
      if (!startTime) startTime = now;
      const dt = Math.min(32, now - (lastTime || now));
      lastTime = now;
      const elapsed = now - startTime;
      const pulse = 1 + Math.sin(now * 0.0032) * 0.025;

      ctx.clearRect(0, 0, width, height);

      // Ambient dust
      for (const d of ambientDust) {
        d.x += d.vx * (dt * 0.06);
        d.y += d.vy * (dt * 0.06);
        if (d.y < -10) { d.y = height + 10; d.x = Math.random() * width; }
        if (d.x < -10) d.x = width + 10;
        if (d.x > width + 10) d.x = -10;

        const tw = 0.65 + 0.35 * Math.sin(now * 0.002 + d.phase);
        ctx.globalAlpha = d.alpha * tw;
        ctx.fillStyle = '#ffe9f2';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft heart aura
      const aura = ctx.createRadialGradient(
        heartCenter.x,
        heartCenter.y,
        heartScale * 2,
        heartCenter.x,
        heartCenter.y,
        heartScale * 22
      );
      aura.addColorStop(0, 'rgba(255, 130, 180, 0.16)');
      aura.addColorStop(0.6, 'rgba(160, 80, 210, 0.06)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(heartCenter.x, heartCenter.y, heartScale * 22, 0, Math.PI * 2);
      ctx.fill();

      // Particles
      for (const p of particles) {
        const dxCenter = p.tx - heartCenter.x;
        const dyCenter = p.ty - heartCenter.y;
        const goalX = heartCenter.x + dxCenter * pulse;
        const goalY = heartCenter.y + dyCenter * pulse;

        if (elapsed > p.delay) {
          const ax = (goalX - p.x) * 0.042;
          const ay = (goalY - p.y) * 0.042;
          p.vx = (p.vx + ax) * 0.86;
          p.vy = (p.vy + ay) * 0.86;

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.001 && dist < pointer.radius) {
              const force = (1 - dist / pointer.radius) * 3.8;
              p.vx += (dx / dist) * force;
              p.vy += (dy / dist) * force;
            }
          }

          p.x += p.vx;
          p.y += p.vy;
        }

        const twinkle = 0.65 + 0.35 * Math.sin(now * 0.005 + p.phase);
        ctx.globalAlpha = Math.min(1, twinkle);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(animate);
    }

    function markInteracted() {
      if (hasInteracted) return;
      hasInteracted = true;
      hintEl.classList.remove('visible');
      hintEl.classList.add('hidden');
    }

    function onPointerMove(e) {
      const pt = e.touches ? e.touches[0] : e;
      if (!pt) return;
      pointer.x = pt.clientX;
      pointer.y = pt.clientY;
      pointer.active = true;
      markInteracted();
    }

    function onPointerLeave() {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
    }

    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerdown', onPointerMove, { passive: true });
    canvas.addEventListener('pointerup', onPointerLeave, { passive: true });
    canvas.addEventListener('pointercancel', onPointerLeave, { passive: true });
    canvas.addEventListener('touchmove', onPointerMove, { passive: true });
    canvas.addEventListener('touchstart', onPointerMove, { passive: true });
    canvas.addEventListener('touchend', onPointerLeave, { passive: true });

    nextBtn.addEventListener('click', () => goToScene(5));
    window.addEventListener('resize', resize);

    return {
      start() {
        running = true;
        startTime = 0;
        lastTime = 0;
        hasInteracted = false;
        resize();
        initParticles();
        scheduleReveal();
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(animate);
      },
      pause() {
        running = false;
        revealTimers.forEach(clearTimeout);
        revealTimers = [];
        cancelAnimationFrame(rafId);
      }
    };
  })();

  // ==================== [SCENE 5] SAFE FALLBACK ====================
  sceneModules[5] = sceneModules[5] || {
    start() {
      ['s5-kicker', 's5-main-heading', 's5-year-badge', 's5-subtitle', 's5-celebrate-btn', 's5-tap-hint']
        .forEach((id) => document.getElementById(id)?.classList.add('visible'));
    },
    pause() {}
  };

  if (document.getElementById('scene-4')?.classList.contains('active')) {
    goToScene(4);
  }
})();
