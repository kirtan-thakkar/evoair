import React, { useEffect, useRef, useState } from 'react';
import Layout from './Layout';
import MagneticButton from './MagneticButton';
import newLogo from '../assets/new-logo.png';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { AuthNavButton, AuthModal } from './AuthModal';
import './OrdersPage.css';

const formatCurrency = (val) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
};

const getStatusBadge = (status) => {
  switch (status?.toLowerCase()) {
    case 'delivered':
      return { label: 'Delivered', className: 'is-delivered' };
    case 'shipped':
    case 'in_transit':
      return { label: 'In Transit', className: 'is-processing' };
    case 'processing':
    case 'paid':
    case 'confirmed':
      return { label: 'Preparing Order', className: 'is-processing' };
    case 'pending_payment':
    default:
      return { label: 'Order Placed', className: 'is-pending' };
  }
};

const getStepperStage = (status) => {
  switch (status?.toLowerCase()) {
    case 'delivered':
      return 4;
    case 'in_transit':
    case 'shipped':
      return 3;
    case 'processing':
    case 'paid':
    case 'confirmed':
      return 2;
    case 'pending_payment':
    default:
      return 1;
  }
};

const CONFETTI_COLORS = ['#d4af37', '#f5e6b3', '#34d399', '#ffffff', '#e5c158'];

const OrderSuccessOverlay = ({ orderId, onDone }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: Math.random() * 8 + 4,
      h: Math.random() * 5 + 3,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      vx: (Math.random() - 0.5) * 3,
      vy: Math.random() * 4 + 2.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.15,
    }));

    let animId;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > canvas.height + 20) {
          p.y = -10;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      animId = requestAnimationFrame(render);
    };
    render();

    const timer = setTimeout(() => {
      onDone();
    }, 3500);

    return () => {
      cancelAnimationFrame(animId);
      clearTimeout(timer);
    };
  }, [onDone]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#050505',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '24px',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      />
      <div style={{ position: 'relative', zIndex: 1, maxWidth: '460px' }}>
        <div
          style={{
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            border: '1px solid rgba(52, 211, 153, 0.5)',
            background: 'rgba(52, 211, 153, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
            color: '#34d399',
            fontSize: '32px',
          }}
        >
          ✓
        </div>
        <h1
          style={{
            fontSize: '28px',
            fontWeight: 500,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: '#f5f5f7',
            marginBottom: '12px',
          }}
        >
          Order Placed
        </h1>
        <p style={{ color: '#a0a0a5', fontSize: '14px', lineHeight: 1.6, marginBottom: '20px' }}>
          Your payment has been verified and your Evoluir order is confirmed.
          {orderId ? ` Reference: ${orderId.slice(0, 8).toUpperCase()}` : ''}
        </p>
        <div
          style={{
            fontSize: '12px',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: '#d4af37',
          }}
        >
          Redirecting to your orders...
        </div>
      </div>
    </div>
  );
};

