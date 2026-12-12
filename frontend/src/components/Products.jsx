import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Layout from './Layout';
import MagneticButton from './MagneticButton';
import CartNavButton from './CartIcon';
import { AuthNavButton } from './AuthModal';
import BlackHole from './BlackHole';
import { NavLogo } from './ButterflyLogo';
import evoairRender from '../assets/evoair-render.png';
import evofillShell from '../assets/evofill-shell.png';
import evofillWindowShading from '../assets/evofill-window-shading.png';
import heroCapsules from '../assets/hero-capsules.png';
import { addToCart } from '../utils/cart';
import texture1 from '../assets/texture1.png';
import portrait1 from '../assets/portrait1.png';
import spray1 from '../assets/spray1.png';
import texture2 from '../assets/texture2.png';
import { defaultShadeByFormula, fillFormulas } from '../data/productOptions';
import { navigateBack, getAppUrl } from '../utils/navigation';

const evoDropsShellModules = import.meta.glob('../assets/evodrops-frames/shell_*.webp', {
  eager: true,
  import: 'default',
});
const evoDropsShadingModules = import.meta.glob('../assets/evodrops-frames/shading_*.webp', {
  eager: true,
  import: 'default',
});
const evoDropsShellUrls = Object.keys(evoDropsShellModules)
  .sort()
  .map((key) => evoDropsShellModules[key]);
const evoDropsShadingUrls = Object.keys(evoDropsShadingModules)
  .sort()
  .map((key) => evoDropsShadingModules[key]);

const evoDropsAssetCache = [];
let evoDropsPreloaded = false;

function preloadEvoDropsAssets(onReady) {
  if (typeof window === 'undefined') return;
  if (evoDropsPreloaded) {
    if (evoDropsAssetCache[0]?.shell?.complete && evoDropsAssetCache[0]?.shading?.complete && onReady) {
      onReady();
    }
    return;
  }
  evoDropsPreloaded = true;
  evoDropsShellUrls.forEach((shellSrc, idx) => {
    const shell = new Image();
    shell.decoding = 'async';
    shell.src = shellSrc;
    const shading = new Image();
    shading.decoding = 'async';
    shading.src = evoDropsShadingUrls[idx] || '';

    const notifyIfReady = () => {
      if (idx === 0 && shell.complete && shading.complete && onReady) {
        onReady();
      }
    };
    shell.onload = () => {
      shell.decode?.().catch(() => {});
      notifyIfReady();
    };
    shading.onload = () => {
      shading.decode?.().catch(() => {});
      notifyIfReady();
    };
    evoDropsAssetCache[idx] = { shell, shading };
  });
}

