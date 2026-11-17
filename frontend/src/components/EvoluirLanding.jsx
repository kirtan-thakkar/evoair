// frontend/src/components/EvoluirLanding.jsx
import React, { useState } from 'react';
import newLogo from '../assets/new-logo.png';
import evoairRender from '../assets/evoair-render.png';
import revealVideo from '../assets/reveal-video.mp4';
import girlDither from '../assets/girl dither.jpg';
import texture1 from '../assets/texture1.png';
import ShinyText from './ShinyText';
import MagneticButton from './MagneticButton';
import { AuthModal, AuthNavButton } from './AuthModal';
import { getAppUrl, navigateBack } from '../utils/navigation';

export default function EvoluirLanding() {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register');
  const [submittedWaitlist, setSubmittedWaitlist] = useState(false);
  const [quickEmail, setQuickEmail] = useState('');

  const openSignUp = () => {
    setAuthMode('register');
    setIsAuthOpen(true);
  };

  const handleQuickWaitlist = (e) => {
    e.preventDefault();
    if (!quickEmail.trim()) return;
    openSignUp();
  };

  return (
    <div className="evoluir-page">
      {/* 1. Fixed Top Luxury Navigation */}
      <nav className="ck-nav evoluir-nav">
        <div className="ck-nav-left">
          <a
            href={getAppUrl()}
            onClick={(e) => {
              e.preventDefault();
              navigateBack('/');
            }}
            className="ck-back-btn"
            aria-label="Back to home"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </a>
          <a href={getAppUrl()} className="nav-logo" aria-label="Evoluir Home">
            <img src={newLogo} alt="Evoluir Butterfly Logo" className="nav-logo-img" />
          </a>
          <span className="evoluir-badge">Private Allocation · Batch 01</span>
        </div>

        <div className="nav-right evoluir-nav-right">
          <MagneticButton
            href={getAppUrl('products')}
            className="nav-btn-browse"
          >
            Explore Hardware
          </MagneticButton>
          <AuthNavButton />
          <MagneticButton
            onClick={openSignUp}
            className="evoluir-nav-cta"
          >
            Request Access
          </MagneticButton>
        </div>
      </nav>

      {/* 2. Hero Presentation */}
      <section className="evoluir-hero-section">
        {/* Atmospheric Video Background */}
        <div className="evoluir-video-backdrop">
          <video
            src={revealVideo}
            autoPlay
            loop
            muted
            playsInline
            className="evoluir-bg-video"
          />
          <div className="evoluir-video-overlay" />
        </div>

        <div className="evoluir-hero-content">
          <div className="evoluir-pill-label">
            <span className="evoluir-pulse-dot" />
            <ShinyText text="EXCLUSIVE SOCIAL ACCESS · BATCH 01 ALLOCATION" speed={2.5} color="#a0a0a5" shineColor="#ffffff" spread={80} />
          </div>

          <h1 className="evoluir-hero-title">
            EVOLUIR
          </h1>

          <p className="evoluir-hero-subtitle">
            The next paradigm in micro-mist atomization. Sculpted in precision aerospace-grade titanium, calibrated for imperceptible skin feel.
          </p>

          {/* Social Proof + Quick Action Bar */}
          <div className="evoluir-cta-card">
            <div className="evoluir-cta-inner">
              <div className="evoluir-cta-text">
                <span className="evoluir-cta-tag">Pre-Order Tier 01</span>
                <h3>Join the Private Waitlist</h3>
                <p>Limited to 500 numbered units for global founders and early adopters. Members receive guaranteed first delivery, priority refills, and private concierge setup.</p>
              </div>

              <form onSubmit={handleQuickWaitlist} className="evoluir-quick-form">
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={quickEmail}
                  onChange={(e) => setQuickEmail(e.target.value)}
                  className="evoluir-quick-input"
                  required
                />
                <button type="submit" className="evoluir-primary-cta">
                  <span>Sign Up for Access</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              </form>

              <div className="evoluir-social-metrics">
                <div className="evoluir-metric-item">
                  <strong>3,840+</strong>
                  <span>Waitlist Inquiries</span>
                </div>
                <div className="evoluir-metric-divider" />
                <div className="evoluir-metric-item">
                  <strong>Batch 01</strong>
                  <span>500 Serialized Units</span>
                </div>
                <div className="evoluir-metric-divider" />
                <div className="evoluir-metric-item">
                  <strong>Q1 2027</strong>
                  <span>Worldwide Dispatch</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Hardware Showcase Grid */}
      <section className="evoluir-features-section">
        <div className="evoluir-section-header">
          <span className="evoluir-section-eyebrow">Aesthetic & Engineering</span>
          <h2 className="evoluir-section-title">Designed for Quiet Dominance</h2>
          <p className="evoluir-section-desc">
            Bridging luxury horology craftsmanship with high-frequency microfluidics. Every curve is balanced to rest weightless in the hand.
          </p>
        </div>

        <div className="evoluir-grid-3">
          {/* Card 1 */}
          <div className="evoluir-card">
            <div className="evoluir-card-image-wrap">
              <img src={evoairRender} alt="Evo-Air Device" className="evoluir-card-img" />
              <div className="evoluir-card-shine" />
            </div>
            <div className="evoluir-card-body">
              <span className="evoluir-card-num">01 / ACOUSTICS</span>
              <h4>Whisper Delivery</h4>
              <p>Under 22 dB whisper-quiet ultrasonic propulsion gives you discrete, touchless application anywhere.</p>
            </div>
          </div>

          {/* Card 2 */}
          <div className="evoluir-card">
            <div className="evoluir-card-image-wrap">
              <img src={girlDither} alt="Skin Integration" className="evoluir-card-img evoluir-dither" />
              <div className="evoluir-card-shine" />
            </div>
            <div className="evoluir-card-body">
              <span className="evoluir-card-num">02 / FLUIDICS</span>
              <h4>0.3 Micron Aerosol</h4>
              <p>Engineered droplet dispersion penetrates the barrier with zero pooling, residue, or tacky finish.</p>
            </div>
          </div>

          {/* Card 3 */}
          <div className="evoluir-card">
            <div className="evoluir-card-image-wrap">
              <img src={texture1} alt="Materiality" className="evoluir-card-img" />
              <div className="evoluir-card-shine" />
            </div>
            <div className="evoluir-card-body">
              <span className="evoluir-card-num">03 / FINISH</span>
              <h4>Grade 5 Titanium</h4>
              <p>Dual-anodized monocoque chassis hand-finished in ultra-low reflection obsidian and starcast tints.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Pre-Order Privileges Banner */}
      <section className="evoluir-privilege-section">
        <div className="evoluir-privilege-card">
          <div className="evoluir-privilege-left">
            <span className="evoluir-section-eyebrow">Waitlist Privileges</span>
            <h3 className="evoluir-privilege-title">Why Reserve Ahead?</h3>
            <ul className="evoluir-privilege-list">
              <li>
                <div className="evoluir-bullet-icon">✓</div>
                <div>
                  <strong>Guaranteed Batch 01 Allocation:</strong> Direct access before open retail release.
                </div>
              </li>
              <li>
                <div className="evoluir-bullet-icon">✓</div>
                <div>
                  <strong>Complimentary Starter Fills:</strong> Includes 2 signature Evo-Fills formulated for immediate pairing.
                </div>
              </li>
              <li>
                <div className="evoluir-bullet-icon">✓</div>
                <div>
                  <strong>Bespoke Laser Engraving:</strong> Complimentary custom monogramming on the titanium collar.
                </div>
              </li>
              <li>
                <div className="evoluir-bullet-icon">✓</div>
                <div>
                  <strong>Lifetime VIP Concierge:</strong> Free express servicing and priority replacement cartridges.
                </div>
              </li>
            </ul>
          </div>

          <div className="evoluir-privilege-right">
            <div className="evoluir-countdown-box">
              <span className="evoluir-countdown-tag">RESERVATION STATUS</span>
              <div className="evoluir-tier-display">Batch 01 / 82% Reserved</div>
              <div className="evoluir-progress-track">
                <div className="evoluir-progress-fill" style={{ width: '82%' }} />
              </div>
              <p className="evoluir-countdown-note">Only 90 allocations remaining before registration shifts to Batch 02 waiting queues.</p>
              <button onClick={openSignUp} className="evoluir-reserve-btn">
                Lock in My Pre-Order Reservation
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Minimal Editorial Footer */}
      <footer className="evoluir-footer">
        <div className="evoluir-footer-left">
          <div className="footer-logo">Evoluir</div>
          <p>© 2026 Evoluir Technologies Inc. All rights reserved.</p>
        </div>
        <div className="evoluir-footer-links">
          <a href={getAppUrl('products')}>Explore Products</a>
          <a href={getAppUrl('#technology')}>The Tech</a>
          <button onClick={openSignUp} className="evoluir-text-btn">Join Waitlist</button>
        </div>
      </footer>

      {/* 6. Integrated Authentication / Sign Up Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        initialMode={authMode}
        onSuccess={() => {
          setSubmittedWaitlist(true);
          setIsAuthOpen(false);
        }}
      />
    </div>
  );
}
