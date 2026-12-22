import React, { useEffect, useRef, useState } from 'react';

interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  immediate?: boolean;
}

/**
 * Progressive section reveal using IntersectionObserver.
 * Keeps content immediately readable for reduced-motion users and triggers once.
 */
export function RevealOnScroll({
  children,
  className = '',
  delayMs = 0,
  immediate = false,
}: RevealOnScrollProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(immediate);

  useEffect(() => {
    if (immediate || visible) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisible(true);
      return;
    }
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [immediate, visible]);

  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      className={`fitora-reveal ${className}`}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

interface ProgressBarProps {
  value: number;
  className?: string;
  trackClassName?: string;
  barClassName?: string;
  ariaLabel?: string;
}

/**
 * GPU-friendly horizontal progress fill using transform: scaleX(...)
 * to animate FIT DNA completion, proportions, and confidence bands smoothly.
 */
export function ProgressBar({
  value,
  className = '',
  trackClassName = 'h-1.5 bg-[#F2EDE4] dark:bg-[#2A241E]',
  barClassName = 'bg-[#78563C] dark:bg-[#C8A684]',
  ariaLabel,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const scale = mounted ? clamped / 100 : 0;

  return (
    <div
      role={ariaLabel ? 'progressbar' : undefined}
      aria-label={ariaLabel}
      aria-valuenow={ariaLabel ? Math.round(clamped) : undefined}
      aria-valuemin={ariaLabel ? 0 : undefined}
      aria-valuemax={ariaLabel ? 100 : undefined}
      className={`w-full overflow-hidden rounded-full ${trackClassName} ${className}`}
    >
      <div
        className={`h-full w-full rounded-full fitora-bar-fill ${barClassName}`}
        style={{ transform: `scaleX(${scale})` }}
      />
    </div>
  );
}

interface AnimatedNumberProps {
  value: number;
  durationMs?: number;
  suffix?: string;
  className?: string;
}

/**
 * Subtle viewport-triggered numeric count-up for real tabular figures.
 */
export function AnimatedNumber({
  value,
  durationMs = 520,
  suffix = '',
  className = '',
}: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [displayValue, setDisplayValue] = useState<number>(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setDisplayValue(value);
      return;
    }
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || value === 0) {
      setDisplayValue(value);
      return;
    }

    const startAnimation = () => {
      if (hasAnimatedRef.current && displayValue === value) return;
      hasAnimatedRef.current = true;
      const startTime = performance.now();
      const from = 0;
      const to = value;
      let rafId = 0;

      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.round(from + (to - from) * eased));
        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      rafId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafId);
    };

    const node = ref.current;
    if (!node || !('IntersectionObserver' in window)) {
      return startAnimation();
    }

    let cleanupAnim: (() => void) | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          cleanupAnim = startAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      if (cleanupAnim) cleanupAnim();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {displayValue}
      {suffix}
    </span>
  );
}

interface AccordionPanelProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

export function AccordionPanel({ open, children, className = '' }: AccordionPanelProps) {
  return (
    <div data-open={open ? 'true' : 'false'} className={`fitora-accordion ${className}`}>
      <div>{children}</div>
    </div>
  );
}

export function PageTransition({
  routeKey,
  children,
}: {
  routeKey: string;
  children: React.ReactNode;
}) {
  return (
    <div key={routeKey} className="fitora-page-enter">
      {children}
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="Assistant is composing a reply"
      className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-[#F2EDE4] dark:bg-[#241F1A] border border-[#E6DFD3] dark:border-[#3A322A]"
    >
      <span
        className="w-1.5 h-1.5 rounded-full bg-[#78563C] dark:bg-[#C8A684]"
        style={{ animation: 'fitora-typing-dot 1.2s ease-in-out infinite' }}
      />
      <span
        className="w-1.5 h-1.5 rounded-full bg-[#78563C] dark:bg-[#C8A684]"
        style={{ animation: 'fitora-typing-dot 1.2s ease-in-out 0.18s infinite' }}
      />
      <span
        className="w-1.5 h-1.5 rounded-full bg-[#78563C] dark:bg-[#C8A684]"
        style={{ animation: 'fitora-typing-dot 1.2s ease-in-out 0.36s infinite' }}
      />
      <span className="sr-only">Composing reply...</span>
    </div>
  );
}
