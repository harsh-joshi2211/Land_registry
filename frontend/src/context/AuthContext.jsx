import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data; // may have { requireOtp, tempToken } or { token, user }
  };

  const verifyOtp = async (tempToken, otp) => {
    const res = await api.post('/auth/verify-otp', { tempToken, otp });
    const { token, user: userData } = res.data;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const loginDirect = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const register = async (email, password, name) => {
    const res = await api.post('/auth/register', { email, password, name });
    const { token, user: userData } = res.data;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  /** Demo helper: switch role by logging in as a different demo user */
  const switchRole = async (role) => {
    const creds = {
      superadmin: { email: 'superadmin@gov.in', password: 'SuperAdmin@123' },
      registrar: { email: 'registrar@gov.in', password: 'Registrar@123' },
      citizen: { email: 'citizen@example.com', password: 'Citizen@123' },
    };
    const c = creds[role];
    if (!c) return;
    const data = await login(c.email, c.password);
    if (data.requireOtp) {
      // Auto-bypass OTP for demo switch: use "000000" — won't work unless
      // the user reads the console. Return the tempToken for UI to handle.
      return { requireOtp: true, tempToken: data.tempToken, role };
    }
    loginDirect(data.token, data.user);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, verifyOtp, loginDirect, register, logout, switchRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
