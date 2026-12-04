import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getSetting, saveSetting } from '../services/settings.js';
import ImageUploader from '../components/ImageUploader.jsx';

const THEME_PRESETS = {
  carbon: { label: 'Carbon Gold', colors: { mainBackground:'#101114', sectionBackground:'#191B20', productCard:'#22252B', mainText:'#FFFFFF', secondaryText:'#B8BBC3', accent:'#F0B429', border:'#343840' } },
  racing: { label: 'Racing Red', colors: { mainBackground:'#101014', sectionBackground:'#1C1C22', productCard:'#26262D', mainText:'#FFFFFF', secondaryText:'#B8B8C2', accent:'#EF3340', border:'#393942' } },
  blue: { label: 'Electric Blue', colors: { mainBackground:'#080F1C', sectionBackground:'#111D30', productCard:'#192840', mainText:'#F8FAFF', secondaryText:'#B5C4D9', accent:'#258BFF', border:'#2C4564' } },
  titanium: { label: 'Titanium Silver', colors: { mainBackground:'#F2F3F5', sectionBackground:'#FFFFFF', productCard:'#FFFFFF', mainText:'#17191D', secondaryText:'#626873', accent:'#D69B16', border:'#DDE0E5' } },
  emerald: { label: 'Emerald Night', colors: { mainBackground:'#0B1411', sectionBackground:'#14231D', productCard:'#1C3027', mainText:'#F4FFF8', secondaryText:'#B5C9BD', accent:'#29B878', border:'#345143' } },
};
const COLOR_FIELDS = [
  ['mainBackground','Main background'], ['sectionBackground','Section background'],
  ['productCard','Product card'], ['mainText','Main text'],
  ['secondaryText','Secondary text'], ['accent','Accent / Button'], ['border','Border'],
];
const DEFAULT_THEME = { preset:'emerald', mode:'dark', accent:'#29B878', accentDark:'#18895A', fontScale:100, radius:18, colors:THEME_PRESETS.emerald.colors };
const validHex = (value) => /^#[0-9a-fA-F]{6}$/.test(value);


const PRESETS = ['#f0b429', '#22c55e', '#3b82f6', '#ef4444', '#a855f7', '#ec4899', '#14b8a6', '#f97316'];
const BG_PRESETS = [
  { id: 'charcoal', label: 'চারকোল', value: '#08080a' },
  { id: 'midnight', label: 'মিডনাইট ব্লু', value: '#0a1226' },
  { id: 'forest', label: 'ফরেস্ট গ্রিন', value: '#07130f' },
  { id: 'plum', label: 'ডিপ প্লাম', value: '#150a1c' },
  { id: 'wine', label: 'ওয়াইন রেড', value: '#1a0808' },
  { id: 'graphite', label: 'গ্রাফাইট', value: '#17181c' },
];

