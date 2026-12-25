/**
 * Seed data for EvoAir Storefront (UUID Enabled)
 * Includes complete Foundation, Blush, and Highlighter shade formulas
 */
import 'dotenv/config';
import { db, closeDb } from '../config/db.js';
import { env } from '../config/env.js';
import { products, productVariants } from './schema.js';

if (env.NODE_ENV === 'production') {
  console.error('❌ Cannot run seed in production environment!');
  process.exit(1);
}

export const SEED_PRODUCT_IDS = {
  EVOAIR: '00000000-0000-4000-8000-000000000001',
  EVO_FILLS: '00000000-0000-4000-8000-000000000002',
  EVO_BOTTLES: '00000000-0000-4000-8000-000000000003',
  EVO_MIX: '00000000-0000-4000-8000-000000000004',
  EVO_DROPS: '00000000-0000-4000-8000-000000000005',
};

// Foundation Shades (10)
export const FOUNDATION_SHADES = [
  { code: '02', name: 'Halo', color: '#d8a978' },
  { code: '03', name: 'Flare', color: '#e7b894' },
  { code: '06', name: 'Serene', color: '#d19a57' },
  { code: '07', name: 'Astra', color: '#b18368' },
  { code: '10', name: 'Amber', color: '#c98a4a' },
  { code: '11', name: 'Dawn', color: '#b87543' },
  { code: '14', name: 'Cosmic', color: '#9b621f' },
  { code: '15', name: 'Stardusk', color: '#a96e3b' },
  { code: '18', name: 'Galaxy', color: '#8a542e' },
  { code: '19', name: 'Nebula', color: '#61341f' },
];

// Blush Shades (5)
export const BLUSH_SHADES = [
  { code: 'B01', name: 'Terra Nova', color: '#a84f34' },
  { code: 'B02', name: 'Sun Halo', color: '#ec7554' },
  { code: 'B03', name: 'Stellar Rose', color: '#d75068' },
  { code: 'B04', name: 'Comet Glow', color: '#e53935' },
  { code: 'B05', name: 'Pink Constellation', color: '#e98676' },
];

// Highlighter Shades (5)
export const HIGHLIGHTER_SHADES = [
  { code: 'H01', name: 'Moonveil', color: '#e9d9c6' },
  { code: 'H02', name: 'Cosmic Bronze', color: '#c7774a' },
  { code: 'H03', name: 'Sun Halo', color: '#dca46a' },
  { code: 'H04', name: 'Celestial Glow', color: '#e8c79d' },
  { code: 'H05', name: 'Rose Nebula', color: '#df8e9b' },
];

