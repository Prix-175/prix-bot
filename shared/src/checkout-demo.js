/* Public demo reads public plan data only. It never writes orders or grants an entitlement. */
export function checkoutDemoResult(catalog, {tierId, priceIndex = 0, outcome = 'success'}) {
  if (!['success','failed','cancelled'].includes(outcome)) throw new Error('Choose a supported demo result.');
  if (!Number.isInteger(priceIndex) || priceIndex < 0 || priceIndex > 11) throw new Error('Choose a valid plan period.');
  const tier = catalog?.tiers?.find(t => t.id === tierId);
  if (!tier) throw new Error('This plan is unavailable. Refresh the plans.');
  const price = tier.prices[priceIndex];
  if (!tier.free && !price) throw new Error('Choose an available plan period.');
  return {
    mode: 'PUBLIC_DEMO', outcome, tierId: tier.id, tierName: tier.name,
    period: tier.free ? 'Free forever' : price.label,
    displayedPricePaise: tier.free ? 0 : price.amountPaise,
    chargedPaise: 0, grantsAccess: false, automaticRenewal: false,
    features: tier.features,
    message: outcome === 'success' ? 'Demo completed. No payment was made and no plan was activated.' : outcome === 'failed' ? 'Demo payment failed. No charge or plan change.' : 'Demo cancelled. No charge or plan change.'
  };
}
