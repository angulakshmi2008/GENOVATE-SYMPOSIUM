import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { cn } from '../../lib/utils';

interface SectionHeadingProps {
  subtitle?: string;
  heading: string;
  description?: string;
  align?: 'left' | 'center';
  className?: string;
}

export default function SectionHeading({
  subtitle,
  heading,
  description,
  align = 'center',
  className,
}: SectionHeadingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 32 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'mb-12 md:mb-16',
        align === 'center' && 'text-center',
        className,
      )}
    >
      {subtitle && (
        <span className="inline-block text-xs uppercase tracking-[0.25em] text-[var(--color-accent-lime)] font-mono font-medium mb-3">
          {subtitle}
        </span>
      )}

      <h2 className="font-editorial text-3xl sm:text-5xl lg:text-6xl text-[var(--color-text-title)] leading-tight tracking-tight">
        {heading}
      </h2>

      {description && (
        <p className="mt-4 max-w-2xl text-[var(--color-text-muted)] text-base font-light leading-relaxed mx-auto">
          {description}
        </p>
      )}

      {/* Decorative line */}
      <div
        className={cn(
          'mt-5 h-px w-20 bg-gradient-to-r from-transparent via-[var(--color-accent-lime)] to-transparent',
          align === 'center' && 'mx-auto',
        )}
      />
    </motion.div>
  );
}
