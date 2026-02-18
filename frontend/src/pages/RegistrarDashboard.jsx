import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import PropertyCard from '../components/PropertyCard';
import TransferModal from '../components/TransferModal';

export default function RegistrarDashboard() {
  const { t } = useTranslation();
  const [tab, setTab] = useState('properties');
  const [properties, setProperties] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [encModal, setEncModal] = useState(null);
  const [bankRef, setBankRef] = useState('');

  useEffect(() => {
    if (tab === 'properties') fetchProperties();
    if (tab === 'transfers') fetchTransfers();
  }, [tab]);

  const fetchProperties = async () => {
    try {
      const { data } = await api.get('/registrar/properties');
      setProperties(data.properties);
    } catch (err) {
      toast.error('Failed to load properties');
    }
  };

  const fetchTransfers = async () => {
    try {
      const { data } = await api.get('/registrar/transfers?status=pending');
      setTransfers(data.transfers);
    } catch (err) {
      toast.error('Failed to load transfers');
    }
  };

  const handleApprove = async (id) => {
    try {
      await api.post(`/registrar/transfer/${id}/approve`);
      toast.success('Transfer approved & recorded on chain');
      setSelectedTransfer(null);
      fetchTransfers();
      fetchProperties();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Approval failed');
    }
  };

  const handleReject = async (id) => {
    const reason = prompt('Rejection reason:');
    try {
      await api.post(`/registrar/transfer/${id}/reject`, { reason });
      toast.success('Transfer rejected');
      setSelectedTransfer(null);
      fetchTransfers();
    } catch (err) {
      toast.error('Rejection failed');
    }
  };

  const handleSetEncumbrance = async () => {
    if (!encModal) return;
    try {
      await api.put(`/registrar/property/${encModal.parcelId}/encumbrance`, {
        encumbered: true,
        bankRef,
      });
      toast.success('Encumbrance set');
      setEncModal(null);
      setBankRef('');
      fetchProperties();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const handleClearEncumbrance = async (parcelId) => {
    try {
      await api.put(`/registrar/property/${parcelId}/encumbrance`, {
        encumbered: false,
        bankRef: '',
      });
      toast.success('Encumbrance cleared');
      fetchProperties();
    } catch (err) {
      toast.error('Failed');
    }
  };

  return (
    <main className="max-w-7xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-navy">{t('registrarDashboard')}</h1>
        <Link to="/registrar/create-property" className="btn-primary">
          + {t('createProperty')}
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
            {key === 'transfers' ? `${t('transferRequests')} (${transfers.length})` : t('properties')}
          </button>
        ))}
      </div>

      {tab === 'properties' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => (
            <div key={p._id}>
              <PropertyCard property={p} />
              <div className="mt-2 flex gap-2">
                {!p.encumbered ? (
                  <button
                    onClick={() => setEncModal(p)}
                    className="text-xs text-navy underline"
                  >
                    {t('setEncumbrance')}
                  </button>
                ) : (
                  <button
                    onClick={() => handleClearEncumbrance(p.parcelId)}
                    className="text-xs text-red-600 underline"
                  >
                    {t('clearEncumbrance')}
                  </button>
                )}
              </div>
            </div>
          ))}
          {!properties.length && <p className="text-gov-muted col-span-full">{t('noResults')}</p>}
        </div>
      )}

      {tab === 'transfers' && (
        <div className="space-y-3">
          {transfers.map((tr) => (
            <div
              key={tr._id}
              className="card cursor-pointer hover:shadow-md"
              onClick={() => setSelectedTransfer(tr)}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedTransfer(tr)}
              tabIndex={0}
              role="button"
              aria-label={`Transfer ${tr.parcelId}`}
            >
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-bold text-navy">{tr.parcelId}</span>
                  <span className="text-sm text-gov-muted ml-3">{tr.fromEmail} → {tr.toEmail}</span>
                </div>
                <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded font-semibold">
                  {t('pending')}
                </span>
              </div>
            </div>
          ))}
          {!transfers.length && <p className="text-gov-muted">{t('noResults')}</p>}
        </div>
      )}

      {/* Transfer Modal */}
      {selectedTransfer && (
        <TransferModal
          transfer={selectedTransfer}
          onApprove={handleApprove}
          onReject={handleReject}
          onClose={() => setSelectedTransfer(null)}
        />
      )}

      {/* Encumbrance Modal */}
      {encModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-lg shadow-xl max-w-sm w-full p-6">
            <h2 className="text-lg font-bold text-navy mb-4">{t('setEncumbrance')}: {encModal.parcelId}</h2>
            <div className="mb-4">
              <label htmlFor="bankRef" className="label">{t('bankRef')}</label>
              <input
                id="bankRef"
                className="input"
                placeholder="e.g. HDFC-LOAN-12345"
                value={bankRef}
                onChange={(e) => setBankRef(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <button onClick={handleSetEncumbrance} className="btn-primary flex-1">{t('save')}</button>
              <button onClick={() => { setEncModal(null); setBankRef(''); }} className="btn-secondary flex-1">{t('cancel')}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
