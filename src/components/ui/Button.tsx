import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

/* ─── Variant + Size Maps ─────────────────────────── */
const variantStyles: Record<string, string> = {
  primary:
    'bg-[var(--color-accent-lime)] hover:bg-[var(--color-accent-hover)] text-[#060907] font-semibold tracking-wide transition-all duration-300 shadow-sm',
  dark:
    'bg-[var(--color-badge-bg)] text-[var(--color-text-title)] border border-[var(--color-card-border)] hover:bg-[var(--color-card-hover)] transition-all duration-300',
  outline:
    'bg-transparent border border-[var(--color-accent-lime)] text-[var(--color-accent-lime)] hover:bg-[var(--color-badge-bg)] transition-all duration-300',
  ghost:
    'bg-transparent text-[var(--color-text-muted)] hover:bg-[var(--color-badge-bg)] hover:text-[var(--color-text-title)] transition-all duration-300',
};

const sizeStyles: Record<string, string> = {
  sm: 'px-4 py-2 text-xs rounded-full font-mono',
  md: 'px-6 py-2.5 text-xs rounded-full font-mono',
  lg: 'px-7 py-3.5 text-xs rounded-full font-mono tracking-wider',
};

/* ─── Types ───────────────────────────────────────── */
interface ButtonBaseProps {
  variant?: 'primary' | 'dark' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  children: React.ReactNode;
}

type ButtonAsButton = ButtonBaseProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof ButtonBaseProps> & {
    as?: 'button';
  };

type ButtonAsLink = ButtonBaseProps & {
  as: typeof Link;
  to: string;
};

export type ButtonProps = ButtonAsButton | ButtonAsLink;

/* ─── Spinner ─────────────────────────────────────── */
const Spinner = () => (
  <svg
    className="animate-spin -ml-1 mr-2 h-4 w-4"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
    />
  </svg>
);

/* ─── Component ───────────────────────────────────── */
export default function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    className,
    disabled = false,
    loading = false,
    children,
    ...rest
  } = props;

  const classes = cn(
    'inline-flex items-center justify-center font-medium transition-all duration-200 cursor-pointer select-none active:scale-[0.98]',
    variantStyles[variant],
    sizeStyles[size],
    (disabled || loading) && 'opacity-50 pointer-events-none',
    className,
  );

  /* Render as react-router Link */
  if ('as' in rest && rest.as === Link) {
    const { as: _, to, ...linkRest } = rest as ButtonAsLink;
    return (
      <Link to={to} className={classes} {...(linkRest as any)}>
        {loading && <Spinner />}
        {children}
      </Link>
    );
  }

  /* Render as <button> */
  const { as: _, ...btnRest } = rest as ButtonAsButton;
  return (
    <button className={classes} disabled={disabled || loading} {...btnRest}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}
