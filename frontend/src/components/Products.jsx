import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Layout from './Layout';
import MagneticButton from './MagneticButton';
import CartNavButton from './CartIcon';
import { AuthNavButton } from './AuthModal';
import BlackHole from './BlackHole';
import { NavLogo } from './ButterflyLogo';
import evoairRender from '../assets/evoair-render.png';
import evomixHero from '../assets/evomix-hero.png';
import evodropsHero from '../assets/evodrops-hero.jpg';
import evodropsLiquidMask from '../assets/evodrops-liquid-mask.png';
import evodropsLiquidShading from '../assets/evodrops-liquid-shading.png';
import evodropsLiquidSpecular from '../assets/evodrops-liquid-specular.png';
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

// Single flag to toggle the early-days "1 free Evo-Bottle shade with every Evo-Air" promo.
// Set VITE_FREE_BOTTLE_PROMO=false in frontend .env to turn off without code changes.
const FREE_BOTTLE_PROMO = import.meta.env.VITE_FREE_BOTTLE_PROMO !== 'false';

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

const EvoDrops360Viewer = ({ progress, onChange, shadeColor, editorial = false }) => {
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
  const [hasInteracted, setHasInteracted] = useState(false);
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
    setHasInteracted(true);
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

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      cancelReturnToZero();
      setHasInteracted(true);
      const step = e.key === 'ArrowRight' ? 1 / 24 : -1 / 24;
      const next = ((progress + step) % 1 + 1) % 1;
      onChange(next);
      scheduleReturnToZero();
    }
  };

  const angle = Math.round(progress * 360);
  const progressPct = progress * 100;

  return (
    <div className={editorial ? 'evodrops-editorial-360 evodrops-static' : 'evomix-360 evodrops-static'}>
      {editorial && <div className="evodrops-ambient-aura" aria-hidden="true" />}
      <div className="evodrops-static-stage">
        <img
          src={evodropsHero}
          alt="EvoDrops pigment bottle"
          className="evodrops-static-img"
          draggable="false"
        />
        <div
          className="evodrops-liquid-tint"
          aria-hidden="true"
          style={{
            backgroundColor: shadeColor,
            WebkitMaskImage: `url(${evodropsLiquidMask})`,
            maskImage: `url(${evodropsLiquidMask})`,
          }}
        />
        <img
          src={evodropsLiquidShading}
          alt=""
          aria-hidden="true"
          className="evodrops-liquid-shading"
          draggable="false"
        />
        <img
          src={evodropsLiquidSpecular}
          alt=""
          aria-hidden="true"
          className="evodrops-liquid-specular"
          draggable="false"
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

const EvoMix360Viewer = ({ progress, onChange, editorial = false }) => {
  const canvasRef = useRef(null);
  const targetRef = useRef(progress);
  const currentRef = useRef(progress);
  const rafRef = useRef(null);
  const returnTimeoutRef = useRef(null);
  const returnRafRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startProgress: 0 });
  const [hasInteracted, setHasInteracted] = useState(false);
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
    setHasInteracted(true);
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

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      cancelReturnToZero();
      setHasInteracted(true);
      const step = e.key === 'ArrowRight' ? 1 / 24 : -1 / 24;
      const next = ((progress + step) % 1 + 1) % 1;
      onChange(next);
      scheduleReturnToZero();
    }
  };

  return (
    <div className={editorial ? 'evodrops-editorial-360 evomix-carousel' : 'evomix-360 evomix-carousel'}>
      {editorial && <div className="evodrops-ambient-aura" aria-hidden="true" />}
      <div className="evomix-carousel-stage">
        <img
          src={evomixHero}
          alt="EvoMix refillable head"
          className={editorial ? 'evomix-360-img is-editorial evomix-carousel-img' : 'evomix-360-img evomix-carousel-img'}
          draggable="false"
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
        <div className="ck-acc-price">₹2,500</div>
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
    if (typeof window === 'undefined') return 'all';
    const hash = window.location.hash.toLowerCase();
    if (hash === '#evoair') return 'evoair';
    if (hash === '#evofills') return 'evofills';
    if (hash === '#evobottles') return 'evobottles';
    if (hash === '#evomix') return 'evomix';
    if (hash === '#evodrops') return 'evodrops';
    return 'all';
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
  const [selectedDeviceFormulaId, setSelectedDeviceFormulaId] = useState(fillFormulas[0].id);
  const selectedDeviceFormula = fillFormulas.find(formula => formula.id === selectedDeviceFormulaId);
  const [selectedDeviceShadeByFormula, setSelectedDeviceShadeByFormula] = useState(defaultShadeByFormula);
  const selectedDeviceShade = selectedDeviceShadeByFormula[selectedDeviceFormulaId];
  const [dropsProgress, setDropsProgress] = useState(0);
  const [mixProgress, setMixProgress] = useState(0);
  const [addedProductKey, setAddedProductKey] = useState(null);
  const [openDropsAccordion, setOpenDropsAccordion] = useState(null);
  const [shadeCycleIdx, setShadeCycleIdx] = useState(0);
  const addedTimerRef = useRef(null);

  const allCycleShades = fillFormulas.flatMap((formula) => formula.shades);
  const cycledFillShade = allCycleShades[shadeCycleIdx % allCycleShades.length];
  const cycledDropsShade = cycledFillShade;

  useEffect(() => {
    if (activeProduct !== 'all') return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setInterval(() => {
      setShadeCycleIdx((prev) => (prev + 1) % allCycleShades.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [activeProduct, allCycleShades.length]);

  const triggerAddedFeedback = (key) => {
    setAddedProductKey(key);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAddedProductKey(null), 1800);
  };

  const handleBuyNow = (item) => {
    addToCart(item);
    window.location.href = getAppUrl('cart');
  };

  const handleAddEvoAir = (redirectToCart = false) => {
    addToCart({
      id: 'evo-air-device',
      productSlug: 'evoair',
      isDevice: true,
      sku: 'EVO-AIR-DEVICE',
      name: 'Evo-Air Cordless Device',
      subtitle: 'Includes EvoMix, Charging Cable, Travel Case, Device Cleaner Liquid & Brush',
      price: '₹14,999',
      numericPrice: 14999,
      image: evoairRender,
    });
    if (FREE_BOTTLE_PROMO && selectedDeviceFormula && selectedDeviceShade) {
      addToCart({
        id: `evo-bottles-${selectedDeviceFormula.id}-${selectedDeviceShade.code}`,
        productSlug: 'evo-bottles',
        name: `Evo-Bottles (${selectedDeviceFormula.name})`,
        subtitle: `Shade: ${selectedDeviceShade.code} ${selectedDeviceShade.name} · Complimentary with Evo-Air`,
        formulaId: selectedDeviceFormula.id,
        formulaName: selectedDeviceFormula.name,
        shadeCode: selectedDeviceShade.code,
        shadeName: selectedDeviceShade.name,
        shadeSwatch: selectedDeviceShade.color,
        price: '₹1,799',
        numericPrice: 1799,
        image: heroCapsules,
      });
    }
    if (redirectToCart) {
      window.location.href = getAppUrl('cart');
    } else {
      triggerAddedFeedback('evoair');
    }
  };

  const handleAddEvoMix = (feedbackKey) => {
    addToCart({
      id: 'evomix',
      productSlug: 'evo-mix',
      sku: 'EVO-MIX-HEAD',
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
      productSlug: 'evo-drops',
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
      if (prod === 'all') {
        try {
          const saved = sessionStorage.getItem('shop_all_scroll_y');
          if (saved) {
            requestAnimationFrame(() => window.scrollTo(0, Number(saved) || 0));
          }
        } catch (_) {}
      }
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const openProductDetail = (prod) => {
    try {
      sessionStorage.setItem('shop_all_scroll_y', String(window.scrollY || 0));
    } catch (_) {}
    switchProduct(prod);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const switchProduct = (prod) => {
    setActiveProduct(prod);
    if (prod === 'all') {
      window.location.hash = '';
    } else if (prod === 'evofills') {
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
    if (activeProduct !== 'all') {
      switchProduct('all');
      return;
    }
    navigateBack('/');
  };

  const shopAllProducts = [
    {
      key: 'evoair',
      name: 'Evo-Air',
      description: 'Cordless airbrush device for a weightless, controlled mist.',
      price: '₹14,999',
      image: evoairRender,
      alt: 'Evo-Air cordless airbrush device',
      imgClass: 'shop-all-img--evoair',
      actionLabel: FREE_BOTTLE_PROMO
        ? 'Choose Free Shade'
        : addedProductKey === 'shop-evoair'
        ? 'Added to Bag'
        : 'Add to Bag',
      onAction: () => {
        if (FREE_BOTTLE_PROMO) {
          openProductDetail('evoair');
          return;
        }
        addToCart({
          id: 'evo-air-device',
          productSlug: 'evoair',
          isDevice: true,
          sku: 'EVO-AIR-DEVICE',
          name: 'Evo-Air Cordless Device',
          subtitle: 'Includes EvoMix, Charging Cable, Travel Case, Device Cleaner Liquid & Brush',
          price: '₹14,999',
          numericPrice: 14999,
          image: evoairRender,
        });
        triggerAddedFeedback('shop-evoair');
      },
    },
    {
      key: 'evofills',
      name: 'EvoFills',
      description: 'Pre-filled formula cartridges crafted for seamless misting.',
      price: '₹2,500',
      image: evofillShell,
      shadingMask: evofillWindowShading,
      shadeColor: cycledFillShade?.color,
      shadeLabel: cycledFillShade?.name,
      alt: 'EvoFills cartridge',
      imgClass: 'shop-all-img--evofills',
      actionLabel: 'Choose Shade',
      onAction: () => openProductDetail('evofills'),
    },
    {
      key: 'evomix',
      name: 'EvoMix',
      description: 'Self-refillable head compatible with the Evo-Air device.',
      price: '₹1,500',
      image: evoMixFrames[0],
      alt: 'EvoMix refillable head',
      imgClass: 'shop-all-img--evomix',
      actionLabel: addedProductKey === 'shop-evomix' ? 'Added to Bag' : 'Add to Bag',
      onAction: () => handleAddEvoMix('shop-evomix'),
    },
    {
      key: 'evodrops',
      name: 'EvoDrops',
      description: 'Concentrated 15 ml pigment drops for custom-blended coverage.',
      price: '₹1,500',
      image: evoDropsShellUrls[0],
      shadingMask: evoDropsShadingUrls[0],
      shadeColor: cycledDropsShade?.color,
      shadeLabel: cycledDropsShade?.name,
      alt: 'EvoDrops pigment bottle',
      imgClass: 'shop-all-img--evodrops',
      actionLabel: 'Choose Shade',
      onAction: () => openProductDetail('evodrops'),
    },
  ];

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

      {/* Shop All vs Individual Product Detail */}
      {activeProduct === 'all' ? (
        <main className="shop-all-section">
          <div className="shop-all-inner">
            <h1 className="shop-all-heading">Shop Evoluir</h1>
            <div className="shop-all-grid" role="list">
              {shopAllProducts.map((product) => (
                <article key={product.key} className="shop-all-card" role="listitem">
                  <button
                    type="button"
                    className="shop-all-media"
                    onClick={() => openProductDetail(product.key)}
                    aria-label={`View ${product.name}`}
                  >
                    <div className={`shop-all-img-stage ${product.imgClass}`}>
                      {product.key === 'evofills' ? (
                        <svg
                          viewBox="0 0 724 1024"
                          className="shop-all-img"
                          xmlns="http://www.w3.org/2000/svg"
                          aria-label={product.alt}
                        >
                          <defs>
                            <clipPath id="evofill-window-clip-shop">
                              <path d="M 342 229 L 323 267 L 320 274 L 318 281 L 313 290 L 300 323 L 300 326 L 288 359 L 280 385 L 278 396 L 275 403 L 275 407 L 268 431 L 265 444 L 258 483 L 255 506 L 255 515 L 253 523 L 252 532 L 252 543 L 250 554 L 248 585 L 249 589 L 253 585 L 274 557 L 302 516 L 331 467 L 338 454 L 339 450 L 343 444 L 347 436 L 350 427 L 352 415 L 352 402 L 350 388 L 348 383 L 348 376 L 346 369 L 343 344 L 341 312 L 341 242 L 342 241 Z" />
                            </clipPath>
                          </defs>
                          <rect
                            x="0"
                            y="0"
                            width="724"
                            height="1024"
                            fill={product.shadeColor}
                            clipPath="url(#evofill-window-clip-shop)"
                            style={{ transition: 'fill 700ms ease' }}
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
                      ) : product.key === 'evodrops' ? (
                        <div className="shop-all-drops-composite">
                          <div
                            className="shop-all-drops-fill"
                            aria-hidden="true"
                            style={{ backgroundColor: product.shadeColor }}
                          />
                          <img
                            src={product.shadingMask}
                            alt=""
                            aria-hidden="true"
                            className="shop-all-drops-shading"
                            draggable="false"
                          />
                          <img
                            src={product.image}
                            alt={product.alt}
                            className="shop-all-drops-shell"
                            draggable="false"
                          />
                        </div>
                      ) : (
                        <img
                          src={product.image}
                          alt={product.alt}
                          className="shop-all-img"
                          draggable="false"
                        />
                      )}
                    </div>
                  </button>

                  <div className="shop-all-body">
                    <button
                      type="button"
                      className="shop-all-name"
                      onClick={() => openProductDetail(product.key)}
                    >
                      {product.name}
                    </button>
                    <p className="shop-all-desc">{product.description}</p>
                    <div className="shop-all-footer">
                      <span className="shop-all-price">{product.price}</span>
                      <button
                        type="button"
                        className={`shop-all-btn${product.actionLabel === 'Added to Bag' ? ' is-added' : ''}`}
                        onClick={product.onAction}
                      >
                        {product.actionLabel}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </main>
      ) : (
      <>
      <section className="ck-hero ck-hero--evodrops">
        <div className="ck-hero-left">
          {/* Minimal Horizontal Text Product Navigation */}
          <nav className="ck-product-text-nav" aria-label="Product switcher">
            {[
              { key: 'evoair', label: 'Evo-Air' },
              { key: 'evofills', label: 'EvoFills' },
              { key: 'evomix', label: 'EvoMix' },
              { key: 'evodrops', label: 'EvoDrops' },
            ].map(({ key: tabKey, label }) => {
              const isActive = activeProduct === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  className={`ck-product-text-tab${isActive ? ' is-active' : ''}`}
                  onClick={() => switchProduct(tabKey)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span>{label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="active-product-underline"
                      className="ck-product-text-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeProduct}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeProduct === 'evofills' ? (
                <div className="ed-editorial-info">
                  <h1 className="ed-title">EVOFILLS</h1>
                  <p className="ed-tagline">Blush beyond beauty.</p>

                  <div className="ck-mobile-product-visual ed-mobile-visual">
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

                  <div className="ed-price-row">
                    <span className="ed-price">{selectedFormula.price}</span>
                    <span className="ed-volume">· 15 ml</span>
                  </div>

                  <p className="ed-desc">
                    Formulated for airbrush precision, this liquid blush lays down controlled, even color with every pass.
                  </p>

                  <div className="ed-selector-group">
                    <div className="ed-section-label">Formula</div>
                    <div className="ed-formula-row" role="radiogroup" aria-label="Choose formula">
                      {fillFormulas.map((formula) => {
                        const isSelected = selectedFormulaId === formula.id;
                        return (
                          <button
                            key={formula.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            className={`ed-formula-btn${isSelected ? ' is-selected' : ''}`}
                            onClick={() => setSelectedFormulaId(formula.id)}
                          >
                            {formula.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="ed-selector-group">
                    <div className="ed-section-label ed-shade-readout">
                      <span>Shade</span>
                      <span className="ed-shade-dash">—</span>
                      <span className="ed-shade-active-name">
                        {selectedShade.code} {selectedShade.name}
                      </span>
                    </div>
                    <div className="ed-swatch-row" role="radiogroup" aria-label="Choose shade">
                      {selectedFormula.shades.map((shade) => {
                        const isSelected = selectedShade.code === shade.code;
                        return (
                          <button
                            key={shade.code}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-label={`${shade.code} ${shade.name}`}
                            className={`ed-swatch-btn${isSelected ? ' is-selected' : ''}`}
                            style={{ '--swatch': shade.color }}
                            onClick={() =>
                              setSelectedShadeByFormula((prev) => ({
                                ...prev,
                                [selectedFormulaId]: shade,
                              }))
                            }
                          >
                            <span className="ed-swatch-tooltip" aria-hidden="true">
                              {shade.code} {shade.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="ed-cta-row">
                    <button
                      type="button"
                      className={`ed-add-to-bag-btn${addedProductKey === 'evofills' ? ' is-added' : ''}`}
                      onClick={() => {
                        const numPrice = parseInt(selectedFormula.price.replace(/[^\d]/g, ''), 10) || 2800;
                        addToCart({
                          id: `evofills-${selectedFormula.id}-${selectedShade.code}`,
                          productSlug: 'evo-fills',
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
                    </button>
                    <button
                      type="button"
                      className="ed-buy-now-btn"
                      onClick={() => {
                        const numPrice = parseInt(selectedFormula.price.replace(/[^\d]/g, ''), 10) || 2800;
                        handleBuyNow({
                          id: `evofills-${selectedFormula.id}-${selectedShade.code}`,
                          productSlug: 'evo-fills',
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
                      }}
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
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
                    <span className="ck-price">₹2,500</span>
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
                          productSlug: 'evo-bottles',
                          sku: 'EVO-BOTTLE-20',
                          name: 'Evo-Bottles Refill Capsules',
                          subtitle: 'Pack of 20 empty refillable capsules',
                          price: '₹2,500',
                          numericPrice: 2500,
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
                        handleBuyNow({
                          id: 'evo-bottles-empty-pack',
                          productSlug: 'evo-bottles',
                          sku: 'EVO-BOTTLE-20',
                          name: 'Evo-Bottles Refill Capsules',
                          subtitle: 'Pack of 20 empty refillable capsules',
                          price: '₹2,500',
                          numericPrice: 2500,
                          image: heroCapsules,
                        });
                      }}
                    >
                      Buy Now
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
                <div className="ed-editorial-info">
                  <h1 className="ed-title">EVOMIX</h1>
                  <p className="ed-tagline">Any formula. Airbrush precision.</p>

                  <div className="ck-mobile-product-visual ed-mobile-visual">
                    <EvoMix360Viewer
                      progress={mixProgress}
                      onChange={setMixProgress}
                      editorial
                    />
                  </div>

                  <div className="ed-price-row">
                    <span className="ed-price">₹1,500</span>
                    <span className="ed-volume">· Included with EvoAir</span>
                  </div>

                  <p className="ed-desc">
                    The self-refillable head for EvoAir. Open the top, pour in your own compatible formula or EvoDrops, and spray.
                  </p>

                  <div className="ed-cta-row">
                    <button
                      type="button"
                      className={`ed-add-to-bag-btn${addedProductKey === 'evomix' ? ' is-added' : ''}`}
                      onClick={() => handleAddEvoMix('evomix')}
                    >
                      <AddToCartLabel added={addedProductKey === 'evomix'} />
                    </button>
                    <button
                      type="button"
                      className="ed-buy-now-btn"
                      onClick={() =>
                        handleBuyNow({
                          id: 'evomix',
                          productSlug: 'evo-mix',
                          sku: 'EVO-MIX-HEAD',
                          name: 'EvoMix Refillable Head',
                          subtitle: 'Self-refillable top · Compatible with EvoAir',
                          price: '₹1,500',
                          numericPrice: 1500,
                          image: evoMixFrames[0],
                        })
                      }
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              ) : activeProduct === 'evodrops' ? (
                <div className="ed-editorial-info">
                  <h1 className="ed-title">EVODROPS</h1>
                  <p className="ed-tagline">Skin Perfect</p>

                  <div className="ck-mobile-product-visual ed-mobile-visual">
                    <EvoDrops360Viewer
                      progress={dropsProgress}
                      onChange={setDropsProgress}
                      shadeColor={selectedDropsShade.color}
                      editorial
                    />
                  </div>

                  <div className="ed-price-row">
                    <span className="ed-price">₹1,500</span>
                    <span className="ed-volume">· 15 ml</span>
                  </div>

                  <p className="ed-desc">
                    Liquid pigment tuned for EvoAir&apos;s micro-mist, with a side level window to track every drop.
                  </p>

                  <div className="ed-selector-group">
                    <div className="ed-section-label">Formula</div>
                    <div className="ed-formula-row" role="radiogroup" aria-label="Choose formula">
                      {fillFormulas.map((formula) => {
                        const isSelected = selectedDropsFormulaId === formula.id;
                        return (
                          <button
                            key={formula.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            className={`ed-formula-btn${isSelected ? ' is-selected' : ''}`}
                            onClick={() => setSelectedDropsFormulaId(formula.id)}
                          >
                            {formula.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="ed-selector-group">
                    <div className="ed-section-label ed-shade-readout">
                      <span>Shade</span>
                      <span className="ed-shade-dash">—</span>
                      <span className="ed-shade-active-name">
                        {selectedDropsShade.code} {selectedDropsShade.name}
                      </span>
                    </div>
                    <div className="ed-swatch-row" role="radiogroup" aria-label="Choose shade">
                      {selectedDropsFormula.shades.map((shade) => {
                        const isSelected = selectedDropsShade.code === shade.code;
                        return (
                          <button
                            key={shade.code}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-label={`${shade.code} ${shade.name}`}
                            className={`ed-swatch-btn${isSelected ? ' is-selected' : ''}`}
                            style={{ '--swatch': shade.color }}
                            onClick={() =>
                              setSelectedDropsShadeByFormula((prev) => ({
                                ...prev,
                                [selectedDropsFormulaId]: shade,
                              }))
                            }
                          >
                            <span className="ed-swatch-tooltip" aria-hidden="true">
                              {shade.code} {shade.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="ed-cta-row">
                    <button
                      type="button"
                      className={`ed-add-to-bag-btn${addedProductKey === 'evodrops' ? ' is-added' : ''}`}
                      onClick={() => handleAddEvoDrops('evodrops')}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {addedProductKey === 'evodrops' ? (
                          <motion.span
                            key="added"
                            className="ed-cta-inner"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18 }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            <span>Added to Bag</span>
                          </motion.span>
                        ) : (
                          <motion.span
                            key="default"
                            className="ed-cta-inner"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18 }}
                          >
                            <span>Add to Bag</span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                    <button
                      type="button"
                      className="ed-buy-now-btn"
                      onClick={() =>
                        handleBuyNow({
                          id: `evodrops-${selectedDropsFormula.id}-${selectedDropsShade.code}`,
                          productSlug: 'evo-drops',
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
                        })
                      }
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              ) : (
                <div className="ed-editorial-info">
                  <h1 className="ed-title">EVO-AIR</h1>
                  <p className="ed-tagline">The future of flawless skin.</p>

                  <div className="ck-mobile-product-visual ed-mobile-visual">
                    <img
                      src={evoairRender}
                      alt="Evo-Air Product"
                      className="ck-product-img"
                    />
                  </div>

                  <div className="ed-price-row">
                    <span className="ed-price">₹14,999</span>
                    <span className="ed-volume">· Includes EvoMix, Cable, Case, Device Cleaner Liquid &amp; Brush</span>
                  </div>

                  <p className="ed-desc">
                    Our flagship cordless airbrush device. Micro-mist technology atomizes makeup into a weightless finish with zero brushes or sponges.
                  </p>

                  {FREE_BOTTLE_PROMO && (
                    <>
                      <div className="ed-selector-group">
                        <div className="ed-section-label">
                          Free Evo-Bottle Formula · <span style={{ color: '#42fcff' }}>Included</span>
                        </div>
                        <div className="ed-formula-row" role="radiogroup" aria-label="Choose free Evo-Bottle formula">
                          {fillFormulas.map((formula) => {
                            const isSelected = selectedDeviceFormulaId === formula.id;
                            return (
                              <button
                                key={formula.id}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                className={`ed-formula-btn${isSelected ? ' is-selected' : ''}`}
                                onClick={() => setSelectedDeviceFormulaId(formula.id)}
                              >
                                {formula.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="ed-selector-group">
                        <div className="ed-section-label ed-shade-readout">
                          <span>Free Shade</span>
                          <span className="ed-shade-dash">—</span>
                          <span className="ed-shade-active-name">
                            {selectedDeviceShade.code} {selectedDeviceShade.name}
                          </span>
                        </div>
                        <div className="ed-swatch-row" role="radiogroup" aria-label="Choose free Evo-Bottle shade">
                          {selectedDeviceFormula.shades.map((shade) => {
                            const isSelected = selectedDeviceShade.code === shade.code;
                            return (
                              <button
                                key={shade.code}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                aria-label={`${shade.code} ${shade.name}`}
                                className={`ed-swatch-btn${isSelected ? ' is-selected' : ''}`}
                                style={{ '--swatch': shade.color }}
                                onClick={() =>
                                  setSelectedDeviceShadeByFormula((prev) => ({
                                    ...prev,
                                    [selectedDeviceFormulaId]: shade,
                                  }))
                                }
                              >
                                <span className="ed-swatch-tooltip" aria-hidden="true">
                                  {shade.code} {shade.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}

                  <div className="ed-cta-row">
                    <button
                      type="button"
                      className={`ed-add-to-bag-btn${addedProductKey === 'evoair' ? ' is-added' : ''}`}
                      onClick={() => handleAddEvoAir(false)}
                    >
                      <AddToCartLabel added={addedProductKey === 'evoair'} />
                    </button>
                    <button
                      type="button"
                      className="ed-buy-now-btn"
                      onClick={() => handleAddEvoAir(true)}
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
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
                  editorial
                />
              ) : activeProduct === 'evodrops' ? (
                <EvoDrops360Viewer
                  progress={dropsProgress}
                  onChange={setDropsProgress}
                  shadeColor={selectedDropsShade.color}
                  editorial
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

      <section className="ed-details-section">
        <div className="ed-accordion-list">
          {(activeProduct === 'evodrops'
            ? [
                {
                  title: 'Product details',
                  body: '15 ml glass dropper bottle with a side level window and milliliter markings so you can see exactly how much formula remains. Purple label with subtle butterfly detailing.',
                },
                {
                  title: 'How to use',
                  body: 'Shake well before use. Open the top of your EvoMix head, pour in EvoDrops, close securely, and select low, medium, or high airflow on your EvoAir device.',
                },
                {
                  title: 'Ingredients',
                  body: 'Full ingredient disclosure coming soon. Formulated specifically for smooth micro-mist atomization.',
                },
                {
                  title: 'Compatibility',
                  body: 'Made for EvoAir with the EvoMix refillable head. Available across all 20 Foundation, Blush, and Highlighter shades.',
                },
              ]
            : activeProduct === 'evomix'
              ? [
                  {
                    title: 'Product details',
                    body: 'Self-refillable top head included with every EvoAir device and available standalone. Finished in a clean gloss that matches EvoAir.',
                  },
                  {
                    title: 'How to use',
                    body: 'Open the top of EvoMix, pour in your compatible liquid formula or EvoDrops (shake well first), close, attach to EvoAir, and choose your airflow speed.',
                  },
                  {
                    title: 'Compatibility',
                    body: 'Pairs with EvoDrops and compatible liquid foundations, blushes, and highlighters across low, medium, and high EvoAir airflow speeds.',
                  },
                ]
              : activeProduct === 'evofills'
                ? [
                    {
                      title: 'Product details',
                      body: '15 ml pre-filled airbrush liquid formula capsule engineered for controlled, even color delivery with zero brushes or sponges.',
                    },
                    {
                      title: 'How to use',
                      body: 'Snap your selected Evo-Fills capsule into EvoAir, power on, and apply in light passes from 4–6 inches away.',
                    },
                    {
                      title: 'Compatibility',
                      body: 'Designed exclusively for the Evo-Air cordless device across Foundation, Blush, and Highlighter formulas.',
                    },
                  ]
                : [
                    {
                      title: 'Product details',
                      body: 'Cordless micro-mist airbrush device with 3-speed customizable airflow control, whisper-quiet motor, and USB-C fast charging. Includes EvoMix, charging cable, and travel case.',
                    },
                    {
                      title: 'How to use',
                      body: 'Attach EvoMix or an Evo-Fills capsule, select low, medium, or high airflow, and mist evenly in smooth passes for a weightless finish.',
                    },
                    {
                      title: 'Compatibility',
                      body: 'Works with Evo-Fills pre-filled capsules, EvoMix self-refillable head, and EvoDrops liquid formulas.',
                    },
                  ]
          ).map((item, idx) => {
            const isOpen = openDropsAccordion === idx;
            return (
              <div key={`${activeProduct}-${item.title}`} className="ed-accordion-item">
                <button
                  type="button"
                  className="ed-accordion-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenDropsAccordion(isOpen ? null : idx)}
                >
                  <span>{item.title}</span>
                  <span className="ed-accordion-plus" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      style={{ overflow: 'hidden' }}
                    >
                      <p className="ed-accordion-body">{item.body}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
      </>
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
