import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import ProductTable from '../components/ProductTable';
import STRTable from '../components/STRTable';

const GRAD   = 'linear-gradient(135deg, #9B27AF 0%, #E91E8C 100%)';
const PURPLE = '#9B27AF';

export default function Dashboard({ account, user, onBack, onLogout }) {
  const [data,       setData]       = useState(null);
  const [tab,        setTab]        = useState('product');
  const [asinFilter, setAsinFilter] = useState('All ASINs');
  const [dateLabel,  setDateLabel]  = useState('');
  const [uploading,  setUploading]  = useState(false);
  const [uploadMsg,  setUploadMsg]  = useState('');
  const fileRef = useRef();

  useEffect(() => { fetchData(); }, [account.id]);

  const fetchData = async () => {
    try {
      const r = await api.get(`/api/accounts/${account.id}`);
      setData(r.data);
    } catch {}
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!dateLabel.trim()) {
      setUploadMsg('⚠️ Please enter a date label first!');
      return;
    }
    setUploading(true); setUploadMsg('');
    const form = new FormData();
    form.append('file', file);
    form.append('date_label', dateLabel.trim());
    try {
      await api.post(`/api/accounts/${account.id}/upload`, form,
        { headers: { 'Content-Type': 'multipart/form-data' } });
      setUploadMsg('✅ Week uploaded successfully!');
      setDateLabel('');
      fetchData();
    } catch (err) {
      setUploadMsg('❌ ' + (err.response?.data?.detail || 'Upload failed'));
    } finally {
      setUploading(false);
      fileRef.current.value = '';
    }
  };

  const handleExport = () => {
    const token = localStorage.getItem('token');
    const base  = process.env.REACT_APP_API_URL || '';
    window.open(`${base}/api/accounts/${account.id}/export?token=${token}`, '_blank');
  };

  const allAsins = data
    ? [...new Set(data.weeks.flatMap(w =>
        w.product_records.map(r => r.child_asin)))]
    : [];

  return (
    <div style={{ minHeight:'100vh', background:'#F4F5F7', display:'flex', flexDirection:'column' }}>

      {/* Header */}
      <div style={{ background:GRAD, padding:'0 24px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:16, padding:'16px 0' }}>
          <button onClick={onBack}
            style={{ background:'rgba(255,255,255,0.2)', border:'none', color:'white',
                     borderRadius:8, padding:'8px 14px', cursor:'pointer',
                     fontSize:18, fontWeight:700 }}>
            ←
          </button>
          <h1 style={{ color:'white', fontSize:22, fontWeight:800, flex:1 }}>
            {account.name}
          </h1>
          <button onClick={onLogout}
            style={{ background:'none', border:'none', color:'rgba(255,255,255,0.8)',
                     fontSize:13, cursor:'pointer' }}>
            Sign out
          </button>
        </div>
      </div>

      {/* Controls bar */}
      <div style={{ background:'white', borderBottom:'1px solid #E0E0EA',
                    padding:'12px 24px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>

          {/* Upload button */}
          <button onClick={() => fileRef.current.click()} disabled={uploading}
            style={{ background:PURPLE, color:'white', border:'none',
                     borderRadius:10, padding:'10px 20px', fontWeight:700,
                     cursor:'pointer', fontSize:14, whiteSpace:'nowrap' }}>
            {uploading ? 'Uploading...' : '⬆ Upload New Week'}
          </button>
          <input ref={fileRef} type="file" accept=".xlsx,.xls"
                 onChange={handleUpload} style={{ display:'none' }} />

          {/* ASIN filter */}
          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
            <label style={{ fontSize:13, color:'#555577', fontWeight:600 }}>ASIN</label>
            <select value={asinFilter} onChange={e => setAsinFilter(e.target.value)}
              style={{ padding:'8px 12px', border:'1.5px solid #E0E0EA',
                       borderRadius:8, fontSize:13, outline:'none',
                       background:'white', cursor:'pointer' }}>
              <option>All ASINs</option>
              {allAsins.map(a => <option key={a}>{a}</option>)}
            </select>
          </div>

          {/* Date entry */}
          <div style={{ display:'flex', alignItems:'center', gap:6 }}>
            <label style={{ fontSize:13, color:'#555577', fontWeight:600 }}>
              Enter Date:
            </label>
            <input value={dateLabel} onChange={e => setDateLabel(e.target.value)}
                   placeholder="e.g. 11 Jan – 17 Jan"
                   style={{ padding:'8px 12px', border:'1.5px solid #E0E0EA',
                            borderRadius:8, fontSize:13, outline:'none', width:180 }} />
          </div>

          {/* Search Terms */}
          <button onClick={() => setTab('str')}
            style={{ background: tab==='str' ? PURPLE : '#6A6A8A',
                     color:'white', border:'none', borderRadius:10,
                     padding:'10px 18px', fontWeight:600, cursor:'pointer', fontSize:13 }}>
            Search Terms
          </button>

          {/* Export */}
          <button onClick={handleExport}
            style={{ background:'#3A3A5C', color:'white', border:'none',
                     borderRadius:10, padding:'10px 18px', fontWeight:600,
                     cursor:'pointer', fontSize:13 }}>
            Export ↓
          </button>

          {/* Upload message */}
          {uploadMsg && (
            <span style={{ fontSize:13,
                           color: uploadMsg.startsWith('✅') ? '#2E7D32' : '#C62828' }}>
              {uploadMsg}
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background:'#F4F5F7', padding:'12px 24px 0', display:'flex', gap:4 }}>
        {[['product','Product View'],['str','Search Terms']].map(([key,label]) => (
          <button key={key} onClick={() => setTab(key)}
            style={{ padding:'10px 22px', border:'none', borderRadius:'8px 8px 0 0',
                     background: tab===key ? PURPLE : 'white',
                     color: tab===key ? 'white' : '#555577',
                     fontWeight:700, fontSize:14, cursor:'pointer',
                     borderBottom: tab===key ? 'none' : '1px solid #E0E0EA' }}>
            {label}
          </button>
        ))}
      </div>

      {/* Table area */}
      <div style={{ flex:1, overflow:'hidden', background:'white',
                    margin:'0 0 0 0', borderTop:'3px solid '+PURPLE }}>
        {!data ? (
          <div style={{ padding:40, color:'#888899', textAlign:'center' }}>
            Loading data...
          </div>
        ) : tab === 'product' ? (
          <ProductTable weeks={data.weeks} naming={data.naming} asinFilter={asinFilter} />
        ) : (
          <STRTable weeks={data.weeks} />
        )}
      </div>
    </div>
  );
}
