import { useEffect, useState } from 'react';
import { useCustomerData } from '../../hooks/useCustomerData';
import { DATASET_TYPES } from '../../services/api';
import { CompetitiveIntelligenceWidget } from '../widgets/CompetitiveIntelligenceWidget';
import { CommonObjectionsWidget } from '../widgets/CommonObjectionsWidget';
import { FeatureInterestWidget } from '../widgets/FeatureInterestWidget';
import { ClosedLostReasonChart } from '../widgets/ClosedLostReasonChart';
import { WinLossByIndustryWidget } from '../widgets/WinLossByIndustryWidget';
import { WinLossByRegionWidget } from '../widgets/WinLossByRegionWidget';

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

export function WinLossAnalytics() {
  // Win/Loss widgets use their own segment filters (Enterprise/Velocity/Blank/All)
  // Gong widgets need customer data for filtering
  const { data, loading, error, hasData, lastUpdated, refreshData } = useCustomerData(DATASET_TYPES.SALES_ASSISTED);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Force refresh all data including child widgets
  const handleForceRefresh = async () => {
    setIsRefreshing(true);
    setRefreshKey(k => k + 1);
    await refreshData();
    setIsRefreshing(false);
  };

  return (
    <>
      {/* Header */}
      <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-10">
        <div className="max-w-[1600px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <span className="text-3xl">🎯</span>
                Win/Loss Analytics
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Insights from Gong call recordings {lastUpdated && `• Last updated: ${formatTimestamp(lastUpdated)}`}
              </p>
            </div>
            {/* Refresh Button */}
            <button
              onClick={handleForceRefresh}
              disabled={isRefreshing || loading}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                fontWeight: '600',
                backgroundColor: (isRefreshing || loading) ? '#475569' : '#10B981',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                cursor: (isRefreshing || loading) ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s',
                opacity: (isRefreshing || loading) ? 0.7 : 1,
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
                style={{ animation: (isRefreshing || loading) ? 'spin 1s linear infinite' : 'none' }}
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              {(isRefreshing || loading) ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-6 py-6">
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
            <p className="mt-4 text-slate-400">Loading data...</p>
          </div>
        )}

        {/* Dashboard Content */}
        {hasData && (
          <div className="space-y-6">
            {/* Win/Loss by Industry & Region Section */}
            <div>
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <span className="text-xl">📊</span>
                Win/Loss Analysis by Industry & Region
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <WinLossByIndustryWidget key={`industry-${refreshKey}`} forceRefresh={refreshKey > 0} />
                <WinLossByRegionWidget key={`region-${refreshKey}`} forceRefresh={refreshKey > 0} />
              </div>
            </div>

            {/* Loss Reason Analysis Section */}
            <div>
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <span className="text-xl">📉</span>
                Loss Reason Analysis
              </h2>
              <div className="grid grid-cols-1 gap-6">
                <ClosedLostReasonChart key={`lost-${refreshKey}`} forceRefresh={refreshKey > 0} />
              </div>
            </div>

            {/* Gong Insights Section */}
            <div>
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <span className="text-xl">📞</span>
                Gong Call Insights
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <CompetitiveIntelligenceWidget customerData={data} />
                <CommonObjectionsWidget customerData={data} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FeatureInterestWidget customerData={data} />
            </div>
          </div>
        )}

        {/* No Data State */}
        {!hasData && !loading && (
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-8 text-center">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-lg font-semibold text-white mb-2">No Data Available</h3>
            <p className="text-slate-400 text-sm">
              Win/Loss analytics require sales-assisted customer data and Gong transcripts.
            </p>
          </div>
        )}
      </main>
    </>
  );
}
