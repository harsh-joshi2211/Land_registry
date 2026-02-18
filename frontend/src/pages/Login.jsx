import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import Hyperspeed from '../components/Hyperspeed';
import { hyperspeedPresets } from '../components/Hyperspeed';

const HYPERSPEED_OPTIONS = {
  ...hyperspeedPresets.one,
  colors: {
    roadColor: 0x080808,
    islandColor: 0x0a0a0a,
    background: 0x000000,
    shoulderLines: 0x131318,
    brokenLines: 0x131318,
    leftCars: [0xd856bf, 0x6750a2, 0xc247ac],
    rightCars: [0x03b3c3, 0x0e5ea5, 0x324555],
    sticks: 0x03b3c3
  }
};

export default function Login() {
  const { t } = useTranslation();
  const { login, verifyOtp, loginDirect, register } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpMode, setOtpMode] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [otp, setOtp] = useState('');

  const effectOptions = useMemo(() => HYPERSPEED_OPTIONS, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login(email, password);
      if (data.requireOtp) {
        setTempToken(data.tempToken);
        setOtpMode(true);
        toast.success('OTP sent — check server console');
      } else {
        loginDirect(data.token, data.user);
        toast.success('Logged in');
        navigate(data.user.role === 'superadmin' ? '/admin' : data.user.role === 'registrar' ? '/registrar' : '/citizen');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await verifyOtp(tempToken, otp);
      toast.success('Verified');
      navigate(user.role === 'superadmin' ? '/admin' : '/registrar');
    } catch (err) {
      toast.error(err.response?.data?.error || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(email, password, name);
      toast.success('Registered!');
      navigate('/citizen');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      minHeight: '100vh',
      overflow: 'hidden',
      background: '#000'
    }}>
      {/* Hyperspeed animated background */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 0
      }}>
        <Hyperspeed effectOptions={effectOptions} />
      </div>

      {/* Login card overlay */}
      <main style={{
        position: 'relative',
        zIndex: 10,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '1rem'
      }}>
        <div style={{
          maxWidth: '28rem',
          width: '100%',
          background: 'rgba(10, 12, 20, 0.75)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '1rem',
          padding: '2rem',
          boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5), 0 0 80px rgba(3, 179, 195, 0.08), 0 0 40px rgba(216, 86, 191, 0.06)',
          color: '#e0e0e0'
        }}>
          {/* Logo / Brand */}
          <div className="text-center mb-6">
            <div style={{
              width: '4rem',
              height: '4rem',
              background: 'linear-gradient(135deg, #03b3c3, #6750a2)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 0.75rem'
            }}>
              <span style={{ color: '#fff', fontSize: '1.5rem', fontWeight: 'bold' }}>NLR</span>
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#fff' }}>{t('appName')}</h1>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.875rem', marginTop: '0.25rem' }}>{t('tagline')}</p>
          </div>

          {/* OTP Modal */}
          {otpMode ? (
            <form onSubmit={handleOtp} className="space-y-4">
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600, textAlign: 'center', color: '#fff' }}>{t('otpTitle')}</h2>
              <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.5)', textAlign: 'center' }}>{t('otpMessage')}</p>
              <div>
                <label htmlFor="otp" style={labelStyle}>{t('otpPlaceholder')}</label>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  style={{ ...inputStyle, textAlign: 'center', fontSize: '1.75rem', letterSpacing: '0.3em' }}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  autoFocus
                  required
                  aria-label="One-time password"
                />
              </div>
              <button type="submit" style={btnStyle} disabled={loading}>
                {loading ? t('loading') : t('verify')}
              </button>
            </form>
          ) : isRegister ? (
            <form onSubmit={handleRegister} className="space-y-4">
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#fff' }}>{t('register')}</h2>
              <div>
                <label htmlFor="reg-name" style={labelStyle}>{t('name')}</label>
                <input id="reg-name" style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label htmlFor="reg-email" style={labelStyle}>{t('email')}</label>
                <input id="reg-email" type="email" style={inputStyle} value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label htmlFor="reg-pass" style={labelStyle}>{t('password')}</label>
                <input id="reg-pass" type="password" style={inputStyle} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
              </div>
              <button type="submit" style={btnStyle} disabled={loading}>
                {loading ? t('loading') : t('register')}
              </button>
              <p style={{ fontSize: '0.875rem', textAlign: 'center', color: 'rgba(255,255,255,0.5)' }}>
                Already have an account?{' '}
                <button type="button" onClick={() => setIsRegister(false)} style={linkBtnStyle}>
                  {t('login')}
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#fff' }}>{t('login')}</h2>
              <div>
                <label htmlFor="login-email" style={labelStyle}>{t('email')}</label>
                <input id="login-email" type="email" style={inputStyle} value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label htmlFor="login-pass" style={labelStyle}>{t('password')}</label>
                <input id="login-pass" type="password" style={inputStyle} value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <button type="submit" style={btnStyle} disabled={loading}>
                {loading ? t('loading') : t('login')}
              </button>
              <p style={{ fontSize: '0.875rem', textAlign: 'center', color: 'rgba(255,255,255,0.5)' }}>
                New citizen?{' '}
                <button type="button" onClick={() => setIsRegister(true)} style={linkBtnStyle}>
                  {t('register')}
                </button>
              </p>

              {/* Demo credentials */}
              <div style={{
                marginTop: '1rem',
                padding: '0.75rem',
                background: 'rgba(3, 179, 195, 0.08)',
                border: '1px solid rgba(3, 179, 195, 0.15)',
                borderRadius: '0.5rem',
                fontSize: '0.75rem',
                color: 'rgba(255,255,255,0.6)'
              }}>
                <p style={{ fontWeight: 600, marginBottom: '0.25rem', color: 'rgba(255,255,255,0.8)' }}>Demo Credentials:</p>
                <p>Super Admin: superadmin@gov.in / SuperAdmin@123</p>
                <p>Registrar: registrar@gov.in / Registrar@123</p>
                <p>Citizen: citizen@example.com / Citizen@123</p>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

// Inline styles for dark glassmorphism theme
const labelStyle = {
  display: 'block',
  fontSize: '0.875rem',
  fontWeight: 600,
  color: 'rgba(255,255,255,0.7)',
  marginBottom: '0.25rem'
};

const inputStyle = {
  width: '100%',
  padding: '0.625rem 1rem',
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '0.5rem',
  color: '#fff',
  fontSize: '1rem',
  outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
  boxSizing: 'border-box'
};

const btnStyle = {
  width: '100%',
  padding: '0.75rem',
  background: 'linear-gradient(135deg, #03b3c3, #6750a2)',
  border: 'none',
  borderRadius: '0.5rem',
  color: '#fff',
  fontSize: '1rem',
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'opacity 0.2s, transform 0.1s',
  opacity: 1
};

const linkBtnStyle = {
  background: 'none',
  border: 'none',
  color: '#03b3c3',
  textDecoration: 'underline',
  cursor: 'pointer',
  fontSize: '0.875rem'
};
