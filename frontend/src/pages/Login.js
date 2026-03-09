import React, { useState } from 'react';
import api from '../api';

const GRAD = 'linear-gradient(135deg, #9B27AF 0%, #E91E8C 100%)';
const PURPLE = '#9B27AF';

export default function Login({ onLogin }) {
  const [mode,  setMode]  = useState('login'); // login | register
  const [email, setEmail] = useState('');
  const [pass,  setPass]  = useState('');
  const [name,  setName]  = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const payload = mode === 'login'
        ? { email, password: pass }
        : { email, password: pass, name };
      const r = await api.post(`/api/${mode}`, payload);
      localStorage.setItem('token', r.data.token);
      onLogin({ name: r.data.name, email: r.data.email });
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight:'100vh', background:'#F4F5F7',
                  display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ width:420, background:'white', borderRadius:16,
                    boxShadow:'0 8px 40px rgba(155,39,175,0.15)', overflow:'hidden' }}>
        {/* Header */}
        <div style={{ background:GRAD, padding:'36px 40px 28px' }}>
          <h1 style={{ color:'white', fontSize:28, fontWeight:800, marginBottom:4 }}>
            Amazon Dashboard
          </h1>
          <p style={{ color:'rgba(255,255,255,0.8)', fontSize:14 }}>
            Weekly ASIN Performance Tracker
          </p>
        </div>

        {/* Form */}
        <div style={{ padding:'32px 40px 36px' }}>
          <div style={{ display:'flex', marginBottom:24, background:'#F4F5F7',
                        borderRadius:8, padding:4 }}>
            {['login','register'].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                style={{ flex:1, padding:'8px 0', border:'none', borderRadius:6,
                         background: mode===m ? PURPLE : 'transparent',
                         color: mode===m ? 'white' : '#555577',
                         fontWeight:600, fontSize:14, cursor:'pointer',
                         transition:'all 0.2s' }}>
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={submit}>
            {mode === 'register' && (
              <div style={{ marginBottom:16 }}>
                <label style={labelStyle}>Full Name</label>
                <input value={name} onChange={e=>setName(e.target.value)}
                       placeholder="John Smith" required style={inputStyle} />
              </div>
            )}
            <div style={{ marginBottom:16 }}>
              <label style={labelStyle}>Email</label>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)}
                     placeholder="you@example.com" required style={inputStyle} />
            </div>
            <div style={{ marginBottom:24 }}>
              <label style={labelStyle}>Password</label>
              <input type="password" value={pass} onChange={e=>setPass(e.target.value)}
                     placeholder="••••••••" required style={inputStyle} />
            </div>

            {error && (
              <div style={{ background:'#FFEBEE', color:'#C62828', padding:'10px 14px',
                            borderRadius:8, marginBottom:16, fontSize:14 }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              style={{ width:'100%', padding:'13px 0', background:GRAD,
                       color:'white', border:'none', borderRadius:10,
                       fontSize:15, fontWeight:700, cursor:'pointer',
                       opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const labelStyle = {
  display:'block', fontSize:13, fontWeight:600,
  color:'#555577', marginBottom:6
};
const inputStyle = {
  width:'100%', padding:'11px 14px', border:'1.5px solid #E0E0EA',
  borderRadius:8, fontSize:14, outline:'none', color:'#1A1A2E',
  transition:'border 0.2s'
};
