import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

// Import custom components
import Noise from './components/Noise';
import Iridescence from './components/Iridescence';
import TextReveal from './components/TextReveal';
import MagneticButton from './components/MagneticButton';
import AirflowMist from './components/AirflowMist'; // Unused

import Plasma from './components/Plasma'; // Unused
import ModelViewer from './components/ModelViewer';
import Masonry from './components/Masonry';
import AccordionGallery from './components/AccordionGallery';
import BlackHole from './components/BlackHole';
import { ButterflyLogo, NavLogo } from './components/ButterflyLogo';
import pricingImage from './assets/product-pricing.png';
import girlDither from './assets/girl dither.jpg';
import spray1 from './assets/spray1.png';
import texture1 from './assets/texture1.png';
import texture2 from './assets/texture2.png';
import heroCapsules from './assets/hero-capsules.png';
import portrait1 from './assets/portrait1.png';
import evoairRender from './assets/evoair-render.png';
import trioEvoAir from './assets/trio-evoair.png';
import iconWaitlist from './assets/icon-waitlist.png';
import trioEvoMix from './assets/trio-evomix.png';
import trioEvoFills from './assets/trio-evofills.png';
import ShinyText from './components/ShinyText';
import revealVideo from './assets/reveal-video.mp4';
import Products from './components/Products';
import Cart from './components/Cart';
import CartNavButton from './components/CartIcon';
import EvoFills from './components/EvoFills';
import EvoBottles from './components/EvoBottles';
import Checkout from './components/Checkout';
import EvoluirLanding from './components/EvoluirLanding';
import { AuthProvider } from './context/AuthContext';
import { AuthNavButton } from './components/AuthModal';
import { saveNavigationSource, scrollToTargetSection, navigateBack, getAppUrl } from './utils/navigation';

// Register GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

const TECH_ACCORDION_ITEMS = [
  {
    image: texture1,
    value: '38',
    unit: 'dB',
    label: 'Near-silent operation',
    alt: '38dB acoustic dampening'
  },
  {
    image: evoairRender,
    value: '60',
    unit: 'mins',
    label: 'Full charge autonomy',
    alt: '60 mins wireless runtime'
  },
  {
    image: texture2,
    value: 'Dual',
    unit: 'Flow',
    label: 'Air & formula precision controller',
    alt: 'DualFlow aerodynamics'
  },
  {
    image: portrait1,
    value: '3',
    unit: 'mins',
    label: 'To flawless finish',
    alt: '3 mins finish'
  }
];

const resolveCurrentRoute = () => {
  if (typeof window === 'undefined') return 'home';
  const path = (window.location.pathname.replace(/\/+$/, '') || '/').toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.endsWith('/cart') || path.endsWith('/cart.html') || hash === '#cart') {
    return 'cart';
  }
  if (hash === '#checkout') {
    return 'checkout';
  }
  if (
    path.endsWith('/evoluir') ||
    path.endsWith('/evoluir.html') ||
    path.endsWith('/evoluirr') ||
    path.endsWith('/evoluirr.html') ||
    path.endsWith('/waitlist') ||
    path.endsWith('/waitlist.html') ||
    hash.startsWith('#evoluir') ||
    hash.startsWith('#evoluirr') ||
    hash.startsWith('#waitlist')
  ) {
    return 'evoluir';
  }
  if (
    path.endsWith('/products') ||
    path.endsWith('/products.html') ||
    hash.startsWith('#products') ||
    hash.startsWith('#evofills') ||
    hash.startsWith('#evobottles')
  ) {
    return 'products';
  }
  return 'home';
};

