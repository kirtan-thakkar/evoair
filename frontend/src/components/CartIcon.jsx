import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCart } from '../utils/cart';
import { saveNavigationSource, getAppUrl } from '../utils/navigation';
import iconBag from '../assets/icon-bag.png';

const isCartPage = () => {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  return path.endsWith('/cart') || path.endsWith('/cart.html') || window.location.hash === '#cart';
};

const getShortBagName = (name = '') => {
  const lower = name.toLowerCase();
  if (lower.includes('evofill') || lower.includes('evo-fill')) return 'EvoFills';
  if (lower.includes('evomix') || lower.includes('evo-mix')) return 'EvoMix';
  if (lower.includes('evodrop') || lower.includes('evo-drop')) return 'EvoDrops';
  if (lower.includes('evoair') || lower.includes('evo-air')) return 'EvoAir';
  return name.split(' ')[0] || name;
};

export const CartNavButton = ({ className = '', style = {} }) => {
  const { totalCount } = useCart();
  const [expandedItem, setExpandedItem] = useState(null);
  const [displayItem, setDisplayItem] = useState(null);
  const [bagGlow, setBagGlow] = useState(false);
  const expandTimerRef = useRef(null);
  const unmountTimerRef = useRef(null);
  const glowTimerRef = useRef(null);

  useEffect(() => {
    const handleAdded = (event) => {
      const addedItem = event?.detail?.item || null;
      if (!addedItem) return;

      setBagGlow(false);
      if (expandTimerRef.current) clearTimeout(expandTimerRef.current);
      if (unmountTimerRef.current) clearTimeout(unmountTimerRef.current);
      if (glowTimerRef.current) clearTimeout(glowTimerRef.current);

      setDisplayItem(addedItem);
      requestAnimationFrame(() => setExpandedItem(addedItem));

      expandTimerRef.current = setTimeout(() => {
        setExpandedItem(null);
        unmountTimerRef.current = setTimeout(() => {
          setDisplayItem(null);
        }, 780);
        setBagGlow(true);
        glowTimerRef.current = setTimeout(() => setBagGlow(false), 750);
      }, 2000);
    };

    window.addEventListener('evoair_cart_added', handleAdded);
    return () => {
      window.removeEventListener('evoair_cart_added', handleAdded);
      if (expandTimerRef.current) clearTimeout(expandTimerRef.current);
      if (unmountTimerRef.current) clearTimeout(unmountTimerRef.current);
      if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
    };
  }, []);

  if (isCartPage()) {
    return null;
  }

  const navigateToCart = (e) => {
    saveNavigationSource();

    const path = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    if (isCartPage()) {
      e.preventDefault();
      return;
    }
    if (path === '/' || path === '/index.html' || path === '/evoair' || path === '/evoair/index.html') {
      e.preventDefault();
      window.location.hash = '#cart';
    }
  };

  const formattedCount = String(totalCount).padStart(2, '0');
  const isExpanded = Boolean(expandedItem);

  return (
    <div className="cart-nav-wrapper">
      <a
        href={getAppUrl('cart')}
        onClick={navigateToCart}
        className={`cart-nav-link ${totalCount > 0 ? 'has-items' : ''} ${isExpanded ? 'is-expanded' : ''} ${bagGlow ? 'is-bag-glow' : ''} ${className}`}
        aria-label={`Bag (${totalCount} ${totalCount === 1 ? 'item' : 'items'})`}
        style={style}
      >
        <span className={`cart-expand-slot${isExpanded ? ' is-open' : ''}`} aria-hidden={!isExpanded}>
          {displayItem && (
            <span className="cart-expand-content">
              {displayItem.shadeSwatch ? (
                <span
                  className="cart-expand-swatch"
                  style={{ backgroundColor: displayItem.shadeSwatch }}
                  aria-hidden="true"
                />
              ) : displayItem.image ? (
                <img
                  src={displayItem.image}
                  alt=""
                  className="cart-expand-thumb"
                  aria-hidden="true"
                />
              ) : null}
              <span className="cart-expand-meta">
                <span className="cart-expand-name">{getShortBagName(displayItem.name)}</span>
              </span>
            </span>
          )}
        </span>

        <img
          src={iconBag}
          alt=""
          className="cart-nav-icon"
          aria-hidden="true"
          style={{ width: '16px', height: '16px', objectFit: 'contain' }}
        />
        <span className="cart-nav-label">
          Bag
          {totalCount > 0 && (
            <span className="cart-sup-slot" aria-hidden="true">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={formattedCount}
                  className="cart-sup-digits"
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  exit={{ y: '-100%', opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {formattedCount}
                </motion.span>
              </AnimatePresence>
            </span>
          )}
        </span>
      </a>

      <span className="sr-only" role="status" aria-live="polite">
        {expandedItem
          ? `Added ${expandedItem.name}${expandedItem.shadeName ? ` ${expandedItem.shadeName}` : ''} to your bag. Your bag now has ${totalCount} ${totalCount === 1 ? 'item' : 'items'}.`
          : ''}
      </span>
    </div>
  );
};

export default CartNavButton;
