/**
 * NoTokenLimit — Clean Perspective Grid Animation
 * Smoothly animates the orange perspective grid lines receding toward the horizon
 * with subtle mouse parallax and warm amber glow, exactly matching the reference design.
 */

(function () {
  'use strict';

  const canvas = document.getElementById('horizonCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const container = canvas.parentElement;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let animId = null;

  // Grid motion parameters — idle breathing pace
  let offsetZ = 0;
  const baseSpeed = 0.0025; // Slow, tranquil idle speed
  let time = 0;
  let mouseX = 0;
  let targetMouseX = 0;

  function resize() {
    const rect = container.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
  }

  window.addEventListener('resize', resize);

  window.addEventListener('mousemove', (e) => {
    const normX = (e.clientX / window.innerWidth) * 2 - 1;
    targetMouseX = normX * 25; // Gentle subtle parallax
  });

  function draw() {
    ctx.clearRect(0, 0, width, height);
    time += 0.016;

    // Vanishing point on horizon line (top of wrapper)
    const horizonY = 0; 
    mouseX += (targetMouseX - mouseX) * 0.04;
    const vpX = width / 2 + mouseX;

    // Idle breathing cycle (gentle expansion & contraction like human breath ~4s per cycle)
    const breath = Math.sin(time * 0.9) * 0.5 + 0.5; // 0 to 1 smooth sine
    const currentSpeed = baseSpeed * (0.8 + breath * 0.4);

    // Advance forward very slowly
    offsetZ = (offsetZ + currentSpeed) % 1;

    // 1. Subtle warm ambient glow with gentle breathing pulsation
    const glowAlpha = 0.22 + breath * 0.08;
    const glow = ctx.createRadialGradient(vpX, horizonY, 0, vpX, horizonY, width * 0.55);
    glow.addColorStop(0, `rgba(249, 115, 22, ${glowAlpha})`);
    glow.addColorStop(0.3, `rgba(234, 88, 12, ${glowAlpha * 0.45})`);
    glow.addColorStop(0.7, 'rgba(15, 10, 8, 0.02)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // 2. Draw Longitudinal Perspective Rays (shooting down from horizon)
    const numRays = 18; // Clean, elegant spacing matching reference
    const spread = width * 1.5;

    ctx.lineWidth = 1;

    for (let i = -numRays; i <= numRays; i++) {
      const frac = i / numRays; // -1 to +1
      const bottomX = width / 2 + frac * spread + mouseX * 2.0;

      const grad = ctx.createLinearGradient(vpX, horizonY, bottomX, height);
      grad.addColorStop(0, 'rgba(249, 115, 22, 0.5)');
      grad.addColorStop(0.2, 'rgba(249, 115, 22, 0.35)');
      grad.addColorStop(0.65, 'rgba(180, 65, 15, 0.18)');
      grad.addColorStop(1, 'rgba(40, 15, 5, 0.02)');

      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(vpX, horizonY);
      ctx.lineTo(bottomX, height);
      ctx.stroke();
    }

    // 3. Draw Horizontal Cross Rungs (receding in exponential perspective)
    const numRungs = 20;
    for (let j = 0; j < numRungs; j++) {
      // Exponential perspective scaling with animated offsetZ
      const p = (j + offsetZ) / numRungs;
      const z = Math.pow(p, 2.4); // Natural perspective compression towards horizon
      const rungY = horizonY + z * (height - horizonY);

      if (rungY >= horizonY && rungY <= height) {
        // Fade out as it nears horizon, peak in mid-ground
        const alpha = Math.min(0.42, Math.sin(p * Math.PI) * 0.48);
        ctx.strokeStyle = `rgba(249, 115, 22, ${alpha})`;
        ctx.lineWidth = 1;

        // Width expands as it gets closer to the viewer
        const span = width * (0.15 + z * 1.6);
        const leftX = vpX - span / 2;
        const rightX = vpX + span / 2;

        ctx.beginPath();
        ctx.moveTo(leftX, rungY);
        ctx.lineTo(rightX, rungY);
        ctx.stroke();
      }
    }

    animId = requestAnimationFrame(draw);
  }

  resize();
  draw();
})();