const MainApp = () => {
  const [currentRoute, setCurrentRoute] = useState(resolveCurrentRoute);
  const [loading, setLoading] = useState(() => {
    if (typeof window === 'undefined') return false;
    const route = resolveCurrentRoute();
    if (route !== 'home') return false;
    // If returning via hash to a specific section or if intro already played, skip intro loader
    const hash = window.location.hash.toLowerCase();
    if (hash && hash !== '#hero' && hash !== '#home') return false;
    if (sessionStorage.getItem('evo_intro_played') === 'true') return false;
    return true;
  });
  const [percent, setPercent] = useState(0);
  const [hasRevealPlayed, setHasRevealPlayed] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (resolveCurrentRoute() !== 'home') return true;
    if (sessionStorage.getItem('evo_intro_played') === 'true') return true;
    const hash = window.location.hash.toLowerCase();
    if (hash && hash !== '#hero' && hash !== '#home') return true;
    return false;
  });

  const iridescenceRef = useRef(null);

  // 1. Simulate GLTF model load completes (only on home landing page)
  useEffect(() => {
    if (currentRoute !== 'home' || !loading) return;
    let currentPercent = 0;
    const interval = setInterval(() => {
      // Linear load progress simulation
      currentPercent += Math.floor(Math.random() * 15) + 5;
      if (currentPercent >= 100) {
        currentPercent = 100;
        clearInterval(interval);
        
        // Wait 300ms after load finishes before initiating the reveal timeline
        setTimeout(() => {
          setLoading(false);
          setHasRevealPlayed(true);
          sessionStorage.setItem('evo_intro_played', 'true');
          startRevealTimeline();
        }, 300);
      }
      setPercent(currentPercent);
    }, 120);

    return () => clearInterval(interval);
  }, [currentRoute, loading]);

  // 2. Setup Lenis Smooth Scroll, Mouse Listeners & ScrollTrigger Integration
  useEffect(() => {
    if (loading) return;

    // Smooth Scroll Integration
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // Exponential deceleration
      orientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.05,
    });

    window.__lenis = lenis;

    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);

    // Sticky glass navbar effect on scroll and continuously track active section
    let scrollDebounce;
    lenis.on('scroll', (e) => {
      const nav = document.querySelector('nav');
      if (nav) {
        if (e.scroll > 60) {
          nav.classList.add('scrolled');
        } else {
          nav.classList.remove('scrolled');
        }
      }
      clearTimeout(scrollDebounce);
      scrollDebounce = setTimeout(() => {
        saveNavigationSource();
      }, 150);
    });

    // Handle initial restoration to target section if returning via hash or saved state
    const targetHash = window.location.hash.replace('#', '').toLowerCase();
    if (targetHash && targetHash !== 'hero' && targetHash !== 'home' && targetHash !== 'cart') {
      setTimeout(() => {
        scrollToTargetSection(targetHash);
      }, 150);
    } else {
      try {
        const raw = sessionStorage.getItem('evo_nav_source');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.sectionId && parsed.sectionId !== 'hero' && !parsed.pathname.includes('/products')) {
            setTimeout(() => {
              scrollToTargetSection(parsed.sectionId, parsed.scrollY);
            }, 150);
          }
        }
      } catch (err) {}
    }

    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (hash && hash !== 'hero' && hash !== 'home' && hash !== 'cart' && hash !== 'checkout') {
        scrollToTargetSection(hash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);

    // Clean up
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      lenis.destroy();
      window.__lenis = null;
    };
  }, [loading]);

  // 3. Orchestrate the Master GSAP Reveal Timeline
  const startRevealTimeline = () => {
    // Master timeline
    const tl = gsap.timeline();

    // 0.2 sec: Iridescence fades in
    tl.to(iridescenceRef.current, {
      opacity: 0.08,
      duration: 1.5,
      ease: 'power2.out',
    }, 0.2);

    // 0.5 sec: Reveal Intro Elements stagger-in on landing video overlay
    const labelEl = document.querySelector('.reveal-intro-label');
    const titleEl = document.querySelector('.reveal-intro-title');
    const subEl = document.querySelector('.reveal-intro-subtitle');
    const hintEl = document.getElementById('scroll-hint');

    tl.to(labelEl, {
      opacity: 1,
      y: 0,
      duration: 1.0,
      ease: 'power2.out',
    }, 0.5);

    tl.to(titleEl, {
      opacity: 1,
      y: 0,
      duration: 1.2,
      ease: 'power3.out',
    }, 0.7);

    tl.to(subEl, {
      opacity: 1,
      y: 0,
      duration: 1.0,
      ease: 'power2.out',
    }, 1.1);

    tl.to(hintEl, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: 'power2.out',
    }, 1.5);

    // 1.8 sec: Navigation fades in
    tl.to('nav', {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: 'power2.out',
    }, 1.8);
  };

  // 4. Scroll Reveal Animations (ScrollTrigger)
  useEffect(() => {
    if (loading || currentRoute !== 'home') return;

    const timer = setTimeout(() => {
      const ctx = gsap.context(() => {
        // Scroll reveal for general content blocks
        const revealElements = document.querySelectorAll('.scroll-reveal-el');
        revealElements.forEach((el) => {
          gsap.fromTo(el,
            { opacity: 0, y: 40 },
            {
              opacity: 1,
              y: 0,
              duration: 0.9,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                toggleActions: 'play none none none', // animate once
              }
            }
          );
        });

        // Scroll reveal for text items like craftsmanship grid cells
        const staggeredGrids = document.querySelectorAll('.craft-details');
        staggeredGrids.forEach((grid) => {
          const items = grid.querySelectorAll('.craft-card-wrapper');
          gsap.fromTo(items,
            { opacity: 0, y: 30 },
            {
              opacity: 1,
              y: 0,
              duration: 0.85,
              stagger: 0.15,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: grid,
                start: 'top 80%',
              }
            }
          );
        });

        // Philosophy line reveal trigger
        const philSection = document.getElementById('philosophy');
        const philLines = document.querySelectorAll('.philosophy-line');
        if (philSection && philLines.length) {
          gsap.timeline({
            scrollTrigger: {
              trigger: philSection,
              start: 'top 60%',
            }
          }).to(philLines, {
            opacity: 1,
            stagger: 0.25,
            duration: 0.8,
            ease: 'power2.out',
          });
        }

        // Technology stats reveal trigger
        const techSection = document.getElementById('technology');
        const stats = document.querySelectorAll('.tech-stat');
        if (techSection && stats.length) {
          gsap.fromTo(stats,
            { opacity: 0, y: 30 },
            {
              opacity: 1,
              y: 0,
              stagger: 0.1,
              duration: 0.8,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: techSection,
                start: 'top 75%',
              }
            }
          );
        }

        // Pricing block reveal trigger
        const pricingSection = document.getElementById('pricing');
        const priceDisplay = document.getElementById('price-display');
        if (pricingSection && priceDisplay) {
          gsap.fromTo(priceDisplay,
            { scale: 0.93, opacity: 0, y: 50, rotate: -45 },
            {
              scale: 1,
              opacity: 1,
              y: 0,
              rotate: -45,
              duration: 2.2,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: pricingSection,
                start: 'top 75%',
              }
            }
          );
        }

        // Airflow editorial section — staggered reveal
        const airflowSection = document.getElementById('airflow');
        const afRevealEls = document.querySelectorAll('.af-reveal');
        if (airflowSection && afRevealEls.length) {
          gsap.fromTo(afRevealEls,
            { opacity: 0, y: 40 },
            {
              opacity: 1,
              y: 0,
              stagger: 0.18,
              duration: 1.0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: airflowSection,
                start: 'top 70%',
              }
            }
          );
        }
      });

      ScrollTrigger.refresh();

      return () => ctx.revert();
    }, 50);

    return () => clearTimeout(timer);
  }, [loading, currentRoute]);

  useEffect(() => {
    const handleRouteChange = () => {
      const nextRoute = resolveCurrentRoute();
      setCurrentRoute(nextRoute);
      if (nextRoute !== 'home') {
        setLoading(false);
      }
    };
    
    handleRouteChange();
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  if (currentRoute === 'cart') {
    return <Cart />;
  }
  if (currentRoute === 'checkout') {
    return <Checkout />;
  }
  if (currentRoute === 'evoluir') {
    return <EvoluirLanding />;
  }
  if (currentRoute === 'products' || currentRoute === 'evofills' || currentRoute === 'evobottles') {
    return <Products />;
  }



  return (
    <>
      {/* Noise Texture layer */}
      <Noise opacity={0.03} />

      {/* Loading Overlay */}
      {loading && (
        <div id="loading-overlay">
          <ButterflyLogo loop className="loading-butterfly" />
          <div className="loading-logo">Evoluir</div>
          <div className="loading-bar-container">
            <div className="loading-bar" style={{ width: `${percent}%` }} />
          </div>
        </div>
      )}

      {/* Main Page Content */}
      <div id="page" style={{ opacity: loading ? 0 : 1, transition: 'opacity 1s ease' }}>
        
        {/* Fixed Iridescence Background */}
        <div
          ref={iridescenceRef}
          style={{
            position: 'fixed',
            inset: 0,
            width: '100%',
            height: '100vh',
            pointerEvents: 'none',
            zIndex: 1,
            opacity: 0,
          }}
        >
          <Iridescence />
        </div>

        {/* Navigation — Celestial Horizon */}
        <nav
          className="luxury-nav nav-horizon"
          style={hasRevealPlayed ? {} : { opacity: 0, transform: 'translateY(-10px)' }}
        >
          <div className="nav-horizon-brand">
            <NavLogo href="#" ariaLabel="Evoluir Home" />
          </div>

          <div className="nav-horizon-right">
            <div className="nav-horizon-center">
              <a
                href={getAppUrl('evoluir')}
                className="nav-waitlist-link"
                onClick={() => saveNavigationSource()}
              >
                <img
                  src={iconWaitlist}
                  alt=""
                  aria-hidden="true"
                  style={{ height: '15px', width: 'auto', display: 'block', objectFit: 'contain' }}
                />
                <span>Join Waitlist</span>
              </a>
              <a
                href={getAppUrl('products')}
                className="nav-shop-link"
                onClick={() => saveNavigationSource()}
              >
                Shop
              </a>
            </div>

            <div className="nav-actions-cluster nav-horizon-utility">
              <CartNavButton />
              <AuthNavButton />
            </div>
          </div>
        </nav>

        {/* Reveal Video Intro Section (New Hero Landing) */}
        <section id="reveal-intro">
          <div className="reveal-intro-container">
            <video
              src={revealVideo}
              autoPlay
              loop
              muted
              playsInline
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                position: 'absolute',
                top: 0,
                left: 0,
                zIndex: 1,
                opacity: 0.45,
              }}
            />
            {/* Soft overlay gradient to blend with the nearly black site theme */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to bottom, #050505 0%, transparent 15%, transparent 85%, #050505 100%)',
                zIndex: 2,
                pointerEvents: 'none',
              }}
            />
            <div className="reveal-intro-content" style={{ zIndex: 3 }}>
              <div className="reveal-intro-label" style={hasRevealPlayed ? {} : { opacity: 0, transform: 'translateY(20px)' }}>
                <ShinyText text="introducing" speed={2.5} color="#88888b" shineColor="#ffffff" spread={90} />
              </div>
              <h2 className="reveal-intro-title" style={hasRevealPlayed ? {} : { opacity: 0, transform: 'translateY(20px)' }}>
                <ShinyText text="EVOAIR" speed={3} color="#99999c" shineColor="#ffffff" spread={120} />
              </h2>
              <div className="reveal-intro-subtitle" style={hasRevealPlayed ? {} : { opacity: 0, transform: 'translateY(20px)' }}>
                DEBUT OF THE STARCAST COLLECTION
              </div>
            </div>
            <div id="scroll-hint" style={{ opacity: 0 }}>
              <div className="scroll-hint-text">Discover</div>
              <div className="scroll-line" />
            </div>
          </div>
        </section>

        {/* Airflow Section — Editorial Luxury Layout */}
        <section id="airflow">
          <div className="container af-container-split" style={{ display: 'flex', flexDirection: 'row', gap: 'clamp(40px, 6vw, 80px)', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* Left: Image */}
            <div className="af-col-image" style={{ flex: '0 0 40%', maxWidth: '440px' }}>
              <img 
                src={girlDither} 
                alt="Evo Air Experience" 
                style={{ 
                  width: '100%', 
                  borderRadius: '16px', 
                  opacity: 0.85,
                  WebkitMaskImage: 'radial-gradient(ellipse at center, black 65%, transparent 100%)',
                  maskImage: 'radial-gradient(ellipse at center, black 65%, transparent 100%)',
                  display: 'block'
                }} 
                className="scroll-reveal-el" 
              />
            </div>

            {/* Right: Editorial Typography */}
            <div className="af-col-text af-editorial-right">
              <div className="af-editorial-glow" aria-hidden="true" />
              <div className="af-editorial-stack">
                <div className="af-kicker-group af-reveal">
                  <span className="af-kicker">DESIGNED FOR</span>
                  <h2 className="af-display-word">SKIN.</h2>
                </div>

                <div className="af-kicker-group af-reveal">
                  <span className="af-kicker">PERFECTED BY</span>
                  <h2 className="af-display-word">
                    AIR<span className="af-accent-dot">.</span>
                  </h2>
                </div>
              </div>

              <div className="af-divider-line af-reveal" aria-hidden="true" />

              <p className="af-body af-editorial-body af-reveal">
                Precision-controlled micro-mist delivers foundation at the exact pressure your skin requires.
              </p>

              <a
                href={getAppUrl('evoluir')}
                className="af-waitlist-link af-reveal"
                onClick={() => saveNavigationSource()}
              >
                <span>JOIN THE WAITLIST</span>
                <span className="af-waitlist-line" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* Philosophy Section Removed */}

        {/* Technology Section */}
        <section id="technology">
          <div className="container">
            <div className="tech-header">
              <h2 className="tech-headline scroll-reveal-el">
                <TextReveal>Engineered to</TextReveal><br />
                <TextReveal><em>disappear.</em></TextReveal>
              </h2>
            </div>
            {/* Desktop Masonry Grid */}
            <div className="tech-masonry-desktop">
              <Masonry columns={2} gap={24}>
                <div className="tech-stat">
                  <div className="tech-stat-value">38<span className="tech-stat-unit">dB</span></div>
                  <div className="tech-stat-label">Near-silent operation</div>
                </div>
                <div className="tech-stat">
                  <div className="tech-stat-value">60<span className="tech-stat-unit">mins</span></div>
                  <div className="tech-stat-label">Full charge autonomy</div>
                </div>
                <div className="tech-stat">
                  <div className="tech-stat-value">Dual<span className="tech-stat-unit">Flow</span></div>
                  <div className="tech-stat-label">Air & formula precision controller</div>
                </div>
                <div className="tech-stat">
                  <div className="tech-stat-value">3<span className="tech-stat-unit">mins</span></div>
                  <div className="tech-stat-label">To flawless finish</div>
                </div>
              </Masonry>
            </div>

            {/* Mobile 2×2 Specification Grid */}
            <div className="tech-specs-mobile-grid" aria-label="Product specifications">
              <div className="tech-spec-mobile-card">
                <div className="tech-spec-mobile-value">38<span className="tech-spec-mobile-unit">dB</span></div>
                <div className="tech-spec-mobile-label">Near-silent operation</div>
              </div>
              <div className="tech-spec-mobile-card">
                <div className="tech-spec-mobile-value">60<span className="tech-spec-mobile-unit">mins</span></div>
                <div className="tech-spec-mobile-label">Full charge autonomy</div>
              </div>
              <div className="tech-spec-mobile-card">
                <div className="tech-spec-mobile-value">3<span className="tech-spec-mobile-unit">mins</span></div>
                <div className="tech-spec-mobile-label">To flawless finish</div>
              </div>
              <div className="tech-spec-mobile-card">
                <div className="tech-spec-mobile-value">Dual<span className="tech-spec-mobile-unit">Flow</span></div>
                <div className="tech-spec-mobile-label">Air &amp; formula precision controller</div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing">
          <div className="container scroll-reveal-el">
            <div className="pricing-headline">
              <span className="pricing-headline-line">Designed in <span style={{ color: 'var(--accent)' }}>India.</span></span>
              <span className="pricing-headline-line">Built for the <span style={{ color: 'var(--accent)' }}>world.</span></span>
            </div>

            <div className="pricing-visual-centered pricing-trio-wrap">
              <div className="pricing-trio-stage" aria-label="Evo-Air product system">
                <a
                  href={`${getAppUrl('products')}#evoair`}
                  className="trio-item trio-item--evoair"
                  aria-label="Buy Evo-Air"
                  onClick={() => saveNavigationSource()}
                >
                  <img src={trioEvoAir} alt="Evo-Air Device" draggable="false" />
                  <span className="trio-label">Evo-Air</span>
                </a>
                <a
                  href={`${getAppUrl('products')}#evomix`}
                  className="trio-item trio-item--evomix"
                  aria-label="Buy EvoMix"
                  onClick={() => saveNavigationSource()}
                >
                  <img src={trioEvoMix} alt="EvoMix Refillable Head" draggable="false" />
                  <span className="trio-label">EvoMix</span>
                </a>
                <a
                  href={`${getAppUrl('products')}#evofills`}
                  className="trio-item trio-item--evofills"
                  aria-label="Buy Evo-Fills"
                  onClick={() => saveNavigationSource()}
                >
                  <img src={trioEvoFills} alt="Evo-Fills Capsule" draggable="false" />
                  <span className="trio-label">Evo-Fills</span>
                </a>
              </div>
            </div>

            <div className="pricing-bottom-actions">
              <div className="ck-price-block" style={{ marginBottom: '24px' }}>
                <span className="ck-price">₹14,999</span>
                <span className="ck-price-note">Includes Device, Charging Cable, Case & EvoMix · Free shipping</span>
              </div>
              <div className="pricing-actions">
                <MagneticButton
                  href={getAppUrl('products')}
                  className="btn-primary"
                  onClick={() => saveNavigationSource()}
                >
                  Buy Now
                </MagneticButton>
              </div>
            </div>
          </div>
        </section>

        {/* Full Size Black Hole Footer */}
        <footer
          className="black-hole-footer"
          style={{
            position: 'relative',
            width: '100%',
            height: 'clamp(520px, 72vh, 800px)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            overflow: 'hidden',
            padding: 0,
            background: 'transparent',
            borderTop: 'none',
          }}
        >
          <div
            className="black-hole-stage"
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}
          >
            <BlackHole />
          </div>
          {/* Seamless gradient and blur fade transition from the 3D model section */}
          <div className="black-hole-top-fade" aria-hidden="true" />
          <div className="footer-content" style={{ position: 'relative', zIndex: 10, width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '40px 50px', background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)', pointerEvents: 'none' }}>
            <div className="footer-copy" style={{ flex: 1, textAlign: 'left', alignSelf: 'center' }}>© 2026 Evoluir.<br className="mobile-only" /> All rights reserved.</div>
            <div className="footer-logo" style={{ color: '#ffffff', flex: 1, textAlign: 'center', lineHeight: 1 }}>Evoluir</div>
            <div style={{ flex: 1 }} />
          </div>
        </footer>

      </div>
    </>
  );
};

const App = () => (
  <AuthProvider>
    <MainApp />
  </AuthProvider>
);

export default App;
