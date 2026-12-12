import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCart } from '../utils/cart';
import { saveNavigationSource, getAppUrl } from '../utils/navigation';

const isCartPage = () => {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  return path.endsWith('/cart') || path.endsWith('/cart.html') || window.location.hash === '#cart';
};

export const CartNavButton = ({ className = '', style = {} }) => {
  const { totalCount } = useCart();
  const [pulsing, setPulsing] = useState(false);
  const [toastItem, setToastItem] = useState(null);
  const pulseTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    const handleAdded = (event) => {
      const addedItem = event?.detail?.item || null;
      setPulsing(false);
      requestAnimationFrame(() => setPulsing(true));
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = setTimeout(() => setPulsing(false), 750);

      if (addedItem) {
        setToastItem(addedItem);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setToastItem(null), 3400);
      }
    };

    window.addEventListener('evoair_cart_added', handleAdded);
    return () => {
      window.removeEventListener('evoair_cart_added', handleAdded);
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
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

  return (
    <div className="cart-nav-wrapper">
      <a
        href={getAppUrl('cart')}
        onClick={navigateToCart}
        className={`cart-nav-link ${totalCount > 0 ? 'has-items' : ''} ${pulsing ? 'is-pulsing' : ''} ${className}`}
        aria-label={`Go to Cart (${totalCount} ${totalCount === 1 ? 'item' : 'items'})`}
        style={style}
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="cart-nav-icon"
        >
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
        <span className="cart-nav-label">Go to Cart</span>
        {totalCount > 0 && (
          <span className="cart-badge-count">
            {totalCount}
          </span>
        )}
      </a>

      <AnimatePresence>
        {toastItem && (
          <motion.div
            key={`${toastItem.id}-${toastItem.shadeCode || 'default'}-${totalCount}`}
            className="cart-added-toast"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
          >
            <span className="cart-added-toast-check" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <motion.polyline
                  points="20 6 9 17 4 12"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.28, delay: 0.05, ease: 'easeOut' }}
                />
              </svg>
            </span>
            <div className="cart-added-toast-copy">
              <div className="cart-added-toast-title">Added to cart</div>
              <div className="cart-added-toast-item">
                {toastItem.name}
                {toastItem.shadeName ? ` · ${toastItem.shadeName}` : ''}
              </div>
            </div>
            <a
              href={getAppUrl('cart')}
              onClick={navigateToCart}
              className="cart-added-toast-cta"
            >
              Go to Cart
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      <span className="sr-only" role="status" aria-live="polite">
        {toastItem
          ? `Added ${toastItem.name} to your cart. Your cart now has ${totalCount} ${totalCount === 1 ? 'item' : 'items'}.`
          : ''}
      </span>
    </div>
  );
};

export default CartNavButton;
