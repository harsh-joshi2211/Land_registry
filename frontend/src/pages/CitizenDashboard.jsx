import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import PropertyCard from '../components/PropertyCard';

export default function CitizenDashboard() {
  const { t } = useTranslation();
  const [tab, setTab] = useState('properties');
  const [properties, setProperties] = useState([]);
  const [transfers, setTransfers] = useState([]);

  useEffect(() => {
    if (tab === 'properties') fetchProperties();
    if (tab === 'transfers') fetchTransfers();
  }, [tab]);

  const fetchProperties = async () => {
    try {
      const { data } = await api.get('/citizen/my-properties');
      setProperties(data.properties);
    } catch (err) {
      toast.error('Failed to load properties');
    }
  };

  const fetchTransfers = async () => {
    try {
      const { data } = await api.get('/citizen/my-transfers');
      setTransfers(data.transfers);
    } catch (err) {
      toast.error('Failed to load transfers');
    }
  };

  const statusBadge = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      failed: 'bg-gray-100 text-gray-600',
    };
    return (
      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colors[status] || colors.pending}`}>
        {t(status)}
      </span>
    );
  };

  return (
    <main className="max-w-7xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-navy">{t('citizenDashboard')}</h1>
        <Link to="/citizen/transfer" className="btn-primary">
          {t('requestTransfer')}
        </Link>
      </div>

      <div className="flex gap-1 mb-6 border-b border-gov-border" role="tablist">
        {['properties', 'transfers'].map((key) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              tab === key ? 'border-navy text-navy' : 'border-transparent text-gov-muted'
            }`}
          >
            {key === 'properties' ? t('myProperties') : t('transferRequests')}
          </button>
        ))}
      </div>

      {tab === 'properties' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => (
            <PropertyCard key={p._id} property={p} />
          ))}
          {!properties.length && (
            <p className="text-gov-muted col-span-full text-center py-8">{t('noResults')}</p>
          )}
        </div>
      )}

      {tab === 'transfers' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="table">
            <thead>
              <tr className="bg-navy-50">
                <th className="text-left p-3 font-semibold">{t('parcelId')}</th>
                <th className="text-left p-3 font-semibold">From</th>
                <th className="text-left p-3 font-semibold">To</th>
                <th className="text-left p-3 font-semibold">{t('status')}</th>
                <th className="text-left p-3 font-semibold">{t('createdAt')}</th>
                <th className="text-left p-3 font-semibold">{t('txHash')}</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map((tr) => (
                <tr key={tr._id} className="border-b border-gov-border hover:bg-gray-50">
                  <td className="p-3 font-bold text-navy">{tr.parcelId}</td>
                  <td className="p-3">{tr.fromEmail}</td>
                  <td className="p-3">{tr.toEmail}</td>
                  <td className="p-3">{statusBadge(tr.status)}</td>
                  <td className="p-3 text-xs">{new Date(tr.createdAt).toLocaleString()}</td>
                  <td className="p-3 font-mono text-xs truncate max-w-[150px]">
                    {tr.txHashApprove || '—'}
                  </td>
                </tr>
              ))}
              {!transfers.length && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-gov-muted">
                    {t('noResults')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
