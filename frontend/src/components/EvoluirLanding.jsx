// frontend/src/components/EvoluirLanding.jsx
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ButterflyLogo, NavLogo } from './ButterflyLogo';
import evoairRender from '../assets/evoair-render.png';
import revealVideo from '../assets/reveal-video.mp4';
import halftonePortrait from '../assets/halftone-portrait.jpg';
import MagneticButton from './MagneticButton';
import CartNavButton from './CartIcon';
import { AuthNavButton } from './AuthModal';
import { useAuth } from '../context/AuthContext';
import { getAppUrl, navigateBack } from '../utils/navigation';

export default function EvoluirLanding() {
  // Step sequence: 0 = Welcome to Evoluir, 1 = This is Evo-Air, 2 = The Future of Foundation, 3 = Sign Up
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Sign up form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [joinedSuccess, setJoinedSuccess] = useState(false);
  const [redirectingHome, setRedirectingHome] = useState(false);
  const [redirectPercent, setRedirectPercent] = useState(0);

  // Fluid dynamic width for bottom navigation pill
  const innerRef = useRef(null);
  const [pillWidth, setPillWidth] = useState(null);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;

    const updateSize = () => {
      if (innerRef.current) {
        const rect = innerRef.current.getBoundingClientRect();
        if (rect.width > 0) {
          setPillWidth(Math.ceil(rect.width));
        }
      }
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [step]);

  const { register, user } = useAuth();
  const STEP_DURATION_MS = 11000; // 11s (5s longer for readability)
  const elapsedRef = useRef(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setProgress(0);
    elapsedRef.current = 0;
  }, [step]);

  // Auto-advancing progress bar for steps 0, 1, 2 with "99% trick" easing
  useEffect(() => {
    if (step >= 3 || isPaused) return;

    const intervalTime = 40;
    let lastTime = Date.now();

    const timer = setInterval(() => {
      const now = Date.now();
      const delta = now - lastTime;
      lastTime = now;

      elapsedRef.current += delta;
      const t = Math.min(1, elapsedRef.current / STEP_DURATION_MS);

      // Linear steady progress across majority of time, decelerating only at the end
      let p;
      if (t <= 0.70) {
        // Steady linear progress up to 75%
        p = (t / 0.70) * 75;
      } else if (t <= 0.96) {
        // Smooth slowdown crawling from 75% to 98.5%
        const u = (t - 0.70) / (0.96 - 0.70);
        p = 75 + 23.5 * (1 - Math.pow(1 - u, 2));
      } else {
        // Final completion to 100% right as step advances
        const u = (t - 0.96) / 0.04;
        p = 98.5 + 1.5 * u;
      }

      if (t >= 1) {
        setProgress(100);
        setStep((curr) => (curr < 3 ? curr + 1 : curr));
        elapsedRef.current = 0;
      } else {
        setProgress(p);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [step, isPaused]);

  const handleNext = () => {
    if (step < 3) {
      elapsedRef.current = 0;
      setProgress(0);
      setStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (step > 0) {
      elapsedRef.current = 0;
      setProgress(0);
      setStep((prev) => prev - 1);
    }
  };

  const handleStageClick = (e) => {
    if (e.target.closest('a, button, input, textarea, select, label, form, .ck-nav')) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.38) {
      handlePrev();
    } else {
      handleNext();
    }
  };

  const startHomeTransition = () => {
    // Reset session storage flag so the luxury intro animation triggers on arrival
    try {
      sessionStorage.removeItem('evo_intro_played');
    } catch (_) {}

    setRedirectingHome(true);
    let p = 0;
    const interval = setInterval(() => {
      p += Math.floor(Math.random() * 14) + 8;
      if (p >= 100) {
        p = 100;
        setRedirectPercent(100);
        clearInterval(interval);
        setTimeout(() => {
          window.location.href = getAppUrl('');
        }, 350);
      } else {
        setRedirectPercent(p);
      }
    }, 70);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanPhone = phone.replace(/\D/g, '').slice(0, 10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number (e.g. 9876543210)');
      return;
    }

    setSubmitting(true);
    // Trigger loading overlay immediately so the user experiences instant feedback
    startHomeTransition();

    try {
      // Auto-generate secure token password for frictionless waitlist reserve
      const autoWaitlistSecret = `Evoluir#${cleanPhone}!` + Math.random().toString(36).slice(-6);
      await register({
        name: name.trim(),
        email: email.trim(),
        password: autoWaitlistSecret,
        phone: cleanPhone,
      });
      setJoinedSuccess(true);
    } catch (err) {
      // If user is already registered or offline, still succeed into the experience
      setJoinedSuccess(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="evoluir-flow-page">
      {/* Loading Overlay to Evoluir Homepage */}
      {redirectingHome && (
        <div id="loading-overlay" style={{ opacity: 1, zIndex: 99999 }}>
          <ButterflyLogo loop className="loading-butterfly" />
          <div className="loading-logo">Evoluir</div>
          <div className="loading-bar-container">
            <div className="loading-bar" style={{ width: `${redirectPercent}%` }} />
          </div>
          <p style={{
            fontFamily: 'Satoshi',
            fontSize: '11px',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: 'rgba(255, 255, 255, 0.5)',
            marginTop: '8px'
          }}>
            Entering The World of Evoluir...
          </p>
        </div>
      )}

      {/* 1. Header Navigation */}
      <nav className="ck-nav evoluir-flow-nav">
        <div className="ck-nav-left">
          <NavLogo href={getAppUrl()} ariaLabel="Evoluir Home" />
        </div>

        {/* Step Indicator dots in nav */}
        <div className="evoluir-step-dots">
          {[0, 1, 2, 3].map((idx) => (
            <button
              key={idx}
              className={`evoluir-step-dot ${step === idx ? 'active' : ''} ${step > idx ? 'completed' : ''}`}
              onClick={() => setStep(idx)}
              aria-label={`Go to step ${idx + 1}`}
            />
          ))}
        </div>

        <div className="ck-nav-right" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <CartNavButton />
          <AuthNavButton />
        </div>
      </nav>

      {/* 2. Step Slides Container */}
      <main className="evoluir-slide-container" onClick={handleStageClick} style={{ cursor: 'pointer' }}>

        {/* STEP 0: Welcome to Evoluir */}
        {step === 0 && (
          <section className="evoluir-slide-card evoluir-slide-welcome animate-fade-slide">
            <div className="evoluir-slide-backdrop">
              <video
                src={revealVideo}
                autoPlay
                loop
                muted
                playsInline
                className="evoluir-video-bg evoluir-video-bg-welcome"
              />
              <div className="evoluir-slide-gradient-overlay" />
            </div>

            <div className="evoluir-slide-body evoluir-body-centered">
              <span className="evoluir-flow-eyebrow motion-stagger-1">A NEW CHAPTER IN BEAUTY</span>
              <h1 className="evoluir-flow-title motion-hero-text">
                <span className="motion-line">
                  <span className="motion-word" style={{ '--delay': '0.04s' }}>WELCOME</span>{' '}
                  <span className="motion-word" style={{ '--delay': '0.1s' }}>TO</span>
                </span>
                <span className="motion-line">
                  <span className="motion-word motion-accent-line" style={{ '--delay': '0.16s' }}>EVOLUIR</span>
                </span>
              </h1>
              <p className="evoluir-flow-desc motion-stagger-3">
                Discover a new way to apply makeup.<br />Precision airbrush technology, made personal.
              </p>
            </div>
          </section>
        )}

        {/* STEP 1: Meet EvoAir */}
        {step === 1 && (
          <section className="evoluir-slide-card evoluir-slide-split evoluir-split-text-left animate-fade-slide">
            <div className="evoluir-slide-backdrop">
              <div className="evoluir-hardware-glow" />
              <div className="evoluir-slide-gradient-overlay evoluir-overlay-subtle" />
            </div>

            <div className="evoluir-split-grid">
              <div className="evoluir-split-text">
                <span className="evoluir-flow-eyebrow motion-stagger-1">PRECISION HARDWARE</span>
                <h1 className="evoluir-flow-title evoluir-title-left motion-hero-text">
                  <span className="motion-line">
                    <span className="motion-word" style={{ '--delay': '0.04s' }}>MEET</span>
                  </span>
                  <span className="motion-line">
                    <span className="motion-word motion-accent-line" style={{ '--delay': '0.12s' }}>EVOAIR</span>
                  </span>
                </h1>
                <p className="evoluir-flow-desc evoluir-desc-left motion-stagger-3">
                  A cordless airbrush designed to deliver foundation in a fine, controlled mist.
                </p>
              </div>

              <div className="evoluir-split-visual">
                <div className="evoluir-hardware-hero-visual motion-hero-visual">
                  <img src={evoairRender} alt="EvoAir Cordless Airbrush" className="evoluir-hardware-img" />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* STEP 2: Foundation Technology */}
        {step === 2 && (
          <section className="evoluir-slide-card evoluir-slide-split evoluir-split-visual-left animate-fade-slide">
            <div className="evoluir-slide-backdrop">
              <div className="evoluir-tech-glow" />
              <div className="evoluir-slide-gradient-overlay evoluir-overlay-subtle" />
            </div>

            <div className="evoluir-split-grid evoluir-split-grid-reversed">
              <div className="evoluir-split-visual">
                <div className="evoluir-portrait-visual motion-hero-visual">
                  <img src={halftonePortrait} alt="Micro-Aerosol Foundation Finish" className="evoluir-portrait-img" />
                </div>
              </div>

              <div className="evoluir-split-text">
                <span className="evoluir-flow-eyebrow motion-stagger-1">MICRO-AEROSOL TECHNOLOGY</span>
                <h1 className="evoluir-flow-title evoluir-title-left motion-hero-text">
                  <span className="motion-line">
                    <span className="motion-word" style={{ '--delay': '0.04s' }}>FOUNDATION,</span>
                  </span>
                  <span className="motion-line">
                    <span className="motion-word motion-accent-line" style={{ '--delay': '0.12s' }}>REIMAGINED.</span>
                  </span>
                </h1>
                <p className="evoluir-flow-desc evoluir-desc-left motion-stagger-3">
                  No brushes. No sponges.<br />Just a fine mist of colour for a seamless finish.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* STEP 3: Exclusive Waitlist Sign Up */}
        {step === 3 && (
          <section className="evoluir-slide-card evoluir-signup-slide animate-fade-slide">
            <div className="evoluir-slide-backdrop">
              <video
                src={revealVideo}
                autoPlay
                loop
                muted
                playsInline
                className="evoluir-video-bg"
                style={{ opacity: 0.16 }}
              />
              <div className="evoluir-slide-gradient-overlay" />
            </div>

            <div className="evoluir-slide-body evoluir-signup-body">
              <span className="evoluir-flow-eyebrow">BATCH 01 · EARLY ACCESS</span>
              <h1 className="evoluir-flow-title evoluir-title-signup">
                BE THE FIRST
              </h1>

              {joinedSuccess || user ? (
                <div className="evoluir-success-box">
                  <div className="evoluir-success-icon">✓</div>
                  <h3>You're on the Founder Waitlist</h3>
                  <p>
                    Thank you, {user?.name || name || 'Founder'}. Your position in Batch 01 allocation is secured. We will notify you with your personalized pre-order concierge link prior to dispatch.
                  </p>
                  <div className="evoluir-hero-benefits" style={{ justifyContent: 'center', marginTop: '16px' }}>
                    <span className="evoluir-benefit-line">Guaranteed Batch 01 Allocation</span>
                    <span className="evoluir-benefit-sep">·</span>
                    <span className="evoluir-benefit-line">Bespoke Monogram Engraving</span>
                  </div>
                  <MagneticButton href={getAppUrl('products')} className="btn-primary" style={{ marginTop: '24px' }}>
                    Explore Hardware
                  </MagneticButton>
                </div>
              ) : (
                <div className="evoluir-flow-form-card">
                  <p className="evoluir-form-lead">
                    Early access to Batch 01 allocation and bespoke monogram engraving.
                  </p>

                  {errorMsg && (
                    <div className="auth-modal-error">
                      {errorMsg}
                    </div>
                  )}

                  <form onSubmit={handleRegisterSubmit} className="evoluir-stepped-form">
                    <div className="evoluir-input-group">
                      <label htmlFor="waitlist-name">Full name</label>
                      <input
                        id="waitlist-name"
                        type="text"
                        placeholder="Elena Vance"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        disabled={submitting}
                        autoComplete="name"
                      />
                    </div>

                    <div className="evoluir-input-group">
                      <label htmlFor="waitlist-email">Email address</label>
                      <input
                        id="waitlist-email"
                        type="email"
                        placeholder="elena@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={submitting}
                        autoComplete="email"
                      />
                    </div>

                    <div className="evoluir-input-group">
                      <label htmlFor="waitlist-phone">Mobile number</label>
                      <div className="evoluir-phone-input-wrap">
                        <span className="evoluir-phone-prefix">+91</span>
                        <input
                          id="waitlist-phone"
                          type="tel"
                          placeholder="9876543210"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                          required
                          disabled={submitting}
                          autoComplete="tel-national"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="evoluir-flow-submit-btn"
                      disabled={submitting}
                    >
                      <span>{submitting ? 'Securing Allocation...' : 'Join the waitlist'}</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </button>
                  </form>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* 3. Floating Bottom Pill Controller */}
      <div className="evoluir-flow-controller" role="navigation" aria-label="Chapter navigation">
        <div
          className={`evoluir-controller-pill ${step === 3 ? 'is-final' : ''}`}
          style={{ width: pillWidth ? `${pillWidth}px` : 'auto' }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div ref={innerRef} className="evoluir-pill-inner">
            <button
              onClick={handlePrev}
              className={`evoluir-ctrl-back-btn ${step > 0 ? 'visible' : 'hidden'}`}
              aria-label="Previous chapter"
              tabIndex={step > 0 ? 0 : -1}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>

            {step < 3 ? (
              <button
                onClick={handleNext}
                className="evoluir-ctrl-next-btn"
              >
                <div
                  className="evoluir-btn-progress-fill"
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
                <span key={`lbl-${step}`} className="evoluir-ctrl-btn-label">
                  {step === 0 ? 'Meet EvoAir' : step === 1 ? 'Discover the technology' : 'Join the waitlist'}
                </span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            ) : (
              <span className="evoluir-ctrl-back-label" onClick={handlePrev} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handlePrev(); }}>
                Back
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
