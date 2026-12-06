'use client';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

function animateCutTrack(track: HTMLElement) {
  const scissors = track.querySelector<HTMLElement>('[data-cut-scissors]')!;
  const blades = scissors.querySelectorAll('[data-cut-blade]');
  const point = track.querySelector('[data-cut-point]')!;
  const tuft = track.querySelector('[data-cut-tuft]')!;
  const clippings = track.querySelectorAll('[data-cut-clipping]');
  const openBlade = (index: number) => index === 0 ? 'rotate(-16)' : 'rotate(16)';

  const cut = gsap.timeline({ paused: true })
    .to(scissors, { opacity: 1, duration: 0.15 }, 0)
    .to(scissors, {
      x: () => {
        const bounds = point.getBoundingClientRect();
        return bounds.left + bounds.width / 2 - track.getBoundingClientRect().left - scissors.offsetLeft;
      },
      y: () => {
        const bounds = point.getBoundingClientRect();
        return bounds.top + bounds.height / 2 - track.getBoundingClientRect().top - scissors.offsetTop;
      },
      rotation: -9,
      duration: 0.56,
      ease: 'power2.out',
    }, 0)
    .to(blades, { attr: { transform: 'rotate(0)' }, duration: 0.11, ease: 'power2.in' }, 0.56)
    .to(tuft, { opacity: 0, x: 4, y: -7, duration: 0.09 }, 0.67)
    .fromTo(clippings, { opacity: 1, x: 0, y: 0 }, {
      opacity: 0,
      x: (piece: number) => [-15, 7, 21][piece],
      y: (piece: number) => [-9, -24, -13][piece],
      duration: 0.35,
      ease: 'power2.out',
      immediateRender: false,
    }, 0.67)
    .to(blades, { attr: { transform: openBlade }, duration: 0.14, ease: 'power2.out' }, 0.83)
    .to(scissors, {
      x: () => track.clientWidth * 0.96 - scissors.offsetLeft,
      y: () => track.clientHeight * 0.46 - scissors.offsetTop,
      rotation: 18,
      opacity: 0,
      duration: 0.39,
      ease: 'power2.in',
    }, 0.93);

  ScrollTrigger.create({
    trigger: point,
    start: 'top 90%',
    end: 'bottom top',
    onUpdate(trigger) {
      if (!trigger.isActive || trigger.direction !== 1) return;
      trigger.kill();
      cut.play();
    },
  });
}

export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const page = root.current;
    if (!page) return;
    gsap.registerPlugin(ScrollTrigger);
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

      const cutTrack = page.querySelector<HTMLElement>('[data-cut-track]');
      if (cutTrack) animateCutTrack(cutTrack);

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
