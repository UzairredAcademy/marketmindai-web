import Stripe from 'stripe';

export function stripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

export function priceFor(plan) {
  return { pro: process.env.STRIPE_PRICE_PRO, business: process.env.STRIPE_PRICE_BUSINESS }[plan] || null;
}

export function planForPrice(priceId) {
  if (priceId && priceId === process.env.STRIPE_PRICE_PRO) return 'pro';
  if (priceId && priceId === process.env.STRIPE_PRICE_BUSINESS) return 'business';
  return null;
}

export function appUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
}
