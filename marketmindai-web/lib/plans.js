// Plan tiers. `limit` is generations per calendar month (-1 means unlimited).
// `model` is the Claude model used for that plan.
export const PLANS = {
  free: {
    key: 'free',
    name: 'Free',
    price: 0,
    limit: 10,
    email: false,
    model: 'claude-haiku-5-5',
    perks: ['10 AI generations a month', 'Social posts, campaigns and scheduler', 'Library and analytics', 'Fast model'],
  },
  pro: {
    key: 'pro',
    name: 'Pro',
    price: 12,
    limit: 200,
    email: true,
    model: 'claude-sonnet-5-5',
    perks: ['200 AI generations a month', 'Email campaign builder and export', 'Everything in Free', 'Balanced model'],
  },
  business: {
    key: 'business',
    name: 'Business',
    price: 39,
    limit: -1,
    email: true,
    model: 'claude-opus-5-5',
    perks: ['Unlimited AI generations', 'Email campaign builder and export', 'Everything in Pro', 'Most capable model'],
  },
};

export const TONES = ['Friendly', 'Professional', 'Playful', 'Bold', 'Inspirational', 'Urgent'];
export const PLATFORMS = ['Instagram', 'X', 'LinkedIn', 'Facebook'];
export const TYPES = ['Instagram caption', 'X post', 'LinkedIn post', 'Facebook post', 'Email copy'];
export const TYPE_PLATFORM = {
  'Instagram caption': 'Instagram',
  'X post': 'X',
  'LinkedIn post': 'LinkedIn',
  'Facebook post': 'Facebook',
};

export function monthKey() {
  const d = new Date();
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

export function usedThisMonth(profile) {
  return profile && profile.usage_month === monthKey() ? profile.usage_count : 0;
}

// Generations left this month, or null when the plan is unlimited.
export function remainingFor(profile) {
  const plan = PLANS[profile?.plan] || PLANS.free;
  if (plan.limit < 0) return null;
  return Math.max(0, plan.limit - usedThisMonth(profile));
}
