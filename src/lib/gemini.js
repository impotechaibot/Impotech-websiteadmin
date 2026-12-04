import { supabase, isSupabaseConfigured } from './supabase.js';

/** AI requests are routed through Supabase Edge Functions. Provider keys stay server-side. */
export const geminiReady = () => Boolean(isSupabaseConfigured);

export async function generateText(prompt) {
  if (!isSupabaseConfigured) throw new Error('AI ব্যবহারের জন্য Admin-কে Supabase-এ সংযুক্ত করতে হবে।');
  const { data, error } = await supabase.functions.invoke('ai-assistant', { body: { prompt: String(prompt || '').slice(0, 12000) } });
  if (error) throw new Error(error.message || 'AI অনুরোধ ব্যর্থ হয়েছে');
  if (!data?.text) throw new Error(data?.error?.message || 'AI কোনো উত্তর দেয়নি');
  return data.text;
}

export const generateProductDescription = (name, category) =>
  generateText(`তুমি একজন ই-কমার্স কপিরাইটার। \"${name}\" (ক্যাটাগরি: ${category}) নামের একটি বাইক-অ্যাক্সেসরিজ প্রোডাক্টের জন্য ২-৩ বাক্যের আকর্ষণীয় বাংলা ডেসক্রিপশন লেখো। কোনো অজানা specification বা claim বানাবে না। শুধু ডেসক্রিপশন দাও।`);

export const generateSeo = (pageName, context) =>
  generateText(`\"${pageName}\" পেজের জন্য একটি SEO title (৬০ অক্ষরের মধ্যে) ও meta description (১৫৫ অক্ষরের মধ্যে) বাংলায় লেখো। প্রসঙ্গ: ${context}. ফরম্যাট: TITLE: ...\nDESC: ...`);
