import React, { useState, useEffect } from 'react';
import Login from './pages/Login';
import Accounts from './pages/Accounts';
import Dashboard from './pages/Dashboard';
import api from './api';

export default function App() {
  const [user,    setUser]    = useState(null);
  const [page,    setPage]    = useState('accounts'); // accounts | dashboard
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/api/me')
        .then(r => setUser(r.data))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    setPage('accounts');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setPage('accounts');
    setAccount(null);
  };

  const openAccount = (acc) => {
    setAccount(acc);
    setPage('dashboard');
  };

  const goHome = () => {
    setPage('accounts');
    setAccount(null);
  };

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
                  height:'100vh', background:'#F4F5F7' }}>
      <div style={{ color:'#9B27AF', fontSize:18 }}>Loading...</div>
    </div>
  );

  if (!user) return <Login onLogin={handleLogin} />;

  if (page === 'dashboard' && account)
    return <Dashboard account={account} user={user} onBack={goHome} onLogout={handleLogout} />;

  return <Accounts user={user} onLogout={handleLogout} onOpenAccount={openAccount} />;
}