function parseHexColor(hex) {
  const clean = (hex || '#d8a978').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [216, 169, 120];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

const EvoDrops360Viewer = ({ progress, onChange, shadeColor }) => {
  const canvasRef = useRef(null);
  const offscreenRef = useRef(null);
  const targetRef = useRef(progress);
  const currentRef = useRef(progress);
  const targetRgbRef = useRef(parseHexColor(shadeColor));
  const currentRgbRef = useRef(parseHexColor(shadeColor));
  const needsDrawRef = useRef(true);
  const rafRef = useRef(null);
  const returnTimeoutRef = useRef(null);
  const returnRafRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startProgress: 0 });
  const totalFrames = evoDropsShellUrls.length;

  const cancelReturnToZero = () => {
    if (returnTimeoutRef.current) {
      clearTimeout(returnTimeoutRef.current);
      returnTimeoutRef.current = null;
    }
    if (returnRafRef.current) {
      cancelAnimationFrame(returnRafRef.current);
      returnRafRef.current = null;
    }
  };

  const scheduleReturnToZero = () => {
    cancelReturnToZero();
    returnTimeoutRef.current = setTimeout(() => {
      let lastTime = performance.now();
      const step = (now) => {
        if (dragStateRef.current.active) return;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const current = targetRef.current;
        if (current <= 0.001) {
          onChange(0);
          returnRafRef.current = null;
          return;
        }
        const next = current * Math.exp(-dt * 5);
        onChange(next < 0.001 ? 0 : next);
        returnRafRef.current = requestAnimationFrame(step);
      };
      returnRafRef.current = requestAnimationFrame(step);
    }, 500);
  };

  useEffect(() => {
    return () => cancelReturnToZero();
  }, []);

  useEffect(() => {
    if (dragStateRef.current.active) {
      const jump = progress - targetRef.current;
      if (jump > 0.5) currentRef.current += 1;
      else if (jump < -0.5) currentRef.current -= 1;
    }
    targetRef.current = progress;
    needsDrawRef.current = true;
  }, [progress]);

  useEffect(() => {
    targetRgbRef.current = parseHexColor(shadeColor);
    needsDrawRef.current = true;
  }, [shadeColor]);

  useEffect(() => {
    const drawFrame = () => {
      const canvas = canvasRef.current;
      if (!canvas || totalFrames === 0) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const wrapped = ((currentRef.current % 1) + 1) % 1;
      const idx = Math.min(totalFrames - 1, Math.round(wrapped * (totalFrames - 1)));
      let entry = evoDropsAssetCache[idx];
      if (
        !entry?.shell?.complete ||
        !entry?.shading?.complete ||
        entry.shell.naturalWidth === 0 ||
        entry.shading.naturalWidth === 0
      ) {
        entry = evoDropsAssetCache[0];
        if (!entry?.shell?.complete || !entry?.shading?.complete) return;
      }

      if (!offscreenRef.current) {
        const off = document.createElement('canvas');
        off.width = 480;
        off.height = 720;
        offscreenRef.current = off;
      }
      const off = offscreenRef.current;
      const octx = off.getContext('2d');
      if (!octx) return;

      const [r, g, b] = currentRgbRef.current;
      const rgbString = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;

      octx.clearRect(0, 0, 480, 720);
      octx.globalCompositeOperation = 'source-over';
      octx.fillStyle = rgbString;
      octx.fillRect(0, 0, 480, 720);
      octx.globalCompositeOperation = 'multiply';
      octx.drawImage(entry.shading, 0, 0, 480, 720);
      octx.globalCompositeOperation = 'source-over';
      octx.drawImage(entry.shell, 0, 0, 480, 720);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(off, 0, 0, canvas.width, canvas.height);
    };

    preloadEvoDropsAssets(() => {
      needsDrawRef.current = true;
      drawFrame();
    });
    drawFrame();

    let running = true;
    const tick = () => {
      if (!running) return;
      let dirty = needsDrawRef.current;
      needsDrawRef.current = false;

      const pDiff = targetRef.current - currentRef.current;
      if (Math.abs(pDiff) > 0.0005) {
        currentRef.current += pDiff * 0.24;
        dirty = true;
      } else if (currentRef.current !== targetRef.current) {
        currentRef.current = targetRef.current;
        dirty = true;
      }

      const cRgb = currentRgbRef.current;
      const tRgb = targetRgbRef.current;
      for (let i = 0; i < 3; i += 1) {
        const cDiff = tRgb[i] - cRgb[i];
        if (Math.abs(cDiff) > 0.25) {
          cRgb[i] += cDiff * 0.14;
          dirty = true;
        } else if (cRgb[i] !== tRgb[i]) {
          cRgb[i] = tRgb[i];
          dirty = true;
        }
      }

      if (dirty) drawFrame();
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      running = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [totalFrames]);

  const handlePointerDown = (e) => {
    cancelReturnToZero();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startProgress: progress,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.active || totalFrames === 0) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const next = ((dragStateRef.current.startProgress + dx / 300) % 1 + 1) % 1;
    onChange(next);
  };

  const handlePointerEnd = () => {
    dragStateRef.current.active = false;
    scheduleReturnToZero();
  };

  const angle = Math.round(progress * 360);
  const progressPct = progress * 100;

  return (
    <div className="evomix-360">
      <div
        className="evomix-360-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <canvas
          ref={canvasRef}
          width={480}
          height={720}
          className="evodrops-360-canvas"
          aria-label={`EvoDrops 3D view at ${angle} degrees`}
        />
      </div>

      <div className="evomix-360-controls">
        <div className="evomix-360-meta">
          <span>Drag or slide to rotate</span>
          <span>{angle}°</span>
        </div>
        <input
          type="range"
          min={0}
          max={1000}
          step={1}
          value={Math.round(progress * 1000)}
          onChange={(e) => {
            cancelReturnToZero();
            onChange(Number(e.target.value) / 1000);
            scheduleReturnToZero();
          }}
          className="evomix-360-slider"
          style={{ '--slider-pct': `${progressPct}%` }}
          aria-label="Rotate EvoDrops 3D view"
        />
      </div>
    </div>
  );
};

const evoMixFrameModules = import.meta.glob('../assets/evomix-frames/*.jpg', {
  eager: true,
  import: 'default',
});
const evoMixFrames = Object.keys(evoMixFrameModules)
  .sort()
  .map((key) => evoMixFrameModules[key]);

const evoMixImageCache = [];
let evoMixPreloaded = false;

function preloadEvoMixFrames(onFirstReady) {
  if (typeof window === 'undefined') return;
  if (evoMixPreloaded) {
    if (evoMixImageCache[0]?.complete && onFirstReady) onFirstReady();
    return;
  }
  evoMixPreloaded = true;
  evoMixFrames.forEach((src, idx) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    img.onload = () => {
      img.decode?.().catch(() => {});
      if (idx === 0 && onFirstReady) onFirstReady();
    };
    evoMixImageCache[idx] = img;
  });
}

