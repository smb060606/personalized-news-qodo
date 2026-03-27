import { useEffect, useState } from 'react';
import { useBookedRevenueData } from '../../hooks/useBookedRevenueData';
import { DEAL_SEGMENTS, ENTERPRISE_THRESHOLDS } from '../../services/api';
import { CustomerCountWidget } from '../widgets/CustomerCountWidget';
import { RevenueWidget } from '../widgets/RevenueWidget';
import { RevenueByRegionWidget } from '../widgets/RevenueByRegionWidget';
import { GrowthTrendWidget } from '../widgets/GrowthTrendWidget';
import { TopCustomersWidget } from '../widgets/TopCustomersWidget';
import { CustomerSegmentationWidget } from '../widgets/CustomerSegmentationWidget';
import { TheaterWidget } from '../widgets/TheaterWidget';
import { AvgDealSizeWidget } from '../widgets/AvgDealSizeWidget';
import { IndustryTheaterWidget } from '../widgets/IndustryTheaterWidget';
import { ICPAnalysisWidget } from '../widgets/ICPAnalysisWidget';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Map segment to close cycle segment parameter
const getCloseCycleSegment = (segment) => {
  if (['all', 'enterprise', 'velocity', 'blank'].includes(segment)) {
    return segment;
  }
  return 'all';
};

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

// Segment options for the toggle
const SEGMENT_OPTIONS = [
  { value: DEAL_SEGMENTS.ALL, label: 'All Segments' },
  { value: DEAL_SEGMENTS.ENTERPRISE, label: 'Enterprise' },
  { value: DEAL_SEGMENTS.VELOCITY, label: 'Velocity' },
  { value: DEAL_SEGMENTS.OTHER, label: 'Other' },
];

export function BookedRevenue({ enterpriseThreshold = ENTERPRISE_THRESHOLDS.THRESHOLD_2500 }) {
  const [segment, setSegment] = useState(DEAL_SEGMENTS.ALL);
  const { data, stats, loading, error, hasData, lastUpdated, refreshData, forceRefreshData } = useBookedRevenueData(segment);
  const [closeCycleData, setCloseCycleData] = useState(null);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Fetch close cycle data once for all widgets that need it
  useEffect(() => {
    const fetchCloseCycleData = async () => {
      try {
        const closeCycleSegment = getCloseCycleSegment(segment);
        const response = await fetch(`${API_BASE}/api/enterprise/close-cycle-analytics?segment=${closeCycleSegment}`);
        if (response.ok) {
          const result = await response.json();
          setCloseCycleData(result);
        }
      } catch (err) {
        console.error('Failed to fetch close cycle data:', err);
      }
    };
    fetchCloseCycleData();
  }, [segment]);

  // For booked revenue, we don't have updateCustomer since data comes from HubSpot API
  const handleUpdateCustomer = () => {
    // No-op for HubSpot-based data
    console.log('Customer updates not supported for HubSpot-based data');
  };

  return (
    <>
      {/* Header */}
      <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-10">
        <div className="max-w-[1600px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <span className="text-3xl">💰</span>
                Booked Revenue
              </h1>
              {hasData && (
                <p className="text-slate-400 text-sm mt-1">
                  {stats.totalCompanies} companies • ${(stats.totalRevenue / 1000000).toFixed(1)}M total
                  {lastUpdated && ` • Last updated: ${formatTimestamp(lastUpdated)}`}
                </p>
              )}
            </div>
            {/* Refresh Button */}
            <button
              onClick={forceRefreshData}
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

          {/* Segment Toggle */}
          <div
            style={{
              display: 'flex',
              gap: '4px',
              marginTop: '16px',
              backgroundColor: '#1e293b',
              padding: '4px',
              borderRadius: '8px',
              width: 'fit-content',
              border: '1px solid #475569'
            }}
          >
            {SEGMENT_OPTIONS.map((option) => (
              <button
                key={option.value}
                onClick={() => setSegment(option.value)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: '600',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  backgroundColor: segment === option.value ? '#10B981' : '#334155',
                  color: segment === option.value ? '#ffffff' : '#94a3b8',
                  boxShadow: segment === option.value ? '0 4px 6px rgba(16, 185, 129, 0.3)' : 'none',
                }}
              >
                {option.label}
              </button>
            ))}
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

        {/* No Data Warning */}
        {!hasData && !loading && (
          <div className="mb-6 bg-amber-500/10 border border-amber-500/30 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <span className="text-3xl">⚠️</span>
              <div>
                <h3 className="text-lg font-semibold text-amber-400 mb-1">No Data Available</h3>
                <p className="text-slate-400 text-sm">
                  No closed won deals found for the selected segment ({SEGMENT_OPTIONS.find(o => o.value === segment)?.label}).
                  Make sure HubSpot API is configured and deals exist in the Enterprise/Velocity pipelines.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Grid */}
        {hasData && (
          <div className="space-y-6">
            {/* Top Row - Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <CustomerCountWidget data={data} onUpdateCustomer={handleUpdateCustomer} />
              <RevenueWidget data={data} />
              <div className="space-y-4">
                <CustomerSegmentationWidget data={data} onUpdateCustomer={handleUpdateCustomer} enterpriseThreshold={enterpriseThreshold} />
                <AvgDealSizeWidget data={data} onUpdateCustomer={handleUpdateCustomer} enterpriseThreshold={enterpriseThreshold} />
              </div>
            </div>

            {/* Theater Split - Full Width */}
            <TheaterWidget data={data} onUpdateCustomer={handleUpdateCustomer} enterpriseThreshold={enterpriseThreshold} activeTab={segment} closeCycleData={closeCycleData} />

            {/* Top Customers Table - Top 20 */}
            <TopCustomersWidget data={data} onUpdateCustomer={handleUpdateCustomer} topN={20} />

            {/* Revenue by Industry */}
            <GrowthTrendWidget data={data} onUpdateCustomer={handleUpdateCustomer} activeTab={segment} closeCycleData={closeCycleData} />

            {/* Revenue by Region - with drill-down for US states, LATAM, Europe */}
            <RevenueByRegionWidget data={data} onUpdateCustomer={handleUpdateCustomer} activeTab={segment} closeCycleData={closeCycleData} />

            {/* GTM Analysis Row - Industry x Theater */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <IndustryTheaterWidget data={data} onUpdateCustomer={handleUpdateCustomer} />
              {/* Note: MultiDealCustomersWidget (Expansion Analysis) removed per user request */}
              <div className="col-span-1"></div>
            </div>

            {/* ICP Analysis - Full Width */}
            <ICPAnalysisWidget data={data} onUpdateCustomer={handleUpdateCustomer} enterpriseThreshold={enterpriseThreshold} />
          </div>
        )}

        {/* Loading State */}
        {loading && !hasData && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
            <p className="mt-4 text-slate-400">Loading data from HubSpot...</p>
          </div>
        )}
      </main>
    </>
  );
}
