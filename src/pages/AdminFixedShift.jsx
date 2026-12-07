import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

export default function AdminFixedShift() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [karyawan, setKaryawan] = useState([]);
  const [shifts, setShifts] = useState([]);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: u } = await supabase.from('users').select('id, nama, nip, bagian, default_shift_id').order('nama');
    const { data: s } = await supabase.from('master_shift').select('*').order('jam_masuk');
    if (u) setKaryawan(u);
    if (s) setShifts(s);
    setLoading(false);
  };

  const handleSave = async (userId, shiftId) => {
    const { error } = await supabase.from('users').update({ default_shift_id: shiftId || null }).eq('id', userId);
    if (error) showToast('Gagal menyimpan: ' + error.message, 'error');
    else showToast('Shift default berhasil diperbarui!', 'success');
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />
      
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/admin/shift')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Employee Fixed Shift</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Atur shift default karyawan</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        {loading ? <p style={{ textAlign: 'center', color: '#64748b' }}>Memuat data...</p> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {karyawan.map((u) => (
              <div key={u.id} style={{ background: 'white', padding: '14px 16px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                <div style={{ fontWeight: '700', fontSize: '13px', color: '#1e293b' }}>{u.nama}</div>
                <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px' }}>{u.nip} · {u.bagian}</div>
                <select 
                  value={u.default_shift_id || ''} 
                  onChange={(e) => handleSave(u.id, e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                >
                  <option value="">-- Belum Diatur --</option>
                  {shifts.map(s => <option key={s.id} value={s.id}>{s.nama_shift} ({s.jam_masuk.substring(0,5)} - {s.jam_pulang.substring(0,5)})</option>)}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}