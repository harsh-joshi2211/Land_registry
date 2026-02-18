import { useTranslation } from 'react-i18next';

/**
 * Displays a property record as a card. Used in dashboards and search results.
 */
export default function PropertyCard({ property, onAction, actionLabel }) {
  const { t } = useTranslation();

  return (
    <article className="card hover:shadow-md transition-shadow" aria-label={`Property ${property.parcelId}`}>
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-lg font-bold text-navy">{property.parcelId}</h3>
        <span
          className={`text-xs font-semibold px-2 py-1 rounded ${
            property.status === 'active'
              ? 'bg-green-100 text-green-800'
              : property.status === 'pending_transfer'
              ? 'bg-yellow-100 text-yellow-800'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          {t(property.status || 'active')}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <dt className="text-gov-muted">{t('owner')}:</dt>
        <dd className="truncate">{property.ownerEmail || property.ownerMasked || '—'}</dd>

        <dt className="text-gov-muted">{t('location')}:</dt>
        <dd>{property.location || '—'}</dd>

        <dt className="text-gov-muted">{t('area')}:</dt>
        <dd>{property.area || '—'}</dd>

        <dt className="text-gov-muted">{t('district')}:</dt>
        <dd>{property.district || '—'}</dd>

        {property.encumbered && (
          <>
            <dt className="text-red-600 font-semibold">{t('encumbered')}:</dt>
            <dd className="text-red-600">{property.bankRef || 'Yes'}</dd>
          </>
        )}

        {property.txHash && (
          <>
            <dt className="text-gov-muted">{t('txHash')}:</dt>
            <dd className="truncate font-mono text-xs">{property.txHash}</dd>
          </>
        )}
      </dl>

      {onAction && (
        <div className="mt-4 pt-3 border-t border-gov-border">
          <button onClick={() => onAction(property)} className="btn-primary text-sm">
            {actionLabel || t('details')}
          </button>
        </div>
      )}
    </article>
  );
}
