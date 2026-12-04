import { useMemo, useState } from 'react';
import { KeyRound, Mail, ShieldCheck, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

export default function AccountSecurity() {
  const { user, demoMode } = useAuth();
  const email = useMemo(() => user?.email || '', [user?.email]);
  const [step, setStep] = useState('request');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const sendCode = async () => {
    if (!isSupabaseConfigured || demoMode) {
      toast.error('ডেমো মোডে পাসওয়ার্ড পরিবর্তন করা যাবে না।');
      return;
    }
    if (!email) {
      toast.error('লগইন অ্যাকাউন্টে কোনো ইমেইল পাওয়া যায়নি।');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
      setStep('verify');
      toast.success(`${email} ঠিকানায় যাচাইকরণ কোড পাঠানো হয়েছে।`);
    } catch (error) {
      toast.error('কোড পাঠানো যায়নি: ' + (error?.message || 'অজানা সমস্যা'));
    } finally {
      setBusy(false);
    }
  };

  const verifyAndChange = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      toast.error('ইমেইলে পাওয়া ৬ সংখ্যার কোডটি লিখুন।');
      return;
    }
    if (password.length < 8) {
      toast.error('নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('নতুন পাসওয়ার্ড ও নিশ্চিত পাসওয়ার্ড মিলছে না।');
      return;
    }

    setBusy(true);
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: code.trim(),
        type: 'recovery',
      });
      if (verifyError) throw verifyError;
      if (!data?.session) throw new Error('ইমেইল কোড যাচাই সম্পন্ন হয়নি। নতুন কোড নিয়ে আবার চেষ্টা করুন।');

      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;

      setCode('');
      setPassword('');
      setConfirmPassword('');
      setStep('done');
      toast.success('আপনার Admin পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।');
    } catch (error) {
      toast.error('পাসওয়ার্ড পরিবর্তন হয়নি: ' + (error?.message || 'কোডটি ভুল বা মেয়াদোত্তীর্ণ'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">অ্যাকাউন্ট নিরাপত্তা</h1>
        <p className="text-sm text-ink-muted mt-1">ইমেইলে পাঠানো OTP যাচাই করে Admin পাসওয়ার্ড পরিবর্তন করুন।</p>
      </div>

      <section className="card space-y-4">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-accent/15 text-accent grid place-items-center"><ShieldCheck size={22} /></span>
          <div>
            <h2 className="font-semibold">Admin অ্যাকাউন্ট</h2>
            <p className="text-sm text-ink-muted">{email || 'ইমেইল পাওয়া যায়নি'}</p>
          </div>
        </div>

        {demoMode ? (
          <div className="rounded-field border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            Supabase সংযুক্ত না থাকায় এই সুবিধাটি ডেমো মোডে বন্ধ। Vercel-এ সঠিক Supabase URL ও Anon Key সেট করে Deploy করুন।
          </div>
        ) : step === 'request' ? (
          <>
            <p className="text-sm text-ink-muted">পাসওয়ার্ড পরিবর্তনের আগে আপনার Admin অ্যাকাউন্টের Gmail ঠিকানায় একটি ৬ সংখ্যার যাচাইকরণ কোড পাঠানো হবে।</p>
            <button type="button" className="btn-primary" onClick={sendCode} disabled={busy || !email}>
              <Mail size={17} /> {busy ? 'কোড পাঠানো হচ্ছে…' : 'Gmail-এ কোড পাঠান'}
            </button>
          </>
        ) : step === 'verify' ? (
          <form onSubmit={verifyAndChange} className="space-y-4">
            <div className="rounded-field bg-surface2 p-3 text-sm text-ink-muted">
              <Mail size={16} className="inline mr-2" />{email} ঠিকানায় পাঠানো ৬ সংখ্যার কোডটি লিখুন।
            </div>
            <div>
              <label className="label" htmlFor="recovery-code">ইমেইল যাচাইকরণ কোড</label>
              <input id="recovery-code" className="input tracking-[0.3em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="৬ সংখ্যার কোড" />
            </div>
            <div>
              <label className="label" htmlFor="new-password">নতুন পাসওয়ার্ড</label>
              <input id="new-password" className="input" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="কমপক্ষে ৮ অক্ষর" />
            </div>
            <div>
              <label className="label" htmlFor="confirm-password">নতুন পাসওয়ার্ড আবার লিখুন</label>
              <input id="confirm-password" className="input" type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="নতুন পাসওয়ার্ড নিশ্চিত করুন" />
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" type="submit" disabled={busy}><KeyRound size={17} />{busy ? 'যাচাই ও সেভ হচ্ছে…' : 'কোড যাচাই করে পাসওয়ার্ড সেভ করুন'}</button>
              <button className="btn-ghost" type="button" onClick={sendCode} disabled={busy}><RefreshCw size={16} />আবার কোড পাঠান</button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="rounded-field border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
              <ShieldCheck size={18} className="inline mr-2" />ইমেইল যাচাই সফল হয়েছে এবং নতুন পাসওয়ার্ড Supabase Auth-এ সেভ হয়েছে।
            </div>
            <button type="button" className="btn-ghost" onClick={() => setStep('request')}>নিরাপত্তা পেজে ফিরুন</button>
          </div>
        )}
      </section>
      <p className="text-xs text-ink-muted">নিরাপত্তা: OTP কেবল আপনার লগইন করা Admin ইমেইলে পাঠানো হবে। পাসওয়ার্ড সরাসরি ডেটাবেসে লেখা হয় না; Supabase Authentication-এর নিরাপদ updateUser প্রক্রিয়ায় পরিবর্তন করা হয়।</p>
    </div>
  );
}
