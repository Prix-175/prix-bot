/* commercial types: dashboard me share hone wale data aur helpers. */
export type PriceOption = {
  interval: "MONTH" | "SIX_MONTHS" | "YEAR" | "CUSTOM";
  months: number;
  amountPaise: number;
  label: string;
};
export type PlanTierDefinition = {
  id: string;
  code: string;
  name: string;
  description: string;
  color: string;
  priority: number;
  active: boolean;
  seasonal: boolean;
  startsAt: string | null;
  endsAt: string | null;
  prices: PriceOption[];
  limits: Record<string, number>;
  commandPolicies?: Record<string, {
    features: string[];
    limits: {
      minimumCooldown: number;
      dailyUses: number;
    };
  }>;
  commandIds: string[];
};
export type PromoDefinition = {
  id: string;
  code: string;
  description: string;
  discountPercent: number;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  maxRedemptions: number;
  applicableTierIds: string[];
};
export type WebsiteSettings = {
  headline: string;
  description: string;
  discordInvite: string;
  contactEmail: string;
  terms: string;
  privacy: string;
  refunds: string;
  legalPublished: boolean;
};
export type CommercialCatalog = {
  version: number;
  currency: "INR";
  billingEnabled: false;
  website?: WebsiteSettings;
  tiers: PlanTierDefinition[];
  promos: PromoDefinition[];
  updatedAt: string;
};
export type CommandDefinition = {
  id: string;
  category: string;
  command: string;
  subcommand: string;
  name: string;
  summary: string;
  usage: string;
  example: string;
  permission: string;
  defaultTier: string;
  tags: string[];
};
export type CommandCategory = {
  id: string;
  name: string;
  emoji: string;
  description: string;
};
