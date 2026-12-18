/**
 * Pricing configuration for Synapse tiers.
 * Values must match the Omni API catalog SSOT (planConfigs.ts).
 * All prices are in USD cents.
 * Overage rate is in USD cents per 1,000 requests (0 = hard limit).
 * Paid tiers are sold monthly only (yearlyPrice 0): overage is billed each
 * month on the cycle invoice.
 */
// catalog-snapshot: synapse monthlyPrice yearlyPrice overageRates.requests (omni-api planConfigs.ts)
const pricing = {
  free: {
    monthlyPrice: 0,
    yearlyPrice: 0,
    overageRatePer1k: 0,
  },
  pro: {
    monthlyPrice: 2900,
    yearlyPrice: 0,
    overageRatePer1k: 20,
  },
  team: {
    monthlyPrice: 7900,
    yearlyPrice: 0,
    overageRatePer1k: 10,
  },
} as const;

export default pricing;
