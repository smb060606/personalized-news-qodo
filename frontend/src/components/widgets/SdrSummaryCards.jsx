/**
 * SDR Summary Cards Widget
 * Displays key metrics: Meetings, Completed, Sales Accepted, Closed Won, Revenue
 */

export function SdrSummaryCards({ stats }) {
  if (!stats || !stats.totals) {
    return null;
  }

  const { totals } = stats;

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const cards = [
    {
      label: 'Total Meetings',
      value: totals.totalMeetings,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
    },
    {
      label: 'Completed',
      value: totals.completed,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/30',
    },
    {
      label: 'Sales Accepted',
      value: totals.salesAccepted,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/30',
    },
    {
      label: 'Active Pipeline',
      value: formatCurrency(totals.activePipeline || 0),
      subValue: `${totals.activeDeals || 0} deals`,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/30',
      isLarge: true,
    },
    {
      label: 'Closed Won',
      value: formatCurrency(totals.closedWonRevenue || 0),
      subValue: `${totals.closedWonDeals || 0} deals`,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/30',
      isLarge: true,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {cards.map((card, index) => (
        <div
          key={index}
          className={`${card.bgColor} border ${card.borderColor} rounded-xl p-4 text-center`}
        >
          <p className="text-slate-400 text-xs mb-1">{card.label}</p>
          <p className={`${card.color} font-bold ${card.isLarge ? 'text-2xl' : 'text-3xl'}`}>
            {typeof card.value === 'number' ? card.value.toLocaleString() : card.value}
          </p>
          {card.subValue && (
            <p className="text-slate-500 text-xs mt-1">{card.subValue}</p>
          )}
        </div>
      ))}
    </div>
  );
}
