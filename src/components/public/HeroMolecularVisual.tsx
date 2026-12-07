import { useEffect, useRef } from 'react';
import { useThemeStore } from '../../store/themeStore';

export default function HeroMolecularVisual() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useThemeStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    let mouseX = width / 2;
    let mouseY = height / 2;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // ─── Molecular Lattice Particles ───
    const particleCount = Math.floor(Math.min(26, width / 45));
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      opacity: number;
    }> = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 2 + 1.2,
        opacity: Math.random() * 0.3 + 0.15,
      });
    }

    // ─── Vertical DNA Double Helix Parameters ───
    let rotationAngle = 0;
    const basePairCount = 38;
    const strandSpacing = 24; // Vertical distance between base pairs
    const helixRadius = Math.min(100, Math.max(70, width * 0.08));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const isLight = theme === 'light';
      const accentLime = isLight ? 'rgba(77, 124, 15, ' : 'rgba(132, 204, 22, ';
      const accentCyan = isLight ? 'rgba(2, 132, 199, ' : 'rgba(56, 189, 248, ';
      const lineBondColor = isLight ? 'rgba(13, 26, 18, ' : 'rgba(143, 162, 151, ';

      // ─── Draw Molecular Particles and Connective Lattice ───
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 120) {
            const alpha = (1 - dist / 120) * (isLight ? 0.12 : 0.15);
            ctx.strokeStyle = `${accentLime}${alpha})`;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw particle nodes
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.fillStyle = `${accentLime}${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // ─── Draw Rotating DNA Double Helix ───
      // Helix center anchored on right side for balance
      const helixCenterX = width > 1024 ? width * 0.82 : width * 0.88;
      const helixCenterY = height * 0.48;

      rotationAngle += 0.012;

      // Slight tilt towards mouse position
      const mouseOffsetX = (mouseX - width / 2) * 0.00015;

      for (let i = 0; i < basePairCount; i++) {
        const yPos = (i - basePairCount / 2) * strandSpacing + helixCenterY;
        
        // Skip if outside visible bounds
        if (yPos < -40 || yPos > height + 40) continue;

        const theta = (i * 0.28) + rotationAngle + mouseOffsetX;
        
        // 3D coordinates
        const x1 = helixCenterX + Math.cos(theta) * helixRadius;
        const z1 = Math.sin(theta);
        
        const x2 = helixCenterX - Math.cos(theta) * helixRadius;
        const z2 = -z1;

        // Perspective scale & depth alpha
        const scale1 = (z1 + 2) / 3;
        const scale2 = (z2 + 2) / 3;
        const alpha1 = Math.max(0.1, (z1 + 1.2) / 2.2);
        const alpha2 = Math.max(0.1, (z2 + 1.2) / 2.2);

        // Draw connecting base-pair rung
        const rungAlpha = Math.max(0.08, (z1 > z2 ? alpha1 : alpha2) * 0.35);
        ctx.strokeStyle = `${lineBondColor}${rungAlpha})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x1, yPos);
        ctx.lineTo(x2, yPos);
        ctx.stroke();

        // Node 1 (Strand Alpha - Lime / Thymine-Adenine)
        ctx.fillStyle = `${accentLime}${alpha1 * 0.75})`;
        ctx.beginPath();
        ctx.arc(x1, yPos, 2.5 * scale1, 0, Math.PI * 2);
        ctx.fill();

        // Node 2 (Strand Beta - Cyan / Guanine-Cytosine)
        ctx.fillStyle = `${accentCyan}${alpha2 * 0.7})`;
        ctx.beginPath();
        ctx.arc(x2, yPos, 2.2 * scale2, 0, Math.PI * 2);
        ctx.fill();
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationId);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none opacity-50 z-0"
    />
  );
}
