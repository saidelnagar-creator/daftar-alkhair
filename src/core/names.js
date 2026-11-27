// مفتاح الأسماء: يربط أكواد الإكسيل المجهَّل (حرف ورقمان: F أسرة، S مشترك، P شخص في ملاحظة، L مكان) بالأسماء الأصلية.
// المفتاح إعداد في سجل الأحداث (settings.nameKey) فيبقى على الجهاز وفي نسخه الاحتياطية فقط — لا يدخل الكود ولا git.
// عرض فقط: لا يغيّر حدثاً ولا اسماً مخزَّناً ولا رقماً. وضع العرض (كود/اسم) على الجهاز (meta.nameMode).

export const NAME_CODE = /^[A-Z]\d{2,3}$/;
// الكود كلمة مستقلة: لا يلاصقه حرف لاتيني أو رقم (العربي والمسافات والعلامات حدود).
const TOKEN = /(?<![A-Za-z0-9])[A-Z]\d{2,3}(?![A-Za-z0-9])/g;

export function validNameKey(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const entries = Object.entries(v);
  return entries.length > 0 && entries.length <= 5000 && entries.every(([k, s]) => NAME_CODE.test(k) && typeof s === 'string' && s.trim() !== '' && s.length <= 200);
}

// يستبدل كل كود له اسم في المفتاح؛ الكود غير المعروف يبقى كما هو.
export function applyNameKey(text, key) {
  if (!key || text === null || text === undefined) return text;
  const s = String(text);
  return s.replace(TOKEN, (c) => (Object.prototype.hasOwnProperty.call(key, c) ? key[c] : c));
}

export function codesIn(text) {
  if (typeof text !== 'string') return [];
  return text.match(TOKEN) || [];
}

// نص للبحث: الأصل + نسخته بالأسماء، فالبحث يجد بالكود أو بالاسم أياً كان وضع العرض.
export const searchable = (text, key) => {
  const s = String(text ?? '');
  const n = applyNameKey(s, key);
  return n === s ? s : `${s} ${n}`;
};

// حقول معرّفات داخلية لا تُعرض كنص (fam-…، earmarked#family:…).
const SKIP = (k) => k === 'id' || k === 'acct' || k === 'replaces' || k === 'replacedBy' || k === 'ts' || /Id$|Ids$/.test(k) || k === 'from' || k === 'to' || k === 'date';

// تقرير المطابقة: كل كود ظهر في نصوص السجل ← اسمه، وما ليس له اسم، وما في المفتاح ولم يظهر.
export function nameKeyReport(events, key) {
  const seen = new Map(); // code -> عدد المرات
  const walk = (v, k) => {
    if (typeof v === 'string') {
      if (!SKIP(k)) for (const c of codesIn(v)) seen.set(c, (seen.get(c) || 0) + 1);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, k));
    else if (v && typeof v === 'object') for (const [kk, vv] of Object.entries(v)) walk(vv, kk);
  };
  for (const ev of events) if (!(ev.type === 'settings.set' && ev.data?.key === 'nameKey')) walk(ev.data, '');
  const k = key || {};
  const sortCodes = (a, b) => (a[0] === b[0] ? Number(a.slice(1)) - Number(b.slice(1)) : a < b ? -1 : 1);
  const codes = [...seen.keys()].sort(sortCodes);
  return {
    matched: codes.filter((c) => Object.prototype.hasOwnProperty.call(k, c)).map((c) => ({ code: c, name: k[c], count: seen.get(c) })),
    missing: codes.filter((c) => !Object.prototype.hasOwnProperty.call(k, c)).map((c) => ({ code: c, count: seen.get(c) })),
    unused: Object.keys(k).filter((c) => !seen.has(c)).sort(sortCodes),
  };
}
