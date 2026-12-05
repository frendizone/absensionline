import { useNavigate } from 'react-router-dom';

export default function Placeholder({ title, icon = '🚧' }) {
  const navigate = useNavigate();

  return (
    <div style={{
      minHeight: '100dvh', backgroundColor: '#f8fafc',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '24px', fontFamily: 'Inter, sans-serif',
      maxWidth: '480px', margin: '0 auto', textAlign: 'center'
    }}>
      <div style={{
        width: '100px', height: '100px', borderRadius: '50%',
        background: 'linear-gradient(135deg, #eff6ff, #dbeafe)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '48px', marginBottom: '24px'
      }}>{icon}</div>
      <h1 style={{ fontSize: '22px', fontWeight: '800', color: '#1e293b', margin: 0 }}>{title}</h1>
      <p style={{ fontSize: '14px', color: '#64748b', marginTop: '8px', maxWidth: '300px', lineHeight: 1.6 }}>
        Fitur ini sedang dalam pengembangan. Kami akan segera menghadirkannya untuk Anda! 🚀
      </p>
      <button onClick={() => navigate('/dashboard')} style={{
        marginTop: '24px', padding: '14px 28px', borderRadius: '14px', border: 'none',
        background: 'linear-gradient(135deg, #2563eb, #1e40af)', color: 'white',
        fontWeight: '700', fontSize: '14px', cursor: 'pointer',
        boxShadow: '0 10px 25px rgba(37,99,235,0.3)'
      }}>← Kembali ke Beranda</button>
    </div>
  );
}