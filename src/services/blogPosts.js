import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase কনফিগার করা নেই। Admin ও Storefront-এর একই Supabase URL এবং Anon Key দিন।');
  }
}

export async function listBlogPosts() {
  requireSupabase();
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createBlogPost(payload) {
  requireSupabase();
  const { data, error } = await supabase.from('blog_posts').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateBlogPost(id, payload) {
  requireSupabase();
  const { data, error } = await supabase
    .from('blog_posts')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteBlogPost(id) {
  requireSupabase();
  const { error } = await supabase.from('blog_posts').delete().eq('id', id);
  if (error) throw error;
}
