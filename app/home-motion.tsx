'use client';

import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

function animateCutTrack(page: HTMLElement) {
  const track = page.querySelector<HTMLElement>('[data-cut-track]');
  if (!track) return;
  const guide = track.querySelector<SVGPathElement>('[data-cut-guide]')!;
  const scissors = track.querySelector<HTMLElement>('[data-cut-scissors]')!;
  const scraps = track.querySelectorAll('[data-cut-scrap]');
  gsap.set(scraps, { opacity: 0, scale: 0.45, transformOrigin: 'center' });

  gsap.timeline({
    scrollTrigger: { trigger: track, start: 'top 70%', end: 'bottom 12%', scrub: 0.42, invalidateOnRefresh: true },
    defaults: { ease: 'none' },
  })
    .to(scissors, { motionPath: { path: guide, align: guide, alignOrigin: [0.45, 0.5], autoRotate: true }, duration: 1 }, 0)
    .fromTo('[data-cut-mask]', { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 1 }, 0)
    .to('[data-cut-blade]', { rotation: (index) => index === 0 ? 19 : -19, svgOrigin: '36 35', ease: 'sine.inOut', repeat: 15, yoyo: true, duration: 0.0625 }, 0)
    .to(scraps, { opacity: 1, scale: 1, stagger: 0.25, duration: 0.12, ease: 'back.out(1.8)' }, 0.27);
}

export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const page = root.current;
    if (!page) return;
    gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
    const motion = gsap.matchMedia();

    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const hero = page.querySelector('[data-home-hero]')!;

      if (window.scrollY < hero.getBoundingClientRect().height) {
        gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } })
          .from('[data-hero-copy]', { y: 34, opacity: 0.55, duration: 0.75, stagger: 0.1 })
          .from('[data-hero-frame]', { y: 48, opacity: 0.6, duration: 1 }, 0.1);
      }

      gsap.to('[data-hero-spark]', {
        rotation: 115,
        y: -46,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.55 },
      });

      for (const photo of page.querySelectorAll<HTMLElement>('[data-scroll-photo]')) {
        gsap.fromTo(photo, { scale: 1.13, yPercent: -4.5 }, {
          scale: 1.13,
          yPercent: 4.5,
          ease: 'none',
          scrollTrigger: { trigger: photo.parentElement ?? photo, start: 'top bottom', end: 'bottom top', scrub: 0.55 },
        });
      }

      for (const item of page.querySelectorAll<HTMLElement>('[data-scroll-reveal]')) {
        gsap.from(item, {
          y: item.hasAttribute('data-scroll-tilt') ? 68 : 46,
          rotation: Number(item.dataset.scrollTilt) || 0,
          opacity: 0.45,
          duration: 0.75,
          delay: Number(item.dataset.scrollReveal) || 0,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: item.parentElement ?? item, start: 'top 85%', once: true },
        });
      }

      animateCutTrack(page);

      if (page.querySelector('#horario')) {
        gsap.from('[data-hours-hand]', {
          rotation: -90,
          duration: 1.1,
          ease: 'power2.inOut',
          clearProps: 'transform',
          scrollTrigger: { trigger: '#horario', start: 'top 76%', once: true },
        });
      }

      gsap.to('[data-scroll-progress]', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: page, start: 0, end: 'max', scrub: true },
      });
    }, page);

    return () => motion.revert();
  }, []);

  return (
    <div ref={root}>
      <div className="home-progress" aria-hidden="true" data-scroll-progress />
      {children}
    </div>
  );
}
