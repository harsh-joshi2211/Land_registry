import { useTranslation } from 'react-i18next';

/**
 * Renders blockchain event history as a vertical timeline.
 * Accessible: uses ordered list, time elements.
 */
export default function HistoryTimeline({ events = [] }) {
  const { t } = useTranslation();

  if (!events.length) {
    return <p className="text-gov-muted text-sm">{t('noResults')}</p>;
  }

  const formatDate = (ts) => {
    if (!ts) return '—';
    const d = typeof ts === 'number' ? new Date(ts * 1000) : new Date(ts);
    return d.toLocaleString();
  };

  const eventColor = (name) => {
    switch (name) {
      case 'PropertyCreated':
        return 'bg-green-500';
      case 'TransferApproved':
        return 'bg-blue-500';
      case 'EncumbranceUpdated':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-400';
    }
  };

  return (
    <ol className="relative border-l-2 border-gray-300 ml-3 space-y-6" aria-label="Property history timeline">
      {events.map((ev, i) => (
        <li key={i} className="ml-6">
          <span
            className={`absolute -left-2 w-4 h-4 rounded-full ${eventColor(ev.event)} ring-2 ring-white`}
            aria-hidden="true"
          />
          <div className="card !p-4">
            <div className="flex justify-between items-start mb-1">
              <span className="font-semibold text-sm text-navy">{ev.event}</span>
              <time className="text-xs text-gov-muted" dateTime={new Date(ev.timestamp * 1000).toISOString()}>
                {formatDate(ev.timestamp)}
              </time>
            </div>
            <dl className="text-xs space-y-0.5 text-gov-muted">
              {ev.owner && (
                <div>
                  <dt className="inline font-medium">{t('owner')}: </dt>
                  <dd className="inline font-mono">{ev.owner}</dd>
                </div>
              )}
              {ev.previousOwner && (
                <div>
                  <dt className="inline font-medium">From: </dt>
                  <dd className="inline font-mono">{ev.previousOwner}</dd>
                </div>
              )}
              {ev.newOwner && (
                <div>
                  <dt className="inline font-medium">To: </dt>
                  <dd className="inline font-mono">{ev.newOwner}</dd>
                </div>
              )}
              {ev.docHash && (
                <div>
                  <dt className="inline font-medium">{t('documentHash')}: </dt>
                  <dd className="inline font-mono break-all">{ev.docHash}</dd>
                </div>
              )}
              {ev.txHash && (
                <div>
                  <dt className="inline font-medium">{t('txHash')}: </dt>
                  <dd className="inline font-mono break-all">{ev.txHash}</dd>
                </div>
              )}
            </dl>
          </div>
        </li>
      ))}
    </ol>
  );
}
