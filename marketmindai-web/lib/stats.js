// Shared numbers for the dashboard and analytics pages.
export function stats(posts, emails, campaignId) {
  const ps = posts.filter((p) => !campaignId || p.campaign_id === campaignId);
  const es = emails.filter((e) => !campaignId || e.campaign_id === campaignId);
  const pub = ps.filter((p) => p.status === 'published');
  const withEng = pub.filter((p) => p.engagement != null);
  return {
    posts: ps.length,
    emails: es.length,
    published: pub.length,
    sent: es.filter((e) => e.status === 'sent').reduce((a, e) => a + (e.sent_count || 0), 0),
    engagement: withEng.length ? withEng.reduce((a, p) => a + Number(p.engagement), 0) / withEng.length : null,
  };
}

// Posts and emails created in each of the last eight weeks (weeks start on Monday, UTC).
export function weekBuckets(posts, emails, campaignId) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const monday = new Date(today);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const buckets = [];
  for (let i = 7; i >= 0; i--) {
    const start = new Date(monday);
    start.setUTCDate(start.getUTCDate() - i * 7);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    buckets.push({ start, end, posts: 0, emails: 0 });
  }
  const add = (row, key) => {
    if (campaignId && row.campaign_id !== campaignId) return;
    const t = new Date(row.created_at);
    buckets.forEach((b) => {
      if (t >= b.start && t < b.end) b[key]++;
    });
  };
  posts.forEach((p) => add(p, 'posts'));
  emails.forEach((e) => add(e, 'emails'));
  return buckets;
}
