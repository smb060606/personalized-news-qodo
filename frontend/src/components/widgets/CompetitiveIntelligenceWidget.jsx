import { useState, useEffect, useCallback } from 'react';
import { Widget } from './Widget';
import { fetchFilteredGongInsights, fetchGongInsightCalls, fetchGongCompanyCalls } from '../../services/api';
import { DrillDownModal } from '../DrillDownModal';
import { GongCallLink } from '../GongCallLink';

/**
 * Competitive Intelligence Widget
 * Shows competitor mentions from Gong call transcripts with drill-through to calls
 * @param {Object} props
 * @param {Array} props.customerData - Array of customer objects to filter insights by
 */
export function CompetitiveIntelligenceWidget({ customerData = [] }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAll, setShowAll] = useState(false);

  // Drill-through state
  const [selectedCompetitor, setSelectedCompetitor] = useState(null);
  const [companiesModalOpen, setCompaniesModalOpen] = useState(false);
  const [callsModalOpen, setCallsModalOpen] = useState(false);
  const [selectedCompanyForCalls, setSelectedCompanyForCalls] = useState(null);
  const [callsData, setCallsData] = useState([]);
  const [callsLoading, setCallsLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      // Extract company names from customer data for filtering
      const companyNames = customerData
        .map(c => c['Company name'])
        .filter(Boolean);
      const report = await fetchFilteredGongInsights(companyNames);
      setData(report);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [customerData]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle competitor row click - open companies modal
  const handleCompetitorClick = (competitor) => {
    setSelectedCompetitor(competitor);
    setCompaniesModalOpen(true);
  };

  // Handle company row click - load calls for that company with competitor filter
  const handleCompanyClick = async (companyRow) => {
    setSelectedCompanyForCalls(companyRow);
    setCallsLoading(true);
    setCallsModalOpen(true);

    try {
      // Fetch calls filtered by this company and competitor
      const result = await fetchGongInsightCalls({
        companyNames: [companyRow['Company name']],
        insightType: 'competitors',
        filter: selectedCompetitor.name,
      });
      setCallsData(result.calls || []);
    } catch (err) {
      console.error('Failed to load calls:', err);
      setCallsData([]);
    } finally {
      setCallsLoading(false);
    }
  };

  // Close modals
  const closeCompaniesModal = () => {
    setCompaniesModalOpen(false);
    setSelectedCompetitor(null);
  };

  const closeCallsModal = () => {
    setCallsModalOpen(false);
    setSelectedCompanyForCalls(null);
    setCallsData([]);
  };

  if (loading && !data) {
    return (
      <Widget title="Competitive Intelligence" subtitle="From Gong call transcripts" onRefresh={loadData} loading={loading}>
        <div style={{ padding: '40px', textAlign: 'center', color: '#111827' }}>
          Loading...
        </div>
      </Widget>
    );
  }

  if (error || !data) {
    return (
      <Widget title="Competitive Intelligence" subtitle="From Gong call transcripts" onRefresh={loadData} loading={loading}>
        <div style={{ padding: '40px', textAlign: 'center', color: '#111827' }}>
          <p style={{ marginBottom: '8px' }}>No Gong insights available yet.</p>
          <p style={{ fontSize: '12px' }}>Run the monthly batch job to generate insights.</p>
        </div>
      </Widget>
    );
  }

  // Calculate revenue for each competitor from the companies that mentioned them
  const competitorsWithRevenue = (data.competitors || []).map(competitor => {
    const companyCount = competitor.companies?.length || 0;
    const totalRevenue = (competitor.companies || []).reduce((sum, companyName) => {
      const customerInfo = customerData.find(c => c['Company name'] === companyName);
      return sum + (customerInfo?.['Total Amount'] || 0);
    }, 0);
    return { ...competitor, companyCount, totalRevenue };
  });

  // Sort by number of companies (descending)
  const competitors = competitorsWithRevenue.sort((a, b) => b.companyCount - a.companyCount);
  const displayCompetitors = showAll ? competitors : competitors.slice(0, 8);
  const maxCompanyCount = competitors.length > 0 ? Math.max(...competitors.map(c => c.companyCount)) : 0;

  // Format currency helper
  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  // Build companies data for modal
  const getCompaniesForCompetitor = () => {
    if (!selectedCompetitor) return [];

    // Get companies that mentioned this competitor
    return (selectedCompetitor.companies || []).map(companyName => {
      // Find company in customer data for revenue info
      const customerInfo = customerData.find(c => c['Company name'] === companyName);
      return {
        'Company name': companyName,
        'Total Amount': customerInfo?.['Total Amount'] || 0,
        'Number of Employees': customerInfo?.['Number of Employees'] || 0,
        'Clay Enriched Industry': customerInfo?.['Clay Enriched Industry'] || 'Unknown',
      };
    }).sort((a, b) => b['Total Amount'] - a['Total Amount']);
  };

  // Columns for companies modal
  const companiesColumns = [
    { header: 'Company', field: 'Company name' },
    { header: 'Industry', field: 'Clay Enriched Industry' },
    { header: 'Employees', field: 'Number of Employees', format: 'number', align: 'right' },
    { header: 'Revenue', field: 'Total Amount', format: 'currency', align: 'right' },
  ];

  // Columns for calls modal
  const callsColumns = [
    { header: 'Context', field: 'contextPreview' },
    { header: 'Matched Text', field: 'matchedText' },
  ];

  // Format calls data with preview
  const formattedCalls = callsData.map(call => ({
    ...call,
    contextPreview: call.context ? call.context.substring(0, 100) + '...' : 'No context',
  }));

  return (
    <>
      <Widget
        title="Competitive Intelligence"
        subtitle={`${data.totalCalls || 0} calls analyzed across ${data.totalCompanies || 0} companies`}
        onRefresh={loadData}
        loading={loading}
      >
        {competitors.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#111827' }}>
            No competitor mentions found in transcripts.
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {displayCompetitors.map((competitor, index) => {
                const percentage = maxCompanyCount > 0 ? (competitor.companyCount / maxCompanyCount) * 100 : 0;

                return (
                  <div
                    key={index}
                    onClick={() => handleCompetitorClick(competitor)}
                    style={{ cursor: 'pointer' }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.backgroundColor = '#f9fafb';
                      e.currentTarget.style.marginLeft = '-8px';
                      e.currentTarget.style.marginRight = '-8px';
                      e.currentTarget.style.paddingLeft = '8px';
                      e.currentTarget.style.paddingRight = '8px';
                      e.currentTarget.style.borderRadius = '6px';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.marginLeft = '0';
                      e.currentTarget.style.marginRight = '0';
                      e.currentTarget.style.paddingLeft = '0';
                      e.currentTarget.style.paddingRight = '0';
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: '4px',
                      fontSize: '13px',
                    }}>
                      <span style={{ fontWeight: '500', color: '#111827' }}>
                        {competitor.name}
                      </span>
                      <span style={{ color: '#111827' }}>
                        {competitor.companyCount} {competitor.companyCount === 1 ? 'company' : 'companies'}
                        {competitor.totalRevenue > 0 && (
                          <span style={{ marginLeft: '6px', fontSize: '11px', color: '#111827' }}>
                            ({formatCurrency(competitor.totalRevenue)})
                          </span>
                        )}
                      </span>
                    </div>
                    <div style={{
                      height: '8px',
                      backgroundColor: '#f3f4f6',
                      borderRadius: '4px',
                      overflow: 'hidden',
                    }}>
                      <div style={{
                        width: `${percentage}%`,
                        height: '100%',
                        backgroundColor: getCompetitorColor(index),
                        borderRadius: '4px',
                        transition: 'width 0.3s ease',
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{
              marginTop: '12px',
              fontSize: '11px',
              color: '#60a5fa',
              textAlign: 'center',
            }}>
              Click a competitor to see companies and Gong calls
            </div>

            {competitors.length > 8 && (
              <div style={{ marginTop: '12px', textAlign: 'center' }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowAll(!showAll);
                  }}
                  style={{
                    padding: '6px 12px',
                    backgroundColor: 'transparent',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    color: '#111827',
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.backgroundColor = '#f3f4f6';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  {showAll ? 'Show Less' : `Show All (${competitors.length})`}
                </button>
              </div>
            )}

            <div style={{
              marginTop: '16px',
              paddingTop: '12px',
              borderTop: '1px solid #f3f4f6',
              fontSize: '11px',
              color: '#111827',
            }}>
              Last updated: {data.generatedAt ? new Date(data.generatedAt).toLocaleDateString() : 'N/A'}
            </div>
          </>
        )}
      </Widget>

      {/* Companies Modal - Level 2 */}
      <DrillDownModal
        isOpen={companiesModalOpen}
        onClose={closeCompaniesModal}
        title={`Companies mentioning ${selectedCompetitor?.name || 'Competitor'}`}
        subtitle={`${selectedCompetitor?.count || 0} total mentions`}
        data={getCompaniesForCompetitor()}
        columns={companiesColumns}
        onRowClick={handleCompanyClick}
      />

      {/* Calls Modal - Level 3 */}
      {callsModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            onClick={closeCallsModal}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              backdropFilter: 'blur(4px)',
            }}
          />
          <div
            style={{
              position: 'relative',
              backgroundColor: '#1e293b',
              borderRadius: '12px',
              border: '1px solid #475569',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              width: '100%',
              maxWidth: '800px',
              maxHeight: '80vh',
              margin: '16px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '20px 24px',
                borderBottom: '1px solid #334155',
              }}
            >
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#ffffff', margin: 0 }}>
                  Gong Calls - {selectedCompanyForCalls?.['Company name']}
                </h2>
                <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>
                  Mentions of {selectedCompetitor?.name} • {callsData.length} call{callsData.length !== 1 ? 's' : ''}
                </p>
              </div>
              <button
                onClick={closeCallsModal}
                style={{
                  padding: '8px',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  color: '#94a3b8',
                }}
              >
                <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div style={{ overflow: 'auto', flex: 1, padding: '16px 24px' }}>
              {callsLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                  Loading calls...
                </div>
              ) : callsData.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                  No calls found for this company and competitor combination.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {callsData.map((call, index) => (
                    <div
                      key={index}
                      style={{
                        backgroundColor: '#334155',
                        borderRadius: '8px',
                        padding: '16px',
                        border: '1px solid #475569',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                        <div>
                          <span style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            backgroundColor: '#3b82f6',
                            color: '#ffffff',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: '500',
                            marginBottom: '8px',
                          }}>
                            {call.category || 'Competitor Mention'}
                          </span>
                          {call.matchedText && (
                            <p style={{ color: '#60a5fa', fontSize: '13px', fontWeight: '500', margin: 0 }}>
                              "{call.matchedText}"
                            </p>
                          )}
                        </div>
                        <GongCallLink callId={call.callId} />
                      </div>
                      {call.context && (
                        <p style={{
                          color: '#cbd5e1',
                          fontSize: '13px',
                          lineHeight: '1.5',
                          margin: 0,
                          backgroundColor: '#1e293b',
                          padding: '12px',
                          borderRadius: '6px',
                          maxHeight: '120px',
                          overflow: 'auto',
                        }}>
                          ...{call.context}...
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Color palette for competitor bars
function getCompetitorColor(index) {
  const colors = [
    '#ef4444', // red
    '#f97316', // orange
    '#eab308', // yellow
    '#22c55e', // green
    '#06b6d4', // cyan
    '#3b82f6', // blue
    '#8b5cf6', // violet
    '#ec4899', // pink
    '#6366f1', // indigo
    '#14b8a6', // teal
  ];
  return colors[index % colors.length];
}