const EvoMix360Viewer = ({ progress, onChange }) => {
  const canvasRef = useRef(null);
  const targetRef = useRef(progress);
  const currentRef = useRef(progress);
  const rafRef = useRef(null);
  const returnTimeoutRef = useRef(null);
  const returnRafRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startProgress: 0 });
  const total = evoMixFrames.length;

  const cancelReturnToZero = () => {
    if (returnTimeoutRef.current) {
      clearTimeout(returnTimeoutRef.current);
      returnTimeoutRef.current = null;
    }
    if (returnRafRef.current) {
      cancelAnimationFrame(returnRafRef.current);
      returnRafRef.current = null;
    }
  };

  const scheduleReturnToZero = () => {
    cancelReturnToZero();
    returnTimeoutRef.current = setTimeout(() => {
      let lastTime = performance.now();
      const step = (now) => {
        if (dragStateRef.current.active) return;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const current = targetRef.current;
        if (current <= 0.001) {
          onChange(0);
          returnRafRef.current = null;
          return;
        }
        const next = current * Math.exp(-dt * 5);
        onChange(next < 0.001 ? 0 : next);
        returnRafRef.current = requestAnimationFrame(step);
      };
      returnRafRef.current = requestAnimationFrame(step);
    }, 500);
  };

  useEffect(() => {
    return () => cancelReturnToZero();
  }, []);

  useEffect(() => {
    if (dragStateRef.current.active) {
      const jump = progress - targetRef.current;
      if (jump > 0.5) currentRef.current += 1;
      else if (jump < -0.5) currentRef.current -= 1;
    }
    targetRef.current = progress;
  }, [progress]);

  useEffect(() => {
    const drawFrame = (p) => {
      const canvas = canvasRef.current;
      if (!canvas || total === 0) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const clamped = ((p % 1) + 1) % 1;
      const idx = Math.min(total - 1, Math.round(clamped * (total - 1)));
      const img = evoMixImageCache[idx];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }
    };

    preloadEvoMixFrames(() => drawFrame(currentRef.current));
    drawFrame(currentRef.current);

    let running = true;
    const tick = () => {
      if (!running) return;
      const diff = targetRef.current - currentRef.current;
      if (Math.abs(diff) > 0.0005) {
        currentRef.current += diff * 0.24;
        drawFrame(currentRef.current);
      } else if (currentRef.current !== targetRef.current) {
        currentRef.current = targetRef.current;
        drawFrame(currentRef.current);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      running = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [total]);

  const handlePointerDown = (e) => {
    cancelReturnToZero();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startProgress: progress,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.active || total === 0) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const next = ((dragStateRef.current.startProgress + dx / 300) % 1 + 1) % 1;
    onChange(next);
  };

  const handlePointerEnd = () => {
    dragStateRef.current.active = false;
    scheduleReturnToZero();
  };

  const angle = Math.round(progress * 360);
  const progressPct = progress * 100;

  return (
    <div className="evomix-360">
      <div
        className="evomix-360-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <canvas
          ref={canvasRef}
          width={540}
          height={706}
          className="evomix-360-img"
          aria-label={`EvoMix 3D view at ${angle} degrees`}
        />
      </div>

      <div className="evomix-360-controls">
        <div className="evomix-360-meta">
          <span>Drag or slide to rotate</span>
          <span>{angle}°</span>
        </div>
        <input
          type="range"
          min={0}
          max={1000}
          step={1}
          value={Math.round(progress * 1000)}
          onChange={(e) => {
            cancelReturnToZero();
            onChange(Number(e.target.value) / 1000);
            scheduleReturnToZero();
          }}
          className="evomix-360-slider"
          style={{ '--slider-pct': `${progressPct}%` }}
          aria-label="Rotate EvoMix 3D view"
        />
      </div>
    </div>
  );
};

// Preserved for cart and accessory flows as requested
export const CompleteYourKit = () => (
  <section className="ck-accessories">
    <div className="ck-section-headline">Complete Your Kit</div>
    <div className="ck-acc-grid">
      <div className="ck-acc-card">
        <div className="ck-acc-number">01</div>
        <div className="ck-acc-name">Evo-Fills</div>
        <p className="ck-acc-desc">
          Pre-filled, zero-contamination foundation capsules designed for your Evo-Air. Just click and spray.
        </p>
        <div className="ck-acc-price">₹2,500</div>
        <MagneticButton className="btn-secondary" style={{ marginTop: '20px' }} href="#evofills">
          View
        </MagneticButton>
      </div>

      <div className="ck-acc-card">
        <div className="ck-acc-number">02</div>
        <div className="ck-acc-name">Evo-Bottles</div>
        <p className="ck-acc-desc">
          Want to use your own foundation? Buy our empty, refillable capsules. Pack of 20.
        </p>
        <div className="ck-acc-price">₹1,799</div>
        <MagneticButton className="btn-secondary" style={{ marginTop: '20px' }} href="#evobottles">
          View
        </MagneticButton>
      </div>

      <div className="ck-acc-card">
        <div className="ck-acc-number">03</div>
        <div className="ck-acc-name">EvoMix</div>
        <p className="ck-acc-desc">
          The self-refillable head included with EvoAir. Open the top, pour in your own product, and spray.
        </p>
        <div className="ck-acc-price">₹1,500</div>
        <MagneticButton className="btn-secondary" style={{ marginTop: '20px' }} href="#evomix">
          View
        </MagneticButton>
      </div>

      <div className="ck-acc-card">
        <div className="ck-acc-number">04</div>
        <div className="ck-acc-name">EvoDrops</div>
        <p className="ck-acc-desc">
          The 15 ml refill for EvoAir. Pour once, spray flawless — with a level window and every Evo-Fills shade.
        </p>
        <div className="ck-acc-price">₹1,500</div>
        <MagneticButton className="btn-secondary" style={{ marginTop: '20px' }} href="#evodrops">
          View
        </MagneticButton>
      </div>
    </div>
  </section>
);

const AddToCartLabel = ({ added }) => (
  <AnimatePresence mode="wait" initial={false}>
    {added ? (
      <motion.span
        key="added"
        className="atc-btn-content"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <motion.polyline
            points="20 6 9 17 4 12"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          />
        </svg>
        <span>Added to Cart</span>
      </motion.span>
    ) : (
      <motion.span
        key="default"
        className="atc-btn-content"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      >
        <span>Add to Cart</span>
      </motion.span>
    )}
  </AnimatePresence>
);

