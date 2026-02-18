import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api';
import toast from 'react-hot-toast';
import HistoryTimeline from '../components/HistoryTimeline';

/**
 * PublicSearch — search property by Parcel ID, view masked details + history.
 */
export default function PublicSearch() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showCert, setShowCert] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.get(`/public/search?parcelId=${encodeURIComponent(query.trim())}`);
      setResult(data);
    } catch (err) {
      if (err.response?.status === 404) {
        toast.error(t('noResults'));
      } else {
        toast.error('Search failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-navy mb-2">{t('publicSearch')}</h1>
      <p className="text-gov-muted mb-6">Search property records by Parcel ID. Owner details are masked for privacy.</p>

      <form onSubmit={handleSearch} className="flex gap-3 mb-8">
        <label htmlFor="searchInput" className="sr-only">{t('enterParcelId')}</label>
        <input
          id="searchInput"
          type="text"
          className="input flex-1"
          placeholder={t('enterParcelId') + ' (e.g. DEMO-00001)'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t('enterParcelId')}
        />
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? t('loading') : t('search')}
        </button>
      </form>

      {result && (
        <div className="space-y-6">
          {/* Property Details Card */}
          <section className="card" aria-label={t('propertyDetails')}>
            <h2 className="text-xl font-bold text-navy mb-4">{result.parcelId}</h2>
            <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div>
                <dt className="text-gov-muted font-medium">{t('owner')} (masked):</dt>
                <dd className="font-semibold">{result.ownerMasked}</dd>
              </div>
              <div>
                <dt className="text-gov-muted font-medium">{t('status')}:</dt>
                <dd>
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    result.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {result.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-gov-muted font-medium">{t('location')}:</dt>
                <dd>{result.location || '—'}</dd>
              </div>
              <div>
                <dt className="text-gov-muted font-medium">{t('area')}:</dt>
                <dd>{result.area || '—'}</dd>
              </div>
              <div>
                <dt className="text-gov-muted font-medium">{t('district')}:</dt>
                <dd>{result.district || '—'}</dd>
              </div>
              <div>
                <dt className="text-gov-muted font-medium">{t('state')}:</dt>
                <dd>{result.state || '—'}</dd>
              </div>
              <div>
                <dt className="text-gov-muted font-medium">{t('encumbered')}:</dt>
                <dd className={result.encumbered ? 'text-red-600 font-semibold' : ''}>
                  {result.encumbered ? 'Yes' : 'No'}
                </dd>
              </div>
              <div>
                <dt className="text-gov-muted font-medium">{t('txHash')}:</dt>
                <dd className="font-mono text-xs break-all">{result.txHash || '—'}</dd>
              </div>
            </dl>

            {result.section65bCert && (
              <div className="mt-4 pt-3 border-t border-gov-border">
                <button
                  onClick={() => setShowCert(!showCert)}
                  className="text-navy font-semibold text-sm underline"
                >
                  {showCert ? 'Hide' : 'View'} {t('section65bCert')}
                </button>
                {showCert && (
                  <pre className="mt-2 bg-gray-50 p-3 rounded text-xs overflow-auto max-h-60">
                    {JSON.stringify(result.section65bCert, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </section>

          {/* History Timeline */}
          <section aria-label={t('history')}>
            <h2 className="text-lg font-bold text-navy mb-4">{t('history')}</h2>
            <HistoryTimeline events={result.history || []} />
          </section>
        </div>
      )}
    </main>
  );
}
