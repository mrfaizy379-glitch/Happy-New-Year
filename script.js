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
