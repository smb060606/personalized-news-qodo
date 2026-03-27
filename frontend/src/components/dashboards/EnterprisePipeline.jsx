import { useEffect, useState } from 'react';
import { useCustomerData } from '../../hooks/useCustomerData';
import { DATASET_TYPES, ENTERPRISE_THRESHOLDS } from '../../services/api';
import { DealsBySourceChart } from '../widgets/DealsBySourceChart';
import { DealsByStageChart } from '../widgets/DealsByStageChart';
import { DealsByRepChart } from '../widgets/DealsByRepChart';
import { DealsByIndustryChart } from '../widgets/DealsByIndustryChart';
import { PipelineByRegionWidget } from '../widgets/PipelineByRegionWidget';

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

export function EnterprisePipeline({ enterpriseThreshold = ENTERPRISE_THRESHOLDS.THRESHOLD_5000 }) {
  const { lastUpdated, refreshData, loading } = useCustomerData(DATASET_TYPES.SALES_ASSISTED, enterpriseThreshold);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Force refresh all data including child widgets
  const handleForceRefresh = async () => {
    setIsRefreshing(true);
    setRefreshKey(k => k + 1); // Force re-mount of child widgets to refresh their data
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
                <span className="text-3xl">🏢</span>
                Deal Pipeline
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Deal tracking and pipeline management {lastUpdated && `• Last updated: ${formatTimestamp(lastUpdated)}`}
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

      <main className="max-w-[1600px] mx-auto px-6 py-6 space-y-6">
        {/* Deals by Rep - Full Width */}
        <DealsByRepChart key={`rep-${refreshKey}`} forceRefresh={refreshKey > 0} />

        {/* Deals by Industry - Full Width */}
        <DealsByIndustryChart key={`industry-${refreshKey}`} forceRefresh={refreshKey > 0} />

        {/* Pipeline by Region - Full Width */}
        <PipelineByRegionWidget key={`region-${refreshKey}`} forceRefresh={refreshKey > 0} />

        {/* Deal Source and Stage Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DealsBySourceChart key={`source-${refreshKey}`} forceRefresh={refreshKey > 0} />
          <DealsByStageChart key={`stage-${refreshKey}`} forceRefresh={refreshKey > 0} />
        </div>
      </main>
    </>
  );
}
