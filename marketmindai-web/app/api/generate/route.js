import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { PLANS, TONES, TYPES } from '@/lib/plans';

export const maxDuration = 60;

function err(message, status) {
  return NextResponse.json({ error: message }, { status });
}

function brandLines(p) {
  return (
    `Brand: ${p.brand_name || '(not set)'}. Industry: ${p.industry || 'general'}. ` +
    `Target audience: ${p.audience || 'general consumers'}. Brand voice: ${p.voice || 'clear and warm'}.`
  );
}

export async function POST(request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err('Please sign in.', 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return err('Bad request.', 400);
  }

  const type = TYPES.includes(body.type) ? body.type : null;
  const tone = TONES.includes(body.tone) ? body.tone : 'Friendly';
  const brief = String(body.prompt || '').trim().slice(0, 1500);
  if (!type || !brief) return err('Add a content type and a short brief.', 400);

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) return err('Profile not found.', 404);
  const plan = PLANS[profile.plan] || PLANS.free;
  const isEmail = type === 'Email copy';
  if (isEmail && !plan.email) return err('Email copy is on the Pro and Business plans.', 403);

  // Spend one generation atomically. The database function returns -1 when the monthly limit is reached.
  const admin = createAdminClient();
  const spent = await admin.rpc('consume_generation', { p_user: user.id, p_limit: plan.limit });
  if (spent.error) return err('Could not check your usage. Try again.', 500);
  if (spent.data === -1) {
    return err('You have used all of this month’s generations. Upgrade on the Billing page for more.', 402);
  }
  const remaining = plan.limit < 0 ? null : Math.max(0, plan.limit - spent.data);

  const prompt = isEmail
    ? `${brandLines(profile)} Write a marketing email. Tone: ${tone}. Brief: ${brief}\n` +
      'Reply with only JSON: {"subject": string under 60 characters, "preheader": string under 90 characters, ' +
      '"body": string of 3 to 5 short paragraphs separated by blank lines, plain text, no markdown, sign off with the brand name}.'
    : `${brandLines(profile)} Write 3 distinct ${type} variations, ready to post, for the platform it belongs to. ` +
      `Tone: ${tone}. Brief: ${brief}\n` +
      'No preamble or labels. Use hashtags only where natural. Separate the 3 variations with a line containing only ===.';

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const msg = await client.messages.create({
      model: plan.model,
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    });
    const text = msg.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();

    if (isEmail) {
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      const parsed = JSON.parse(text.slice(start, end + 1));
      return NextResponse.json({
        email: {
          subject: String(parsed.subject || '').slice(0, 120),
          preheader: String(parsed.preheader || '').slice(0, 140),
          body: String(parsed.body || '').slice(0, 20000),
        },
        remaining,
      });
    }

    const results = text
      .split(/\n\s*={3,}\s*\n/)
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 3);
    if (!results.length) throw new Error('empty');
    return NextResponse.json({ results, remaining });
  } catch (e) {
    // The AI call failed, so give the generation back.
    await admin.rpc('refund_generation', { p_user: user.id });
    return err('The AI could not write that just now. Your generation was not used. Try again.', 502);
  }
}