const Products = () => {
  const getActiveProductFromHash = () => {
    if (typeof window === 'undefined') return 'evoair';
    const hash = window.location.hash.toLowerCase();
    if (hash === '#evofills') return 'evofills';
    if (hash === '#evobottles') return 'evobottles';
    if (hash === '#evomix') return 'evomix';
    if (hash === '#evodrops') return 'evodrops';
    return 'evoair';
  };

  const [activeProduct, setActiveProduct] = useState(getActiveProductFromHash);
  const [selectedFormulaId, setSelectedFormulaId] = useState(fillFormulas[0].id);
  const selectedFormula = fillFormulas.find(formula => formula.id === selectedFormulaId);
  const [selectedShadeByFormula, setSelectedShadeByFormula] = useState(defaultShadeByFormula);
  const selectedShade = selectedShadeByFormula[selectedFormulaId];
  const [selectedDropsFormulaId, setSelectedDropsFormulaId] = useState(fillFormulas[0].id);
  const selectedDropsFormula = fillFormulas.find(formula => formula.id === selectedDropsFormulaId);
  const [selectedDropsShadeByFormula, setSelectedDropsShadeByFormula] = useState(defaultShadeByFormula);
  const selectedDropsShade = selectedDropsShadeByFormula[selectedDropsFormulaId];
  const [dropsProgress, setDropsProgress] = useState(0);
  const [mixProgress, setMixProgress] = useState(0);
  const [addedProductKey, setAddedProductKey] = useState(null);
  const addedTimerRef = useRef(null);

  const triggerAddedFeedback = (key) => {
    setAddedProductKey(key);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAddedProductKey(null), 1800);
  };

  const handleAddEvoMix = (feedbackKey) => {
    addToCart({
      id: 'evomix',
      name: 'EvoMix Refillable Head',
      subtitle: 'Self-refillable top · Compatible with EvoAir',
      price: '₹1,500',
      numericPrice: 1500,
      image: evoMixFrames[0],
    });
    triggerAddedFeedback(feedbackKey);
  };

  const handleAddEvoDrops = (feedbackKey) => {
    addToCart({
      id: `evodrops-${selectedDropsFormula.id}-${selectedDropsShade.code}`,
      name: `EvoDrops (${selectedDropsFormula.name})`,
      subtitle: `Shade: ${selectedDropsShade.code} ${selectedDropsShade.name} · 15 ml`,
      formulaId: selectedDropsFormula.id,
      formulaName: selectedDropsFormula.name,
      shadeCode: selectedDropsShade.code,
      shadeName: selectedDropsShade.name,
      shadeSwatch: selectedDropsShade.color,
      price: '₹1,500',
      numericPrice: 1500,
      image: evoDropsShellUrls[0],
    });
    triggerAddedFeedback(feedbackKey);
  };

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleHash = () => {
      const prod = getActiveProductFromHash();
      setActiveProduct(prod);
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const switchProduct = (prod) => {
    setActiveProduct(prod);
    if (prod === 'evofills') {
      window.location.hash = '#evofills';
    } else if (prod === 'evobottles') {
      window.location.hash = '#evobottles';
    } else if (prod === 'evomix') {
      window.location.hash = '#evomix';
    } else if (prod === 'evodrops') {
      window.location.hash = '#evodrops';
    } else {
      window.location.hash = '#evoair';
    }
  };

  const handleBack = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    navigateBack('/');
  };

  return (
    <Layout>
      <div className="ck-page">
      <nav className="ck-nav">
        <div className="ck-nav-left" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <a
            href={getAppUrl()}
            onClick={handleBack}
            className="ck-back-btn"
            aria-label="Go back"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </a>
          <NavLogo href={getAppUrl()} ariaLabel="Evoluir Home" />
        </div>
        <div className="nav-right" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <CartNavButton />
          <AuthNavButton />
        </div>
      </nav>

      {/* Hero Section */}
      <section className="ck-hero">
        <div className="ck-hero-left">
          {/* Product Switcher Tabs with Animated Sliding Pill */}
          <div className="ck-product-switch-tabs">
            {[
              { key: 'evoair', label: 'Evo-Air' },
              { key: 'evofills', label: 'Evo-Fills' },
              { key: 'evomix', label: 'EvoMix' },
              { key: 'evodrops', label: 'EvoDrops' },
            ].map(({ key: tabKey, label }) => {
              const isActive = activeProduct === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  className={`ck-product-tab-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => switchProduct(tabKey)}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-product-pill"
                      className="ck-pill-active-bg"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    />
                  )}
                  <span className="ck-tab-btn-text">{label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeProduct}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeProduct === 'evofills' ? (
                <>
                  <div className="ck-title">Evo-Fills</div>
                  <div className="ck-subtitle-line">Blush Beyond Beauty</div>
                  <div className="ck-mobile-product-visual">
                    <div className="evofill-interactive-wrapper">
                      <svg
                        viewBox="0 0 724 1024"
                        className="evofill-svg-stage"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <defs>
                          <clipPath id="evofill-window-clip-mobile">
                            <path d="M 342 229 L 323 267 L 320 274 L 318 281 L 313 290 L 300 323 L 300 326 L 288 359 L 280 385 L 278 396 L 275 403 L 275 407 L 268 431 L 265 444 L 258 483 L 255 506 L 255 515 L 253 523 L 252 532 L 252 543 L 250 554 L 248 585 L 249 589 L 253 585 L 274 557 L 302 516 L 331 467 L 338 454 L 339 450 L 343 444 L 347 436 L 350 427 L 352 415 L 352 402 L 350 388 L 348 383 L 348 376 L 346 369 L 343 344 L 341 312 L 341 242 L 342 241 Z" />
                          </clipPath>
                        </defs>
                        <rect
                          x="0"
                          y="0"
                          width="724"
                          height="1024"
                          fill={selectedShade.color}
                          clipPath="url(#evofill-window-clip-mobile)"
                          style={{ transition: 'fill 0.3s ease' }}
                        />
                        <image
                          href={evofillShell}
                          x="0"
                          y="0"
                          width="724"
                          height="1024"
                        />
                        <image
                          href={evofillWindowShading}
                          x="0"
                          y="0"
                          width="724"
                          height="1024"
                          style={{ mixBlendMode: 'multiply', opacity: 0.85 }}
                        />
                      </svg>
                    </div>
                  </div>
                  <p className="ck-desc">
                    Formulated for airbrush precision, this liquid blush lays down controlled, even color with every pass. The weightless texture settles cleanly into skin for a soft, diffused flush with an airbrushed finish.
                  </p>
                  <div className="ck-price-block">
                    <span className="ck-price">{selectedFormula.price}</span>
                    <span className="ck-price-note">{selectedFormula.note} · Free shipping</span>
                  </div>
                  <div className="ck-option-panel ck-fill-selector">
                    <div className="ck-option-kicker">Choose Formula</div>
                    <div className="ck-segment-row">
                      {fillFormulas.map(formula => {
                        const isSelected = selectedFormulaId === formula.id;
                        return (
                          <button
                            key={formula.id}
                            type="button"
                            className={`ck-segment-choice${isSelected ? ' is-selected' : ''}`}
                            onClick={() => setSelectedFormulaId(formula.id)}
                            aria-pressed={isSelected}
                          >
                            {isSelected && (
                              <motion.span
                                layoutId="active-formula-pill"
                                className="ck-pill-active-bg"
                                transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                              />
                            )}
                            <span className="ck-tab-btn-text">{formula.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="ck-option-kicker">Choose Shade</div>
                    <div className="ck-shade-grid">
                      {selectedFormula.shades.map(shade => (
                        <button
                          key={shade.code}
                          type="button"
                          className={`ck-shade-choice${selectedShade.code === shade.code ? ' is-selected' : ''}`}
                          onClick={() => setSelectedShadeByFormula(prev => ({ ...prev, [selectedFormulaId]: shade }))}
                          aria-pressed={selectedShade.code === shade.code}
                        >
                          <span className="ck-shade-swatch" style={{ '--swatch': shade.color }} />
                          <span className="ck-shade-copy">
                            <span className="ck-shade-code">{shade.code}</span>
                            <span className="ck-shade-name">{shade.name}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="ck-selection-summary">
                      Selected: {selectedFormula.name} · {selectedShade.code} {selectedShade.name}
                    </div>
                  </div>
                  <div className="ck-hero-actions">
                    <MagneticButton
                      className={`btn-primary${addedProductKey === 'evofills' ? ' is-added' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        const numPrice = parseInt(selectedFormula.price.replace(/[^\d]/g, ''), 10) || 2800;
                        addToCart({
                          id: `evofills-${selectedFormula.id}-${selectedShade.code}`,
                          name: `Evo-Fills Refill (${selectedFormula.name})`,
                          subtitle: `Shade: ${selectedShade.code} ${selectedShade.name} · 1 Pre-filled EvoFill`,
                          formulaId: selectedFormula.id,
                          formulaName: selectedFormula.name,
                          shadeCode: selectedShade.code,
                          shadeName: selectedShade.name,
                          shadeSwatch: selectedShade.color,
                          price: selectedFormula.price,
                          numericPrice: numPrice,
                          image: evofillShell,
                        });
                        triggerAddedFeedback('evofills');
                      }}
                    >
                      <AddToCartLabel added={addedProductKey === 'evofills'} />
                    </MagneticButton>
                    <MagneticButton
                      className="btn-secondary"
                      onClick={(e) => {
                        e.preventDefault();
                        switchProduct('evoair');
                      }}
                    >
                      View Device (Evo-Air)
                    </MagneticButton>
                  </div>
                </>
              ) : activeProduct === 'evobottles' ? (
                <>
                  <div className="ck-title">Evo-Bottles</div>
                  <div className="ck-subtitle-line">Your Signature Blend. Perfected.</div>
                  <div className="ck-mobile-product-visual">
                    <img
                      src={heroCapsules}
                      alt="Evo-Bottles Product"
                      className="ck-product-img"
                    />
                  </div>
                  <p className="ck-desc">
                    Professional-grade, empty, and reusable refill capsules for your Evo-Air device. Mix your own foundations, serums, or sunscreens and transform them into a micro-fine airbrush mist for a flawless finish.
                  </p>
                  <div className="ck-price-block">
                    <span className="ck-price">₹1,799</span>
                    <span className="ck-price-note">Pack of 20 · Free shipping</span>
                  </div>
                  <div className="ck-option-panel ck-fill-selector">
                    <div className="ck-option-kicker">Package Size</div>
                    <div className="ck-segment-row">
                      <button
                        type="button"
                        className="ck-segment-choice is-selected"
                        aria-pressed="true"
                      >
                        <motion.span
                          layoutId="active-bottle-pill"
                          className="ck-pill-active-bg"
                          transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        />
                        <span className="ck-tab-btn-text">Pack of 20</span>
                      </button>
                    </div>

                    <div className="ck-option-kicker">Capsule Features</div>
                    <div className="ck-swatch-row" style={{ gap: '8px' }}>
                      <div className="ck-inclusion-chip">
                        <span className="ck-chip-dot" />
                        <span>15ml Capacity</span>
                      </div>
                      <div className="ck-inclusion-chip">
                        <span className="ck-chip-dot" />
                        <span>BPA-Free Medical Grade</span>
                      </div>
                      <div className="ck-inclusion-chip">
                        <span className="ck-chip-dot" />
                        <span>Airtight Sealing Lids</span>
                      </div>
                      <div className="ck-inclusion-chip">
                        <span className="ck-chip-dot" />
                        <span>Reusable & Washable</span>
                      </div>
                    </div>

                    <div className="ck-selection-summary">
                      Compatible with all liquid formulas · Serums, Foundations & Toners
                    </div>
                  </div>
                  <div className="ck-hero-actions">
                    <MagneticButton
                      className={`btn-primary${addedProductKey === 'evobottles' ? ' is-added' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        addToCart({
                          id: 'evo-bottles-empty-pack',
                          name: 'Evo-Bottles Refill Capsules',
                          subtitle: 'Pack of 20 empty refillable capsules',
                          price: '₹1,799',
                          numericPrice: 1799,
                          image: heroCapsules,
                        });
                        triggerAddedFeedback('evobottles');
                      }}
                    >
                      <AddToCartLabel added={addedProductKey === 'evobottles'} />
                    </MagneticButton>
                    <MagneticButton
                      className="btn-secondary"
                      onClick={(e) => {
                        e.preventDefault();
                        switchProduct('evoair');
                      }}
                    >
                      View Device (Evo-Air)
                    </MagneticButton>
                  </div>
                </>
              ) : activeProduct === 'evomix' ? (
                <>
                  <div className="ck-title">EvoMix</div>
                  <div className="ck-subtitle-line">Any Formula. Airbrush Precision.</div>
                  <div className="ck-mobile-product-visual">
                    <EvoMix360Viewer
                      progress={mixProgress}
                      onChange={setMixProgress}
                    />
                  </div>
                  <p className="ck-desc">
                    <strong style={{ color: '#fff', fontWeight: 600 }}>Your formula. Your way.</strong>{' '}
                    EvoMix is the refillable head that comes with every EvoAir. Open the top, pour in your own product, and spray. It&apos;s the freedom to use the shade and formula you already love, with the precision of an airbrush.
                  </p>
                  <div className="ck-price-block">
                    <span className="ck-price">₹1,500</span>
                    <span className="ck-price-note">Included with EvoAir · Available standalone</span>
                  </div>
                  <div className="ck-hero-actions">
                    <MagneticButton
                      className={`btn-primary${addedProductKey === 'evomix' ? ' is-added' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleAddEvoMix('evomix');
                      }}
                    >
                      <AddToCartLabel added={addedProductKey === 'evomix'} />
                    </MagneticButton>
                    <MagneticButton
                      className="btn-secondary"
                      onClick={(e) => {
                        e.preventDefault();
                        switchProduct('evodrops');
                      }}
                    >
                      Explore EvoDrops
                    </MagneticButton>
                  </div>
                </>
              ) : activeProduct === 'evodrops' ? (
                <>
                  <div className="ck-title">EvoDrops</div>
                  <div className="ck-subtitle-line">Calibrated Coverage. Formulated for Air.</div>
                  <div className="ck-mobile-product-visual">
                    <EvoDrops360Viewer
                      progress={dropsProgress}
                      onChange={setDropsProgress}
                      shadeColor={selectedDropsShade.color}
                    />
                  </div>
                  <p className="ck-desc">
                    <strong style={{ color: '#fff', fontWeight: 600 }}>Pour once. Spray flawless.</strong>{' '}
                    EvoDrops is how EvoAir stays full. Each 15 ml bottle holds liquid color formulated for your device, with a level window so you can see exactly how much is left. Shake well, pour into EvoMix, and spray.
                  </p>
                  <div className="ck-price-block">
                    <span className="ck-price">₹1,500</span>
                    <span className="ck-price-note">15 ml per EvoDrop · Made for EvoMix</span>
                  </div>
                  <div className="ck-option-panel ck-fill-selector">
                    <div className="ck-option-kicker">Choose Formula</div>
                    <div className="ck-segment-row">
                      {fillFormulas.map(formula => {
                        const isSelected = selectedDropsFormulaId === formula.id;
                        return (
                          <button
                            key={formula.id}
                            type="button"
                            className={`ck-segment-choice${isSelected ? ' is-selected' : ''}`}
                            onClick={() => setSelectedDropsFormulaId(formula.id)}
                            aria-pressed={isSelected}
                          >
                            {isSelected && (
                              <motion.span
                                layoutId="active-drops-formula-pill"
                                className="ck-pill-active-bg"
                                transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                              />
                            )}
                            <span className="ck-tab-btn-text">{formula.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="ck-option-kicker">Choose Shade ({selectedDropsFormula.shades.length})</div>
                    <div className="ck-shade-grid">
                      {selectedDropsFormula.shades.map((shade) => (
                        <button
                          key={shade.code}
                          type="button"
                          className={`ck-shade-choice${selectedDropsShade.code === shade.code ? ' is-selected' : ''}`}
                          onClick={() => setSelectedDropsShadeByFormula(prev => ({ ...prev, [selectedDropsFormulaId]: shade }))}
                          aria-pressed={selectedDropsShade.code === shade.code}
                        >
                          <span className="ck-shade-swatch" style={{ '--swatch': shade.color }} />
                          <span className="ck-shade-copy">
                            <span className="ck-shade-code">{shade.code}</span>
                            <span className="ck-shade-name">{shade.name}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="ck-selection-summary">
                      Selected: {selectedDropsFormula.name} · {selectedDropsShade.code} {selectedDropsShade.name} · Shake well before use
                    </div>
                  </div>
                  <div className="ck-hero-actions">
                    <MagneticButton
                      className={`btn-primary${addedProductKey === 'evodrops' ? ' is-added' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleAddEvoDrops('evodrops');
                      }}
                    >
                      <AddToCartLabel added={addedProductKey === 'evodrops'} />
                    </MagneticButton>
                    <MagneticButton
                      className="btn-secondary"
                      onClick={(e) => {
                        e.preventDefault();
                        switchProduct('evoair');
                      }}
                    >
                      View Device (Evo-Air)
                    </MagneticButton>
                  </div>
                </>
              ) : (
                <>
                  <div className="ck-title">Evo-Air</div>
                  <div className="ck-subtitle-line">The Future of Flawless Skin.</div>
                  <div className="ck-mobile-product-visual">
                    <img
                      src={evoairRender}
                      alt="Evo-Air Product"
                      className="ck-product-img"
                    />
                  </div>
                  <p className="ck-desc">
                    Our flagship cordless airbrush device. Using patented micro-mist technology, Evo-Air atomizes makeup into a weightless, flawless finish that looks like natural skin. No brushes, no sponges, no contamination.
                  </p>
                  <div className="ck-price-block">
                    <span className="ck-price">₹14,999</span>
                    <span className="ck-price-note">Includes Device, Charging Cable, Case & EvoMix · Free shipping</span>
                  </div>
                  <div className="ck-hero-actions">
                    <MagneticButton
                      className={`btn-primary${addedProductKey === 'evoair' ? ' is-added' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        addToCart({
                          id: 'evo-air-device',
                          name: 'Evo-Air Cordless Device',
                          subtitle: 'Includes EvoMix, Charging Cable & Travel Case',
                          price: '₹14,999',
                          numericPrice: 14999,
                          image: evoairRender,
                        });
                        triggerAddedFeedback('evoair');
                      }}
                    >
                      <AddToCartLabel added={addedProductKey === 'evoair'} />
                    </MagneticButton>
                    <MagneticButton
                      className="btn-secondary"
                      onClick={(e) => {
                        e.preventDefault();
                        switchProduct('evofills');
                      }}
                    >
                      Browse Evo-Fills
                    </MagneticButton>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="ck-hero-right">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${activeProduct}-visual`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {activeProduct === 'evofills' ? (
                <div className="evofill-interactive-wrapper">
                  <svg
                    viewBox="0 0 724 1024"
                    className="evofill-svg-stage"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      {/* Exact vector clipping path of only the cartridge window opening */}
                      <clipPath id="evofill-window-clip">
                        <path d="M 342 229 L 323 267 L 320 274 L 318 281 L 313 290 L 300 323 L 300 326 L 288 359 L 280 385 L 278 396 L 275 403 L 275 407 L 268 431 L 265 444 L 258 483 L 255 506 L 255 515 L 253 523 L 252 532 L 252 543 L 250 554 L 248 585 L 249 589 L 253 585 L 274 557 L 302 516 L 331 467 L 338 454 L 339 450 L 343 444 L 347 436 L 350 427 L 352 415 L 352 402 L 350 388 L 348 383 L 348 376 L 346 369 L 343 344 L 341 312 L 341 242 L 342 241 Z" />
                      </clipPath>
                    </defs>

                    {/* Layer 1: Only the window polygon receives the selected liquid color */}
                    <rect
                      x="0"
                      y="0"
                      width="724"
                      height="1024"
                      fill={selectedShade.color}
                      clipPath="url(#evofill-window-clip)"
                      style={{ transition: 'fill 0.3s ease' }}
                    />

                    {/* Layer 2: The high-res Evo-Fill cartridge shell (transparent window opening) */}
                    <image
                      href={evofillShell}
                      x="0"
                      y="0"
                      width="724"
                      height="1024"
                    />

                    {/* Layer 3: Realistic inner glass bevels, highlights and shadows */}
                    <image
                      href={evofillWindowShading}
                      x="0"
                      y="0"
                      width="724"
                      height="1024"
                      style={{ mixBlendMode: 'multiply', opacity: 0.85 }}
                    />
                  </svg>
                </div>
              ) : activeProduct === 'evobottles' ? (
                <img
                  src={heroCapsules}
                  alt="Evo-Bottles Product"
                  className="ck-product-img"
                />
              ) : activeProduct === 'evomix' ? (
                <EvoMix360Viewer
                  progress={mixProgress}
                  onChange={setMixProgress}
                />
              ) : activeProduct === 'evodrops' ? (
                <EvoDrops360Viewer
                  progress={dropsProgress}
                  onChange={setDropsProgress}
                  shadeColor={selectedDropsShade.color}
                />
              ) : (
                <img
                  src={evoairRender}
                  alt="Evo-Air Product"
                  className="ck-product-img"
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {activeProduct === 'evomix' ? (
        <>
          <section className="ck-includes">
            <div className="ck-tech-header">
              <div className="ck-tech-title">WHY EVOMIX</div>
            </div>
            <div className="ck-advantage-list">
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>Included with EvoAir:</strong> it comes in the box, ready to use.</span>
              </div>
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>Self-refillable:</strong> open the top and pour in your own product.</span>
              </div>
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>Your choice of formula:</strong> use EvoDrops for a formula made for the device, or bring your own.</span>
              </div>
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>One device, your whole routine:</strong> pair it with EvoAir&apos;s low, medium and high airflow speeds.</span>
              </div>
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>Made to feel premium:</strong> a clean, glossy finish that matches your EvoAir.</span>
              </div>
            </div>
          </section>

          <section className="ck-accessories">
            <div className="ck-section-headline">How to use EvoMix</div>
            <div className="ck-acc-grid">
              <div className="ck-acc-card">
                <div className="ck-acc-number">01</div>
                <div className="ck-acc-name">Open.</div>
                <p className="ck-acc-desc">Open the top of EvoMix.</p>
              </div>
              <div className="ck-acc-card">
                <div className="ck-acc-number">02</div>
                <div className="ck-acc-name">Pour.</div>
                <p className="ck-acc-desc">Add your product. Shake well first if it&apos;s EvoDrops.</p>
              </div>
              <div className="ck-acc-card">
                <div className="ck-acc-number">03</div>
                <div className="ck-acc-name">Spray.</div>
                <p className="ck-acc-desc">Close it, attach it to EvoAir, and choose your airflow speed.</p>
              </div>
            </div>
          </section>

          <section className="ck-includes">
            <div style={{ padding: 'clamp(24px, 4vh, 48px) 0 clamp(64px, 9vh, 104px)', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
              <p className="ck-desc" style={{ margin: 0, textAlign: 'center' }}>
                Fill it. Spray it. Make it yours.
              </p>
              <MagneticButton
                className={`btn-primary${addedProductKey === 'evomix-bottom' ? ' is-added' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleAddEvoMix('evomix-bottom');
                }}
              >
                <AddToCartLabel added={addedProductKey === 'evomix-bottom'} />
              </MagneticButton>
            </div>
          </section>
        </>
      ) : activeProduct === 'evodrops' ? (
        <>
          <section className="ck-includes">
            <div className="ck-tech-header">
              <div className="ck-tech-title">WHY EVODROPS</div>
            </div>
            <div className="ck-advantage-list">
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>Made for EvoAir:</strong> holds a formula tuned for the airbrush.</span>
              </div>
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>Level window:</strong> see your formula level at a glance, with ml marks.</span>
              </div>
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>15 ml, made to be kept:</strong> a compact bottle that suits your vanity.</span>
              </div>
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>All Evo-Fills shades:</strong> available in every Foundation, Blush, and Highlighter shade so everyone finds a match.</span>
              </div>
              <div className="ck-advantage-item">
                <span><strong style={{ color: '#fff' }}>Designed to be seen:</strong> a solid purple label with a faint butterfly.</span>
              </div>
            </div>
          </section>

          <section className="ck-accessories">
            <div className="ck-section-headline">How to refill</div>
            <div className="ck-acc-grid">
              <div className="ck-acc-card">
                <div className="ck-acc-number">01</div>
                <div className="ck-acc-name">Shake well.</div>
                <p className="ck-acc-desc">Always shake before use.</p>
              </div>
              <div className="ck-acc-card">
                <div className="ck-acc-number">02</div>
                <div className="ck-acc-name">Open EvoMix.</div>
                <p className="ck-acc-desc">Open the top of your EvoAir.</p>
              </div>
              <div className="ck-acc-card">
                <div className="ck-acc-number">03</div>
                <div className="ck-acc-name">Pour and spray.</div>
                <p className="ck-acc-desc">Pour in your EvoDrops, close, and choose low, medium or high airflow.</p>
              </div>
            </div>
          </section>

          <section className="ck-includes">
            <div className="ck-tech-header">
              <div className="ck-tech-title">THE DETAILS</div>
            </div>
            <div className="ck-advantage-list">
              <div className="ck-advantage-item">Size: 15 ml</div>
              <div className="ck-advantage-item">Made for: EvoAir</div>
              <div className="ck-advantage-item">Shades: 20 (All Evo-Fills shades)</div>
              <div className="ck-advantage-item">Usage: Shake well before use</div>
              <div className="ck-advantage-item">Ingredients: Coming soon</div>
              <div className="ck-advantage-item">Price: ₹1,500</div>
            </div>
            <div style={{ marginTop: '56px', paddingBottom: 'clamp(64px, 9vh, 104px)', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
              <p className="ck-desc" style={{ margin: 0, textAlign: 'center' }}>
                Keep EvoAir full, keep your finish flawless.
              </p>
              <MagneticButton
                className={`btn-primary${addedProductKey === 'evodrops-bottom' ? ' is-added' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleAddEvoDrops('evodrops-bottom');
                }}
              >
                <AddToCartLabel added={addedProductKey === 'evodrops-bottom'} />
              </MagneticButton>
            </div>
          </section>
        </>
      ) : (
        <section className="ck-includes">
          <div className="ck-tech-header">
            <div className="ck-tech-title">THE TECH</div>
          </div>

          <div className="ck-advantage-list">
            <div className="ck-advantage-item">3-Speed customizable airflow control</div>
            <div className="ck-advantage-item">Whisper-quiet motor technology</div>
            <div className="ck-advantage-item">USB-C Fast Charging</div>
            <div className="ck-advantage-item">Ergonomic, lightweight design</div>
            <div className="ck-advantage-item">Zero-touch hygienic application</div>
            <div className="ck-advantage-item">Dermatologist recommended technique</div>
          </div>
        </section>
      )}

      {/* Full Size Black Hole Footer */}
      <footer className="black-hole-footer" style={{ position: 'relative', width: '100%', height: 'clamp(520px, 70vh, 760px)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', overflow: 'hidden', padding: 0, background: 'transparent', borderTop: 'none' }}>
        <div className="black-hole-stage" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
          <BlackHole />
        </div>
        <div className="footer-content" style={{ position: 'relative', zIndex: 10, width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', padding: '40px 50px', background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)', pointerEvents: 'none' }}>
          <div className="footer-copy" style={{ flex: 1, textAlign: 'left', alignSelf: 'center' }}>© 2026 Evoluir.<br/>All rights reserved.</div>
          <div className="footer-logo" style={{ color: '#ffffff', flex: 1, textAlign: 'center', lineHeight: 1 }}>Evoluir</div>
          <div style={{ flex: 1 }} />
        </div>
      </footer>
      </div>
    </Layout>
  );
};

export default Products;