const OrdersPage = () => {
  const { user, isAuthenticated, authReady } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [showSuccessCelebration, setShowSuccessCelebration] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('status') === 'success';
  });
  const [successOrderId] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('orderId') || '';
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Route Protection: /orders is strictly for signed-in users. Redirect guests to home.
  useEffect(() => {
    if (authReady && !isAuthenticated) {
      window.location.replace('/');
    }
  }, [authReady, isAuthenticated]);

  useEffect(() => {
    if (!authReady) return;

    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    const fetchOrders = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await apiFetch('/api/v1/orders');
        const json = await res.json();

        if (!res.ok) {
          throw new Error(json.message || 'Failed to load orders');
        }

        const paidOrders = (json.data?.orders || []).filter(
          (o) => o.status !== 'pending_payment' && o.status !== 'cancelled'
        );
        setOrders(paidOrders);
      } catch (err) {
        setError(err.message || 'Error fetching orders');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [authReady, isAuthenticated]);

  if (!authReady || !isAuthenticated) {
    return (
      <Layout>
        <div
          className="orders-page"
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#050505',
          }}
        >
          <div style={{ color: '#a0a0a5', fontSize: '13px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Verifying secure session...
          </div>
        </div>
      </Layout>
    );
  }

  if (showSuccessCelebration) {
    return (
      <OrderSuccessOverlay
        orderId={successOrderId}
        onDone={() => {
          setShowSuccessCelebration(false);
          window.history.replaceState({}, '', '/orders');
        }}
      />
    );
  }

  return (
    <Layout>
      <div className="orders-page">
        {/* ── Top Navigation Bar ── */}
        <nav className="orders-nav">
          <div className="orders-nav-left">
            <a href="/" className="orders-nav-logo">
              <img src={newLogo} alt="Evoluir" />
              <span className="orders-nav-wordmark">Evoluir</span>
            </a>
          </div>
          <div className="orders-nav-right">
            {user?.role === 'admin' && (
              <a href="/admin" className="admin-portal-pill">
                Admin Console &rarr;
              </a>
            )}
            <MagneticButton
              href="/products"
              className="btn-secondary"
              style={{ padding: '8px 18px', fontSize: '9px' }}
            >
              Continue Shopping
            </MagneticButton>
            <AuthNavButton />
          </div>
        </nav>

        {/* ── Main Orders Container ── */}
        <main className="orders-container">
          <div className="orders-header">
            <span className="orders-sub-label">Evoluir · Customer Account</span>
            <h1 className="orders-title">Your Orders</h1>
            <p className="orders-desc">
              Track live package dispatch, expected delivery windows, and your complete purchase history.
            </p>
          </div>

          {loading ? (
            /* ── Loading Skeleton ── */
            <div className="orders-skeleton-wrap">
              <div className="order-skeleton-card">
                <div className="order-skeleton-header">
                  <div className="order-skeleton-pill" style={{ width: '180px' }} />
                  <div className="order-skeleton-pill" style={{ width: '120px' }} />
                </div>
                <div className="order-skeleton-item" />
                <div className="order-skeleton-item" />
              </div>
              <div className="order-skeleton-card">
                <div className="order-skeleton-header">
                  <div className="order-skeleton-pill" style={{ width: '160px' }} />
                  <div className="order-skeleton-pill" style={{ width: '110px' }} />
                </div>
                <div className="order-skeleton-item" />
              </div>
            </div>
          ) : error ? (
            /* ── Error Banner ── */
            <div
              style={{
                background: 'rgba(255, 75, 75, 0.08)',
                border: '1px solid rgba(255, 75, 75, 0.3)',
                color: '#ff7070',
                borderRadius: '14px',
                padding: '20px 24px',
                fontSize: '13.5px',
              }}
            >
              ⚠ {error}
            </div>
          ) : orders.length === 0 ? (
            /* ── Empty Orders State ── */
            <div className="orders-empty-state">
              <div className="orders-empty-icon">📦</div>
              <h2 className="orders-empty-title">No Orders Placed Yet</h2>
              <p className="orders-empty-sub">
                Your luxury acquisition archives will appear here as soon as you place your first order.
              </p>
              <MagneticButton
                href="/products"
                className="btn-primary"
                style={{ padding: '14px 28px', fontSize: '12px' }}
              >
                Explore Starcast Collection
              </MagneticButton>
            </div>
          ) : (
            /* ── Orders Stack ── */
            <div className="orders-list">
              {orders.map((order) => {
                const badge = getStatusBadge(order.status);
                const totalRupees = Math.round((order.total_paise || 0) / 100);

                const formattedCreatedDate = order.created_at
                  ? new Date(order.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Recent Order';

                const formattedDeliveryDate = order.expected_delivery_date
                  ? new Date(order.expected_delivery_date).toLocaleDateString('en-IN', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Within 4–6 Business Days';

                const shipping = order.shipping_address || {};

                return (
                  <article key={order.id} className="order-card">
                    {/* ── Order Header ── */}
                    <div className="order-card-header">
                      <div className="order-id-block">
                        <span className="order-id-label">Order Number</span>
                        <span className="order-id-code">
                          #{order.order_number || (order.id ? order.id.slice(0, 8).toUpperCase() : 'EVO')}
                        </span>
                      </div>
                      <div className="order-header-meta">
                        <span className="order-date">Placed: {formattedCreatedDate}</span>
                        <span className={`order-status-pill ${badge.className}`}>
                          ● {badge.label}
                        </span>
                      </div>
                    </div>

                    {/* ── 4-Step Live Delivery Progress Stepper ── */}
                    {(() => {
                      const stage = getStepperStage(order.status);
                      const fillWidth = stage === 4 ? '100%' : stage === 3 ? '66%' : stage === 2 ? '33%' : '0%';
                      return (
                        <div className="order-stepper-wrap">
                          <div className="order-stepper-track">
                            <div className="order-stepper-bar-bg" />
                            <div className="order-stepper-bar-fill" style={{ width: fillWidth }} />

                            <div className={`order-stepper-step ${stage >= 1 ? (stage === 1 ? 'is-active' : 'is-completed') : ''}`}>
                              <div className="order-stepper-dot">{stage > 1 ? '✓' : '1'}</div>
                              <span className="order-stepper-text">Order Placed</span>
                            </div>

                            <div className={`order-stepper-step ${stage >= 2 ? (stage === 2 ? 'is-active' : 'is-completed') : ''}`}>
                              <div className="order-stepper-dot">{stage > 2 ? '✓' : '2'}</div>
                              <span className="order-stepper-text">Preparing</span>
                            </div>

                            <div className={`order-stepper-step ${stage >= 3 ? (stage === 3 ? 'is-active' : 'is-completed') : ''}`}>
                              <div className="order-stepper-dot">{stage > 3 ? '✓' : '3'}</div>
                              <span className="order-stepper-text">In Transit</span>
                            </div>

                            <div className={`order-stepper-step ${stage === 4 ? 'is-active is-completed' : ''}`}>
                              <div className="order-stepper-dot">{stage === 4 ? '✓' : '4'}</div>
                              <span className="order-stepper-text">Delivered</span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* ── Prominent Expected Delivery Date Banner ── */}
                    <div className="order-delivery-banner">
                      <div className="order-delivery-left">
                        <div className="order-delivery-icon-box">⚡</div>
                        <div className="order-delivery-info">
                          <span className="order-delivery-title">Expected Delivery Window</span>
                          <span className="order-delivery-date">{formattedDeliveryDate}</span>
                          <span className="order-delivery-sub">
                            Hand-prepared with precision. Tracking and manual updates coordinated directly.
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* ── Order Line Items ── */}
                    <div className="order-items-wrap">
                      <div className="order-items-title">Items in this Order</div>
                      {(order.items || []).map((item, idx) => {
                        const itemPriceRupees = Math.round((item.unit_price_paise || 0) / 100);
                        const itemTotalRupees = itemPriceRupees * (item.quantity || 1);
                        const isComplimentary =
                          (item.unit_price_paise === 0 || itemTotalRupees === 0) &&
                          (item.product_slug === 'evo-bottles' ||
                            item.product_name?.toLowerCase().includes('bottle'));
                        const formulaLabel =
                          item.formula && item.formula !== 'foundation' && item.formula !== 'accessories'
                            ? item.formula.charAt(0).toUpperCase() + item.formula.slice(1)
                            : null;

                        return (
                          <div key={item.id || idx} className="order-item-row">
                            <div className="order-item-left">
                              <div className="order-item-headline">
                                <span className="order-item-name">
                                  {item.product_name || 'Evo-Air Device'}
                                </span>
                                {formulaLabel && (
                                  <span className="order-item-formula-tag">
                                    {formulaLabel}
                                  </span>
                                )}
                                {isComplimentary && (
                                  <span
                                    style={{
                                      marginLeft: '8px',
                                      padding: '2px 8px',
                                      background: 'rgba(66, 252, 255, 0.1)',
                                      border: '1px solid rgba(66, 252, 255, 0.3)',
                                      borderRadius: '4px',
                                      fontSize: '10px',
                                      color: '#42fcff',
                                      textTransform: 'uppercase',
                                      letterSpacing: '0.04em',
                                    }}
                                  >
                                    1 Free Shade Offer
                                  </span>
                                )}
                              </div>
                              <div className="order-item-meta">
                                {item.color_hex && (
                                  <span
                                    className="order-item-swatch"
                                    style={{ backgroundColor: item.color_hex }}
                                  />
                                )}
                                {item.shade_name && (
                                  <span className="order-item-shade">
                                    {item.shade_code ? `${item.shade_code} · ` : ''}{item.shade_name}
                                  </span>
                                )}
                                <span className="order-item-qty">Qty: {item.quantity || 1}</span>
                              </div>
                            </div>
                            {isComplimentary ? (
                              <div className="order-item-right" style={{ textAlign: 'right' }}>
                                <div style={{ textDecoration: 'line-through', opacity: 0.5, fontSize: '11px', color: '#a0a0a5' }}>
                                  ₹1,799
                                </div>
                                <div style={{ color: '#42fcff', fontWeight: 600, fontSize: '14px' }}>
                                  ₹0 · FREE
                                </div>
                              </div>
                            ) : (
                              <span className="order-item-right">
                                ₹{itemTotalRupees.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* ── Card Footer: Shipping Destination & Totals ── */}
                    <div className="order-card-footer">
                      <div className="order-shipping-summary">
                        <span className="order-shipping-title">Shipping Address</span>
                        <div className="order-shipping-dest">
                          <strong>{shipping.name || user?.name}</strong> · {shipping.phone || user?.phone}
                          <br />
                          {shipping.line1}
                          {shipping.line2 ? `, ${shipping.line2}` : ''}
                          <br />
                          {shipping.city}, {shipping.state} — {shipping.pincode}
                        </div>
                      </div>

                      <div className="order-price-summary">
                        <span className="order-price-label">Total Amount Paid</span>
                        <span className="order-price-total">
                          ₹{totalRupees.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>

        {/* ── Auth Modal if sign in needed ── */}
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={() => setAuthModalOpen(false)}
        />
      </div>
    </Layout>
  );
};

export default OrdersPage;
