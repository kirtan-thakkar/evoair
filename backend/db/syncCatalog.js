/**
 * Idempotent production-safe catalog sync for EvoMix, EvoDrops, and Evo-Fills pricing.
 * Safe to run when NODE_ENV=production: never resets live stock_qty on existing variants.
 *
 * Usage: node db/syncCatalog.js
 */
import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db, closeDb } from '../config/db.js';
import { products, productVariants } from './schema.js';

const PRODUCT_IDS = {
  EVO_FILLS: '00000000-0000-4000-8000-000000000002',
  EVO_MIX: '00000000-0000-4000-8000-000000000004',
  EVO_DROPS: '00000000-0000-4000-8000-000000000005',
};

const FOUNDATION_SHADES = [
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

const BLUSH_SHADES = [
  { code: 'B01', name: 'Terra Nova', color: '#a84f34' },
  { code: 'B02', name: 'Sun Halo', color: '#ec7554' },
  { code: 'B03', name: 'Stellar Rose', color: '#d75068' },
  { code: 'B04', name: 'Comet Glow', color: '#e53935' },
  { code: 'B05', name: 'Pink Constellation', color: '#e98676' },
];

const HIGHLIGHTER_SHADES = [
  { code: 'H01', name: 'Moonveil', color: '#e9d9c6' },
  { code: 'H02', name: 'Cosmic Bronze', color: '#c7774a' },
  { code: 'H03', name: 'Sun Halo', color: '#dca46a' },
  { code: 'H04', name: 'Celestial Glow', color: '#e8c79d' },
  { code: 'H05', name: 'Rose Nebula', color: '#df8e9b' },
];

const buildShadeVariants = ({ productId, idPrefix, formula, shades, idOffset, skuPrefix, pricePaise, stockQty }) =>
  shades.map((s, idx) => ({
    id: `${idPrefix}${String(idOffset + idx).padStart(2, '0')}`,
    product_id: productId,
    formula,
    shade_name: s.name,
    shade_code: s.code,
    color_hex: s.color,
    sku: `${skuPrefix}-${s.code}`,
    price_paise: pricePaise,
    stock_qty: stockQty,
    is_active: true,
  }));

const syncCatalog = async () => {
  try {
    console.log('Syncing EvoMix, EvoDrops, and Evo-Fills pricing...');

    await db.transaction(async (tx) => {
      // 1. Upsert EvoMix product
      await tx
        .insert(products)
        .values({
          id: PRODUCT_IDS.EVO_MIX,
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
            is_active: true,
          },
        });

      // 2. Upsert EvoDrops product
      await tx
        .insert(products)
        .values({
          id: PRODUCT_IDS.EVO_DROPS,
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
            is_active: true,
          },
        });

      const variantsToSync = [
        {
          id: '44444444-4444-4444-8444-000000000001',
          product_id: PRODUCT_IDS.EVO_MIX,
          formula: 'hardware',
          shade_name: 'Standard Refillable Head',
          shade_code: 'STD',
          color_hex: '#111111',
          sku: 'EVO-MIX-HEAD',
          price_paise: 150000,
          stock_qty: 100,
          is_active: true,
        },
        ...buildShadeVariants({
          productId: PRODUCT_IDS.EVO_DROPS,
          idPrefix: '55555555-5555-4555-8555-0000000000',
          formula: 'foundation',
          shades: FOUNDATION_SHADES,
          idOffset: 1,
          skuPrefix: 'DROP-FND',
          pricePaise: 150000,
          stockQty: 60,
        }),
        ...buildShadeVariants({
          productId: PRODUCT_IDS.EVO_DROPS,
          idPrefix: '55555555-5555-4555-8555-0000000000',
          formula: 'blush',
          shades: BLUSH_SHADES,
          idOffset: 11,
          skuPrefix: 'DROP-BLUSH',
          pricePaise: 150000,
          stockQty: 50,
        }),
        ...buildShadeVariants({
          productId: PRODUCT_IDS.EVO_DROPS,
          idPrefix: '55555555-5555-4555-8555-0000000000',
          formula: 'highlighter',
          shades: HIGHLIGHTER_SHADES,
          idOffset: 21,
          skuPrefix: 'DROP-HL',
          pricePaise: 150000,
          stockQty: 45,
        }),
      ];

      // Never overwrite stock_qty on existing variants
      for (const v of variantsToSync) {
        await tx
          .insert(productVariants)
          .values(v)
          .onConflictDoUpdate({
            target: productVariants.id,
            set: {
              formula: v.formula,
              shade_name: v.shade_name,
              shade_code: v.shade_code,
              color_hex: v.color_hex,
              price_paise: v.price_paise,
              is_active: true,
            },
          });
      }

      // 3. Standardize existing Evo-Fills pricing to ₹2,500 without touching stock_qty
      await tx
        .update(productVariants)
        .set({ price_paise: 250000 })
        .where(eq(productVariants.product_id, PRODUCT_IDS.EVO_FILLS));
    });

    console.log('Catalog sync complete (EvoMix, EvoDrops added; Evo-Fills set to ₹2,500; live stock preserved).');
  } catch (err) {
    console.error('Catalog sync failed:', err);
    process.exit(1);
  } finally {
    await closeDb();
  }
};

syncCatalog();
