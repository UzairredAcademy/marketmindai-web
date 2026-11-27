'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { PLANS, TONES, PLATFORMS } from '@/lib/plans';

const CAMPAIGN_STATUS = ['draft', 'active', 'paused', 'completed'];
const POST_STATUS = ['draft', 'scheduled', 'published'];
const EMAIL_STATUS = ['draft', 'ready', 'sent'];

async function ctx() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Please sign in.');
  return { supabase, user };
}

const str = (v, n) => String(v ?? '').trim().slice(0, n);
const uuid = (v) => (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || '')) ? String(v) : null);
const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);

function check(result) {
  if (result.error) throw new Error(result.error.message);
  return result;
}

function refresh() {
  revalidatePath('/', 'layout');
}

/* ---------- brand ---------- */
export async function saveBrand(d) {
  const { supabase, user } = await ctx();
  check(
    await supabase
      .from('profiles')
      .update({
        brand_name: str(d.brand_name, 60),
        industry: str(d.industry, 80),
        audience: str(d.audience, 300),
        voice: str(d.voice, 300),
        tone: pick(d.tone, TONES, 'Friendly'),
      })
      .eq('id', user.id)
  );
  refresh();
  return { ok: true };
}

/* ---------- campaigns ---------- */
export async function createCampaign(d) {
  const { supabase, user } = await ctx();
  const name = str(d.name, 60);
  if (!name) throw new Error('Give the campaign a name.');
  check(
    await supabase.from('campaigns').insert({
      user_id: user.id,
      name,
      goal: str(d.goal, 120),
      status: pick(d.status, CAMPAIGN_STATUS, 'draft'),
    })
  );
  refresh();
  return { ok: true };
}

export async function setCampaignStatus(id, status) {
  const { supabase } = await ctx();
  check(await supabase.from('campaigns').update({ status: pick(status, CAMPAIGN_STATUS, 'draft') }).eq('id', uuid(id)));
  refresh();
  return { ok: true };
}

export async function deleteCampaign(id) {
  const { supabase } = await ctx();
  check(await supabase.from('campaigns').delete().eq('id', uuid(id)));
  refresh();
  return { ok: true };
}

/* ---------- posts ---------- */
export async function createPost(d) {
  const { supabase, user } = await ctx();
  const text = str(d.text, 2000);
  if (!text) throw new Error('The post is empty.');
  check(
    await supabase.from('posts').insert({
      user_id: user.id,
      platform: pick(d.platform, PLATFORMS, 'Instagram'),
      text,
      campaign_id: uuid(d.campaign_id),
      status: 'draft',
    })
  );
  refresh();
  return { ok: true };
}

export async function updatePost(id, patch) {
  const { supabase } = await ctx();
  const u = {};
  if ('text' in patch) {
    u.text = str(patch.text, 2000);
    if (!u.text) throw new Error('The post is empty.');
  }
  if ('status' in patch) {
    u.status = pick(patch.status, POST_STATUS, 'draft');
    if (u.status === 'draft') u.scheduled_at = null;
  }
  if ('campaign_id' in patch) u.campaign_id = uuid(patch.campaign_id);
  if ('engagement' in patch) {
    const n = patch.engagement === '' || patch.engagement == null ? null : Number(patch.engagement);
    u.engagement = n == null || Number.isNaN(n) ? null : Math.max(0, Math.min(100, n));
  }
  check(await supabase.from('posts').update(u).eq('id', uuid(id)));
  refresh();
  return { ok: true };
}

export async function schedulePost(id, iso) {
  const { supabase } = await ctx();
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) throw new Error('Pick a valid date and time.');
  check(await supabase.from('posts').update({ status: 'scheduled', scheduled_at: when.toISOString() }).eq('id', uuid(id)));
  refresh();
  return { ok: true };
}

export async function deletePost(id) {
  const { supabase } = await ctx();
  check(await supabase.from('posts').delete().eq('id', uuid(id)));
  refresh();
  return { ok: true };
}

/* ---------- emails ---------- */
export async function saveEmail(d) {
  const { supabase, user } = await ctx();
  const { data: profile } = await supabase.from('profiles').select('plan').eq('id', user.id).single();
  if (!(PLANS[profile?.plan] || PLANS.free).email) throw new Error('The email builder is on the Pro and Business plans.');

  const row = {
    campaign_id: uuid(d.campaign_id),
    subject: str(d.subject, 120),
    preheader: str(d.preheader, 140),
    body: str(d.body, 20000),
  };
  if (!row.subject) throw new Error('Add a subject line first.');

  if (d.id) {
    const upd = { ...row };
    if (d.status) upd.status = pick(d.status, EMAIL_STATUS, 'draft');
    check(await supabase.from('emails').update(upd).eq('id', uuid(d.id)));
    refresh();
    return { ok: true, id: d.id };
  }
  const res = check(
    await supabase
      .from('emails')
      .insert({ ...row, user_id: user.id, status: pick(d.status, EMAIL_STATUS, 'draft') })
      .select('id')
      .single()
  );
  refresh();
  return { ok: true, id: res.data.id };
}

export async function updateEmail(id, patch) {
  const { supabase } = await ctx();
  const u = {};
  if ('status' in patch) u.status = pick(patch.status, EMAIL_STATUS, 'draft');
  if ('sent_count' in patch) u.sent_count = Math.max(0, parseInt(patch.sent_count, 10) || 0);
  check(await supabase.from('emails').update(u).eq('id', uuid(id)));
  refresh();
  return { ok: true };
}

export async function deleteEmail(id) {
  const { supabase } = await ctx();
  check(await supabase.from('emails').delete().eq('id', uuid(id)));
  refresh();
  return { ok: true };
}
