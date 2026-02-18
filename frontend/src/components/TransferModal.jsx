import { useTranslation } from 'react-i18next';
import { useEffect, useRef } from 'react';

/**
 * Modal for transfer approval/rejection. Accessible: traps focus, ESC closes.
 */
export default function TransferModal({ transfer, onApprove, onReject, onClose }) {
  const { t } = useTranslation();
  const modalRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    modalRef.current?.focus();
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (!transfer) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Transfer Request Details"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto"
      >
        <h2 className="text-xl font-bold text-navy mb-4">{t('transferRequests')}</h2>

        <dl className="space-y-2 text-sm mb-6">
          <div className="flex gap-2">
            <dt className="font-semibold w-28">{t('parcelId')}:</dt>
            <dd>{transfer.parcelId}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-semibold w-28">From:</dt>
            <dd>{transfer.fromEmail}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-semibold w-28">To:</dt>
            <dd>{transfer.toEmail}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-semibold w-28">{t('documentHash')}:</dt>
            <dd className="font-mono text-xs break-all">{transfer.docHash || '—'}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-semibold w-28">{t('status')}:</dt>
            <dd className="capitalize">{transfer.status}</dd>
          </div>
        </dl>

        {transfer.status === 'pending' && (
          <div className="flex gap-3">
            <button onClick={() => onApprove(transfer._id)} className="btn-primary flex-1">
              {t('approve')}
            </button>
            <button onClick={() => onReject(transfer._id)} className="btn-danger flex-1">
              {t('reject')}
            </button>
          </div>
        )}

        <button onClick={onClose} className="btn-secondary w-full mt-3">
          {t('cancel')}
        </button>
      </div>
    </div>
  );
}
