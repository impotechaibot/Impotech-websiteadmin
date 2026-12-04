import { useEffect } from 'react';
import { listOrders } from '../services/orders.js';
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function Layout() {
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    if (!('Notification' in window) || Notification.permission !== 'granted') return undefined;
    let alive = true;
    const check = async () => {
      try {
        const orders = await listOrders();
        if (!alive) return;
        const newest = [...orders].sort((a,b) => new Date(b.created_at || 0)-new Date(a.created_at || 0)).slice(0, 30);
        const key = 'impotech_admin_order_notify_seen';
        let seen = new Set();
        let initialized = localStorage.getItem(`${key}_initialized`) === '1';
        try { seen = new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch {}
        for (const order of newest) {
          const id = String(order.id || order.order_code || '');
          if (!id) continue;
          if (!seen.has(id)) {
            if (initialized) {
              const reg = await navigator.serviceWorker?.getRegistration?.('/');
              const title = `নতুন অর্ডার — ${order.order_code || id}`;
              const body = `${order.customer_name || 'কাস্টমার'} · ৳${Number(order.total || 0).toLocaleString('en-BD')}`;
              if (reg?.showNotification) await reg.showNotification(title,{body,icon:'/favicon.svg',data:{url:'/orders'}});
              else new Notification(title,{body});
            }
            seen.add(id);
          }
        }
        localStorage.setItem(key, JSON.stringify([...seen].slice(-250)));
        localStorage.setItem(`${key}_initialized`, '1');
      } catch (err) { console.warn('[admin-notify]', err?.message || err); }
    };
    check();
    const timer = window.setInterval(check, 25000);
    return () => { alive = false; window.clearInterval(timer); };
  }, []);

  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-full flex bg-bg">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar onMenu={() => setOpen(true)} />
        <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
