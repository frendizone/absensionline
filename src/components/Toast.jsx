import { useEffect, useState } from 'react';

export function useToast() {
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'info', duration = 3000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  };

  return { toasts, showToast };
}

export function ToastContainer({ toasts }) {
  const colors = {
    success: { bg: '#ecfdf5', border: '#10b981', text: '#065f46', icon: '✅' },
    error:   { bg: '#fef2f2', border: '#ef4444', text: '#991b1b', icon: '❌' },
    warning: { bg: '#fffbeb', border: '#f59e0b', text: '#92400e', icon: '⚠️' },
    info:    { bg: '#eff6ff', border: '#3b82f6', text: '#1e40af', icon: 'ℹ️' },
  };

  return (
    <div style={{
      position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)',
      zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '8px',
      width: 'calc(100% - 32px)', maxWidth: '420px', pointerEvents: 'none'
    }}>
      {toasts.map((t) => {
        const c = colors[t.type] || colors.info;
        return (
          <div key={t.id} style={{
            background: c.bg, border: `1px solid ${c.border}`, color: c.text,
            padding: '12px 16px', borderRadius: '12px', fontSize: '13px',
            fontWeight: '600', display: 'flex', alignItems: 'center', gap: '10px',
            boxShadow: '0 8px 20px rgba(0,0,0,0.1)', animation: 'slideDown 0.3s ease',
            pointerEvents: 'auto'
          }}>
            <span>{c.icon}</span>
            <span style={{ flex: 1 }}>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}