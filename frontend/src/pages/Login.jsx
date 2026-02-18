import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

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
    <main className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-md w-full">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-navy rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-white text-2xl font-bold">NLR</span>
          </div>
          <h1 className="text-2xl font-bold text-navy">{t('appName')}</h1>
          <p className="text-gov-muted text-sm mt-1">{t('tagline')}</p>
        </div>

        {/* OTP Modal */}
        {otpMode ? (
          <form onSubmit={handleOtp} className="space-y-4">
            <h2 className="text-lg font-semibold text-center">{t('otpTitle')}</h2>
            <p className="text-sm text-gov-muted text-center">{t('otpMessage')}</p>
            <div>
              <label htmlFor="otp" className="label">{t('otpPlaceholder')}</label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="input text-center text-2xl tracking-widest"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                autoFocus
                required
                aria-label="One-time password"
              />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? t('loading') : t('verify')}
            </button>
          </form>
        ) : isRegister ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <h2 className="text-lg font-semibold">{t('register')}</h2>
            <div>
              <label htmlFor="reg-name" className="label">{t('name')}</label>
              <input id="reg-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="reg-email" className="label">{t('email')}</label>
              <input id="reg-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="reg-pass" className="label">{t('password')}</label>
              <input id="reg-pass" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? t('loading') : t('register')}
            </button>
            <p className="text-sm text-center text-gov-muted">
              Already have an account?{' '}
              <button type="button" onClick={() => setIsRegister(false)} className="text-navy underline">
                {t('login')}
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <h2 className="text-lg font-semibold">{t('login')}</h2>
            <div>
              <label htmlFor="login-email" className="label">{t('email')}</label>
              <input id="login-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="login-pass" className="label">{t('password')}</label>
              <input id="login-pass" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? t('loading') : t('login')}
            </button>
            <p className="text-sm text-center text-gov-muted">
              New citizen?{' '}
              <button type="button" onClick={() => setIsRegister(true)} className="text-navy underline">
                {t('register')}
              </button>
            </p>

            {/* Demo credentials */}
            <div className="mt-4 p-3 bg-navy-50 rounded text-xs">
              <p className="font-semibold mb-1">Demo Credentials:</p>
              <p>Super Admin: superadmin@gov.in / SuperAdmin@123</p>
              <p>Registrar: registrar@gov.in / Registrar@123</p>
              <p>Citizen: citizen@example.com / Citizen@123</p>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
