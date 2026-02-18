import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api';
import toast from 'react-hot-toast';

/**
 * TransferRequest — Citizen form to request a property transfer.
 */
export default function TransferRequest() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [form, setForm] = useState({ parcelId: '', buyerEmail: '' });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchMyProperties();
  }, []);

  const fetchMyProperties = async () => {
    try {
      const { data } = await api.get('/citizen/my-properties');
      setProperties(data.properties.filter((p) => p.status === 'active'));
    } catch {
      toast.error('Failed to load properties');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.parcelId || !form.buyerEmail) {
      toast.error('Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('parcelId', form.parcelId);
      fd.append('buyerEmail', form.buyerEmail);
      if (file) fd.append('document', file);

      const { data } = await api.post('/citizen/transfer-request', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success('Transfer request submitted!');
      navigate('/citizen');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-navy mb-6">{t('requestTransfer')}</h1>

      <form onSubmit={handleSubmit} className="card space-y-4">
        <div>
          <label htmlFor="parcelId" className="label">{t('parcelId')} *</label>
          <select
            id="parcelId"
            className="input"
            value={form.parcelId}
            onChange={(e) => setForm({ ...form, parcelId: e.target.value })}
            required
            aria-label="Select property to transfer"
          >
            <option value="">— Select Property —</option>
            {properties.map((p) => (
              <option key={p._id} value={p.parcelId}>
                {p.parcelId} — {p.location || p.district || 'N/A'}
              </option>
            ))}
          </select>
          {!properties.length && (
            <p className="text-xs text-gov-muted mt-1">No active properties available for transfer.</p>
          )}
        </div>

        <div>
          <label htmlFor="buyerEmail" className="label">{t('buyerEmail')} *</label>
          <input
            id="buyerEmail"
            type="email"
            className="input"
            value={form.buyerEmail}
            onChange={(e) => setForm({ ...form, buyerEmail: e.target.value })}
            required
            placeholder="buyer@example.com"
          />
        </div>

        <div>
          <label htmlFor="transferDoc" className="label">{t('uploadDeed')}</label>
          <input
            id="transferDoc"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.tiff"
            className="input"
            onChange={(e) => setFile(e.target.files[0])}
          />
          <p className="text-xs text-gov-muted mt-1">Transfer deed document (optional for demo)</p>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate('/citizen')} className="btn-secondary flex-1">
            {t('cancel')}
          </button>
          <button type="submit" className="btn-primary flex-1" disabled={loading}>
            {loading ? t('loading') : t('requestTransfer')}
          </button>
        </div>
      </form>
    </main>
  );
}
