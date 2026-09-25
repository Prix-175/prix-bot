/* commercial schema.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_COMMERCIAL_CATALOG } from "../../shared/src/commercial-catalog.js";
import { commercialCatalogSchema } from "../src/schemas/commercial.js";
test("default prices and existing 20 percent promo validate", () => {
  const catalog = structuredClone(DEFAULT_COMMERCIAL_CATALOG);
  catalog.promos.push({
    id: "diwali-20",
    code: "DIWALI20",
    description: "Seasonal",
    discountPercent: 20,
    active: false,
    startsAt: null,
    endsAt: null,
    maxRedemptions: 0,
    applicableTierIds: ["pro"]
  });
  assert.equal(commercialCatalogSchema.safeParse(catalog).success, true);
  assert.deepEqual(catalog.tiers.find(tier => tier.code === "PRO").prices.map(price => price.amountPaise), [14900, 64900, 129900]);
});
test("owner may choose a different percentage", () => {
  const catalog = structuredClone(DEFAULT_COMMERCIAL_CATALOG);
  catalog.promos.push({
    id: "bad-promo",
    code: "BADPROMO",
    description: "",
    discountPercent: 25,
    active: false,
    startsAt: null,
    endsAt: null,
    maxRedemptions: 0,
    applicableTierIds: ["pro"]
  });
  assert.equal(commercialCatalogSchema.safeParse(catalog).success, true);
});
