import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';

/**
 * Header component — government-style top bar with nav, language toggle, role switch (dev).
 * Accessibility: semantic nav, aria-labels, keyboard navigable.
 */
export default function Header() {
  const { t, i18n } = useTranslation();
  const { user, logout, switchRole, verifyOtp } = useAuth();
  const navigate = useNavigate();
  const [showSwitch, setShowSwitch] = useState(false);
  const isDev = import.meta.env.DEV;

  const toggleLang = () => {
    const next = i18n.language === 'en' ? 'hi' : 'en';
    i18n.changeLanguage(next);
    localStorage.setItem('lang', next);
  };

  const handleSwitch = async (role) => {
    setShowSwitch(false);
    const result = await switchRole(role);
    if (result?.requireOtp) {
      // For demo, prompt user to check console
      const otp = prompt('Enter OTP from server console:');
      if (otp) {
        await verifyOtp(result.tempToken, otp);
      }
    }
    navigate('/');
    window.location.reload();
  };

  const roleNav = {
    superadmin: [
      { to: '/admin', label: t('adminDashboard') },
    ],
    registrar: [
      { to: '/registrar', label: t('registrarDashboard') },
      { to: '/registrar/create-property', label: t('createProperty') },
    ],
    citizen: [
      { to: '/citizen', label: t('citizenDashboard') },
      { to: '/citizen/transfer', label: t('requestTransfer') },
    ],
  };

  return (
    <header className="bg-navy text-white shadow-lg" role="banner">
      {/* Top bar */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 hover:opacity-90" aria-label={t('appName')}>
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
            <span className="text-navy font-bold text-lg">NLR</span>
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">{t('appName')}</h1>
            <p className="text-xs text-navy-100 opacity-80">{t('tagline')}</p>
          </div>
        </Link>

        <div className="flex items-center gap-4">
          {/* Language toggle */}
          <button
            onClick={toggleLang}
            className="text-sm px-3 py-1 border border-white/30 rounded hover:bg-white/10 transition-colors"
            aria-label={`${t('language')}: ${i18n.language === 'en' ? t('hindi') : t('english')}`}
          >
            {i18n.language === 'en' ? 'हिन्दी' : 'English'}
          </button>

          {user && (
            <>
              <span className="text-sm hidden sm:inline">
                {user.name} ({user.role})
              </span>
              <button onClick={logout} className="btn-secondary text-sm !py-1 !px-3 !text-white !border-white/30">
                {t('logout')}
              </button>
            </>
          )}

          {!user && (
            <Link to="/login" className="btn-secondary text-sm !py-1 !px-3 !text-white !border-white/30">
              {t('login')}
            </Link>
          )}
        </div>
      </div>

      {/* Navigation bar */}
      {user && (
        <nav className="bg-navy-700" aria-label="Main navigation">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            <Link
              to="/search"
              className="px-4 py-2 text-sm hover:bg-white/10 rounded-t transition-colors whitespace-nowrap"
            >
              {t('publicSearch')}
            </Link>
            {(roleNav[user.role] || []).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-4 py-2 text-sm hover:bg-white/10 rounded-t transition-colors whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}

            {/* Dev-only role switch */}
            {isDev && (
              <div className="relative ml-auto">
                <button
                  onClick={() => setShowSwitch(!showSwitch)}
                  className="px-3 py-2 text-xs bg-yellow-600 rounded hover:bg-yellow-700 transition-colors"
                  aria-expanded={showSwitch}
                  aria-haspopup="true"
                >
                  {t('switchRole')}
                </button>
                {showSwitch && (
                  <div className="absolute right-0 mt-1 bg-white text-gray-800 rounded shadow-lg z-50 min-w-[160px]" role="menu">
                    {['superadmin', 'registrar', 'citizen'].map((r) => (
                      <button
                        key={r}
                        onClick={() => handleSwitch(r)}
                        className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm capitalize"
                        role="menuitem"
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
