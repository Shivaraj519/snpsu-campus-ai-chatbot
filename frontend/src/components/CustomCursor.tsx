import React, { useEffect, useState, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  size: number;
  alpha: number;
  vx: number;
  vy: number;
  color: string;
}

export const CustomCursor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);
  const [cursorText, setCursorText] = useState('');
  
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorRingRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const mousePos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const particles = useRef<Particle[]>([]);

  useEffect(() => {
    // Check if device has fine pointer (mouse) and not touch-only
    const hasMouse = window.matchMedia('(pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!hasMouse || prefersReducedMotion) return;

    setEnabled(true);

    const onMouseMove = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };

      // Update dot immediately
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }

      // Update ambient spotlight
      if (spotlightRef.current) {
        spotlightRef.current.style.transform = `translate3d(${e.clientX - 250}px, ${e.clientY - 250}px, 0)`;
      }

      // Spawn subtle particle sparks on movement
      if (Math.random() < 0.25) {
        particles.current.push({
          x: e.clientX,
          y: e.clientY,
          size: Math.random() * 2.5 + 1,
          alpha: 0.6,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          color: Math.random() > 0.5 ? '#D97745' : '#B95F38'
        });
      }

      // Check interactive elements under cursor
      const target = e.target as HTMLElement | null;
      if (target) {
        const interactive = target.closest('button, a, input, textarea, select, [role="button"], .cursor-pointer, .interactive-card');
        setHovered(!!interactive);

        const customLabel = target.closest('[data-cursor]')?.getAttribute('data-cursor');
        setCursorText(customLabel || '');
      }
    };

    const onMouseDown = () => setClicked(true);
    const onMouseUp = () => setClicked(false);
    const onMouseLeave = () => {
      mousePos.current = { x: -200, y: -200 };
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mouseleave', onMouseLeave);

    // Canvas particle animation loop
    let animId: number;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    const resizeCanvas = () => {
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const render = () => {
      // Smooth ring lerp
      const factor = 0.18;
      ringPos.current.x += (mousePos.current.x - ringPos.current.x) * factor;
      ringPos.current.y += (mousePos.current.y - ringPos.current.y) * factor;

      if (cursorRingRef.current) {
        cursorRingRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0)`;
      }

      // Render particle sparks
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = particles.current.length - 1; i >= 0; i--) {
          const p = particles.current[i];
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= 0.025;
          p.size = Math.max(0, p.size - 0.03);

          if (p.alpha <= 0 || p.size <= 0) {
            particles.current.splice(i, 1);
            continue;
          }

          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animId);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      {/* Background Stardust Particles Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-40"
        style={{ mixBlendMode: 'multiply' }}
      />

      {/* Ambient Radial Spotlight (follows mouse) */}
      <div
        ref={spotlightRef}
        className="fixed top-0 left-0 w-[500px] h-[500px] rounded-full pointer-events-none z-30 transition-opacity duration-500 ease-out will-change-transform"
        style={{
          background: 'radial-gradient(circle, rgba(217, 119, 69, 0.055) 0%, rgba(239, 227, 211, 0.025) 45%, transparent 70%)',
          filter: 'blur(35px)',
        }}
      />

      {/* Smooth Trailing Ring */}
      <div
        ref={cursorRingRef}
        className={`fixed top-0 left-0 pointer-events-none z-50 -translate-x-1/2 -translate-y-1/2 will-change-transform transition-[width,height,background-color,border-color,opacity] duration-300 ease-out rounded-full flex items-center justify-center ${
          hovered
            ? 'w-12 h-12 border-2 border-[#D97745]/80 bg-[#D97745]/10 shadow-[0_0_20px_rgba(217,119,69,0.3)]'
            : clicked
            ? 'w-7 h-7 border border-[#B95F38] bg-[#B95F38]/20'
            : 'w-9 h-9 border border-[#D97745]/45 bg-transparent'
        }`}
      >
        {cursorText && (
          <span className="text-[9px] font-bold tracking-wider uppercase text-[#D97745] px-1 whitespace-nowrap animate-fade-in">
            {cursorText}
          </span>
        )}
      </div>

      {/* Sharp Precision Dot */}
      <div
        ref={cursorDotRef}
        className={`fixed top-0 left-0 pointer-events-none z-50 -translate-x-1/2 -translate-y-1/2 will-change-transform rounded-full transition-transform duration-100 ${
          clicked ? 'scale-150' : hovered ? 'scale-75' : 'scale-100'
        } ${hovered ? 'w-2 h-2 bg-[#B95F38]' : 'w-1.5 h-1.5 bg-[#D97745]'}`}
      />
    </>
  );
};