export default function ThemeSettings() {
  const [theme, setTheme] = useState(null);
  const [bg, setBg] = useState(null);
  const [layout, setLayout] = useState(null);

  useEffect(() => {
    (async () => {
      const [t, b, l] = await Promise.all([getSetting('theme'), getSetting('background'), getSetting('layout')]);
      setTheme(t ? { ...DEFAULT_THEME, ...t, colors: { ...DEFAULT_THEME.colors, ...(t.colors || {}) } } : DEFAULT_THEME);
      setBg(b || { type: 'color', color: '#08080a', image: '', overlay: 45, blur: 0 });
      setLayout(l || { imageRatio: 'square', titleStyle: 'stacked', priceStyle: 'inline', buttonStyle: 'split', descStyle: 'plain', spacing: 'cozy', stickyBar: true, showRelated: true, showReviews: true });
    })();
  }, []);

  const save = async () => {
    try {
      await saveSetting('theme', theme);
      await saveSetting('background', bg);
      await saveSetting('layout', layout);
      toast.success('থিম ও Product Layout Website-এ Sync হয়েছে');
    } catch (e) { toast.error(e.message); }
  };

  if (!theme || !bg || !layout) return <div className="text-ink-muted">লোড হচ্ছে…</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">থিম</h1>
        <button className="btn-primary" onClick={save}>সেভ করুন</button>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-semibold">ওয়েবসাইট থিম প্রিসেট</h2>
          <p className="text-sm text-ink-muted mt-1">এক ক্লিকে সম্পূর্ণ ওয়েবসাইটের রঙ পরিবর্তন করুন। ডিফল্ট: Emerald Night</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {Object.entries(THEME_PRESETS).map(([id, preset]) => (
            <button key={id} type="button"
              className={`rounded-xl border p-3 text-left transition ${theme.preset === id ? 'border-accent ring-2 ring-accent/30' : 'border-line'}`}
              onClick={() => setTheme({ ...theme, preset:id, colors:{ ...preset.colors }, accent:preset.colors.accent, accentDark:preset.colors.accent })}>
              <div className="flex gap-1.5 mb-2">
                {Object.values(preset.colors).map((color, i) => <span key={i} className="h-6 flex-1 rounded" style={{backgroundColor:color,border:'1px solid rgba(128,128,128,.25)'}} />)}
              </div>
              <span className="text-sm font-medium">{preset.label}</span>
              {theme.preset === id && <span className="ml-2 text-xs text-accent">নির্বাচিত</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="font-semibold">Custom Color Editor</h2>
          <p className="text-sm text-ink-muted mt-1">প্রতিটি রং Color Picker অথবা HEX কোড লিখে পরিবর্তন করুন। উদাহরণ: #0B1411</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {COLOR_FIELDS.map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <label className="label">{label}</label>
              <div className="flex items-center gap-2">
                <input aria-label={`${label} color picker`} type="color" className="h-11 w-14 rounded-lg border border-line bg-transparent p-1"
                  value={validHex(theme.colors?.[key]) ? theme.colors[key] : DEFAULT_THEME.colors[key]}
                  onChange={(e) => setTheme({ ...theme, preset:'custom', colors:{...theme.colors,[key]:e.target.value}, ...(key === 'accent' ? {accent:e.target.value} : {}) })} />
                <input aria-label={`${label} HEX`} className="input font-mono uppercase" value={theme.colors?.[key] || ''}
                  maxLength={7} placeholder="#000000"
                  onChange={(e) => setTheme({ ...theme, preset:'custom', colors:{...theme.colors,[key]:e.target.value}, ...(key === 'accent' ? {accent:e.target.value} : {}) })}
                  onBlur={() => { if (!validHex(theme.colors?.[key])) setTheme((old) => ({...old, colors:{...old.colors,[key]:DEFAULT_THEME.colors[key]}})); }} />
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-xl p-4 space-y-2" style={{background:theme.colors?.mainBackground,color:theme.colors?.mainText,border:`1px solid ${theme.colors?.border}`}}>
          <div className="text-sm font-semibold">লাইভ প্রিভিউ — ImpoTech</div>
          <div className="rounded-lg p-3" style={{background:theme.colors?.sectionBackground,border:`1px solid ${theme.colors?.border}`}}>
            <div className="font-medium">প্রিমিয়াম বাইক অ্যাকসেসরিজ</div>
            <div className="text-sm mt-1" style={{color:theme.colors?.secondaryText}}>আপনার পছন্দের পণ্য বেছে নিন</div>
            <div className="rounded-lg p-3 mt-3" style={{background:theme.colors?.productCard,border:`1px solid ${theme.colors?.border}`}}>Product Card</div>
            <button type="button" className="mt-3 rounded-lg px-4 py-2 text-sm font-semibold text-white" style={{background:theme.colors?.accent}}>অর্ডার করুন</button>
          </div>
        </div>
      </div>

      <div className="card space-y-4">
        <h2 className="font-semibold">অ্যাকসেন্ট কালার (Legacy / compatibility)</h2>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((c) => (
            <button key={c} className={`w-9 h-9 rounded-lg border-2 ${theme.accent === c ? 'border-white' : 'border-transparent'}`}
              style={{ background: c }} onClick={() => setTheme({ ...theme, preset:'custom', accent: c, colors:{...theme.colors, accent:c} })} />
          ))}
          <input type="color" className="w-9 h-9 rounded-lg bg-transparent"
            value={theme.accent} onChange={(e) => setTheme({ ...theme, preset:'custom', accent: e.target.value, colors:{...theme.colors, accent:e.target.value} })} />
        </div>
      </div>

      <div className="card space-y-4">
        <h2 className="font-semibold">লেআউট</h2>
        <div>
          <label className="label">ফন্ট সাইজ স্কেল: {theme.fontScale}%</label>
          <input type="range" min="85" max="120" value={theme.fontScale}
            onChange={(e) => setTheme({ ...theme, fontScale: Number(e.target.value) })} className="w-full" />
        </div>
        <div>
          <label className="label">বাটন গোলাকার (radius): {theme.radius}px</label>
          <input type="range" min="0" max="30" value={theme.radius}
            onChange={(e) => setTheme({ ...theme, radius: Number(e.target.value) })} className="w-full" />
        </div>
        <div>
          <label className="label">মোড</label>
          <select className="input max-w-[200px]" value={theme.mode}
            onChange={(e) => setTheme({ ...theme, mode: e.target.value })}>
            <option value="dark">ডার্ক</option>
            <option value="light">লাইট</option>
          </select>
        </div>
      </div>


      <div className="card space-y-4">
        <h2 className="font-semibold">Product Details Layout</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div><label className="label">Product image ratio</label><select className="input" value={layout.imageRatio} onChange={(e) => setLayout({ ...layout, imageRatio: e.target.value })}><option value="square">Square (1:1)</option><option value="wide">Wide (4:3)</option><option value="tall">Portrait (3:4)</option></select></div>
          <div><label className="label">Title layout</label><select className="input" value={layout.titleStyle} onChange={(e) => setLayout({ ...layout, titleStyle: e.target.value })}><option value="stacked">Stacked</option><option value="inline">Inline</option><option value="centered">Centered</option></select></div>
          <div><label className="label">Price style</label><select className="input" value={layout.priceStyle} onChange={(e) => setLayout({ ...layout, priceStyle: e.target.value })}><option value="inline">Inline</option><option value="stacked">Stacked</option><option value="boxed">Boxed</option></select></div>
          <div><label className="label">Buy buttons</label><select className="input" value={layout.buttonStyle} onChange={(e) => setLayout({ ...layout, buttonStyle: e.target.value })}><option value="split">Side by side</option><option value="stacked">Stacked</option><option value="full">Full width</option></select></div>
          <div><label className="label">Description style</label><select className="input" value={layout.descStyle} onChange={(e) => setLayout({ ...layout, descStyle: e.target.value })}><option value="plain">Plain</option><option value="card">Card</option><option value="bullets">Bullet lines</option></select></div>
          <div><label className="label">Spacing</label><select className="input" value={layout.spacing} onChange={(e) => setLayout({ ...layout, spacing: e.target.value })}><option value="compact">Compact</option><option value="cozy">Comfortable</option><option value="roomy">Roomy</option></select></div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={layout.stickyBar !== false} onChange={(e) => setLayout({ ...layout, stickyBar: e.target.checked })}/> Mobile floating/sticky buy bar</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={layout.showRelated !== false} onChange={(e) => setLayout({ ...layout, showRelated: e.target.checked })}/> Related products section</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={layout.showReviews !== false} onChange={(e) => setLayout({ ...layout, showReviews: e.target.checked })}/> Reviews section</label>
      </div>
      <div className="card space-y-4">
        <h2 className="font-semibold">ব্যাকগ্রাউন্ড</h2>
        <div className="flex gap-2">
          <button className={`btn-ghost text-sm ${bg.type === 'color' ? 'border-accent' : ''}`}
            onClick={() => setBg({ ...bg, type: 'color' })}>রঙ</button>
          <button className={`btn-ghost text-sm ${bg.type === 'image' ? 'border-accent' : ''}`}
            onClick={() => setBg({ ...bg, type: 'image' })}>ছবি</button>
        </div>

        {bg.type === 'color' ? (
          <div className="flex flex-wrap gap-2">
            {BG_PRESETS.map((p) => (
              <button key={p.id} className={`px-3 py-2 rounded-field text-sm border ${bg.color === p.value ? 'border-accent text-accent' : 'border-line text-ink-muted'}`}
                onClick={() => setBg({ ...bg, color: p.value })}>{p.label}</button>
            ))}
            <input type="color" className="w-10 h-10 rounded-lg bg-transparent"
              value={bg.color} onChange={(e) => setBg({ ...bg, color: e.target.value })} />
          </div>
        ) : (
          <ImageUploader images={bg.image ? [bg.image] : []}
            onChange={(imgs) => setBg({ ...bg, image: imgs[0] || '' })} />
        )}

        <div>
          <label className="label">ওভারলে ডার্কনেস: {bg.overlay}%</label>
          <input type="range" min="0" max="95" value={bg.overlay}
            onChange={(e) => setBg({ ...bg, overlay: Number(e.target.value) })} className="w-full" />
        </div>
      </div>
    </div>
  );
}
