// عرض الأسماء بدل الأكواد (المفتاح في settings.nameKey — core/names.js). الوضع إعداد على الجهاز فقط (meta.nameMode):
// 'name' (الافتراضي) يعرض الاسم، 'code' يعرض الكود كما هو مخزَّن. لا يغيّر أي حدث أو رقم.
import { ctx } from './ctx.js';
import { setTextFilter } from './dom.js';
import { applyNameKey, searchable } from '../core/names.js';

export const nameKey = () => (ctx.store && ctx.store.state.settings.nameKey) || null;
export const hasNameKey = () => !!nameKey();
export const nameMode = () => (ctx.store && ctx.store.meta.nameMode === 'code' ? 'code' : 'name');
export const showNames = () => nameMode() === 'name' && hasNameKey();
// نص العرض حسب الوضع.
export const nm = (text) => (showNames() ? applyNameKey(text, nameKey()) : text);
// نص البحث: يطابق الكود والاسم معاً في أي وضع.
export const findable = (text) => searchable(text, nameKey());
// مقارنة الترتيب بالنص المعروض.
export const byShown = (collator) => (a, b) => collator.compare(String(nm(a ?? '')), String(nm(b ?? '')));

export async function toggleNameMode() {
  await ctx.store.setMeta('nameMode', nameMode() === 'name' ? 'code' : 'name');
  ctx.refresh();
}

// خلايا التصدير (Excel/مشاركة): النصوص فقط، والأرقام كما هي.
export const nmCell = (v) => (typeof v === 'string' ? nm(v) : v);
export const nmSheets = (sheets) => sheets.map((sh) => ({ ...sh, rows: sh.rows.map((r) => r.map(nmCell)) }));

export const installNameFilter = () => setTextFilter((s) => nm(s));
