// =====================================================================
//  منصة Weekend — معاينة واتساب الذكية لكل منشأة (/v/:id → /api/venue?id=:id)
//  • تعرض صورة المنشأة واسمها وسعرها عند مشاركة الرابط على واتساب وفيسبوك وتيليجرام
//  • تحوّل الزائر فوراً إلى /?venue=:id لفتح نافذة المنشأة مباشرة دون بحث
//  • بدون أي inline JavaScript (متوافقة 100% مع CSP الصارم)
// =====================================================================
'use strict';

const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://weekend-three-xi.vercel.app').replace(/\/+$/, '');
const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://yeysruiowtjpwyicsukf.supabase.co').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_--ZBMiy0SK8D-IQ4_Ab0hw_XneXxcCJ';
const FALLBACK_IMG = `${SITE_ORIGIN}/assets/img/og-image.ccd0c2c6ff.jpg`;

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function safeHttpsImg(u) {
  const s = String(u || '').trim();
  return /^https:\/\/[^\s<>"']+$/i.test(s) ? s : FALLBACK_IMG;
}

module.exports = async function handler(req, res) {
  const rawId = String((req.query && req.query.id) || '').replace(/[^0-9]/g, '');
  const id = parseInt(rawId, 10);
  if (!id || id <= 0) {
    res.setHeader('Location', `${SITE_ORIGIN}/`);
    res.status(302).end();
    return;
  }

  let title = 'منصة ويكند Weekend — احجز مزرعتك أو ملعبك في الأردن';
  let desc = 'احجز مزارع، شاليهات، ملاعب رياضية، ووسائل نقل في الأردن بسهولة وأمان.';
  let image = FALLBACK_IMG;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const url = `${SUPABASE_URL}/rest/v1/facilities?select=id,category,name_ar,location_ar,price_day,price_night,price_full,hourly_rate,price_per_km,price_per_person,specs_ar,images&id=eq.${id}&active=eq.true&limit=1`;
    const resp = await fetch(url, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      signal: ctrl.signal
    });
    clearTimeout(timer);

    if (resp.ok) {
      const rows = await resp.json();
      if (Array.isArray(rows) && rows[0]) {
        const f = rows[0];
        let priceTxt = '';
        if (f.category === 'field') priceTxt = `${f.hourly_rate || 0} د.أ / ساعة`;
        else if (f.category === 'transport') priceTxt = `${f.price_per_km || 0} د.أ/كم`;
        else priceTxt = `تبدأ من ${f.price_day || f.price_night || f.price_full || 0} د.أ`;

        title = `${f.name_ar} (${priceTxt}) — منصة Weekend`;
        desc = `📍 ${f.location_ar || 'الأردن'} — ${String(f.specs_ar || '').slice(0, 140)}`;
        if (Array.isArray(f.images) && f.images.length > 0) {
          image = safeHttpsImg(f.images[0]);
        }
      }
    }
  } catch (e) {
    // Fallback to default brand metadata cleanly
  }

  const targetUrl = `${SITE_ORIGIN}/?venue=${id}`;
  const canonicalUrl = `${SITE_ORIGIN}/v/${id}`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
  res.status(200).send(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ar_JO">
  <meta property="og:site_name" content="Weekend Jordan">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${esc(image)}">
  <meta property="og:url" content="${esc(canonicalUrl)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${esc(image)}">
  <meta http-equiv="refresh" content="0;url=${esc(targetUrl)}">
</head>
<body style="font-family:sans-serif;text-align:center;padding:3rem;background:#FBF8F3;color:#0D2818;">
  <p>جاري فتح <strong>${esc(title)}</strong>...</p>
  <p><a href="${esc(targetUrl)}" style="color:#0D2818;font-weight:bold;">اضغط هنا إذا لم يتم تحويلك تلقائياً</a></p>
</body>
</html>`);
};
