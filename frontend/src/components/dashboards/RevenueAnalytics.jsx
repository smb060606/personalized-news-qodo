import { useEffect, useState } from 'react';
import { useCustomerData } from '../../hooks/useCustomerData';
import { DATASET_TYPES, isEnterpriseView, ENTERPRISE_THRESHOLDS } from '../../services/api';
import { TabDropdown } from '../TabDropdown';
import { CustomerCountWidget } from '../widgets/CustomerCountWidget';
import { RevenueWidget } from '../widgets/RevenueWidget';
import { RevenueByRegionWidget } from '../widgets/RevenueByRegionWidget';
import { GrowthTrendWidget } from '../widgets/GrowthTrendWidget';
import { TopCustomersWidget } from '../widgets/TopCustomersWidget';
import { CustomerSegmentationWidget } from '../widgets/CustomerSegmentationWidget';
import { TheaterWidget } from '../widgets/TheaterWidget';
import { AvgDealSizeWidget } from '../widgets/AvgDealSizeWidget';
import { IndustryTheaterWidget } from '../widgets/IndustryTheaterWidget';
import { MultiDealCustomersWidget } from '../widgets/MultiDealCustomersWidget';
import { ICPAnalysisWidget } from '../widgets/ICPAnalysisWidget';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Helper to check if tab is a sales-assisted variant
const isSalesAssistedTab = (tabId) =>
  tabId === DATASET_TYPES.SALES_ASSISTED || tabId === DATASET_TYPES.ENTERPRISE_SALES_ASSISTED;

