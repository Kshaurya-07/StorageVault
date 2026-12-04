"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./landing.module.css";
import {
  createDotMatrix,
  renderCardArt,
  renderHeroTerrain,
  renderSecurityCity,
  scatterDotMatrix,
  stepDotMatrix,
  type DotParticle,
} from "./isometricCanvas";
import {
  FAQ_ITEMS,
  MARQUEE_ITEMS,
  ORBIT_CARDS,
  SERVICE_NAV_ITEMS,
  SHOWCASE_ROWS,
  STEP_CARDS,
} from "./landingData";

function scrollProgress(el: HTMLElement | null): number {
  if (!el) return 0;
  const denom = el.offsetHeight - window.innerHeight;
  if (denom <= 0) return 0;
  const rect = el.getBoundingClientRect();
  return Math.min(1, Math.max(0, -rect.top / denom));
}

function isInViewport(el: HTMLElement | null): boolean {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight;
}

export default function LandingPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const orbitSectionRef = useRef<HTMLElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const orbitCounterRef = useRef<HTMLSpanElement | null>(null);
  const servicesSectionRef = useRef<HTMLElement | null>(null);
  const citySectionRef = useRef<HTMLElement | null>(null);
  const cityCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeService, setActiveService] = useState(0);
  const [typedLabel, setTypedLabel] = useState("Telegram cloud drive");

  const targetLabelRef = useRef("Telegram cloud drive");
  const typeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reducedMotionRef = useRef(false);

  // Close mobile dropdown on Escape or outside click
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (headerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  // Main animation, scroll-choreography, canvas art & pointer-physics loop
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reducedMotionRef.current = reducedMotion;

    let orbitRadius = window.innerWidth < 700 ? 280 : 480;
    let dotParticles: DotParticle[] = [];
    let footerRevealStarted = reducedMotion;
    let footerRevealTs = 0;
    let pointerX = -999;
    let pointerY = -999;
    let rafId = 0;

    const syncOrbitCardsRadius = () => {
      orbitRadius = window.innerWidth < 700 ? 280 : 480;
      const cards = ringRef.current?.querySelectorAll<HTMLElement>("[data-orbit-idx]");
      cards?.forEach((card) => {
        const idx = Number(card.dataset.orbitIdx || 0);
        card.style.transform = `rotateY(${idx * 45}deg) translateZ(${orbitRadius}px)`;
      });
    };

    const drawAllMiniCanvases = () => {
      const miniCanvases = rootEl.querySelectorAll<HTMLCanvasElement>("canvas[data-m]");
      miniCanvases.forEach((canvas) => {
        const mode = Number(canvas.dataset.m || 0);
        renderCardArt(canvas, mode);
      });
    };

    const initDots = () => {
      if (dotsCanvasRef.current) {
        dotParticles = createDotMatrix(dotsCanvasRef.current, {
          scattered: !reducedMotion && !footerRevealStarted,
        });
      }
    };

    const startTypingLabel = (nextLabel: string) => {
      if (nextLabel === targetLabelRef.current) return;
      targetLabelRef.current = nextLabel;
      if (typeTimerRef.current) {
        clearInterval(typeTimerRef.current);
        typeTimerRef.current = null;
      }
      if (reducedMotion) {
        setTypedLabel(nextLabel);
        return;
      }
      let idx = 0;
      typeTimerRef.current = setInterval(() => {
        idx += 1;
        setTypedLabel(nextLabel.slice(0, idx));
        if (idx >= nextLabel.length && typeTimerRef.current) {
          clearInterval(typeTimerRef.current);
          typeTimerRef.current = null;
        }
      }, 32);
    };

    const labeledSections = Array.from(
      rootEl.querySelectorAll<HTMLElement>("[data-l]"),
    );

    let lastServiceIdx = -1;

    const renderFrame = (timestamp: number) => {
      const t = (timestamp || 0) / 1000;

      if (heroCanvasRef.current && isInViewport(heroCanvasRef.current)) {
        renderHeroTerrain(heroCanvasRef.current, reducedMotion ? 0 : t * 0.9);
      }

      const orbitProg = scrollProgress(orbitSectionRef.current);
      if (ringRef.current) {
        ringRef.current.style.transform = `translateZ(-${orbitRadius}px) rotateY(${-orbitProg * 315}deg)`;
      }
      if (orbitCounterRef.current) {
        const activeCard = Math.min(8, Math.round(orbitProg * 7) + 1);
        orbitCounterRef.current.textContent = `0${activeCard} / 08`;
      }

      const nextService = Math.min(
        3,
        Math.floor(scrollProgress(servicesSectionRef.current) * 4),
      );
      if (nextService !== lastServiceIdx) {
        lastServiceIdx = nextService;
        setActiveService(nextService);
      }

      if (
        cityCanvasRef.current &&
        isInViewport(citySectionRef.current)
      ) {
        renderSecurityCity(cityCanvasRef.current, scrollProgress(citySectionRef.current));
      }

      if (dotsCanvasRef.current) {
        if (isInViewport(dotsCanvasRef.current)) {
          const dotsRect = dotsCanvasRef.current.getBoundingClientRect();
          if (!footerRevealStarted && dotsRect.top < window.innerHeight * 0.92) {
            footerRevealStarted = true;
            footerRevealTs = timestamp || performance.now();
          }
          const elapsedSinceReveal = (timestamp || performance.now()) - footerRevealTs;
          const isAssembling = footerRevealStarted && !reducedMotion && elapsedSinceReveal < 1600;
          stepDotMatrix(dotsCanvasRef.current, dotParticles, pointerX, pointerY, {
            animate: footerRevealStarted,
            spring: isAssembling ? 0.022 : 0.06,
            damping: isAssembling ? 0.9 : 0.82,
          });
        } else if (!reducedMotion && footerRevealStarted) {
          footerRevealStarted = false;
          footerRevealTs = 0;
          pointerX = -999;
          pointerY = -999;
          scatterDotMatrix(dotsCanvasRef.current, dotParticles);
        }
      }

      const midpoint = window.innerHeight * 0.45;
      let currentSection = labeledSections[0];
      for (const sec of labeledSections) {
        if (sec.getBoundingClientRect().top < midpoint) {
          currentSection = sec;
        }
      }
      if (currentSection?.dataset.l) {
        startTypingLabel(currentSection.dataset.l);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const handleResize = () => {
      syncOrbitCardsRadius();
      initDots();
      drawAllMiniCanvases();
      if (reducedMotion) {
        renderFrame(0);
      }
    };

    const handleReducedMotionScroll = () => {
      renderFrame(0);
    };

    const dotsCanvas = dotsCanvasRef.current;
    const handlePointerMove = (e: PointerEvent) => {
      if (!dotsCanvas) return;
      const rect = dotsCanvas.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    };
    const handlePointerLeave = () => {
      pointerX = -999;
      pointerY = -999;
    };

    syncOrbitCardsRadius();
    initDots();
    drawAllMiniCanvases();

    dotsCanvas?.addEventListener("pointermove", handlePointerMove);
    dotsCanvas?.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("resize", handleResize);

    if (reducedMotion) {
      renderFrame(0);
      window.addEventListener("scroll", handleReducedMotionScroll, { passive: true });
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (typeTimerRef.current) clearInterval(typeTimerRef.current);
      dotsCanvas?.removeEventListener("pointermove", handlePointerMove);
      dotsCanvas?.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleReducedMotionScroll);
    };
  }, []);

  const handleServiceSelect = (idx: number) => {
    setActiveService(idx);
    const sec = servicesSectionRef.current;
    if (!sec) return;
    const scrollSpan = Math.max(0, sec.offsetHeight - window.innerHeight);
    const targetProgress = (idx + 0.12) / 4;
    const secTop = sec.getBoundingClientRect().top + window.scrollY;
    const targetTop = secTop + scrollSpan * targetProgress;
    window.scrollTo({
      top: targetTop,
      behavior: reducedMotionRef.current ? "auto" : "smooth",
    });
  };

  return (
    <div ref={rootRef} className={styles.landingRoot}>
      {/* Floating Pill Header */}
      <div ref={headerRef} className={styles.headerPill}>
        <a href="#top" className={`${styles.mono} ${styles.brandMark}`}>
          <i className={styles.accentGlyph}>▚</i> StorageVault
        </a>
        <span className={`${styles.mono} ${styles.headerLabel}`}>
          <i className={styles.accentGlyph}>→ </i>
          <span>{typedLabel}</span>
        </span>
        <button
          type="button"
          className={styles.burgerBtn}
          aria-label={menuOpen ? "Close menu" : "Menu"}
          aria-expanded={menuOpen}
          aria-controls="sv-landing-menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? "✕" : "≡"}
        </button>
      </div>

      {/* Dropdown Navigation Menu */}
      <div
        id="sv-landing-menu"
        ref={menuRef}
        className={`${styles.menuDropdown} ${menuOpen ? styles.menuDropdownOpen : ""}`}
      >
        <a href="#orbit" onClick={() => setMenuOpen(false)}>
          Files
        </a>
        <a href="#services" onClick={() => setMenuOpen(false)}>
          Features
        </a>
        <a href="#security" onClick={() => setMenuOpen(false)}>
          Security
        </a>
        <a href="#faq" onClick={() => setMenuOpen(false)}>
          FAQ
        </a>
        <Link href="/login" onClick={() => setMenuOpen(false)}>
          Sign in
        </Link>
      </div>

      <main id="top">
        {/* Hero Section */}
        <section className={styles.hero} data-l="Telegram cloud drive">
          <canvas ref={heroCanvasRef} aria-hidden="true" />
          <div className={`${styles.wrap} ${styles.heroInner}`}>
            <span className={`${styles.mono} ${styles.heroKicker}`}>
              Personal Telegram cloud · files up to 50 GB
            </span>
            <h1>Enterprise-grade storage, powered by Telegram.</h1>
            <p className={styles.heroSub}>
              Your Telegram Saved Messages, turned into a private drive you can search in
              any language. We keep the index, not a copy.
              <br />
              <br />
              <span className={styles.mono}>
                <span className={styles.dot} />
                Free to start
              </span>
            </p>
            <div className={styles.heroActions}>
              <Link href="/register" className={`${styles.btn} ${styles.btnPrimary}`}>
                Create your vault ↗
              </Link>
              <Link href="/login" className={styles.btn}>
                Log in
              </Link>
              <a href="#orbit" className={styles.btn}>
                See how it works
              </a>
            </div>
            <span className={`${styles.scrollCue} ${styles.mono}`}>Scroll ↓</span>
          </div>
        </section>

        {/* Statement Section */}
        <section className={styles.statement} data-l="Built for Telegram users">
          <div className={`${styles.wrap} ${styles.statementGrid}`}>
            <div className={styles.who}>
              <div className={styles.avatar}>SV</div>
              <div>
                <div className={styles.whoTitle}>The StorageVault team</div>
                <div className={`${styles.mono} ${styles.whoMeta}`}>
                  Telegram-backed storage
                </div>
              </div>
            </div>
            <div>
              <p>
                We close the distance between your files and your fingertips. Your Saved
                Messages become a drive you can search, sort and preview from anywhere.
              </p>
              <p className={styles.mutedPara}>
                Think of it as a quiet layer on top of Telegram — indexing what you upload,
                keeping it organised, and getting out of the way.
              </p>
            </div>
          </div>
        </section>

        {/* Infinite Marquee */}
        <div className={styles.marquee} aria-hidden="true">
          <div className={styles.marqueeTrack}>
            {[0, 1].flatMap((loopIdx) =>
              MARQUEE_ITEMS.map((item) => (
                <span key={`${loopIdx}-${item}`}>
                  {item} <i>✳</i>
                </span>
              )),
            )}
          </div>
        </div>

        {/* 3D Orbit Carousel */}
        <section
          ref={orbitSectionRef}
          className={styles.orbitSection}
          id="orbit"
          data-l="Files in orbit"
        >
          <div className={styles.stickyFrame}>
            <h2 className={`${styles.ser} ${styles.orbitHeading}`}>Vault, in orbit</h2>
            <div className={styles.orbitScene}>
              <div ref={ringRef} className={styles.orbitRing}>
                {ORBIT_CARDS.map((card, i) => (
                  <div
                    key={card.title}
                    data-orbit-idx={i}
                    className={`${styles.orbitCard} ${
                      card.highlight ? styles.orbitCardHighlight : ""
                    }`}
                    style={{
                      transform: `rotateY(${i * 45}deg) translateZ(480px)`,
                    }}
                  >
                    <div className={`${styles.orbitCardTop} ${styles.mono}`}>
                      <span>{card.title}</span>
                      <span className={styles.orbitCardBadge}>{card.badge}</span>
                    </div>
                    <canvas data-m={i} aria-hidden="true" />
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className={`${styles.orbitCounter} ${styles.mono}`}>
              <span>Your file types</span>
              <span ref={orbitCounterRef}>01 / 08</span>
            </div>
          </div>
        </section>

        {/* Scroll-Driven & Clickable Features */}
        <section
          ref={servicesSectionRef}
          className={styles.servicesSection}
          id="services"
          data-l="Features"
        >
          <div className={`${styles.stickyFrame} ${styles.servicesSticky}`}>
            <div className={`${styles.wrap} ${styles.servicesGrid}`}>
              <div>
                <div className={`${styles.servicesLabel} ${styles.mono}`}>
                  <span className={styles.dot} />
                  What it does
                </div>
                <ul className={styles.servicesList}>
                  {SERVICE_NAV_ITEMS.map((item, idx) => (
                    <li
                      key={item.num}
                      className={`${styles.serviceItem} ${
                        activeService === idx ? styles.serviceItemActive : ""
                      }`}
                    >
                      <button
                        type="button"
                        className={styles.serviceBtn}
                        onClick={() => handleServiceSelect(idx)}
                      >
                        <em>{item.num}</em>
                        <span>{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.panels}>
                <div
                  className={`${styles.panelCard} ${
                    activeService === 0 ? styles.panelCardActive : ""
                  }`}
                >
                  <span className={styles.panelStep}>01 — 04</span>
                  <div className={styles.barRow}>
                    <span>stream.chunk</span>
                    <i className={styles.barTrack} style={{ width: "74%" }} />
                  </div>
                  <div className={styles.barRow}>
                    <span>mtproto.send</span>
                    <i
                      className={`${styles.barTrack} ${styles.barMuted}`}
                      style={{ width: "58%", marginLeft: "12%" }}
                    />
                  </div>
                  <div className={styles.barRow}>
                    <span>meta.index</span>
                    <i
                      className={styles.barTrack}
                      style={{ width: "30%", marginLeft: "62%" }}
                    />
                  </div>
                  <div className={styles.barRow}>
                    <span>preview.ready</span>
                    <i
                      className={`${styles.barTrack} ${styles.barMuted}`}
                      style={{ width: "22%", marginLeft: "78%" }}
                    />
                  </div>
                  <h4>Every upload streams straight to Telegram.</h4>
                  <span>
                    Files up to 2 GB stream directly (up to 50 GB in parts) to your Saved
                    Messages through memory, not our disk.
                  </span>
                </div>

                <div
                  className={`${styles.panelCard} ${
                    activeService === 1 ? styles.panelCardActive : ""
                  }`}
                >
                  <span className={styles.panelStep}>02 — 04</span>
                  <span>query</span>
                  <b>&ldquo;PDFs uploaded last week&rdquo;</b>
                  <div className={styles.panelRow}>
                    <span>type = document</span>
                    <b>pdf</b>
                  </div>
                  <div className={styles.panelRow}>
                    <span>uploaded_at</span>
                    <b>&gt; now() − 7d</b>
                  </div>
                  <div className={styles.panelRow}>
                    <span>owner</span>
                    <b>you only</b>
                  </div>
                  <div className={styles.panelRow}>
                    <span>invoice-204.pdf</span>
                    <span>1.2 MB</span>
                  </div>
                  <h4>Ask in any language.</h4>
                  <span>
                    Ask in Hindi, Hinglish, Tamil, or any language you speak — your
                    question is understood and turned into a search scoped to your
                    account.
                  </span>
                </div>

                <div
                  className={`${styles.panelCard} ${
                    activeService === 2 ? styles.panelCardActive : ""
                  }`}
                >
                  <span className={styles.panelStep}>03 — 04</span>
                  <div className={styles.panelRow}>
                    <span>Documents · Images · Videos</span>
                    <b>5 types</b>
                  </div>
                  <div className={styles.panelRow}>
                    <span>★ Starred</span>
                    <b>pin anything</b>
                  </div>
                  <div className={styles.panelRow}>
                    <span>#college #invoices #2026</span>
                    <b>tags</b>
                  </div>
                  <div className={styles.panelRow}>
                    <span>Analytics</span>
                    <b>size · category · recent</b>
                  </div>
                  <h4>Sorted the way you think.</h4>
                  <span>Star, tag and filter without folders.</span>
                </div>

                <div
                  className={`${styles.panelCard} ${
                    activeService === 3 ? styles.panelCardActive : ""
                  }`}
                >
                  <span className={styles.panelStep}>04 — 04</span>
                  <span>app.config.json</span>
                  <div className={styles.panelRow}>
                    <span>&#123; &quot;region&quot;: &quot;eu&quot;,</span>
                    <span />
                  </div>
                  <div className={styles.panelRow}>
                    <span>&nbsp;&nbsp;&quot;theme&quot;: &quot;dark&quot; &#125;</span>
                    <b>streamed</b>
                  </div>
                  <div className={styles.panelRow}>
                    <span>text · code · images · audio</span>
                    <b>in-browser</b>
                  </div>
                  <h4>Open it without downloading it.</h4>
                  <span>Preview on demand, straight from Telegram.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Isometric Voxel Security City */}
        <section
          ref={citySectionRef}
          className={styles.citySection}
          id="security"
          data-l="Secure vault"
        >
          <div className={`${styles.stickyFrame} ${styles.citySticky}`}>
            <canvas ref={cityCanvasRef} aria-hidden="true" />
            <div className={styles.cityCaption}>
              <span className={styles.mono} style={{ color: "#c9c9ce" }}>
                Design · Store · Search
              </span>
              <h2>Built like a vault.</h2>
              <p>
                Your Telegram session is encrypted with AES-256-GCM at rest, and every query
                is scoped to your account.
              </p>
            </div>
          </div>
        </section>

        {/* Inside the Vault Showcase Rows */}
        <section className={styles.featuresSection} data-l="Inside the vault">
          <div className={styles.wrap}>
            <div className={styles.featuresIntro}>
              <span className={styles.mono}>
                <span className={styles.dot} />
                Inside the vault
              </span>
              <p>
                Launch isn’t the finish line. The best tools keep getting quieter as you use
                them more.
              </p>
            </div>

            {SHOWCASE_ROWS.map((row) => (
              <Link key={row.title} href={row.href} className={styles.featureRow}>
                <div>
                  <h3>{row.title}</h3>
                  <div className={`${styles.pills} ${styles.mono}`}>
                    <span>{row.tags[0]}</span>
                    <span>{row.tags[1]}</span>
                  </div>
                  <p>{row.description}</p>
                  <span className={styles.mono}>{row.ctaLabel}</span>
                </div>
                <div className={styles.browserWindow}>
                  <div className={styles.browserWindowCopy}>
                    <h4 className={row.serifHeading ? styles.ser : undefined}>
                      {row.previewTitle}
                    </h4>
                    <p className={styles.mono}>{row.previewSubtitle}</p>
                  </div>
                  <canvas data-m={row.canvasMode} aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Three Steps */}
        <section className={styles.stepsSection} id="how-it-works" data-l="How it works">
          <div className={styles.wrap}>
            <span className={styles.mono}>
              <span className={styles.dot} />
              How it works
            </span>
            <h2>Three steps to a working drive.</h2>
            <p className={styles.stepsSubtitle}>
              You see exactly what happens before the first upload.
            </p>
            <div className={styles.stepsGrid}>
              {STEP_CARDS.map((card) => (
                <div
                  key={card.title}
                  className={`${styles.stepCard} ${
                    card.featured ? styles.stepCardFeatured : ""
                  }`}
                >
                  <span className={styles.mono} style={{ color: "var(--mut)" }}>
                    {card.stepLabel}
                    {card.requiredBadge ? (
                      <span style={{ float: "right" }}>{card.requiredBadge}</span>
                    ) : null}
                  </span>
                  <span className={styles.stepNumber}>{card.title}</span>
                  <p>{card.description}</p>
                  <ul>
                    {card.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                  <Link
                    href={card.ctaHref}
                    className={`${styles.btn} ${card.featured ? styles.btnPrimary : ""}`}
                  >
                    {card.ctaLabel}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className={styles.faqSection} id="faq" data-l="FAQ">
          <div className={`${styles.wrap} ${styles.faqGrid}`}>
            <div className={styles.faqIntro}>
              <span className={styles.mono}>
                <span className={styles.dot} />
                FAQ
              </span>
              <h2>Straight answers.</h2>
              <p className={styles.faqLead}>What people ask before they sign up.</p>
              <Link href="/register" className={`${styles.btn} ${styles.btnPrimary}`}>
                Create your vault
              </Link>
            </div>
            <div>
              {FAQ_ITEMS.map((item) => (
                <div key={item.question} className={styles.faqItem}>
                  <h3>{item.question}</h3>
                  <p>{item.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Get Started CTA */}
        <section className={styles.ctaSection} data-l="Get started">
          <div className={`${styles.wrap} ${styles.ctaGrid}`}>
            <div>
              <span className={styles.mono}>
                <span className={styles.dot} />
                Get started
              </span>
              <h2>Give your files a home.</h2>
              <p className={styles.ctaLead}>
                Create an account, connect Telegram and upload your first file in a few
                minutes.
              </p>
              <dl>
                <dt className={styles.mono}>App</dt>
                <dd>storagevault-jl2g.onrender.com</dd>
                <dt className={styles.mono}>Privacy</dt>
                <dd>Architecture page, public</dd>
              </dl>
            </div>
            <div className={styles.ctaBox}>
              <Link href="/register" className={styles.ctaLinkRow}>
                <span>Create account</span>
                <b>↗</b>
              </Link>
              <Link href="/login" className={styles.ctaLinkRow}>
                <span>Sign in to your vault</span>
                <b>↗</b>
              </Link>
              <Link href="/privacy" className={styles.ctaLinkRow}>
                <span>Privacy &amp; security</span>
                <b>↗</b>
              </Link>
              <Link href="/register" className={`${styles.btn} ${styles.btnPrimary}`}>
                Create your vault
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Interactive Dot-Matrix Footer */}
      <footer className={styles.footer} data-l="StorageVault">
        <canvas
          ref={dotsCanvasRef}
          className={styles.dotsCanvas}
          role="img"
          aria-label="STORAGEVAULT"
        />
        <div className={`${styles.footerLinks} ${styles.mono}`}>
          <div>
            <h4>Navigate</h4>
            <a href="#orbit">Files</a>
            <a href="#services">Features</a>
            <a href="#security">Security</a>
            <a href="#faq">FAQ</a>
          </div>
          <div>
            <h4>Account</h4>
            <Link href="/login">Sign in</Link>
            <Link href="/register">Create account</Link>
            <Link href="/privacy">Privacy</Link>
          </div>
          <div style={{ alignSelf: "end" }}>
            <a href="#top">Back to top ↑</a>
          </div>
        </div>
        <div className={`${styles.footerLinks} ${styles.footerCopy} ${styles.mono}`}>
          <span>© {new Date().getFullYear()} StorageVault</span>
        </div>
      </footer>
    </div>
  );
}
