import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Papa from 'papaparse';
import { supabase } from '../lib/supabaseClient';
import { useToast, ToastContainer } from '../components/Toast';

const TEMPLATE_HEADERS = ['nip', 'nama', 'jabatan', 'bagian', 'status_kepegawaian', 'tanggal_masuk', 'no_hp', 'email', 'role'];

export default function AdminImportExport() {
  const navigate = useNavigate();
  const { toasts, showToast } = useToast();
  
  const [csvData, setCsvData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [importResult, setImportResult] = useState(null);

  // --- 1. DOWNLOAD TEMPLATE CSV ---
  const handleDownloadTemplate = () => {
    const csvContent = TEMPLATE_HEADERS.join(',') + '\n' +
      '12345,Budi Santoso,Operator,Produksi,Kontrak,2024-01-01,08123456789,budi@email.com,staff\n' +
      '12346,Siti Aminah,Staf HR,HRD,Tetap,2023-05-10,08987654321,siti@email.com,hr';
      
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_import_karyawan.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- 2. EXPORT DATA KARYAWAN (JSON to CSV) ---
  const handleExportData = async () => {
    setLoading(true);
    const { data: users, error } = await supabase.from('users')
      .select('nip, nama, jabatan, bagian, status_kepegawaian, tanggal_masuk, no_hp, email, role')
      .order('nama');

    setLoading(false);
    if (error) return showToast('Gagal export: ' + error.message, 'error');
    if (!users || users.length === 0) return showToast('Tidak ada data untuk diexport', 'warning');

    // Konversi JSON ke CSV menggunakan PapaParse
    const csv = Papa.unparse(users);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `data_karyawan_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data berhasil diexport', 'success');
  };

  // --- 3. HANDLE UPLOAD & PARSING CSV ---
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        // Validasi Header
        const headers = results.meta.fields || [];
        const missingHeaders = TEMPLATE_HEADERS.filter(h => !headers.includes(h));
        if (missingHeaders.length > 0) {
          showToast(`Format CSV salah! Kolom hilang: ${missingHeaders.join(', ')}`, 'error');
          return;
        }

        // Validasi Data (cek NIP & Nama kosong)
        const validData = [];
        const errors = [];
        
        results.data.forEach((row, idx) => {
          if (!row.nip || !row.nama) {
            errors.push(`Baris ${idx + 2}: NIP & Nama wajib diisi.`);
          } else {
            validData.push({
              ...row,
              // Set default values
              role: row.role || 'staff',
              status_kepegawaian: row.status_kepegawaian || 'Kontrak',
              is_active: true
            });
          }
        });

        if (errors.length > 0) {
          showToast(`Ada ${errors.length} baris error. Cek preview.`, 'warning');
        }

        setCsvData(validData);
        setImportResult(null);
      },
      error: (error) => {
        showToast('Gagal membaca CSV: ' + error.message, 'error');
      }
    });
  };

  // --- 4. PROSES IMPORT KE DATABASE ---
  const handleProcessImport = async () => {
    if (csvData.length === 0) return;
    if (!confirm(`Import ${csvData.length} data karyawan ke database? Pastikan format sudah benar.`)) return;

    setLoading(true);
    let successCount = 0;
    let failedCount = 0;
    const failedDetails = [];

    // Looping insert (Catatan: Untuk skala >100, sebaiknya pakai Supabase Edge Function)
    for (const row of csvData) {
      // Cek apakah NIP sudah ada
      const { data: existing } = await supabase.from('users').select('id').eq('nip', row.nip).maybeSingle();
      
      if (existing) {
        failedCount++;
        failedDetails.push(`NIP ${row.nip} (${row.nama}) sudah terdaftar.`);
        continue;
      }

      const { error } = await supabase.from('users').insert({
        nip: row.nip,
        nama: row.nama,
        jabatan: row.jabatan || null,
        bagian: row.bagian || null,
        status_kepegawaian: row.status_kepegawaian,
        tanggal_masuk: row.tanggal_masuk || null,
        no_hp: row.no_hp || null,
        email: row.email || null,
        role: row.role,
        is_active: true
      });

      if (error) {
        failedCount++;
        failedDetails.push(`NIP ${row.nip}: ${error.message}`);
      } else {
        successCount++;
      }
    }

    setLoading(false);
    setImportResult({ success: successCount, failed: failedCount, details: failedDetails });
    setCsvData([]); // Reset preview
    showToast(`Import selesai. Sukses: ${successCount}, Gagal: ${failedCount}`, successCount > 0 ? 'success' : 'error');
  };

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f4f7fb', fontFamily: 'Inter, sans-serif', maxWidth: '480px', margin: '0 auto', paddingBottom: '24px' }}>
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #0f2b5b 0%, #1e4a9e 100%)', padding: '24px 20px', color: 'white', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/admin/karyawan')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', fontSize: '16px' }}>←</button>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Import / Export</h1>
          <p style={{ fontSize: '12px', opacity: 0.8, margin: '2px 0 0 0' }}>Manajemen data massal</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        
        {/* PANEL EXPORT & TEMPLATE */}
        <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b', marginBottom: '14px' }}>⬇️ Export & Template</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button onClick={handleDownloadTemplate} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px dashed #94a3b8', background: '#f8fafc', color: '#475569', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between' }}>
              <span>📄 Download Template CSV</span>
              <span>⬇️</span>
            </button>
            
            <button onClick={handleExportData} disabled={loading} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: '#10b981', color: 'white', fontWeight: 'bold', fontSize: '12px', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'space-between' }}>
              <span>Data Karyawan Saat Ini (CSV)</span>
              <span>⬇️</span>
            </button>
          </div>
        </div>

        {/* PANEL IMPORT */}
        <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '800', color: '#1e293b', marginBottom: '14px' }}>⬆️ Import Data Baru</h3>
          
          <div style={{ border: '2px dashed #cbd5e1', padding: '20px', borderRadius: '12px', textAlign: 'center', backgroundColor: '#f8fafc', marginBottom: '16px' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>📁</div>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>Pilih file CSV yang sudah diisi sesuai template.</p>
            <input type="file" accept=".csv" onChange={handleFileUpload} style={{ fontSize: '12px', width: '100%' }} />
          </div>

          {/* HASIL VALIDASI & PREVIEW */}
          {csvData.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b' }}>Preview Data ({csvData.length} baris)</span>
                <button onClick={() => setCsvData([])} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '11px', cursor: 'pointer' }}>Batal</button>
              </div>
              <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead style={{ background: '#f8fafc', position: 'sticky', top: 0 }}>
                    <tr>
                      <th style={{ padding: '8px' }}>NIP</th>
                      <th style={{ padding: '8px' }}>Nama</th>
                      <th style={{ padding: '8px' }}>Jabatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {csvData.map((row, i) => (
                      <tr key={i} style={{ borderTop: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '8px', color: '#475569' }}>{row.nip}</td>
                        <td style={{ padding: '8px', fontWeight: '600', color: '#1e293b' }}>{row.nama}</td>
                        <td style={{ padding: '8px', color: '#475569' }}>{row.jabatan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button onClick={handleProcessImport} disabled={loading} style={{ width: '100%', padding: '14px', marginTop: '12px', borderRadius: '8px', border: 'none', background: '#2563eb', color: 'white', fontWeight: 'bold', fontSize: '13px', cursor: loading ? 'not-allowed' : 'pointer' }}>
                {loading ? 'Memproses...' : `Mulai Import ${csvData.length} Data`}
              </button>
            </div>
          )}

          {/* HASIL IMPORT */}
          {importResult && (
            <div style={{ background: importResult.failed > 0 ? '#fef2f2' : '#ecfdf5', padding: '16px', borderRadius: '10px', border: `1px solid ${importResult.failed > 0 ? '#fecaca' : '#a7f3d0'}` }}>
              <h4 style={{ fontSize: '13px', fontWeight: '800', margin: '0 0 8px 0', color: importResult.failed > 0 ? '#991b1b' : '#065f46' }}>Hasil Import</h4>
              <p style={{ fontSize: '12px', margin: 0, color: importResult.failed > 0 ? '#991b1b' : '#065f46' }}>
                ✅ Berhasil: {importResult.success} <br/>
                ❌ Gagal: {importResult.failed}
              </p>
              {importResult.failed > 0 && (
                <ul style={{ fontSize: '10px', color: '#991b1b', paddingLeft: '16px', marginTop: '8px', maxHeight: '100px', overflowY: 'auto' }}>
                  {importResult.details.map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}