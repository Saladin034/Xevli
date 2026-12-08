import { forwardRef, useRef, useImperativeHandle, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';
import { useCursorLight } from '../../hooks/useCursorLight';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'outlined' | 'elevated';
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', padding = 'md', children, ...props }, ref) => {
    const internalRef = useRef<HTMLDivElement>(null);
    useImperativeHandle(ref, () => internalRef.current as HTMLDivElement);
    useCursorLight(internalRef);
    const variants = {
      default: 'bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700',
      outlined: 'bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700',
      elevated: 'bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700',
    };
    const paddings = { none: '', sm: 'p-4', md: 'p-6', lg: 'p-8', xl: 'p-10' };
    return (
      <div ref={internalRef} className={cn('rounded-xl laser-card cursor-light', variants[variant], paddings[padding], className)} {...props}>
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';