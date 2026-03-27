/**
 * Customer Success Dashboard
 * Dedicated dashboard for Customer Success pipeline (renewals & expansions)
 * and Churn Analytics
 */

import { useState } from 'react';
import { CustomerSuccessDeals } from '../widgets/CustomerSuccessDeals';
import { TopChurnedCustomersWidget } from '../widgets/TopChurnedCustomersWidget';
import { ChurnedByRegionWidget } from '../widgets/ChurnedByRegionWidget';
import { ChurnedByIndustryWidget } from '../widgets/ChurnedByIndustryWidget';
import { AllChurnedCustomersTable } from '../widgets/AllChurnedCustomersTable';

export function CustomerSuccessDashboard() {
  // State for dashboard-level refresh of churn widgets
  const [churnRefreshKey, setChurnRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleChurnRefresh = async () => {
    setIsRefreshing(true);
    setChurnRefreshKey(k => k + 1);
    // Brief delay to show the refresh animation
    setTimeout(() => setIsRefreshing(false), 500);
  };

  return (
    <>
      {/* Header */}
      <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-10">
        <div className="max-w-[1600px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <span className="text-3xl">🔄</span>
                Customer Success
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Renewals, expansions, retention tracking, and churn analytics
              </p>
            </div>
            {/* Refresh Button */}
            <button
              onClick={handleChurnRefresh}
              disabled={isRefreshing}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                fontWeight: '600',
                backgroundColor: isRefreshing ? '#475569' : '#10B981',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                cursor: isRefreshing ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s',
                opacity: isRefreshing ? 0.7 : 1,
              }}
              title="Refresh all churn data (bypasses cache)"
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
                style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }}
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-6 py-6 space-y-8">
        {/* Customer Success Pipeline Widget */}
        <section>
          <CustomerSuccessDeals key={`cs-${churnRefreshKey}`} forceRefresh={churnRefreshKey > 0} />
        </section>

        {/* Churn Analytics Section */}
        <section>
          {/* Section Header */}
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
              <span className="text-2xl">📉</span>
              Churn Analytics
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Customers who had closed won deals and subsequently cancelled their subscription
            </p>
          </div>

          {/* Row 1: Top 10 Churned + Churn by Region */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <TopChurnedCustomersWidget key={`top-${churnRefreshKey}`} forceRefresh={churnRefreshKey > 0} />
            <ChurnedByRegionWidget key={`region-${churnRefreshKey}`} forceRefresh={churnRefreshKey > 0} />
          </div>

          {/* Row 2: Churn by Industry */}
          <div className="mb-6">
            <ChurnedByIndustryWidget key={`industry-${churnRefreshKey}`} forceRefresh={churnRefreshKey > 0} />
          </div>

          {/* Row 3: All Churned Customers Table */}
          <div>
            <AllChurnedCustomersTable key={`table-${churnRefreshKey}`} forceRefresh={churnRefreshKey > 0} />
          </div>
        </section>
      </main>
    </>
  );
}
