/**
 * products.js — প্রোডাক্ট সার্ভিস (অ্যাডমিন CRUD)  [v2 — উন্নত সংস্করণ]
 * ------------------------------------------------------------
 * এক্সপোর্ট আগের মতোই: listProducts, getProduct, createProduct,
 * updateProduct, deleteProduct (+ নতুন: droppedColumnsOf)।
 * Supabase না থাকলে localdb (ডেমো মোড) — আগের মতোই।
 *
 * v2-তে যা ঠিক/উন্নত হয়েছে:
 *  ১. কলাম না থাকলে বাদ দিয়ে আবার চেষ্টা (আগের মতো), কিন্তু এখন:
 *       • সব ধরনের এরর মেসেজ থেকে কলামের নাম ধরে (`column x`, `column t.x`,
 *         PGRST204) — শুধু ৫টা OPTIONAL কলামের আন্দাজে নয়
 *       • ৬ বারের সীমা নেই (প্রতিবারে একটা করে কলাম বাদ যায়)
 *       • কোন কলাম সেভ হয়নি তা জানায়: console.warn + ফলাফলে
 *         `result.droppedColumns` (লুকানো প্রপার্টি — spread/JSON-এ আসে না)
 *  ২. আপডেট চুপচাপ ব্যর্থ হতো (RLS-এ ০টা রো বদলালে `.single()` অদ্ভুত এরর
 *     দিত)। এখন স্পষ্ট বাংলা বার্তা।
 *  ৩. ডিলিট RLS-এ ০টা রো মুছলেও "সফল" দেখাত। এখন যাচাই করে।
 *  ৪. পেলোড পরিষ্কার: খালি সংখ্যা-ঘর ("") → বাদ/null, বাংলা অঙ্ক (১২০০) →
 *     সংখ্যা, `categories` (জয়েন করা অবজেক্ট) ও `undefined` বাদ।
 *  ৫. listProducts:
 *       • ক্যাটাগরি জয়েন/`name_bn`/`sort_order` না থাকলে পুরো লিস্ট ফেল না
 *         করে ধাপে ধাপে সহজ কোয়েরিতে নামে
 *       • সার্চে `,` `(` `)` থাকলে ফিল্টার ভাঙত — এখন নিরাপদ
 *       • সাইটের মতোই sort_order → নতুন আগে
 *  ৬. getProduct: না পেলে ডেমো মোডের মতোই `null` (আগে অদ্ভুত এরর ছুড়ত)।
 *  ৭. সব এরর বাংলা, বোধগম্য বার্তায় (`err.code`, `err.original` থাকে)।
 */
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { localdb } from '../lib/localdb.js';

const isRemote = () => Boolean(isSupabaseConfigured && supabase);

/* ==========================================================
   এরর হেল্পার
   ========================================================== */

/** কলাম না থাকার ফলব্যাকে সবার আগে বাদ যাবে (নাম বের করা না গেলে)। */
const OPTIONAL = [
  'free_delivery',
  'sort_order',
  'meta_title',
  'meta_description',
  'seo_keywords',
];

const isMissingColumn = (e) =>
  !!e &&
  (e.code === '42703' ||
    e.code === 'PGRST204' ||
    /column .* does not exist|Could not find the '.*' column/i.test(e.message || ''));

const missingColumnName = (e) => {
  const msg = String(e?.message || '');
  const m =
    msg.match(/Could not find the '([^']+)' column/i) || // PGRST204
    msg.match(/column "([^"]+)"/i) || // column "x" of relation …
    msg.match(/column (?:\w+\.)?(\w+) (?:of relation \w+ )?does not exist/i); // column t.x does not exist
  return m ? m[1].split('.').pop() : null;
};

const isRelationError = (e) =>
  !!e &&
  (e.code === 'PGRST200' ||
    e.code === 'PGRST201' ||
    (/relationship|schema cache/i.test(e.message || '') && !isMissingColumn(e)));

