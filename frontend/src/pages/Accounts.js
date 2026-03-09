import React, { useState, useEffect } from 'react';
import api from '../api';

const GRAD   = 'linear-gradient(135deg, #9B27AF 0%, #E91E8C 100%)';
const PURPLE = '#9B27AF';

export default function Accounts({ user, onLogout, onOpenAccount }) {
  const [accounts, setAccounts] = useState([]);
  const [showNew,  setShowNew]  = useState(false);
  const [newName,  setNewName]  = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  useEffect(() => { fetchAccounts(); }, []);

  const fetchAccounts = async () => {
    try {
      const r = await api.get('/api/accounts');
      setAccounts(r.data);
    } catch {}
  };

  const createAccount = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setLoading(true); setError('');
    try {
      await api.post('/api/accounts', { name: newName.trim() });
      setNewName(''); setShowNew(false);
      fetchAccounts();
    } catch (err) {
      setError(err.response?.data?.detail || 'Error creating account');
    } finally { setLoading(false); }
  };

  const deleteAccount = async (id, name) => {
    if (!window.confirm(`Delete account "${name}"?`)) return;
    try {
      await api.delete(`/api/accounts/${id}`);
      fetchAccounts();
    } catch {}
  };

  return (
    <div style={{ minHeight:'100vh', background:'#F4F5F7' }}>
      {/* Header */}
      <div style={{ background:GRAD, padding:'0 40px', position:'relative' }}>
        <div style={{ paddingTop:36, paddingBottom:28 }}>
          <h1 style={{ color:'white', fontSize:32, fontWeight:800 }}>Accounts</h1>
          <div style={{ width:180, height:5, background:'#FF00CC',
                        borderRadius:3, marginTop:8, marginBottom:12 }} />
          <button onClick={onLogout}
            style={{ background:'none', border:'none', color:'rgba(255,255,255,0.85)',
                     fontSize:14, cursor:'pointer', display:'flex',
                     alignItems:'center', gap:6 }}>
            ⇒ Sign out ({user.name})
          </button>
        </div>
      </div>

      {/* Body */}
      <div style={{ maxWidth:800, margin:'0 auto', padding:'36px 24px' }}>
        {/* Create button */}
        <button onClick={() => setShowNew(true)}
          style={{ background:PURPLE, color:'white', border:'none',
                   borderRadius:12, padding:'13px 28px', fontSize:15,
                   fontWeight:700, cursor:'pointer', marginBottom:28,
                   boxShadow:'0 4px 15px rgba(155,39,175,0.3)' }}>
          + Create New Account
        </button>

        {/* New account form */}
        {showNew && (
          <div style={{ background:'white', borderRadius:12, padding:24,
                        marginBottom:20, boxShadow:'0 2px 16px rgba(0,0,0,0.08)',
                        border:'1.5px solid #E0E0EA' }}>
            <h3 style={{ color:'#1A1A2E', marginBottom:16, fontSize:16 }}>
              New Account
            </h3>
            <form onSubmit={createAccount} style={{ display:'flex', gap:12 }}>
              <input value={newName} onChange={e=>setNewName(e.target.value)}
                     placeholder="Account name (e.g. Rushmore Rose)"
                     style={{ flex:1, padding:'10px 14px', border:'1.5px solid #E0E0EA',
                              borderRadius:8, fontSize:14, outline:'none' }} />
              <button type="submit" disabled={loading}
                style={{ background:PURPLE, color:'white', border:'none',
                         borderRadius:8, padding:'10px 22px', fontWeight:600,
                         cursor:'pointer', fontSize:14 }}>
                {loading ? '...' : 'Create'}
              </button>
              <button type="button" onClick={() => setShowNew(false)}
                style={{ background:'#F4F5F7', color:'#555577', border:'none',
                         borderRadius:8, padding:'10px 16px', cursor:'pointer' }}>
                Cancel
              </button>
            </form>
            {error && <p style={{ color:'#C62828', marginTop:10, fontSize:13 }}>{error}</p>}
          </div>
        )}

        {/* Account cards */}
        {accounts.length === 0 ? (
          <div style={{ textAlign:'center', padding:'60px 0', color:'#888899' }}>
            <div style={{ fontSize:48, marginBottom:12 }}>📊</div>
            <p style={{ fontSize:16 }}>No accounts yet. Create your first account!</p>
          </div>
        ) : (
          accounts.map(acc => (
            <div key={acc.id}
              onClick={() => onOpenAccount(acc)}
              style={{ background:'white', borderRadius:12, padding:'20px 24px',
                       marginBottom:12, cursor:'pointer', display:'flex',
                       alignItems:'center', justifyContent:'space-between',
                       boxShadow:'0 2px 8px rgba(0,0,0,0.06)',
                       border:'1.5px solid #E0E0EA',
                       transition:'all 0.2s',
                       ':hover':{ boxShadow:'0 4px 20px rgba(155,39,175,0.15)' } }}>
              <div>
                <h3 style={{ color:'#1A1A2E', fontSize:17, fontWeight:700 }}>
                  {acc.name}
                </h3>
                <p style={{ color:'#888899', fontSize:12, marginTop:3 }}>
                  Created {new Date(acc.created).toLocaleDateString()}
                </p>
              </div>
              <div style={{ display:'flex', gap:12, alignItems:'center' }}>
                <span style={{ color:PURPLE, fontSize:22 }}>›</span>
                <button onClick={e => { e.stopPropagation(); deleteAccount(acc.id, acc.name); }}
                  style={{ background:'none', border:'none', color:'#CC3355',
                           fontSize:18, cursor:'pointer', padding:'4px 8px' }}>
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
