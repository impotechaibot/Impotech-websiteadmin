import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, RefreshCw, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import ImageUploader from '../components/ImageUploader.jsx';
import {
  listBlogPosts, createBlogPost, updateBlogPost, deleteBlogPost,
} from '../services/blogPosts.js';

const emptyForm = {
  title: '', slug: '', excerpt: '', content: '', category: 'গাইড',
  cover_image: '', status: 'draft', published_at: new Date().toISOString().slice(0, 10),
};

const makeSlug = (value) => value.trim().toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export default function BlogPosts() {
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    setLoading(true);
    try { setPosts(await listBlogPosts()); }
    catch (error) { toast.error(`ব্লগ লোড হয়নি: ${error.message}`); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm, published_at: new Date().toISOString().slice(0, 10) });
    setShowForm(true);
  };

  const openEdit = (post) => {
    setEditing(post.id);
    setForm({
      ...emptyForm,
      ...post,
      cover_image: post.cover_image || '',
      published_at: post.published_at ? post.published_at.slice(0, 10) : '',
    });
    setShowForm(true);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('শিরোনাম ও বিস্তারিত লেখা আবশ্যক');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: (form.slug || makeSlug(form.title)).trim(),
        excerpt: form.excerpt.trim(),
        content: form.content.trim(),
        category: form.category.trim() || 'অন্যান্য',
        cover_image: form.cover_image || null,
        status: form.status,
        published_at: form.status === 'published'
          ? (form.published_at ? new Date(`${form.published_at}T00:00:00`).toISOString() : new Date().toISOString())
          : null,
      };
      if (editing) await updateBlogPost(editing, payload);
      else await createBlogPost(payload);
      toast.success(editing ? 'ব্লগ আপডেট হয়েছে' : 'ব্লগ প্রকাশ/সেভ হয়েছে');
      setShowForm(false);
      await load();
    } catch (error) {
      toast.error(`সেভ হয়নি: ${error.message}`);
    } finally { setBusy(false); }
  };

  const remove = async (post) => {
    if (!window.confirm(`“${post.title}” ডিলিট করবেন?`)) return;
    try {
      await deleteBlogPost(post.id);
      toast.success('ব্লগ ডিলিট হয়েছে');
      await load();
    } catch (error) { toast.error(`ডিলিট হয়নি: ${error.message}`); }
  };

  const toggleStatus = async (post) => {
    try {
      const status = post.status === 'published' ? 'draft' : 'published';
      await updateBlogPost(post.id, {
        status,
        published_at: status === 'published' ? new Date().toISOString() : null,
      });
      toast.success(status === 'published' ? 'ব্লগ প্রকাশিত হয়েছে' : 'ড্রাফটে নেওয়া হয়েছে');
      await load();
    } catch (error) { toast.error(`স্ট্যাটাস পরিবর্তন হয়নি: ${error.message}`); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">ব্লগ ও নিউজ ম্যানেজমেন্ট</h1>
          <p className="text-sm text-ink-muted mt-1">এখানে যোগ করা প্রকাশিত ব্লগ ওয়েবসাইটের /blog পেজে দেখাবে।</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={load}><RefreshCw size={16}/> রিফ্রেশ</button>
          <button className="btn-primary" onClick={openNew}><Plus size={17}/> নতুন ব্লগ</button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={save} className="card p-4 md:p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold">{editing ? 'ব্লগ এডিট করুন' : 'নতুন ব্লগ তৈরি করুন'}</h2>
            <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>বন্ধ</button>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <label className="block"><span className="label">শিরোনাম *</span>
              <input className="input" value={form.title} onChange={e => setForm(v => ({...v,title:e.target.value,slug:makeSlug(e.target.value)}))} required />
            </label>
            <label className="block"><span className="label">URL Slug</span>
              <input className="input" value={form.slug} onChange={e => setForm(v => ({...v,slug:e.target.value}))} placeholder="blog-post-url" />
            </label>
            <label className="block"><span className="label">ক্যাটাগরি</span>
              <input className="input" value={form.category} onChange={e => setForm(v => ({...v,category:e.target.value}))} placeholder="গাইড / টিপস / নিউজ" />
            </label>
            <label className="block"><span className="label">প্রকাশের তারিখ</span>
              <input className="input" type="date" value={form.published_at || ''} onChange={e => setForm(v => ({...v,published_at:e.target.value}))} />
            </label>
          </div>
          <label className="block"><span className="label">সংক্ষিপ্ত বিবরণ</span>
            <textarea className="input min-h-[76px]" value={form.excerpt} onChange={e => setForm(v => ({...v,excerpt:e.target.value}))} />
          </label>
          <div><span className="label">কভার ছবি</span>
            <ImageUploader images={form.cover_image ? [form.cover_image] : []} onChange={images => setForm(v => ({...v,cover_image:images[0] || ''}))} />
          </div>
          <label className="block"><span className="label">বিস্তারিত লেখা *</span>
            <textarea className="input min-h-[220px]" value={form.content} onChange={e => setForm(v => ({...v,content:e.target.value}))} required placeholder="এখানে সম্পূর্ণ ব্লগ লিখুন..." />
          </label>
          <label className="block max-w-xs"><span className="label">স্ট্যাটাস</span>
            <select className="input" value={form.status} onChange={e => setForm(v => ({...v,status:e.target.value}))}>
              <option value="draft">ড্রাফট — ওয়েবসাইটে দেখাবে না</option>
              <option value="published">প্রকাশিত — ওয়েবসাইটে দেখাবে</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy}>{busy ? 'সেভ হচ্ছে…' : 'সেভ করুন'}</button>
            <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>বাতিল</button>
          </div>
        </form>
      )}

      <div className="card overflow-hidden">
        {loading ? <p className="p-6 text-ink-muted">লোড হচ্ছে…</p> : posts.length === 0 ? (
          <p className="p-6 text-ink-muted">এখনো কোনো ব্লগ নেই। নতুন ব্লগ যোগ করুন।</p>
        ) : (
          <div className="divide-y divide-line">
            {posts.map(post => (
              <div key={post.id} className="p-4 flex flex-col sm:flex-row gap-4 sm:items-center">
                {post.cover_image ? <img src={post.cover_image} alt="" className="w-24 h-20 rounded-lg object-cover bg-surface2"/> :
                  <div className="w-24 h-20 rounded-lg bg-surface2 grid place-items-center text-2xl">📝</div>}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{post.title}</p>
                  <p className="text-xs text-ink-muted mt-1">{post.category || 'অন্যান্য'} · {post.slug}</p>
                  <span className={`badge mt-2 ${post.status === 'published' ? 'bg-emerald-400/15 text-emerald-400' : 'bg-surface2 text-ink-muted'}`}>
                    {post.status === 'published' ? 'প্রকাশিত' : 'ড্রাফট'}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button className="btn-ghost" title={post.status === 'published' ? 'ড্রাফট করুন' : 'প্রকাশ করুন'} onClick={() => toggleStatus(post)}>
                    {post.status === 'published' ? <EyeOff size={16}/> : <Eye size={16}/>}
                  </button>
                  <button className="btn-ghost" title="এডিট" onClick={() => openEdit(post)}><Pencil size={16}/></button>
                  <button className="btn-ghost text-red-400" title="ডিলিট" onClick={() => remove(post)}><Trash2 size={16}/></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
