// frontend/src/components/EvoluirLanding.jsx
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import newLogo from '../assets/new-logo.png';
import evoairRender from '../assets/evoair-render.png';
import revealVideo from '../assets/reveal-video.mp4';
import airflowSprayVideo from '../assets/airflow-spray.mp4';
import portrait1 from '../assets/portrait1.png';
import MagneticButton from './MagneticButton';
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
          setPillWidth(Math.ceil(rect.width) + 2); // 2px for border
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

      // "99% trick" non-linear curve:
      // - Rapid burst to 50% in first ~3s for quick feedback
      // - Steady glide from 50% to 88%
      // - Asymptotic slowdown / linger near 98-99%
      // - Final completion to 100% right as it transitions
      let p;
      if (t <= 0.28) {
        const u = t / 0.28;
        p = 50 * (1 - Math.pow(1 - u, 2));
      } else if (t <= 0.75) {
        const u = (t - 0.28) / (0.75 - 0.28);
        p = 50 + 38 * Math.pow(u, 0.85);
      } else if (t <= 0.95) {
        const u = (t - 0.75) / (0.95 - 0.75);
        p = 88 + 10.5 * (1 - Math.pow(1 - u, 2));
      } else {
        const u = (t - 0.95) / 0.05;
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
          <img
            src={newLogo}
            alt="Evoluir Logo"
            style={{
              width: '64px',
              height: '64px',
              objectFit: 'contain',
              filter: 'brightness(0) invert(1)',
              marginBottom: '10px',
              animation: 'loadLogoFade 0.8s ease forwards',
            }}
          />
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
          <a href={getAppUrl()} className="nav-logo" aria-label="Evoluir Home">
            <img src={newLogo} alt="Evoluir Butterfly Logo" className="nav-logo-img" />
          </a>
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

        <div className="ck-nav-right">
          <AuthNavButton />
        </div>
      </nav>

      {/* 2. Step Slides Container */}
      <main className="evoluir-slide-container">

        {/* STEP 0: Welcome to Evoluir */}
        {step === 0 && (
          <section className="evoluir-slide-card animate-fade-slide">
            <div className="evoluir-slide-backdrop">
              <video
                src={revealVideo}
                autoPlay
                loop
                muted
                playsInline
                className="evoluir-video-bg"
              />
              <div className="evoluir-slide-gradient-overlay" />
            </div>

            <div className="evoluir-slide-body">
              <span className="evoluir-flow-eyebrow motion-stagger-1">A NEW CHAPTER IN BEAUTY</span>
              <h1 className="evoluir-flow-title motion-hero-text">
                <span className="motion-line">
                  <span className="motion-word" style={{ '--delay': '0.05s' }}>WELCOME</span>{' '}
                  <span className="motion-word" style={{ '--delay': '0.12s' }}>TO</span>
                </span>
                <span className="motion-line">
                  <span className="motion-word motion-glow" style={{ '--delay': '0.2s' }}>EVOLUIR</span>
                </span>
              </h1>
              <p className="evoluir-flow-desc motion-stagger-3">
                Where high horology precision converges with clean dermatological science. A sanctuary of touchless perfection crafted for the modern visionary.
              </p>
            </div>
          </section>
        )}

        {/* STEP 1: This is Evo-Air */}
        {step === 1 && (
          <section className="evoluir-slide-card animate-fade-slide">
            <div className="evoluir-slide-backdrop">
              <div className="evoluir-hardware-glow" />
              <div className="evoluir-slide-gradient-overlay" />
            </div>

            <div className="evoluir-slide-body">
              <div className="evoluir-hardware-hero-visual motion-hero-visual">
                <img src={evoairRender} alt="Evo-Air Hardware" className="evoluir-hardware-img" />
              </div>
              <span className="evoluir-flow-eyebrow motion-stagger-1">PRECISION HARDWARE</span>
              <h1 className="evoluir-flow-title motion-hero-text">
                <span className="motion-line">
                  <span className="motion-word" style={{ '--delay': '0.05s' }}>THIS</span>{' '}
                  <span className="motion-word" style={{ '--delay': '0.12s' }}>IS</span>
                </span>
                <span className="motion-line">
                  <span className="motion-word motion-glow" style={{ '--delay': '0.2s' }}>EVOAIR</span>
                </span>
              </h1>
              <p className="evoluir-flow-desc motion-stagger-3">
                Our flagship cordless airbrush device. Using patented micro-mist technology to atomize makeup into a weightless, flawless finish.
              </p>
            </div>
          </section>
        )}

        {/* STEP 2: The Future of Foundation */}
        {step === 2 && (
          <section className="evoluir-slide-card animate-fade-slide">
            <div className="evoluir-slide-backdrop">
              <video
                src={airflowSprayVideo}
                autoPlay
                loop
                muted
                playsInline
                className="evoluir-video-bg"
                style={{ opacity: 0.28 }}
              />
              <div className="evoluir-slide-gradient-overlay" />
            </div>

            <div className="evoluir-slide-body">
              <div className="evoluir-portrait-visual motion-hero-visual">
                <img src={portrait1} alt="Flawless Skin" className="evoluir-portrait-img" />
              </div>
              <span className="evoluir-flow-eyebrow motion-stagger-1">MICRO-AEROSOL ATOMIZATION</span>
              <h1 className="evoluir-flow-title motion-hero-text">
                <span className="motion-line">
                  <span className="motion-word" style={{ '--delay': '0.05s' }}>THE</span>{' '}
                  <span className="motion-word" style={{ '--delay': '0.1s' }}>FUTURE</span>{' '}
                  <span className="motion-word" style={{ '--delay': '0.15s' }}>OF</span>
                </span>
                <span className="motion-line">
                  <span className="motion-word motion-glow" style={{ '--delay': '0.22s' }}>FOUNDATION</span>
                </span>
              </h1>
              <p className="evoluir-flow-desc motion-stagger-3">
                No brushes, no sponges, zero friction. 0.3 micron micro-particles fuse seamlessly with skin keratin for an undetectable, second-skin luminous finish that lasts 18 hours.
              </p>
            </div>
          </section>
        )}

        {/* STEP 3: Exclusive Waitlist Sign Up */}
        {step === 3 && (
          <section className="evoluir-slide-card animate-fade-slide evoluir-signup-slide">
            <div className="evoluir-slide-backdrop">
              <video
                src={revealVideo}
                autoPlay
                loop
                muted
                playsInline
                className="evoluir-video-bg"
                style={{ opacity: 0.22 }}
              />
              <div className="evoluir-slide-gradient-overlay" />
            </div>

            <div className="evoluir-slide-body evoluir-signup-body">
              <span className="evoluir-flow-eyebrow">BATCH 01 PRIVILEGED ACCESS</span>
              <h1 className="evoluir-flow-title" style={{ marginBottom: '8px' }}>
                JOIN THE WAITLIST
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
                    Limited to 500 numbered units for global founders and early adopters. Members receive guaranteed first delivery and custom personalization.
                  </p>

                  <div className="evoluir-hero-benefits" style={{ justifyContent: 'center', marginBottom: '20px' }}>
                    <span className="evoluir-benefit-line">Guaranteed Batch 01 Allocation</span>
                    <span className="evoluir-benefit-sep">·</span>
                    <span className="evoluir-benefit-line">Bespoke Monogram Engraving</span>
                  </div>

                  {errorMsg && (
                    <div className="auth-modal-error">
                      {errorMsg}
                    </div>
                  )}

                  <form onSubmit={handleRegisterSubmit} className="evoluir-stepped-form">
                    <div className="auth-input-group">
                      <label>Full Name</label>
                      <input
                        type="text"
                        placeholder="Elena Vance"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    <div className="auth-input-group">
                      <label>Email Address</label>
                      <input
                        type="email"
                        placeholder="elena@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    <div className="auth-input-group">
                      <label>Mobile Number (India +91)</label>
                      <div className="auth-phone-input-wrap">
                        <span className="auth-phone-prefix">+91</span>
                        <input
                          type="tel"
                          placeholder="9876543210"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                          required
                          disabled={submitting}
                          style={{ border: 'none', background: 'transparent' }}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="evoluir-flow-submit-btn"
                      disabled={submitting}
                    >
                      <span>{submitting ? 'Securing Allocation...' : "Let's Evolve"}</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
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
      <div className="evoluir-flow-controller" role="navigation" aria-label="Slide navigation">
        <div
          className="evoluir-controller-pill"
          style={{ width: pillWidth ? `${pillWidth}px` : 'auto' }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Progress bar track filling left-to-right */}
          {step < 3 && (
            <div
              className="evoluir-ctrl-progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          )}

          <div ref={innerRef} className="evoluir-pill-inner">
            <button
              onClick={handlePrev}
              className={`evoluir-ctrl-back-btn ${step > 0 ? 'visible' : 'hidden'}`}
              aria-label="Previous page"
              tabIndex={step > 0 ? 0 : -1}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>

            <div className="evoluir-ctrl-step-text">
              <span key={`num-${step}`} className="evoluir-step-num">{step + 1}</span> / <span>4</span>
            </div>

            {step < 3 ? (
              <button
                onClick={handleNext}
                className="evoluir-ctrl-next-btn"
              >
                <span key={`lbl-${step}`} className="evoluir-ctrl-btn-label">
                  {step === 0 ? 'This is Evoair' : step === 1 ? 'Future of Foundation' : 'Pre-Order Waitlist'}
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            ) : (
              <div className="evoluir-ctrl-done-text">
                Final Step · Founder Access
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