/** Supabase এরর → বাংলা, বোধগম্য বার্তা। */
const explain = (err) => {
  const msg = String(err?.message || err || '');
  const code = String(err?.code || '');

  if (/Failed to fetch|NetworkError|Load failed/i.test(msg))
    return 'নেটওয়ার্ক সমস্যা — ইন্টারনেট চেক করে আবার চেষ্টা করুন।';
  if (code === '42P01' || /relation .* does not exist/i.test(msg))
    return 'products টেবিল পাওয়া যায়নি — Supabase-এ schema.sql চালান।';
  if (isMissingColumn(err)) {
    const col = missingColumnName(err);
    return (
      `ডেটাবেসে ${col ? `'${col}' ` : ''}কলাম নেই — schema.sql চালান, তারপর ` +
      `SQL Editor-এ: NOTIFY pgrst, 'reload schema';`
    );
  }
  if (code === '42501' || /row-level security|permission denied/i.test(msg))
    return 'অনুমতি নেই (RLS) — Supabase-এ products টেবিলের পলিসি চালান।';
  if (code === '23505' || /duplicate key/i.test(msg))
    return 'এই আইডি/স্লাগ আগেই আছে — অন্য নাম দিন।';
  if (code === '23503')
    return 'সম্পর্কিত ডেটা মিলছে না (যেমন ক্যাটাগরি নেই, বা অন্য ডেটায় ব্যবহার হচ্ছে)।';
  if (code === '23502' || /null value in column/i.test(msg))
    return 'আবশ্যক ঘর ফাঁকা আছে — পূরণ করে আবার চেষ্টা করুন।';
  if (code === '22P02' || /invalid input syntax/i.test(msg))
    return 'কোনো ঘরে ভুল ফরম্যাটের মান আছে (যেমন সংখ্যার জায়গায় লেখা)।';
  if (/JWT|apikey|Invalid API key/i.test(msg))
    return 'Supabase key ভুল — VITE_SUPABASE_URL / ANON_KEY ঠিক করুন।';
  return msg || 'অজানা ত্রুটি';
};

/** Error অবজেক্ট বানায় (code/details/hint/original সহ) — ছুড়তে হবে `throw`-এ। */
const toError = (label, error, overrides = {}) => {
  console.error(`[products] ${label}:`, error);
  const err = new Error(overrides[String(error?.code || '')] || explain(error));
  err.code = error?.code;
  err.details = error?.details;
  err.hint = error?.hint;
  err.original = error;
  return err;
};

const omit = (obj, key) => {
  const { [key]: _removed, ...rest } = obj;
  return rest;
};

/* ==========================================================
   পেলোড পরিষ্কার
   ========================================================== */

const NUMERIC = ['price', 'old_price', 'stock', 'rating', 'reviews_count', 'sort_order'];
/** এই ঘর ফাঁকা রাখা মানে "মান মুছে ফেলো" (null)। বাকি সংখ্যা-ঘর ফাঁকা হলে বাদ। */
const CLEAR_WHEN_EMPTY = ['old_price', 'category_id'];
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

const toNumber = (v) => {
  const s = String(v)
    .trim()
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/[,\s]/g, '');
  const n = Number(s);
  return s !== '' && Number.isFinite(n) ? n : v;
};

function cleanPayload(payload, mode) {
  const row = {};
  for (const [key, value] of Object.entries(payload || {})) {
    if (value === undefined) continue;
    if (key === 'categories') continue; // listProducts-এর জয়েন করা অবজেক্ট — কলাম নয়
    if (mode === 'update' && (key === 'id' || key === 'created_at')) continue;
    if (key === 'id' && (value === '' || value === null)) continue; // ডিফল্ট আইডি ব্যবহার হোক

    const emptyText = typeof value === 'string' && value.trim() === '';
    if (emptyText && (NUMERIC.includes(key) || key === 'category_id')) {
      if (CLEAR_WHEN_EMPTY.includes(key)) row[key] = null;
      continue;
    }
    row[key] =
      NUMERIC.includes(key) && typeof value === 'string' ? toNumber(value) : value;
  }
  return row;
}

/* ==========================================================
   লেখা (insert / update) — কলাম না থাকলে বাদ দিয়ে আবার চেষ্টা
   ========================================================== */

async function writeWithFallback(mode, payload, id) {
  let row = { ...payload };
  const dropped = [];
  let lastError = null;
  // প্রতি ব্যর্থ চেষ্টায় একটা করে কলাম বাদ যায়, তাই কলাম সংখ্যার বেশি লাগবে না
  const maxTries = Object.keys(row).length + 2;

  for (let i = 0; i < maxTries; i += 1) {
    const base = supabase.from('products');
    const query =
      mode === 'insert'
        ? base.insert(row).select().maybeSingle()
        : base.update(row).eq('id', id).select().maybeSingle();

    const { data, error } = await query;
    if (!error) return { data, error: null, dropped, row };

    lastError = error;
    if (!isMissingColumn(error)) break;

    const named = missingColumnName(error);
    const victim =
      named && named in row && named !== 'id'
        ? named
        : OPTIONAL.find((c) => c in row);
    if (!victim) break;

    dropped.push(victim);
    row = omit(row, victim);
  }
  return { data: null, error: lastError, dropped, row };
}

/** বাদ পড়া কলামের তালিকা ফলাফলে জোড়ে (লুকানো প্রপার্টি) + কনসোলে জানায়। */
function withDropped(result, dropped) {
  if (!dropped.length || !result || typeof result !== 'object') return result;
  console.warn(
    '[products] ডেটাবেসে এই কলাম নেই, তাই সেভ হয়নি:',
    dropped.join(', '),
    '— schema.sql চালান।'
  );
  Object.defineProperty(result, 'droppedColumns', {
    value: dropped,
    enumerable: false,
  });
  return result;
}

/** createProduct/updateProduct-এর ফলাফল থেকে বাদ পড়া কলামের তালিকা। */
export const droppedColumnsOf = (result) => result?.droppedColumns || [];

