import { useState, useEffect, useRef } from 'react';

export function useInView(rootMargin = '0px 0px -80px 0px') {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVis(true); io.disconnect(); }
    }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, vis];
}

export const easings = {
  spring: 'cubic-bezier(0.22, 1, 0.36, 1)',
  smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
};

export function Reveal({ children, delay = 0, y = 40, x = 0, scale = 1, opacity = true, duration = 800, className = '' }) {
  const [ref, vis] = useInView();
  return (
    <div ref={ref} className={className} style={{
      opacity: vis ? 1 : (opacity ? 0 : 1),
      transform: vis ? 'none' : `translateY(${y}px) translateX(${x}px) scale(${scale})`,
      transition: `opacity ${duration}ms ${easings.smooth} ${delay}ms, transform ${duration}ms ${easings.spring} ${delay}ms`,
      willChange: 'transform, opacity',
    }}>
      {children}
    </div>
  );
}

export function RevealLine({ delay = 0 }) {
  const [ref, vis] = useInView();
  return (
    <div ref={ref} style={{
      height: 2,
      background: 'linear-gradient(90deg, #1E3A2F, #3b82f6)',
      width: vis ? '80px' : '0px',
      transition: `width 800ms ${easings.spring} ${delay}ms`,
      borderRadius: 99,
    }} />
  );
}

export function AnimatedNumber({ end, suffix = '', prefix = '' }) {
  const [val, setVal] = useState(0);
  const [ref, vis] = useInView();
  useEffect(() => {
    if (!vis) return;
    let raf, startTime;
    const duration = 2000;
    const animate = (ts) => {
      if (!startTime) startTime = ts;
      const p = Math.min((ts - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      setVal(Math.round(end * eased));
      if (p < 1) raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [vis, end]);
  return <span ref={ref}>{prefix}{val.toLocaleString()}{suffix}</span>;
}
