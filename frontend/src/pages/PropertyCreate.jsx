import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api';
import toast from 'react-hot-toast';
import Stepper, { Step } from '../components/Stepper';
import stateData from '../data/indian_states_districts.json';

/**
 * PropertyCreate — Registrar form to create a property record.
 * Flow: fill form → upload deed → hash doc → Section65B cert → create on chain → MongoDB.
 * Uses animated Stepper component for step navigation.
 */
export default function PropertyCreate() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    parcelId: '',
    ownerEmail: '',
    area: '',
    location: '',
    district: '',
    state: '',
  });
  const [file, setFile] = useState(null);
  const [hashResult, setHashResult] = useState('');
  const [certResult, setCertResult] = useState(null);
  const [txResult, setTxResult] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'state') {
      setForm({ ...form, state: value, district: '' });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const districts = form.state ? stateData[form.state] || [] : [];

  /** Step 1 → 2: Upload file & get hash from Python service */
  const handleHashDocument = async () => {
    if (!file) {
      return true; // Proceed without file for demo
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/hash-document-proxy', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setHashResult(data.sha256);
      toast.success(`Document hash: ${data.sha256.slice(0, 16)}...`);
      return true;
    } catch {
      toast('Python service unavailable — proceeding with server-side hash');
      return true;
    } finally {
      setLoading(false);
    }
  };

  /** Step 2 → 3: Submit to backend which handles chain + Section65B */
  const handleCreateOnChain = async () => {
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append('document', file);

      const { data } = await api.post('/registrar/property', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setTxResult(data);
      setCertResult(data.property?.section65bCert || null);
      toast.success('Property created on blockchain!');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Creation failed');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleStepChange = async (newStep) => {
    // Stepper calls this when step changes — we handle async logic per transition
    console.log('Step changed to:', newStep);
  };

  return (
    <main className="max-w-3xl mx-auto p-6">
      <Stepper
        initialStep={1}
        onStepChange={handleStepChange}
        onFinalStepCompleted={() => navigate('/registrar')}
        backButtonText="Previous"
        nextButtonText="Next"
        disableStepIndicators={true}
      >
        {/* Step 1: Property Details */}
        <Step>
          <h2 className="text-lg font-semibold text-navy mb-4">Property Details</h2>
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="parcelId" className="label">{t('parcelId')} *</label>
                <input id="parcelId" name="parcelId" className="input" value={form.parcelId} onChange={handleChange} required placeholder="e.g. MH-PUNE-2024-00001" />
              </div>
              <div>
                <label htmlFor="ownerEmail" className="label">{t('ownerEmail')} *</label>
                <input id="ownerEmail" name="ownerEmail" type="email" className="input" value={form.ownerEmail} onChange={handleChange} required />
              </div>
              <div>
                <label htmlFor="area" className="label">{t('area')}</label>
                <input id="area" name="area" className="input" value={form.area} onChange={handleChange} placeholder="e.g. 500 sq.m" />
              </div>
              <div>
                <label htmlFor="location" className="label">{t('location')}</label>
                <input id="location" name="location" className="input" value={form.location} onChange={handleChange} />
              </div>
              <div>
                <label htmlFor="state" className="label">{t('state')}</label>
                <select
                  id="state"
                  name="state"
                  className="input"
                  value={form.state}
                  onChange={handleChange}
                >
                  <option value="">Select State</option>
                  {Object.keys(stateData).sort().map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="district" className="label">{t('district')}</label>
                <select
                  id="district"
                  name="district"
                  className="input"
                  value={form.district}
                  onChange={handleChange}
                  disabled={!form.state}
                >
                  <option value="">Select District</option>
                  {districts.sort().map((dist) => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="document" className="label">{t('uploadDeed')}</label>
              <input
                id="document"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.tiff"
                className="input"
                onChange={(e) => setFile(e.target.files[0])}
              />
              <p className="text-xs text-gov-muted mt-1">PDF, JPG, PNG, TIFF — max 25MB</p>
            </div>
          </div>
        </Step>

        {/* Step 2: Review & Confirm */}
        <Step>
          <h2 className="text-lg font-semibold text-navy mb-4">Review Property Details</h2>
          <dl className="grid grid-cols-2 gap-2 text-sm mb-4">
            <dt className="font-semibold">{t('parcelId')}:</dt><dd>{form.parcelId || '—'}</dd>
            <dt className="font-semibold">{t('ownerEmail')}:</dt><dd>{form.ownerEmail || '—'}</dd>
            <dt className="font-semibold">{t('area')}:</dt><dd>{form.area || '—'}</dd>
            <dt className="font-semibold">{t('location')}:</dt><dd>{form.location || '—'}</dd>
            <dt className="font-semibold">{t('district')}:</dt><dd>{form.district || '—'}</dd>
            <dt className="font-semibold">{t('state')}:</dt><dd>{form.state || '—'}</dd>
            {file && <><dt className="font-semibold">Document:</dt><dd>{file.name}</dd></>}
            {hashResult && <><dt className="font-semibold">{t('documentHash')}:</dt><dd className="font-mono text-xs break-all">{hashResult}</dd></>}
          </dl>

          <button
            onClick={handleCreateOnChain}
            className="btn-primary w-full"
            disabled={loading || !form.parcelId || !form.ownerEmail}
          >
            {loading ? t('loading') : 'Create on Chain'}
          </button>
        </Step>

        {/* Step 3: Success */}
        <Step>
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-green-600 text-3xl">✓</span>
            </div>
            <h2 className="text-xl font-bold text-green-700">Property Created Successfully</h2>
          </div>

          {txResult && (
            <dl className="text-sm space-y-1 mb-4">
              <div><dt className="inline font-semibold">{t('parcelId')}: </dt><dd className="inline">{txResult.property?.parcelId}</dd></div>
              <div><dt className="inline font-semibold">{t('txHash')}: </dt><dd className="inline font-mono text-xs break-all">{txResult.txHash}</dd></div>
              <div><dt className="inline font-semibold">{t('blockNumber')}: </dt><dd className="inline">{txResult.blockNumber}</dd></div>
            </dl>
          )}

          {certResult && (
            <details className="mt-4">
              <summary className="cursor-pointer text-navy font-semibold text-sm">{t('section65bCert')} (click to expand)</summary>
              <pre className="mt-2 bg-gray-50 p-3 rounded text-xs overflow-auto max-h-60">
                {JSON.stringify(certResult, null, 2)}
              </pre>
            </details>
          )}

          <button onClick={() => navigate('/registrar')} className="btn-primary w-full mt-4">
            Back to Dashboard
          </button>
        </Step>
      </Stepper>
    </main>
  );
}