// Map dataset type to close cycle segment parameter
const getCloseCycleSegment = (activeTab) => {
  if (isEnterpriseView(activeTab)) return 'enterprise';
  if (activeTab === DATASET_TYPES.SALES_ASSISTED) return 'all';
  if (activeTab === DATASET_TYPES.SELF_SERVE) return 'all';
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

export function RevenueAnalytics({ enterpriseThreshold = ENTERPRISE_THRESHOLDS.THRESHOLD_5000 }) {
  // Default to Enterprise Sales Assisted
  const [activeTab, setActiveTab] = useState(DATASET_TYPES.ENTERPRISE_SALES_ASSISTED);
  const { data, loading, error, hasData, lastUpdated, refreshData, updateCustomer } = useCustomerData(activeTab, enterpriseThreshold);
  const [closeCycleData, setCloseCycleData] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Fetch close cycle data once for all widgets that need it
  const fetchCloseCycleData = async (forceRefresh = false) => {
    try {
      const segment = getCloseCycleSegment(activeTab);
      const refreshParam = forceRefresh ? '&refresh=true' : '';
      const response = await fetch(`${API_BASE}/api/enterprise/close-cycle-analytics?segment=${segment}${refreshParam}`);
      if (response.ok) {
        const result = await response.json();
        setCloseCycleData(result);
      }
    } catch (err) {
      console.error('Failed to fetch close cycle data:', err);
    }
  };

  useEffect(() => {
    fetchCloseCycleData();
  }, [activeTab]);

  // Force refresh all data
  const handleForceRefresh = async () => {
    setIsRefreshing(true);
    await refreshData();
    await fetchCloseCycleData(true);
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
                <span className="text-3xl">🐰</span>
                Booked Revenue Analysis
              </h1>
              {hasData && (
                <p className="text-slate-400 text-sm mt-1">
                  {data.length} companies {lastUpdated && `• Last updated: ${formatTimestamp(lastUpdated)}`}
                </p>
              )}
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
              title="Refresh data (bypasses cache)"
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

          {/* Tab Navigation */}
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
            {/* All Deals - Simple Tab */}
            <button
              onClick={() => setActiveTab(DATASET_TYPES.ALL)}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '600',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s',
                backgroundColor: activeTab === DATASET_TYPES.ALL ? '#10B981' : '#334155',
                color: activeTab === DATASET_TYPES.ALL ? '#ffffff' : '#94a3b8',
                boxShadow: activeTab === DATASET_TYPES.ALL ? '0 4px 6px rgba(16, 185, 129, 0.3)' : 'none',
              }}
            >
              All Deals
            </button>

            {/* Sales Assisted - Dropdown */}
            <TabDropdown
              label="Sales Assisted"
              enterpriseValue={DATASET_TYPES.ENTERPRISE_SALES_ASSISTED}
              allValue={DATASET_TYPES.SALES_ASSISTED}
              activeTab={activeTab}
              onSelect={setActiveTab}
            />

            {/* Self-Serve - Dropdown */}
            <TabDropdown
              label="Self-Serve"
              enterpriseValue={DATASET_TYPES.ENTERPRISE_SELF_SERVE}
              allValue={DATASET_TYPES.SELF_SERVE}
              activeTab={activeTab}
              onSelect={setActiveTab}
            />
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
                  {activeTab === DATASET_TYPES.ALL
                    ? 'No data available. Please ensure CSV data files are deployed.'
                    : isEnterpriseView(activeTab)
                    ? `No enterprise customers (${enterpriseThreshold.toLocaleString()}+ employees) found in the ${isSalesAssistedTab(activeTab) ? 'Sales Assisted' : 'Self Serve'} dataset.`
                    : `No ${isSalesAssistedTab(activeTab) ? 'Sales Assisted' : 'Self Serve'} data available.`}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Grid */}
        {hasData && (
          <div className="space-y-6">
            {/* Top Row - Key Metrics */}
            {/* For enterprise tabs: hide CustomerSegmentationWidget since all customers are enterprise */}
            {isEnterpriseView(activeTab) ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <CustomerCountWidget data={data} onUpdateCustomer={updateCustomer} />
                <RevenueWidget data={data} hideTop20Metric={activeTab === DATASET_TYPES.TOP_20_ENTERPRISE} />
                <AvgDealSizeWidget data={data} onUpdateCustomer={updateCustomer} enterpriseThreshold={enterpriseThreshold} />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <CustomerCountWidget data={data} onUpdateCustomer={updateCustomer} />
                <RevenueWidget data={data} />
                <div className="space-y-4">
                  <CustomerSegmentationWidget data={data} onUpdateCustomer={updateCustomer} enterpriseThreshold={enterpriseThreshold} />
                  <AvgDealSizeWidget data={data} onUpdateCustomer={updateCustomer} enterpriseThreshold={enterpriseThreshold} />
                </div>
              </div>
            )}

            {/* Theater Split - Full Width */}
            <TheaterWidget data={data} onUpdateCustomer={updateCustomer} enterpriseThreshold={enterpriseThreshold} activeTab={activeTab} closeCycleData={closeCycleData} />

            {/* Top Customers Table */}
            <TopCustomersWidget data={data} onUpdateCustomer={updateCustomer} />

            {/* Revenue by Industry & Country - below Top 10 */}
            <GrowthTrendWidget data={data} onUpdateCustomer={updateCustomer} activeTab={activeTab} closeCycleData={closeCycleData} />

            {/* Revenue by Region - with drill-down for US states, LATAM, Europe */}
            <RevenueByRegionWidget data={data} onUpdateCustomer={updateCustomer} activeTab={activeTab} closeCycleData={closeCycleData} />

            {/* GTM Analysis Row - Industry×Theater before Expansion */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <IndustryTheaterWidget data={data} onUpdateCustomer={updateCustomer} />
              <MultiDealCustomersWidget data={data} onUpdateCustomer={updateCustomer} />
            </div>

            {/* ICP Analysis - Full Width (hidden for enterprise since all are same segment) */}
            {!isEnterpriseView(activeTab) && (
              <ICPAnalysisWidget data={data} onUpdateCustomer={updateCustomer} enterpriseThreshold={enterpriseThreshold} />
            )}

          </div>
        )}

        {/* Loading State */}
        {loading && !hasData && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
            <p className="mt-4 text-slate-400">Loading data...</p>
          </div>
        )}
      </main>
    </>
  );
}