/* ==========================================================
   তালিকা
   ========================================================== */

/** সার্চ টেক্সট থেকে PostgREST ফিল্টার ভাঙার অক্ষর সরায়। */
const cleanSearch = (s) =>
  String(s ?? '')
    .replace(/[,()"\\%*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function buildListQuery(state, { categoryId, search }) {
  let q = supabase
    .from('products')
    .select(state.join ? '*, categories(name, name_bn)' : '*');

  if (state.sortOrder) q = q.order('sort_order', { ascending: true });
  q = q.order('created_at', { ascending: false });

  if (categoryId) q = q.eq('category_id', categoryId);
  if (search) {
    q = state.searchBn
      ? q.or(`name.ilike.%${search}%,name_bn.ilike.%${search}%`)
      : q.ilike('name', `%${search}%`);
  }
  return q;
}

export async function listProducts(params = {}) {
  if (!isRemote()) return localdb.listProducts(params);

  const categoryId = params.categoryId || '';
  const search = cleanSearch(params.search);

  // কিছু না থাকলে ধাপে ধাপে সহজ কোয়েরিতে নামি — পুরো লিস্ট ফেল করে না
  const state = { join: true, sortOrder: true, searchBn: true };
  let lastError = null;

  for (let i = 0; i < 5; i += 1) {
    const { data, error } = await buildListQuery(state, { categoryId, search });
    if (!error) return data || [];

    lastError = error;
    const col = missingColumnName(error);

    if (state.sortOrder && col === 'sort_order') {
      state.sortOrder = false;
      continue;
    }
    if (state.searchBn && search && col === 'name_bn') {
      state.searchBn = false;
      continue;
    }
    if (state.join && (isRelationError(error) || isMissingColumn(error))) {
      state.join = false; // ক্যাটাগরি জয়েন ছাড়া — `categories` ফিল্ড থাকবে না
      continue;
    }
    break;
  }
  throw toError('প্রোডাক্ট লিস্ট লোড হয়নি', lastError);
}

/* ==========================================================
   একটা প্রোডাক্ট
   ========================================================== */

export async function getProduct(id) {
  if (!isRemote()) return localdb.find('products', id);

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw toError('প্রোডাক্ট লোড হয়নি', error);
  return data || null; // না পেলে null (ডেমো মোডের মতো)
}

/* ==========================================================
   তৈরি / আপডেট / ডিলিট
   ========================================================== */

export async function createProduct(payload) {
  if (!isRemote()) return localdb.insert('products', payload);

  const row = cleanPayload(payload, 'insert');
  const { data, error, dropped, row: sent } = await writeWithFallback('insert', row);

  if (error) {
    throw toError('প্রোডাক্ট তৈরি হয়নি', error, {
      '23505': 'এই আইডি/স্লাগ আগেই আছে — অন্য নাম দিন।',
    });
  }
  // ইনসার্ট সফল; SELECT ফেরত না এলে যা পাঠানো হয়েছিল সেটাই দেখাই
  return withDropped(data || { ...sent }, dropped);
}

export async function updateProduct(id, payload) {
  if (!id) throw new Error('প্রোডাক্ট আইডি নেই');
  if (!isRemote()) return localdb.update('products', id, payload);

  const row = cleanPayload(payload, 'update');
  if (!Object.keys(row).length) return getProduct(id); // বদলানোর কিছু নেই

  const { data, error, dropped } = await writeWithFallback('update', row, id);

  if (error) throw toError('প্রোডাক্ট আপডেট হয়নি', error);
  if (!data) {
    throw new Error(
      'আপডেট হয়নি — প্রোডাক্টটি পাওয়া যায়নি, অথবা Supabase-এ UPDATE পলিসি (RLS) নেই।'
    );
  }
  return withDropped(data, dropped);
}

export async function deleteProduct(id) {
  if (!id) throw new Error('প্রোডাক্ট আইডি নেই');

  if (!isRemote()) {
    localdb.remove('products', id);
    return true;
  }

  const { data, error } = await supabase
    .from('products')
    .delete()
    .eq('id', id)
    .select('id');

  if (error) {
    throw toError('প্রোডাক্ট মোছা যায়নি', error, {
      '23503':
        'এই প্রোডাক্ট অন্য ডেটায় (যেমন অর্ডারে) ব্যবহার হচ্ছে, তাই মোছা যাচ্ছে না — মোছার বদলে "নিষ্ক্রিয়" করুন।',
    });
  }

  // ০টা রো মুছলে: আগেই নেই, নাকি RLS আটকে দিয়েছে? — যাচাই করি
  if (!Array.isArray(data) || !data.length) {
    const { data: still } = await supabase
      .from('products')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    if (still) {
      throw new Error(
        'মুছতে পারেনি — Supabase-এ DELETE পলিসি (RLS) নেই। schema.sql চালান।'
      );
    }
  }
  return true;
}
