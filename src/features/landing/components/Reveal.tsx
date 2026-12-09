import type { CSSProperties, ElementType, ReactNode } from 'react';
import { useInView } from '../hooks';

interface Props {
  children: ReactNode;
  /** Jeda sebelum muncul, dalam detik. Berguna untuk efek bertahap. */
  delay?: number;
  className?: string;
  as?: ElementType;
}

/**
 * Pembungkus yang memunculkan isinya saat di-scroll ke viewport.
 * Animasi SVG di dalamnya (.draw-line, .pop) ikut mulai pada saat yang sama.
 */
export default function Reveal({ children, delay = 0, className = '', as: Tag = 'div' }: Props) {
  const { ref, inView } = useInView<HTMLElement>();

  return (
    <Tag
      ref={ref}
      className={`reveal ${inView ? 'is-visible' : ''} ${className}`}
      style={{ '--delay': `${delay}s` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
