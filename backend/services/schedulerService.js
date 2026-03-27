/**
 * Scheduler Service
 * Automatically refreshes dashboard data every 24 hours to ensure fresh data
 * without requiring manual refresh.
 */

import { clearCaches as clearHubSpotCaches } from './shared/hubspotUtils.js';
import { clearCache as clearChargebeeCache } from './chargebeeService.js';
import { getBookedRevenueDeals } from './bookedRevenueService.js';
import { getChurnedCustomersWithChargebee } from './churnService.js';
import { getDealsBySource, getDealsByStage, getCustomerSuccessDeals } from './enterpriseService.js';
import { getSdrStats, getSdrPipelineByStage } from './sdrService.js';

// Default refresh interval: 24 hours
const DEFAULT_REFRESH_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours in ms

// Store the interval ID so we can stop it if needed
let refreshIntervalId = null;
let lastRefreshTime = null;
let isRefreshing = false;

/**
 * Clear all service caches
 */
function clearAllCaches() {
  console.log('[Scheduler] Clearing all caches...');

  // Clear HubSpot utility caches
  clearHubSpotCaches();

  // Clear Chargebee cache
  clearChargebeeCache();

  console.log('[Scheduler] All caches cleared');
}

/**
 * Refresh all dashboard data by calling key endpoints with forceRefresh
 * This pre-warms the cache so the next user request is fast
 */
async function refreshAllData() {
  if (isRefreshing) {
    console.log('[Scheduler] Refresh already in progress, skipping...');
    return;
  }

  isRefreshing = true;
  const startTime = Date.now();
  console.log('[Scheduler] Starting automatic data refresh at', new Date().toISOString());

  try {
    // Clear all caches first
    clearAllCaches();

    // Refresh data in parallel where possible
    // Group 1: Booked Revenue and Churn (most frequently used)
    console.log('[Scheduler] Refreshing Booked Revenue and Churn data...');
    await Promise.all([
      getBookedRevenueDeals({ segment: 'all', forceRefresh: true }).catch(err => {
        console.error('[Scheduler] Error refreshing booked revenue (all):', err.message);
      }),
      getChurnedCustomersWithChargebee({ segment: 'all', timeFilter: 'last30Days', forceRefresh: true }).catch(err => {
        console.error('[Scheduler] Error refreshing churn (last30Days):', err.message);
      }),
    ]);

    // Group 2: Deal Pipeline data
    console.log('[Scheduler] Refreshing Deal Pipeline data...');
    await Promise.all([
      getDealsBySource({ segment: 'all', forceRefresh: true }).catch(err => {
        console.error('[Scheduler] Error refreshing deals by source:', err.message);
      }),
      getDealsByStage({ segment: 'all', forceRefresh: true }).catch(err => {
        console.error('[Scheduler] Error refreshing deals by stage:', err.message);
      }),
    ]);

    // Group 3: Customer Success
    console.log('[Scheduler] Refreshing Customer Success data...');
    await getCustomerSuccessDeals().catch(err => {
      console.error('[Scheduler] Error refreshing customer success deals:', err.message);
    });

    // Group 4: SDR Pipeline (if SDR data is used)
    console.log('[Scheduler] Refreshing SDR data...');
    await Promise.all([
      getSdrStats().catch(err => {
        console.error('[Scheduler] Error refreshing SDR stats:', err.message);
      }),
      getSdrPipelineByStage({ segment: 'all', forceRefresh: true }).catch(err => {
        console.error('[Scheduler] Error refreshing SDR pipeline:', err.message);
      }),
    ]);

    // Also refresh churn with other common time filters to pre-warm cache
    console.log('[Scheduler] Pre-warming additional churn time filters...');
    await Promise.all([
      getChurnedCustomersWithChargebee({ segment: 'all', timeFilter: 'all', forceRefresh: true }).catch(err => {
        console.error('[Scheduler] Error refreshing churn (all time):', err.message);
      }),
      getChurnedCustomersWithChargebee({ segment: 'all', timeFilter: 'currentFiscalYear', forceRefresh: true }).catch(err => {
        console.error('[Scheduler] Error refreshing churn (fiscal year):', err.message);
      }),
    ]);

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    lastRefreshTime = new Date();
    console.log(`[Scheduler] Automatic data refresh completed in ${duration}s at`, lastRefreshTime.toISOString());

  } catch (error) {
    console.error('[Scheduler] Error during automatic refresh:', error.message);
  } finally {
    isRefreshing = false;
  }
}

/**
 * Start the automatic refresh scheduler
 * @param {number} intervalMs - Refresh interval in milliseconds (default: 24 hours)
 */
export function startScheduler(intervalMs = DEFAULT_REFRESH_INTERVAL) {
  if (refreshIntervalId) {
    console.log('[Scheduler] Scheduler already running');
    return;
  }

  const intervalHours = (intervalMs / (60 * 60 * 1000)).toFixed(1);
  console.log(`[Scheduler] Starting automatic data refresh scheduler (every ${intervalHours} hours)`);

  // Run initial refresh after a short delay (let server fully start)
  setTimeout(() => {
    console.log('[Scheduler] Running initial data refresh...');
    refreshAllData();
  }, 30 * 1000); // 30 seconds after server start

  // Set up recurring refresh
  refreshIntervalId = setInterval(() => {
    refreshAllData();
  }, intervalMs);

  console.log(`[Scheduler] Next automatic refresh in ${intervalHours} hours`);
}

/**
 * Stop the automatic refresh scheduler
 */
export function stopScheduler() {
  if (refreshIntervalId) {
    clearInterval(refreshIntervalId);
    refreshIntervalId = null;
    console.log('[Scheduler] Automatic refresh scheduler stopped');
  }
}

/**
 * Get scheduler status
 */
export function getSchedulerStatus() {
  return {
    isRunning: !!refreshIntervalId,
    isRefreshing,
    lastRefreshTime: lastRefreshTime ? lastRefreshTime.toISOString() : null,
    nextRefreshIn: refreshIntervalId
      ? `${((DEFAULT_REFRESH_INTERVAL - (Date.now() - (lastRefreshTime?.getTime() || Date.now()))) / (60 * 60 * 1000)).toFixed(1)} hours`
      : null,
  };
}

/**
 * Manually trigger a refresh (useful for testing or admin endpoints)
 */
export async function triggerManualRefresh() {
  console.log('[Scheduler] Manual refresh triggered');
  await refreshAllData();
  return getSchedulerStatus();
}
