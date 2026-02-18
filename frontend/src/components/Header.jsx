import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import logo from '../assets/national-emblem.svg';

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
    <header className="bg-white text-navy-900 shadow-soft sticky top-0 z-50 border-t-4 border-gold" role="banner">
      {/* Top bar */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-4 hover:opacity-90 group" aria-label={t('appName')}>
          <div className="h-12 w-auto flex items-center justify-center">
            <img src={logo} alt="National Emblem" className="h-full w-auto object-contain drop-shadow-sm" />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold leading-tight text-navy-900 group-hover:text-navy-700 transition-colors">{t('appName')}</h1>
            <p className="text-xs text-gold-600 font-medium tracking-wide uppercase">{t('tagline')}</p>
          </div>
        </Link>

        <div className="flex items-center gap-4">
          {/* Language toggle */}
          <button
            onClick={toggleLang}
            className="text-sm px-3 py-1 border border-navy-100 rounded text-navy-700 hover:bg-navy-50 transition-colors font-medium"
            aria-label={`${t('language')}: ${i18n.language === 'en' ? t('hindi') : t('english')}`}
          >
            {i18n.language === 'en' ? 'हिन्दी' : 'English'}
          </button>

          {user && (
            <>
              <span className="text-sm hidden sm:inline text-navy-700 font-medium">
                {user.name} ({user.role})
              </span>
              <button onClick={logout} className="text-sm px-4 py-1.5 bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors">
                {t('logout')}
              </button>
            </>
          )}

          {!user && (
            <Link to="/login" className="text-sm px-4 py-1.5 bg-navy-900 text-white rounded hover:bg-navy-800 transition-colors">
              {t('login')}
            </Link>
          )}
        </div>
      </div>

      {/* Navigation bar */}
      {user && (
        <nav className="bg-navy-900 text-white shadow-inner" aria-label="Main navigation">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            <Link
              to="/search"
              className="px-4 py-2 text-sm font-medium hover:bg-navy-800 hover:text-gold-100 transition-colors whitespace-nowrap border-b-2 border-transparent hover:border-gold-500"
            >
              {t('publicSearch')}
            </Link>
            {(roleNav[user.role] || []).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-4 py-2 text-sm font-medium hover:bg-navy-800 hover:text-gold-100 transition-colors whitespace-nowrap border-b-2 border-transparent hover:border-gold-500"
              >
                {item.label}
              </Link>
            ))}

            {/* Dev-only role switch */}
            {isDev && (
              <div className="relative ml-auto my-1">
                <button
                  onClick={() => setShowSwitch(!showSwitch)}
                  className="px-3 py-1 text-xs bg-gold-600 text-white rounded hover:bg-gold-700 transition-colors font-bold uppercase tracking-wider"
                  aria-expanded={showSwitch}
                  aria-haspopup="true"
                >
                  {t('switchRole')}
                </button>
                {showSwitch && (
                  <div className="absolute right-0 mt-2 bg-white text-navy-900 rounded shadow-lg z-50 min-w-[160px] border border-gray-100 py-1" role="menu">
                    {['superadmin', 'registrar', 'citizen'].map((r) => (
                      <button
                        key={r}
                        onClick={() => handleSwitch(r)}
                        className="block w-full text-left px-4 py-2 hover:bg-gov-bg text-sm capitalize font-medium"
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
