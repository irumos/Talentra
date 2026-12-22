import { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

export function AmbientGlow() {
  const { theme } = useTheme();
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (theme !== 'dark') return;

    let rafId = 0;
    let pointerX = window.innerWidth * 0.55;
    let pointerY = window.innerHeight * 0.25;

    const applyPosition = () => {
      rafId = 0;
      const el = glowRef.current;
      if (!el) return;
      el.style.background = `radial-gradient(620px circle at ${pointerX}px ${pointerY}px, rgba(56, 189, 248, 0.085), rgba(16, 185, 129, 0.04) 38%, transparent 72%)`;
    };

    const handleMove = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyPosition);
      }
    };

    applyPosition();
    window.addEventListener('pointermove', handleMove, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handleMove);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [theme]);

  if (theme !== 'dark') return null;

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
    />
  );
}