const seed = async () => {
  try {
    console.log('🌱 Starting database seeding with Foundation, Blush, and Highlighter formulas...');

    // 1. Insert product: EvoAir Device
    await db
      .insert(products)
      .values({
        id: SEED_PRODUCT_IDS.EVOAIR,
        name: 'Evo-Air Device',
        slug: 'evoair',
        description: 'Flagship cordless micro-mist skincare and airbrush luxury device.',
        is_active: true,
      })
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          name: 'Evo-Air Device',
          description: 'Flagship cordless micro-mist skincare and airbrush luxury device.',
        },
      });

    // 2. Insert product: Evo-Fills Prefills
    await db
      .insert(products)
      .values({
        id: SEED_PRODUCT_IDS.EVO_FILLS,
        name: 'Evo-Fills Prefills',
        slug: 'evo-fills',
        description: 'Sterile pre-filled formula capsules for instant snap-in atomization.',
        is_active: true,
      })
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          name: 'Evo-Fills Prefills',
          description: 'Sterile pre-filled formula capsules for instant snap-in atomization.',
        },
      });

    // 3. Insert product: Evo-Bottles
    await db
      .insert(products)
      .values({
        id: SEED_PRODUCT_IDS.EVO_BOTTLES,
        name: 'Evo-Bottles',
        slug: 'evo-bottles',
        description: 'Single refillable capsule bottle compatible with your personal formulas.',
        is_active: true,
      })
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          name: 'Evo-Bottles',
          description: 'Single refillable capsule bottle compatible with your personal formulas.',
        },
      });

    // 4. Insert product: EvoMix
    await db
      .insert(products)
      .values({
        id: SEED_PRODUCT_IDS.EVO_MIX,
        name: 'EvoMix',
        slug: 'evo-mix',
        description: 'Self-refillable head compatible with the Evo-Air device.',
        is_active: true,
      })
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          name: 'EvoMix',
          description: 'Self-refillable head compatible with the Evo-Air device.',
        },
      });

    // 5. Insert product: EvoDrops
    await db
      .insert(products)
      .values({
        id: SEED_PRODUCT_IDS.EVO_DROPS,
        name: 'EvoDrops',
        slug: 'evo-drops',
        description: 'Concentrated 15 ml pigment drops for custom-blended coverage.',
        is_active: true,
      })
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          name: 'EvoDrops',
          description: 'Concentrated 15 ml pigment drops for custom-blended coverage.',
        },
      });

    const buildShadeVariants = ({
      productId,
      idPrefix,
      formula,
      shades,
      idOffset,
      skuFn,
      pricePaise,
      stockQty,
    }) =>
      shades.map((s, idx) => {
        const numStr = String(idOffset + idx).padStart(2, '0');
        return {
          id: `${idPrefix}${numStr}`,
          product_id: productId,
          formula,
          shade_name: s.name,
          shade_code: s.code,
          color_hex: s.color,
          sku: skuFn(s, numStr),
          price_paise: pricePaise,
          stock_qty: stockQty,
        };
      });

    const allVariants = [
      // ── Standalone Evo-Air Device Hardware (₹14,999) ──
      {
        id: '11111111-1111-4111-8111-000000000000',
        product_id: SEED_PRODUCT_IDS.EVOAIR,
        formula: 'hardware',
        shade_name: 'Standard Hardware',
        shade_code: 'STD',
        color_hex: '#111111',
        sku: 'EVO-AIR-DEVICE',
        price_paise: 1499900,
        stock_qty: 100,
      },
      // ── EvoAir Device Starter Variants (₹14,999) ──
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVOAIR, idPrefix: '11111111-1111-4111-8111-0000000000', formula: 'foundation', shades: FOUNDATION_SHADES, idOffset: 1, skuFn: (_s, n) => `EVO-${n}`, pricePaise: 1499900, stockQty: 50 }),
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVOAIR, idPrefix: '11111111-1111-4111-8111-0000000000', formula: 'blush', shades: BLUSH_SHADES, idOffset: 11, skuFn: (s) => `EVO-${s.code}`, pricePaise: 1499900, stockQty: 40 }),
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVOAIR, idPrefix: '11111111-1111-4111-8111-0000000000', formula: 'highlighter', shades: HIGHLIGHTER_SHADES, idOffset: 21, skuFn: (s) => `EVO-${s.code}`, pricePaise: 1499900, stockQty: 40 }),
      // ── Evo-Fills Refill Variants (₹2,500) ──
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVO_FILLS, idPrefix: '22222222-2222-4222-8222-0000000000', formula: 'foundation', shades: FOUNDATION_SHADES, idOffset: 1, skuFn: (s) => `FILL-FND-${s.code}`, pricePaise: 250000, stockQty: 60 }),
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVO_FILLS, idPrefix: '22222222-2222-4222-8222-0000000000', formula: 'blush', shades: BLUSH_SHADES, idOffset: 11, skuFn: (s) => `FILL-BLUSH-${s.code}`, pricePaise: 250000, stockQty: 50 }),
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVO_FILLS, idPrefix: '22222222-2222-4222-8222-0000000000', formula: 'highlighter', shades: HIGHLIGHTER_SHADES, idOffset: 21, skuFn: (s) => `FILL-HL-${s.code}`, pricePaise: 250000, stockQty: 45 }),
      // ── Legacy Evo-Fill 10-Pack Refills (₹2,500) ──
      {
        id: '11111111-1111-4111-8111-000000000051',
        product_id: SEED_PRODUCT_IDS.EVO_FILLS,
        formula: 'foundation',
        shade_name: 'Pre-filled Capsules (Pack of 10)',
        shade_code: 'CAPSULE-10',
        color_hex: '#d8a978',
        sku: 'EVO-FILL-10',
        price_paise: 250000,
        stock_qty: 50,
      },
      // ── Evo-Bottles Variants (₹1,799) ──
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVO_BOTTLES, idPrefix: '33333333-3333-4333-8333-0000000000', formula: 'foundation', shades: FOUNDATION_SHADES, idOffset: 1, skuFn: (s) => `BTL-FND-${s.code}`, pricePaise: 179900, stockQty: 60 }),
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVO_BOTTLES, idPrefix: '33333333-3333-4333-8333-0000000000', formula: 'blush', shades: BLUSH_SHADES, idOffset: 11, skuFn: (s) => `BTL-BLUSH-${s.code}`, pricePaise: 179900, stockQty: 50 }),
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVO_BOTTLES, idPrefix: '33333333-3333-4333-8333-0000000000', formula: 'highlighter', shades: HIGHLIGHTER_SHADES, idOffset: 21, skuFn: (s) => `BTL-HL-${s.code}`, pricePaise: 179900, stockQty: 45 }),
      // ── Evo-Bottles Standard Single Bottle (₹1,799) ──
      {
        id: '11111111-1111-4111-8111-000000000052',
        product_id: SEED_PRODUCT_IDS.EVO_BOTTLES,
        formula: 'accessories',
        shade_name: 'Single Refillable Bottle',
        shade_code: 'BOTTLE-01',
        color_hex: '#ffffff',
        sku: 'EVO-BOTTLE-20',
        price_paise: 179900,
        stock_qty: 50,
      },
      // ── EvoMix Refillable Head (₹1,500) ──
      {
        id: '44444444-4444-4444-8444-000000000001',
        product_id: SEED_PRODUCT_IDS.EVO_MIX,
        formula: 'hardware',
        shade_name: 'Standard Refillable Head',
        shade_code: 'STD',
        color_hex: '#111111',
        sku: 'EVO-MIX-HEAD',
        price_paise: 150000,
        stock_qty: 100,
      },
      // ── EvoDrops Variants (₹1,500) ──
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVO_DROPS, idPrefix: '55555555-5555-4555-8555-0000000000', formula: 'foundation', shades: FOUNDATION_SHADES, idOffset: 1, skuFn: (s) => `DROP-FND-${s.code}`, pricePaise: 150000, stockQty: 60 }),
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVO_DROPS, idPrefix: '55555555-5555-4555-8555-0000000000', formula: 'blush', shades: BLUSH_SHADES, idOffset: 11, skuFn: (s) => `DROP-BLUSH-${s.code}`, pricePaise: 150000, stockQty: 50 }),
      ...buildShadeVariants({ productId: SEED_PRODUCT_IDS.EVO_DROPS, idPrefix: '55555555-5555-4555-8555-0000000000', formula: 'highlighter', shades: HIGHLIGHTER_SHADES, idOffset: 21, skuFn: (s) => `DROP-HL-${s.code}`, pricePaise: 150000, stockQty: 45 }),
    ];

    // Insert or update all variants
    for (const v of allVariants) {
      await db
        .insert(productVariants)
        .values({
          id: v.id,
          product_id: v.product_id,
          formula: v.formula,
          shade_name: v.shade_name,
          shade_code: v.shade_code,
          color_hex: v.color_hex,
          sku: v.sku,
          price_paise: v.price_paise,
          stock_qty: v.stock_qty,
          is_active: true,
        })
        .onConflictDoUpdate({
          target: productVariants.id,
          set: {
            formula: v.formula,
            shade_name: v.shade_name,
            shade_code: v.shade_code,
            color_hex: v.color_hex,
            price_paise: v.price_paise,
            stock_qty: v.stock_qty,
          },
        });
    }

    console.log(`✅ Successfully seeded ${allVariants.length} product variants across Foundation, Blush, and Highlighter!`);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  } finally {
    await closeDb();
  }
};

seed();
