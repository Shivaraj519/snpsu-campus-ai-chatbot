import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function useScrollAnimations(enabled: boolean = true) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Initialize Lenis Smooth Scroll
    let lenis: Lenis | null = null;
    let tickerCallback: ((time: number) => void) | null = null;

    if (!prefersReducedMotion) {
      try {
        lenis = new Lenis({
          duration: 1.15,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          orientation: 'vertical',
          gestureOrientation: 'vertical',
          smoothWheel: true,
          touchMultiplier: 1.5,
        });
        lenisRef.current = lenis;

        lenis.on('scroll', ScrollTrigger.update);

        tickerCallback = (time: number) => {
          lenis?.raf(time * 1000);
        };
        gsap.ticker.add(tickerCallback);
        gsap.ticker.lagSmoothing(0);
      } catch (err) {
        console.warn('[Lenis Init Notice]:', err);
      }
    }

    // Context for scoping and clean teardown
    const ctx = gsap.context(() => {
      // ---------------- A. Top Scroll Progress Indicator ----------------
      const progressBar = document.querySelector('#scroll-progress-bar');
      if (progressBar) {
        gsap.fromTo(
          progressBar,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: document.body,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.3,
            },
          }
        );
      }

      // ---------------- B. Stage 4: 3D Perspective Entrance & Stage 5: Kinetic Typography ----------------
      if (!prefersReducedMotion) {
        // 1. Navigation bar subtle 3D drop
        const navbar = document.querySelector('#main-navbar');
        if (navbar) {
          gsap.fromTo(
            navbar,
            { y: -35, opacity: 0, rotateX: 12, transformPerspective: 1000 },
            { y: 0, opacity: 1, rotateX: 0, duration: 0.95, ease: 'power3.out', delay: 0.08 }
          );
        }

        // 2. Main Hero Typography with 3D perspective rotation & kinetic mask reveal
        const heroLines = document.querySelectorAll('.hero-title-line');
        if (heroLines.length > 0) {
          gsap.fromTo(
            heroLines,
            { yPercent: 125, rotateX: -24, opacity: 0, transformPerspective: 1200, transformOrigin: 'top center' },
            {
              yPercent: 0,
              rotateX: 0,
              opacity: 1,
              duration: 1.25,
              stagger: 0.16,
              ease: 'power4.out',
              delay: 0.18,
            }
          );
        }

        // 3. Supporting Subtitle
        const subtitle = document.querySelector('.hero-subtitle');
        if (subtitle) {
          gsap.fromTo(
            subtitle,
            { y: 25, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.95, ease: 'power3.out', delay: 0.38 }
          );
        }

        // 4. Magnetic Interactive Call-to-Actions
        const ctas = document.querySelector('.hero-ctas');
        if (ctas) {
          gsap.fromTo(
            ctas,
            { y: 20, opacity: 0, scale: 0.97 },
            { y: 0, opacity: 1, scale: 1, duration: 0.85, ease: 'power3.out', delay: 0.48 }
          );
        }

        // 5. Trust Metrics
        const metrics = document.querySelector('.hero-trust-metrics');
        if (metrics) {
          gsap.fromTo(
            metrics,
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', delay: 0.58 }
          );
        }

        // 6. 3D Chatbot Preview Card Emerging from Screen
        const heroChatCard = document.querySelector('.hero-chat-card');
        if (heroChatCard) {
          gsap.fromTo(
            heroChatCard,
            { opacity: 0, y: 45, rotateX: 14, rotateY: -7, scale: 0.92, transformPerspective: 1200 },
            { opacity: 1, y: 0, rotateX: 0, rotateY: 0, scale: 1, duration: 1.35, ease: 'power3.out', delay: 0.28 }
          );
        }
      } else {
        const heroLines = document.querySelectorAll('.hero-title-line');
        if (heroLines.length > 0) {
          gsap.to(heroLines, { opacity: 1, yPercent: 0, duration: 0.5 });
        }
      }

      // ---------------- C. Parallax Elements ----------------
      if (!prefersReducedMotion) {
        // Floating ambient orbs
        const orbTop = document.querySelector('.parallax-orb-top');
        if (orbTop) {
          gsap.to(orbTop, {
            yPercent: 35,
            ease: 'none',
            scrollTrigger: {
              trigger: orbTop.parentElement || document.body,
              start: 'top top',
              end: 'bottom top',
              scrub: 1.2,
            },
          });
        }

        const orbBottom = document.querySelector('.parallax-orb-bottom');
        if (orbBottom) {
          gsap.to(orbBottom, {
            yPercent: -25,
            ease: 'none',
            scrollTrigger: {
              trigger: orbBottom.parentElement || document.body,
              start: 'top top',
              end: 'bottom top',
              scrub: 1.5,
            },
          });
        }

        // Floating Chatbot Preview Card subtle parallax lag
        const heroChatCard = document.querySelector('.hero-chat-card');
        if (heroChatCard) {
          gsap.to(heroChatCard, {
            yPercent: -12,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero-section',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.8,
            },
          });
        }
      }

      // ---------------- D. Scroll Reveal for Section Headers ----------------
      const headers = document.querySelectorAll('.scroll-reveal-header');
      headers.forEach((header) => {
        const tag = header.querySelector('.header-tag');
        const title = header.querySelector('.header-title');
        const desc = header.querySelector('.header-desc');

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: header,
            start: 'top 85%',
            once: true,
          },
        });

        if (tag) {
          tl.fromTo(
            tag,
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }
          );
        }
        if (title) {
          tl.fromTo(
            title,
            { y: 28, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.75, ease: 'power3.out' },
            '-=0.4'
          );
        }
        if (desc) {
          tl.fromTo(
            desc,
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out' },
            '-=0.5'
          );
        }
      });

      // ---------------- E. Staggered Grid Card Reveals with Mask ----------------
      const grids = document.querySelectorAll('.scroll-reveal-grid');
      grids.forEach((grid) => {
        const cards = grid.children;
        if (cards.length > 0) {
          if (!prefersReducedMotion) {
            gsap.fromTo(
              cards,
              {
                y: 45,
                opacity: 0,
                scale: 0.97,
                clipPath: 'inset(10% 0% 10% 0% round 24px)',
              },
              {
                y: 0,
                opacity: 1,
                scale: 1,
                clipPath: 'inset(0% 0% 0% 0% round 24px)',
                duration: 0.9,
                stagger: 0.12,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: grid,
                  start: 'top 85%',
                  once: true,
                },
              }
            );
          } else {
            gsap.fromTo(
              cards,
              { opacity: 0, y: 15 },
              {
                opacity: 1,
                y: 0,
                duration: 0.5,
                stagger: 0.08,
                scrollTrigger: {
                  trigger: grid,
                  start: 'top 85%',
                  once: true,
                },
              }
            );
          }
        }
      });

      // ---------------- F. Scroll-Driven Storytelling: How It Works ----------------
      const storySteps = document.querySelectorAll('.story-step-card');
      if (storySteps.length > 0) {
        if (!prefersReducedMotion) {
          gsap.fromTo(
            storySteps,
            {
              y: 50,
              opacity: 0,
              scale: 0.95,
              clipPath: 'inset(12% 0% 12% 0% round 20px)',
            },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              clipPath: 'inset(0% 0% 0% 0% round 20px)',
              duration: 0.9,
              stagger: 0.18,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: '.story-section-trigger',
                start: 'top 80%',
                once: true,
              },
            }
          );
        } else {
          gsap.fromTo(
            storySteps,
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.5,
              stagger: 0.1,
              scrollTrigger: {
                trigger: '.story-section-trigger',
                start: 'top 80%',
                once: true,
              },
            }
          );
        }
      }

      // ---------------- G. Trust Metrics Countup & Fade ----------------
      const trustSection = document.querySelector('.hero-trust-metrics');
      if (trustSection) {
        gsap.fromTo(
          trustSection.children,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.14,
            ease: 'power3.out',
            delay: 0.4,
          }
        );
      }
    });

    // Teardown when component unmounts or switches
    return () => {
      ctx.revert();
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback);
      }
      if (lenis) {
        lenis.destroy();
        lenisRef.current = null;
      }
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, [enabled]);

  return { lenis: lenisRef };
}
