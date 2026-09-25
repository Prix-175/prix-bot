/* day7 promos.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { commercialCatalogSchema } from '../src/schemas/commercial.js';
import { quoteTest } from '../src/services/test-billing.js';
import { DEFAULT_COMMERCIAL_CATALOG } from '../../shared/src/commercial-catalog.js';
function catalog(percent) {
  const c = structuredClone(DEFAULT_COMMERCIAL_CATALOG);
  c.tiers.find(t => t.id === 'pro').prices[0].amountPaise = 1001;
  c.promos = [{
    id: 'offer',
    code: 'OFFER',
    description: 'Test',
    discountPercent: percent,
    active: true,
    startsAt: null,
    endsAt: null,
    maxRedemptions: 0,
    applicableTierIds: ['pro']
  }];
  return c;
}
test('Owner discounts support 1–100 percent with integer paise totals', () => {
  for (const percent of [1, 20, 25, 37, 50, 99, 100]) {
    const c = catalog(percent);
    assert.ok(commercialCatalogSchema.safeParse(c).success);
    const quote = quoteTest(c, {
      tierId: 'pro',
      priceIndex: 0,
      promoCode: 'offer',
      catalogVersion: c.version
    });
    assert.equal(quote.discountPaise, Math.floor(1001 * percent / 100));
    assert.equal(quote.totalPaise, 1001 - quote.discountPaise);
    assert.equal(quote.chargedPaise, 0);
    assert.equal(quote.grantsAccess, false);
  }
});
test('Invalid percentage cannot be saved or priced, including malformed stored data', () => {
  for (const percent of [-1, 0, 101, 25.5, NaN, '50', null]) {
    const c = catalog(percent);
    assert.equal(commercialCatalogSchema.safeParse(c).success, false);
    assert.throws(() => quoteTest(c, {
      tierId: 'pro',
      priceIndex: 0,
      promoCode: 'OFFER',
      catalogVersion: c.version
    }), /invalid/);
  }
});
test('Promo expiry, tier restrictions and catalog version remain enforced', () => {
  const c = catalog(35),
    body = {
      tierId: 'pro',
      priceIndex: 0,
      promoCode: 'OFFER',
      catalogVersion: c.version
    };
  c.promos[0].endsAt = '2000-01-01T00:00:00.000Z';
  assert.throws(() => quoteTest(c, body), /unavailable/);
  c.promos[0].endsAt = null;
  c.promos[0].applicableTierIds = ['prime'];
  assert.throws(() => quoteTest(c, body), /unavailable/);
  assert.throws(() => quoteTest(c, {
    ...body,
    catalogVersion: 999
  }), /Pricing changed/);
});
