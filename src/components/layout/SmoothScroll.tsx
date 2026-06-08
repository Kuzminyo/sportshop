"use client";

import { ReactLenis, useLenis } from "lenis/react";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";

/**
 * Lenis-обёртка з фіксами:
 * - ResizeObserver на body — Lenis пересчитує scrollable area коли контент змінюється
 *   (картинки догружаються, framer-motion розгортає елементи, гідрація додає висоту).
 * - useEffect на pathname — на навігації скидаємо скрол і пересчитуємо межі.
 * - Без цього Lenis "залипає" і не пускає прокрутити до низу сторінки.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.08,
        smoothWheel: true,
        // важливо: дозволити Lenis оновлюватися автоматично через RAF
        autoRaf: true,
      }}
    >
      <LenisResizer />
      {children}
    </ReactLenis>
  );
}

function LenisResizer() {
  const lenis = useLenis();
  const pathname = usePathname();

  // Скидаємо до верху + пересчитуємо межі при навігації
  useEffect(() => {
    if (!lenis) return;
    // дочекаємось наступного кадру щоб новий контент промалювався
    const id = requestAnimationFrame(() => {
      lenis.scrollTo(0, { immediate: true });
      lenis.resize();
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, lenis]);

  // Слідкуємо за змінами висоти body — будь-який догружений контент
  // (картинки next/image, motion-анімації, async chunk'и) трігерить resize.
  useEffect(() => {
    if (!lenis || typeof window === "undefined") return;

    const trigger = () => lenis.resize();

    const ro = new ResizeObserver(trigger);
    ro.observe(document.body);

    // Картинки часто догружаються після гідрації — слухаємо їх load.
    const onImageLoad = (e: Event) => {
      if (e.target instanceof HTMLImageElement) trigger();
    };
    document.addEventListener("load", onImageLoad, true);

    // Перший фолбек — якщо щось проґавили
    const t1 = window.setTimeout(trigger, 300);
    const t2 = window.setTimeout(trigger, 1000);

    return () => {
      ro.disconnect();
      document.removeEventListener("load", onImageLoad, true);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [lenis]);

  return null;
}
