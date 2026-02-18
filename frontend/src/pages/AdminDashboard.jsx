import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [tab, setTab] = useState('registrars');
  const [registrars, setRegistrars] = useState([]);
  const [logs, setLogs] = useState([]);
  const [logPage, setLogPage] = useState(1);
  const [logPages, setLogPages] = useState(1);
  const [form, setForm] = useState({ email: '', name: '', password: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tab === 'registrars') fetchRegistrars();
    if (tab === 'logs') fetchLogs();
  }, [tab, logPage]);

  const fetchRegistrars = async () => {
    try {
      const { data } = await api.get('/admin/registrars');
      setRegistrars(data.registrars);
    } catch (err) {
      toast.error('Failed to load registrars');
    }
  };

  const fetchLogs = async () => {
    try {
      const { data } = await api.get(`/admin/audit-logs?page=${logPage}&limit=20`);
      setLogs(data.logs);
      setLogPages(data.pages);
    } catch (err) {
      toast.error('Failed to load logs');
    }
  };

  const createRegistrar = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/admin/create-registrar', form);
      toast.success(`Registrar created! Wallet: ${data.walletAddress}`);
      setForm({ email: '', name: '', password: '' });
      fetchRegistrars();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create registrar');
    } finally {
      setLoading(false);
    }
  };

  const revokeRegistrar = async (id) => {
    if (!confirm('Revoke this registrar?')) return;
    try {
      await api.post(`/admin/revoke-registrar/${id}`);
      toast.success('Registrar revoked');
      fetchRegistrars();
    } catch (err) {
      toast.error('Failed to revoke');
    }
  };

  return (
    <main className="max-w-7xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-navy mb-6">{t('adminDashboard')}</h1>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gov-border" role="tablist">
        {['registrars', 'create', 'logs'].map((key) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              tab === key ? 'border-navy text-navy' : 'border-transparent text-gov-muted hover:text-gov-text'
            }`}
          >
            {key === 'create' ? t('createRegistrar') : key === 'logs' ? t('auditLogs') : t('registrars')}
          </button>
        ))}
      </div>

      {/* Registrars List */}
      {tab === 'registrars' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="table">
            <thead>
              <tr className="bg-navy-50">
                <th className="text-left p-3 font-semibold">{t('name')}</th>
                <th className="text-left p-3 font-semibold">{t('email')}</th>
                <th className="text-left p-3 font-semibold">{t('walletAddress')}</th>
                <th className="text-left p-3 font-semibold">{t('status')}</th>
                <th className="text-left p-3 font-semibold">{t('action')}</th>
              </tr>
            </thead>
            <tbody>
              {registrars.map((r) => (
                <tr key={r._id} className="border-b border-gov-border hover:bg-gray-50">
                  <td className="p-3">{r.name}</td>
                  <td className="p-3">{r.email}</td>
                  <td className="p-3 font-mono text-xs truncate max-w-[200px]">{r.walletAddress}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${r.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {r.isActive ? t('active') : t('inactive')}
                    </span>
                  </td>
                  <td className="p-3">
                    {r.isActive && (
                      <button onClick={() => revokeRegistrar(r._id)} className="text-red-600 hover:underline text-sm">
                        {t('revokeAccess')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!registrars.length && (
                <tr><td colSpan={5} className="p-6 text-center text-gov-muted">{t('noResults')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Registrar */}
      {tab === 'create' && (
        <form onSubmit={createRegistrar} className="card max-w-md space-y-4">
          <h2 className="text-lg font-semibold text-navy">{t('createRegistrar')}</h2>
          <div>
            <label htmlFor="reg-name" className="label">{t('registrarName')}</label>
            <input id="reg-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="reg-email" className="label">{t('registrarEmail')}</label>
            <input id="reg-email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="reg-pass" className="label">{t('password')}</label>
            <input id="reg-pass" type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 8 characters" minLength={8} />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? t('loading') : t('createRegistrar')}
          </button>
        </form>
      )}

      {/* Audit Logs */}
      {tab === 'logs' && (
        <div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy-50">
                  <th className="text-left p-3">{t('timestamp')}</th>
                  <th className="text-left p-3">{t('user')}</th>
                  <th className="text-left p-3">{t('role')}</th>
                  <th className="text-left p-3">{t('action')}</th>
                  <th className="text-left p-3">{t('details')}</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id} className="border-b border-gov-border hover:bg-gray-50">
                    <td className="p-3 whitespace-nowrap text-xs">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="p-3">{log.user}</td>
                    <td className="p-3 capitalize">{log.role}</td>
                    <td className="p-3 font-mono text-xs">{log.action}</td>
                    <td className="p-3 text-xs max-w-[300px] truncate">{JSON.stringify(log.details)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-center gap-2 mt-4">
            <button onClick={() => setLogPage((p) => Math.max(1, p - 1))} disabled={logPage <= 1} className="btn-secondary text-sm">
              Prev
            </button>
            <span className="px-3 py-2 text-sm">{logPage} / {logPages}</span>
            <button onClick={() => setLogPage((p) => Math.min(logPages, p + 1))} disabled={logPage >= logPages} className="btn-secondary text-sm">
              Next
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
