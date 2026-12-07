import { useEffect, useRef, useState } from 'react';

export default function DnaCustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);

  useEffect(() => {
    // Check if device has fine pointer (mouse/trackpad) and not reduced motion
    const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!hasFinePointer || prefersReducedMotion) return;

    let mouseX = -100;
    let mouseY = -100;
    let currentX = -100;
    let currentY = -100;
    let angle = 0;
    let rafId: number;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!isVisible) setIsVisible(true);
    };

    const onMouseDown = () => setIsClicked(true);
    const onMouseUp = () => setIsClicked(false);
    const onMouseLeave = () => setIsVisible(false);
    const onMouseEnter = () => setIsVisible(true);

    // Track hovering over interactive elements
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.closest('button') ||
        target.closest('a') ||
        target.closest('input') ||
        target.closest('select') ||
        target.closest('textarea') ||
        target.closest('[role="button"]') ||
        target.closest('.cursor-pointer')
      ) {
        setIsHovered(true);
      } else {
        setIsHovered(false);
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mouseover', handleMouseOver, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('mouseup', onMouseUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    // Smooth lerp trailing animation with rotational torque
    const loop = () => {
      const dx = mouseX - currentX;
      const dy = mouseY - currentY;

      currentX += dx * 0.16;
      currentY += dy * 0.16;

      // Subtle rotation proportional to velocity
      const velocity = Math.sqrt(dx * dx + dy * dy);
      angle += 0.04 + Math.min(0.08, velocity * 0.003);

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%) rotate(${angle * 20}deg)`;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseover', handleMouseOver);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
      cancelAnimationFrame(rafId);
    };
  }, [isVisible]);

  return (
    <div
      ref={cursorRef}
      className={`fixed top-0 left-0 pointer-events-none z-50 transition-opacity duration-300 hidden md:block ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ willChange: 'transform' }}
    >
      <div
        className={`relative transition-all duration-200 ease-out flex items-center justify-center ${
          isClicked ? 'scale-75' : isHovered ? 'scale-125' : 'scale-100'
        }`}
      >
        {/* Subtle DNA Helix Glyphic Indicator */}
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_0_8px_var(--color-accent-lime)]"
        >
          {/* DNA Strand 1 */}
          <path
            d="M5 4C8 8 16 8 19 12C16 16 8 16 5 20"
            stroke="var(--color-accent-lime)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity={isHovered ? '1' : '0.85'}
          />
          {/* DNA Strand 2 */}
          <path
            d="M19 4C16 8 8 8 5 12C8 16 16 16 19 20"
            stroke={isHovered ? 'var(--color-accent-hover)' : 'var(--color-text-muted)'}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.75"
          />
          {/* Base Pair Cross-Rungs */}
          <line x1="7.5" y1="7" x2="16.5" y2="7" stroke="var(--color-accent-lime)" strokeWidth="0.9" strokeOpacity="0.6" />
          <circle cx="12" cy="12" r="1.5" fill="var(--color-accent-lime)" />
          <line x1="7.5" y1="17" x2="16.5" y2="17" stroke="var(--color-accent-lime)" strokeWidth="0.9" strokeOpacity="0.6" />
        </svg>

        {/* Ethereal Aura when Hovered */}
        {isHovered && (
          <div className="absolute inset-0 rounded-full bg-[var(--color-accent-lime)]/20 blur-md pointer-events-none animate-pulse" />
        )}
      </div>
    </div>
  );
}
