import { useState } from 'react';
import { useSdrData } from '../../hooks/useSdrData';
import { SdrSummaryCards } from '../widgets/SdrSummaryCards';
import { SdrPerformanceTable } from '../widgets/SdrPerformanceTable';
import { SdrTrendsChart } from '../widgets/SdrTrendsChart';
import { SdrStatusChart } from '../widgets/SdrStatusChart';
import { SdrClosedWonDeals } from '../widgets/SdrClosedWonDeals';
import { SdrPipelineByStage } from '../widgets/SdrPipelineByStage';
import { SdrPipelineByIndustry } from '../widgets/SdrPipelineByIndustry';
import { SdrTouchpointsWidget } from '../widgets/SdrTouchpointsWidget';
import { SdrMeetingFunnelWidget } from '../widgets/SdrMeetingFunnelWidget';
import { SdrActivityFunnelWidget } from '../widgets/SdrActivityFunnelWidget';
import { DealsFunnelWidget } from '../widgets/DealsFunnelWidget';

// Format timestamp to show date and time with seconds
const formatTimestamp = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
};

export function SDRPipeline() {
  const { stats, trends, statusDistribution, loading, error, forceRefreshData } = useSdrData();
  const [refreshKey, setRefreshKey] = useState(0);

  const hasData = stats?.sdrs?.length > 0;
  const lastUpdated = stats?.lastUpdated;

  // Force refresh all data including child widgets
  const handleForceRefresh = async () => {
    await forceRefreshData();
    setRefreshKey(k => k + 1); // Force re-mount of child widgets to refresh their data
  };

  return (
    <>
      {/* Header */}
      <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-10">
        <div className="max-w-[1600px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <span className="text-3xl">📞</span>
                SDR Pipeline
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Sales Development Representative pipeline analytics {lastUpdated && `• Last updated: ${formatTimestamp(lastUpdated)}`}
              </p>
            </div>
            {/* Refresh Button */}
            <button
              onClick={handleForceRefresh}
              disabled={loading}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                fontWeight: '600',
                backgroundColor: loading ? '#475569' : '#10B981',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s',
                opacity: loading ? 0.7 : 1,
              }}
              title="Refresh data from HubSpot (bypasses cache)"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              {loading ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-6 py-6">
        {/* SDR Touchpoints Widget - Always at top */}
        <div className="mb-6">
          <SdrTouchpointsWidget />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <p className="text-red-400">Error: {error}</p>
          </div>
        )}

        {/* Loading State */}
        {loading && !hasData && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
            <p className="mt-4 text-slate-400">Loading SDR data...</p>
          </div>
        )}

        {/* Dashboard Content */}
        {hasData && (
          <div className="space-y-6">
            {/* Row 1: Summary Cards */}
            <SdrSummaryCards stats={stats} />

            {/* Row 2: SDR Performance Table */}
            <div>
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <span className="text-xl">👥</span>
                SDR Performance
              </h2>
              <SdrPerformanceTable stats={stats} />
            </div>

            {/* Row 3: Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <span className="text-xl">📈</span>
                  Monthly Trends
                </h2>
                <SdrTrendsChart trends={trends} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <span className="text-xl">📊</span>
                  Status Breakdown
                </h2>
                <SdrStatusChart statusDistribution={statusDistribution} />
              </div>
            </div>

          </div>
        )}

        {/* SDR Activity Funnel (Meetings → Deals) */}
        {!loading && (
          <div className="mt-6">
            <SdrActivityFunnelWidget key={`activity-${refreshKey}`} forceRefresh={refreshKey > 0} />
          </div>
        )}

        {/* Deals Funnel (All Sources: Deals → Trials → Closed) */}
        {!loading && (
          <div className="mt-6">
            <DealsFunnelWidget key={`deals-${refreshKey}`} forceRefresh={refreshKey > 0} />
          </div>
        )}

        {/* Meeting Funnel Widget (always show - fetches its own data) */}
        {!loading && (
          <div className="mt-6">
            <SdrMeetingFunnelWidget key={`meeting-${refreshKey}`} forceRefresh={refreshKey > 0} />
          </div>
        )}

        {/* SDR-Sourced Pipeline Widgets (always show - fetch from HubSpot) */}
        {!loading && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              <SdrPipelineByStage key={`stage-${refreshKey}`} forceRefresh={refreshKey > 0} />
              <SdrPipelineByIndustry key={`industry-${refreshKey}`} forceRefresh={refreshKey > 0} />
            </div>
            <div className="mt-6">
              <SdrClosedWonDeals key={`closed-${refreshKey}`} forceRefresh={refreshKey > 0} />
            </div>
          </>
        )}

      </main>
    </>
  );
}
