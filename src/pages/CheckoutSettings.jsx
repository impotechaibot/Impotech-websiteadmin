import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getSetting, saveSetting } from '../services/settings.js';

const DEFAULT_CHECKOUT = {
  deliveryCharge: 80,
  outsideDeliveryCharge: 130,
  deliveryAreas: [
    { id: 'dhaka', name: 'ঢাকা', charge: 80, enabled: true },
    { id: 'khulna', name: 'খুলনা', charge: 130, enabled: true },
    { id: 'rajshahi', name: 'রাজশাহী', charge: 130, enabled: true },
    { id: 'barishal', name: 'বরিশাল', charge: 130, enabled: true },
  ],
  freeDeliveryAbove: 2000,
  codEnabled: true,
  bkashEnabled: true,
  bkashNumber: '01884332067',
  nagadEnabled: true,
  nagadNumber: '01884332067',
  rocketEnabled: false,
  rocketNumber: '',
  paymentNote: 'বিকাশ/নগদে টাকা পাঠিয়ে ট্রানজেকশন আইডি অর্ডার নোটে লিখুন।',
  confirmMessage: 'ধন্যবাদ! আপনার অর্ডারটি আমরা পেয়েছি। শীঘ্রই আমাদের প্রতিনিধি আপনার সাথে যোগাযোগ করবেন।',
  whatsappNotificationsEnabled: false,
  whatsappAdminNumber: '',
};

export default function CheckoutSettings() {
  const [cfg, setCfg] = useState(DEFAULT_CHECKOUT);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => { (async () => { const v = await getSetting('checkout'); setCfg({ ...DEFAULT_CHECKOUT, ...(v || {}) }); setReady(true); })(); }, []);
  const update = (key, value) => setCfg((old) => ({ ...old, [key]: value }));
  const areas = Array.isArray(cfg.deliveryAreas) ? cfg.deliveryAreas : DEFAULT_CHECKOUT.deliveryAreas;
  const updateArea = (index, patch) => update('deliveryAreas', areas.map((area, i) => i === index ? { ...area, ...patch } : area));
  const addArea = () => update('deliveryAreas', [...areas, { id: `area-${Date.now()}`, name: '', charge: Number(cfg.outsideDeliveryCharge || 130), enabled: true }]);
  const save = async () => { setSaving(true); try { await saveSetting('checkout', cfg); toast.success('ডেলিভারি ও Checkout সেটিংস Website-এ Sync হয়েছে'); } catch (e) { toast.error(e.message); } finally { setSaving(false); } };
  if (!ready) return <div className="text-ink-muted">লোড হচ্ছে…</div>;
  const numberField = (key, label) => <div><label className="label">{label}</label><input className="input" type="number" min="0" value={Number(cfg[key] || 0)} onChange={(e) => update(key, Number(e.target.value))}/></div>;
  const toggle = (key, label) => <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!cfg[key]} onChange={(e) => update(key, e.target.checked)}/>{label}</label>;
  const payment = (key, numKey, label) => <div className="border border-line rounded-field p-4 space-y-3"><div className="flex items-center justify-between"><strong>{label}</strong>{toggle(key, 'চালু')}</div><label className="label">পেমেন্ট নম্বর<input className="input mt-1" value={cfg[numKey] || ''} onChange={(e) => update(numKey, e.target.value)} placeholder="01XXXXXXXXX"/></label></div>;
  return <div className="space-y-6 max-w-3xl"><div className="flex items-center justify-between gap-3"><h1 className="text-2xl font-semibold">ডেলিভারি ও Checkout সেটিংস</h1><button className="btn-primary" disabled={saving} onClick={save}>{saving ? 'সেভ হচ্ছে…' : 'সেভ ও Sync'}</button></div>
    <div className="card space-y-4"><h2 className="font-semibold">জেলা/শহরভিত্তিক ডেলিভারি চার্জ</h2><p className="text-xs text-ink-muted">এখানে যেসব এলাকা চালু থাকবে, Checkout-এ কাস্টমার সেগুলো বেছে নিতে পারবে। পুরোনো ঢাকা/ঢাকার বাইরের চার্জও fallback হিসেবে রাখা হয়েছে।</p><div className="space-y-3">{areas.map((area, index) => <div key={area.id || index} className="grid grid-cols-1 sm:grid-cols-[1fr_140px_auto_auto] gap-2 items-center border border-line rounded-field p-3"><input className="input" value={area.name || ''} placeholder="এলাকার নাম" onChange={e => updateArea(index, { name: e.target.value })}/><input className="input" type="number" min="0" value={Number(area.charge || 0)} aria-label="ডেলিভারি চার্জ" onChange={e => updateArea(index, { charge: Number(e.target.value) })}/><label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={area.enabled !== false} onChange={e => updateArea(index, { enabled: e.target.checked })}/> চালু</label><button type="button" className="btn-ghost" onClick={() => update('deliveryAreas', areas.filter((_, i) => i !== index))}>মুছুন</button></div>)}</div><button type="button" className="btn-ghost" onClick={addArea}>+ নতুন এলাকা যোগ করুন</button><div className="grid sm:grid-cols-2 gap-3">{numberField('deliveryCharge', 'পুরোনো ঢাকা চার্জ (৳)')}{numberField('outsideDeliveryCharge', 'অন্যান্য এলাকার fallback চার্জ (৳)')}{numberField('freeDeliveryAbove', 'ফ্রি ডেলিভারি শুরু (৳)')}</div><p className="text-xs text-ink-muted">ফ্রি ডেলিভারি থ্রেশহোল্ড ০ করলে ফ্রি ডেলিভারি অফ হবে।</p></div>
    <div className="card space-y-4"><h2 className="font-semibold">পেমেন্ট অপশন</h2>{toggle('codEnabled', 'Cash on Delivery চালু')}{payment('bkashEnabled', 'bkashNumber', 'bKash')}{payment('nagadEnabled', 'nagadNumber', 'Nagad')}{payment('rocketEnabled', 'rocketNumber', 'Rocket')}</div>
    <div className="card space-y-4"><h2 className="font-semibold">নতুন অর্ডারের WhatsApp Notification</h2>{toggle('whatsappNotificationsEnabled', 'WhatsApp Cloud API অর্ডার নোটিফিকেশন চালু') }<div><label className="label">অ্যাডমিন WhatsApp নম্বর (আন্তর্জাতিক ফরম্যাট)</label><input className="input" value={cfg.whatsappAdminNumber || ''} onChange={e => update('whatsappAdminNumber', e.target.value.replace(/[^0-9]/g, ''))} placeholder="8801XXXXXXXXX"/></div><p className="text-xs text-ink-muted">এখানে নম্বরটি সংরক্ষিত হবে। স্বয়ংক্রিয় মেসেজ পাঠাতে Supabase Edge Function ও WhatsApp Cloud API secrets আলাদাভাবে configure করতে হবে—API token কখনো এখানে বা frontend-এ দেবেন না।</p></div>
    <div className="card space-y-4"><h2 className="font-semibold">Checkout নির্দেশনা</h2><div><label className="label">Payment Note</label><textarea className="input" rows={4} value={cfg.paymentNote || ''} onChange={(e) => update('paymentNote', e.target.value)}/></div><div><label className="label">Order Confirmation Message</label><textarea className="input" rows={3} value={cfg.confirmMessage || ''} onChange={(e) => update('confirmMessage', e.target.value)}/></div></div>
  </div>;
}
