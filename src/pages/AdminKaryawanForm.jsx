import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

const emptyForm = {
  nip: '', nama: '', role: 'staff', bagian: '', jabatan: '', departemen: '',
  jenis_kelamin: '', tanggal_lahir: '', tempat_lahir: '', nik: '', npwp: '',
  no_hp: '', email: '', alamat: '', alamat_domisili: '', agama: '',
  status_pernikahan: '', pendidikan_terakhir: '',
  nama_kontak_darurat: '', no_hp_kontak_darurat: '', hubungan_kontak_darurat: '',
  status_kepegawaian: 'Kontrak', tanggal_masuk: '', tanggal_keluar: '',
  no_rekening: '', nama_bank: '', bpjs_kesehatan: '', bpjs_ketenagakerjaan: '',
  gaji_pokok: 0, tunjangan_jabatan: 0, tunjangan_transport: 0,
  default_shift_id: '', password: '',
};

export default function AdminKaryawanForm() {
  const { id } = useParams(); // undefined = tambah, ada id = edit
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [shiftList, setShiftList] = useState([]);
  const [activeTab, setActiveTab] = useState('pribadi'); // pribadi | kontak | kepegawaian | payroll
  const [originalData, setOriginalData] = useState(null);

  useEffect(() => {
    const load = async () => {
      const { data: shifts } = await supabase.from('master_shift').select('id, nama_shift');
      if (shifts) setShiftList(shifts);

      if (id) {
        const { data, error } = await supabase.from('users').select('*').eq('id', id).single();
        if (error || !data) { showToast('Data tidak ditemukan', 'error'); navigate('/admin/karyawan'); return; }
        setOriginalData(data);
        setForm({ ...emptyForm, ...data, password: '' });
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleChange = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama || !form.nip) return showToast('Nama & NIP wajib diisi!', 'warning');
    setSaving(true);

    const { data: { session } } = await supabase.auth.getSession();
    const payload = {
      nip: form.nip, nama: form.nama, role: form.role, bagian: form.bagian,
      jabatan: form.jabatan, departemen: form.departemen,
      jenis_kelamin: form.jenis_kelamin || null,
      tanggal_lahir: form.tanggal_lahir || null,
      tempat_lahir: form.tempat_lahir, nik: form.nik, npwp: form.npwp,
      no_hp: form.no_hp, email: form.email, alamat: form.alamat,
      alamat_domisili: form.alamat_domisili, agama: form.agama,
      status_pernikahan: form.status_pernikahan,
      pendidikan_terakhir: form.pendidikan_terakhir,
      nama_kontak_darurat: form.nama_kontak_darurat,
      no_hp_kontak_darurat: form.no_hp_kontak_darurat,
      hubungan_kontak_darurat: form.hubungan_kontak_darurat,
      status_kepegawaian: form.status_kepegawaian,
      tanggal_masuk: form.tanggal_masuk || null,
      tanggal_keluar: form.tanggal_keluar || null,
      no_rekening: form.no_rekening, nama_bank: form.nama_bank,
      bpjs_kesehatan: form.bpjs_kesehatan, bpjs_ketenagakerjaan: form.bpjs_ketenagakerjaan,
      gaji_pokok: Number(form.gaji_pokok) || 0,
      tunjangan_jabatan: Number(form.tunjangan_jabatan) || 0,
      tunjangan_transport: Number(form.tunjangan_transport) || 0,
      default_shift_id: form.default_shift_id || null,
      updated_by: session?.user?.id,
    };

    if (id) {
      // === EDIT ===
      const { error } = await supabase.from('users').update(payload).eq('id', id);
      if (error) { showToast('Gagal update: ' + error.message, 'error'); setSaving(false); return; }

      // Log perubahan field penting
      const fieldsToLog = ['nama', 'nip', 'jabatan', 'departemen', 'status_kepegawaian', 'gaji_pokok', 'role'];
      const logs = [];
      fieldsToLog.forEach(f => {
        const oldV = originalData?.[f];
        const newV = payload[f];
        if (String(oldV ?? '') !== String(newV ?? '')) {
          logs.push({ uid: id, field_changed: f, old_value: String(oldV ?? ''), new_value: String(newV ?? ''), changed_by: session?.user?.id });
        }
      });
      if (logs.length > 0) await supabase.from('karyawan_history').insert(logs);

      showToast('Data karyawan diperbarui', 'success');
    } else {
      // === TAMBAH BARU ===
      // Catatan: Untuk membuat auth user, WAJIB pakai Edge Function (service_role).
      // Alternatif: insert dulu ke tabel users, lalu admin buat auth via Supabase Dashboard.
      // Di bawah ini asumsi pakai Edge Function `admin-create-user`.
      const { data: fnResult, error: fnErr } = await supabase.functions.invoke('admin-create-user', {
        body: { ...payload, password: form.password || 'password123' }
      });
      if (fnErr || fnResult?.error) {
        showToast('Gagal menambah: ' + (fnErr?.message || fnResult?.error), 'error');
        setSaving(false);
        return;
      }
      showToast('Karyawan baru berhasil ditambahkan', 'success');
    }

    setSaving(false);
    navigate('/admin/karyawan');
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Memuat...</div>;

  const tabs = [
    { key: 'pribadi', label: '👤 Pribadi' },
    { key: 'kontak', label: '📞 Kontak' },
    { key: 'kepegawaian', label: '💼 Kepegawaian' },
    { key: 'payroll', label: '💰 Payroll' },
  ];

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/admin/karyawan')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>{id ? 'Edit Karyawan' : 'Tambah Karyawan'}</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>{id ? 'Perbarui data karyawan' : 'Daftarkan karyawan baru'}</p>
        </div>
      </div>

      {/* TABS */}
      <div style={{ padding: '16px 20px 0 20px', display: 'flex', gap: '6px', overflowX: 'auto' }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} style={{
            padding: '8px 12px', borderRadius: '8px', border: 'none',
            background: activeTab === t.key ? '#2563eb' : 'white',
            color: activeTab === t.key ? 'white' : '#64748b',
            fontSize: '11px', fontWeight: '700', cursor: 'pointer', whiteSpace: 'nowrap',
            boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
          }}>{t.label}</button>
        ))}
      </div>

      <form onSubmit={handleSubmit} style={{ padding: '16px 20px' }}>
        <div style={{ background: 'white', padding: '18px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>

          {activeTab === 'pribadi' && (
            <>
              <Field label="Nama Lengkap *"><input value={form.nama} onChange={e => handleChange('nama', e.target.value)} required style={inputStyle} /></Field>
              <Field label="NIP *"><input value={form.nip} onChange={e => handleChange('nip', e.target.value)} required style={inputStyle} /></Field>
              <Field label="Jenis Kelamin">
                <select value={form.jenis_kelamin || ''} onChange={e => handleChange('jenis_kelamin', e.target.value)} style={inputStyle}>
                  <option value="">- Pilih -</option><option value="L">Laki-laki</option><option value="P">Perempuan</option>
                </select>
              </Field>
              <Field label="Tempat Lahir"><input value={form.tempat_lahir || ''} onChange={e => handleChange('tempat_lahir', e.target.value)} style={inputStyle} /></Field>
              <Field label="Tanggal Lahir"><input type="date" value={form.tanggal_lahir || ''} onChange={e => handleChange('tanggal_lahir', e.target.value)} style={inputStyle} /></Field>
              <Field label="NIK KTP"><input value={form.nik || ''} onChange={e => handleChange('nik', e.target.value)} style={inputStyle} /></Field>
              <Field label="NPWP"><input value={form.npwp || ''} onChange={e => handleChange('npwp', e.target.value)} style={inputStyle} /></Field>
              <Field label="Agama">
                <select value={form.agama || ''} onChange={e => handleChange('agama', e.target.value)} style={inputStyle}>
                  <option value="">- Pilih -</option>
                  {['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'].map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </Field>
              <Field label="Status Pernikahan">
                <select value={form.status_pernikahan || ''} onChange={e => handleChange('status_pernikahan', e.target.value)} style={inputStyle}>
                  <option value="">- Pilih -</option>
                  {['Belum Menikah', 'Menikah', 'Cerai'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Pendidikan Terakhir">
                <select value={form.pendidikan_terakhir || ''} onChange={e => handleChange('pendidikan_terakhir', e.target.value)} style={inputStyle}>
                  <option value="">- Pilih -</option>
                  {['SD', 'SMP', 'SMA/SMK', 'D3', 'S1', 'S2', 'S3'].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
            </>
          )}

          {activeTab === 'kontak' && (
            <>
              <Field label="No. HP"><input value={form.no_hp || ''} onChange={e => handleChange('no_hp', e.target.value)} style={inputStyle} /></Field>
              <Field label="Email"><input type="email" value={form.email || ''} onChange={e => handleChange('email', e.target.value)} style={inputStyle} /></Field>
              <Field label="Alamat KTP"><textarea value={form.alamat || ''} onChange={e => handleChange('alamat', e.target.value)} rows="2" style={{ ...inputStyle, resize: 'none' }} /></Field>
              <Field label="Alamat Domisili"><textarea value={form.alamat_domisili || ''} onChange={e => handleChange('alamat_domisili', e.target.value)} rows="2" style={{ ...inputStyle, resize: 'none' }} /></Field>

              <h4 style={{ fontSize: '11px', fontWeight: '800', color: '#2563eb', textTransform: 'uppercase', margin: '16px 0 8px 0' }}>Kontak Darurat</h4>
              <Field label="Nama"><input value={form.nama_kontak_darurat || ''} onChange={e => handleChange('nama_kontak_darurat', e.target.value)} style={inputStyle} /></Field>
              <Field label="No. HP"><input value={form.no_hp_kontak_darurat || ''} onChange={e => handleChange('no_hp_kontak_darurat', e.target.value)} style={inputStyle} /></Field>
              <Field label="Hubungan"><input value={form.hubungan_kontak_darurat || ''} onChange={e => handleChange('hubungan_kontak_darurat', e.target.value)} placeholder="Orang tua, Saudara, dll" style={inputStyle} /></Field>
            </>
          )}

          {activeTab === 'kepegawaian' && (
            <>
              <Field label="Role Sistem">
                <select value={form.role} onChange={e => handleChange('role', e.target.value)} style={inputStyle}>
                  {['staff', 'manager', 'hr', 'admin'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </Field>
              <Field label="Departemen / Bagian"><input value={form.bagian || ''} onChange={e => handleChange('bagian', e.target.value)} style={inputStyle} /></Field>
              <Field label="Jabatan"><input value={form.jabatan || ''} onChange={e => handleChange('jabatan', e.target.value)} style={inputStyle} /></Field>
              <Field label="Status Kepegawaian">
                <select value={form.status_kepegawaian || 'Kontrak'} onChange={e => handleChange('status_kepegawaian', e.target.value)} style={inputStyle}>
                  {['Tetap', 'Kontrak', 'Magang', 'Harian'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Tanggal Masuk"><input type="date" value={form.tanggal_masuk || ''} onChange={e => handleChange('tanggal_masuk', e.target.value)} style={inputStyle} /></Field>
              <Field label="Tanggal Keluar"><input type="date" value={form.tanggal_keluar || ''} onChange={e => handleChange('tanggal_keluar', e.target.value)} style={inputStyle} /></Field>
              <Field label="Default Shift">
                <select value={form.default_shift_id || ''} onChange={e => handleChange('default_shift_id', e.target.value)} style={inputStyle}>
                  <option value="">- Tidak ada -</option>
                  {shiftList.map(s => <option key={s.id} value={s.id}>{s.nama_shift}</option>)}
                </select>
              </Field>
              {!id && (
                <Field label="Password Awal">
                  <input type="text" value={form.password || ''} onChange={e => handleChange('password', e.target.value)} placeholder="Minimal 6 karakter" style={inputStyle} />
                  <p style={{ fontSize: '10px', color: '#94a3b8', margin: '4px 0 0 0' }}>*Berikan password ini ke karyawan. Bisa diubah nanti.</p>
                </Field>
              )}
            </>
          )}

          {activeTab === 'payroll' && (
            <>
              <Field label="Nama Bank"><input value={form.nama_bank || ''} onChange={e => handleChange('nama_bank', e.target.value)} placeholder="BCA, BRI, Mandiri..." style={inputStyle} /></Field>
              <Field label="No. Rekening"><input value={form.no_rekening || ''} onChange={e => handleChange('no_rekening', e.target.value)} style={inputStyle} /></Field>
              <Field label="BPJS Kesehatan"><input value={form.bpjs_kesehatan || ''} onChange={e => handleChange('bpjs_kesehatan', e.target.value)} style={inputStyle} /></Field>
              <Field label="BPJS Ketenagakerjaan"><input value={form.bpjs_ketenagakerjaan || ''} onChange={e => handleChange('bpjs_ketenagakerjaan', e.target.value)} style={inputStyle} /></Field>
              <Field label="Gaji Pokok (Rp)"><input type="number" value={form.gaji_pokok || 0} onChange={e => handleChange('gaji_pokok', e.target.value)} style={inputStyle} /></Field>
              <Field label="Tunjangan Jabatan (Rp)"><input type="number" value={form.tunjangan_jabatan || 0} onChange={e => handleChange('tunjangan_jabatan', e.target.value)} style={inputStyle} /></Field>
              <Field label="Tunjangan Transport (Rp)"><input type="number" value={form.tunjangan_transport || 0} onChange={e => handleChange('tunjangan_transport', e.target.value)} style={inputStyle} /></Field>
            </>
          )}

          <button type="submit" disabled={saving} style={{ width: '100%', padding: '14px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', fontSize: '13px', cursor: saving ? 'not-allowed' : 'pointer', marginTop: '16px' }}>
            {saving ? 'Menyimpan...' : id ? '💾 Simpan Perubahan' : '+ Tambah Karyawan'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: '12px' }}>
      <label style={{ fontSize: '11px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '4px' }}>{label}</label>
      {children}
    </div>
  );
}

const inputStyle = { width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', outline: 'none', boxSizing: 'border-box' };