import React, { useRef, useEffect } from 'react';

interface Point3D {
  x: number;
  y: number;
  z: number;
  origX: number;
  origY: number;
  origZ: number;
}

export const Interactive3DOrb: React.FC<{ className?: string }> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const size = 380;
    canvas.width = size;
    canvas.height = size;

    // Generate points on a sphere (Fibonacci sphere distribution)
    const numPoints = 120;
    const radius = 125;
    const points: Point3D[] = [];
    const phi = Math.PI * (3 - Math.sqrt(5)); // Golden angle

    for (let i = 0; i < numPoints; i++) {
      const y = 1 - (i / (numPoints - 1)) * 2; // y goes from 1 to -1
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = phi * i;

      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      points.push({
        x: x * radius,
        y: y * radius,
        z: z * radius,
        origX: x * radius,
        origY: y * radius,
        origZ: z * radius,
      });
    }

    let rotX = 0.2;
    let rotY = 0.3;
    let targetRotX = 0.2;
    let targetRotY = 0.3;
    let mouseX = 0;
    let mouseY = 0;
    let pulse = 0;

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      mouseY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      targetRotY = mouseX * 0.85;
      targetRotX = -mouseY * 0.85;
    };

    const onClick = () => {
      pulse = 1.0;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    canvas.addEventListener('click', onClick);

    let frame = 0;

    const render = () => {
      frame++;
      ctx.clearRect(0, 0, size, size);

      // Auto rotation + mouse tracking lerp
      rotY += (targetRotY - rotY) * 0.05 + 0.006;
      rotX += (targetRotX - rotX) * 0.05;

      pulse = Math.max(0, pulse - 0.03);
      const currentRadiusMultiplier = 1 + Math.sin(frame * 0.04) * 0.03 + pulse * 0.15;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Draw subtle warm glowing core
      const centerX = size / 2;
      const centerY = size / 2;
      const coreGrad = ctx.createRadialGradient(centerX, centerY, 5, centerX, centerY, 130);
      coreGrad.addColorStop(0, 'rgba(217, 119, 69, 0.28)');
      coreGrad.addColorStop(0.5, 'rgba(185, 95, 56, 0.10)');
      coreGrad.addColorStop(1, 'rgba(248, 241, 231, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 130, 0, Math.PI * 2);
      ctx.fill();

      // Transform and project points
      const projected: Array<{ x: number; y: number; z: number; scale: number; alpha: number }> = [];

      for (let i = 0; i < points.length; i++) {
        const p = points[i];

        // Scale by radius multiplier
        const px = p.origX * currentRadiusMultiplier;
        const py = p.origY * currentRadiusMultiplier;
        const pz = p.origZ * currentRadiusMultiplier;

        // Rotate around Y
        const x1 = px * cosY - pz * sinY;
        const z1 = pz * cosY + px * sinY;

        // Rotate around X
        const y2 = py * cosX - z1 * sinX;
        const z2 = z1 * cosX + py * sinX;

        // Perspective projection
        const fov = 350;
        const scale = fov / (fov + z2);
        const projX = centerX + x1 * scale;
        const projY = centerY + y2 * scale;
        const alpha = Math.max(0.12, Math.min(0.95, (z2 + radius) / (radius * 2)));

        projected.push({ x: projX, y: projY, z: z2, scale, alpha });
      }

      // Draw connecting filaments between close points
      ctx.lineWidth = 0.75;
      for (let i = 0; i < projected.length; i++) {
        const p1 = projected[i];
        if (p1.z < -40) continue; // cull back half for performance and clarity

        for (let j = i + 1; j < projected.length; j++) {
          const p2 = projected[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < 1500) {
            const lineAlpha = (1 - distSq / 1500) * p1.alpha * 0.45;
            ctx.strokeStyle = `rgba(217, 119, 69, ${lineAlpha})`;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      }

      // Draw points with depth-based sizing
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const dotRadius = Math.max(1, p.scale * 2.4);

        ctx.fillStyle = p.z > 0 ? '#D97745' : '#B95F38';
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, dotRadius, 0, Math.PI * 2);
        ctx.fill();

        // Subtle glow halo for front-most nodes
        if (p.z > 50) {
          ctx.fillStyle = 'rgba(217, 119, 69, 0.25)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, dotRadius * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('click', onClick);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className={`relative flex items-center justify-center pointer-events-auto cursor-pointer group ${className}`}>
      <canvas ref={canvasRef} className="will-change-transform drop-shadow-[0_15px_30px_rgba(217,119,69,0.2)]" />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span className="text-[10px] font-mono tracking-widest text-[#B95F38]/60 uppercase opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          3D SNPSU Core
        </span>
      </div>
    </div>
  );
};
