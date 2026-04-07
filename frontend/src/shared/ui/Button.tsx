import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'inverse';
type ButtonSize = 'sm' | 'md' | 'lg';

type SharedButtonOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
};

const baseClassName =
  'inline-flex items-center justify-center rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-60';

const variantClassNames: Record<ButtonVariant, string> = {
  primary: 'bg-brand-500 text-white hover:bg-brand-600 disabled:bg-slate-300',
  secondary: 'bg-slate-900 text-white hover:bg-slate-700 disabled:bg-slate-300',
  outline: 'border border-slate-200 text-slate-700 hover:bg-slate-100',
  danger: 'border border-rose-200 text-rose-600 hover:bg-rose-50',
  ghost: 'text-slate-700 hover:bg-slate-100',
  inverse: 'border border-white/20 bg-white/5 text-white hover:bg-white/10',
};

const sizeClassNames: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-5 py-3 text-sm',
  lg: 'px-8 py-4 text-sm',
};

export function buttonClassName({
  variant = 'primary',
  size = 'md',
  className,
}: SharedButtonOptions = {}) {
  return [baseClassName, variantClassNames[variant], sizeClassNames[size], className]
    .filter(Boolean)
    .join(' ');
}

type ButtonProps = PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>> & SharedButtonOptions;

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={buttonClassName({ variant, size, className })} {...props}>
      {children}
    </button>
  );
}

type ButtonLinkProps = PropsWithChildren<LinkProps> & SharedButtonOptions;

export function ButtonLink({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonClassName({ variant, size, className })} {...props}>
      {children}
    </Link>
  );
}
