/**
 * StreamMind AI — Background Service Worker (Manifest V3).
 *
 * Responsibilities:
 * - Extension lifecycle management.
 * - Message passing between popup and content scripts. 
 * - Future: caching, background sync, notifications.
 *
 * Note: Service workers in Manifest V3 are event-driven.
 * They can be terminated at any time, so avoid persistent state here.
 */

// Extension installed
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[StreamMind] Extension installed');
  } else if (details.reason === 'update') {
    console.log(`[StreamMind] Extension updated to v${chrome.runtime.getManifest().version}`);
  }
});

// Message handler for future inter-component communication
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'HEALTH_CHECK') {
    sendResponse({ status: 'ok', version: chrome.runtime.getManifest().version });
    return true;
  }

  // Future message types:
  // - CACHE_RECOMMENDATIONS
  // - CLEAR_CACHE
  // - SYNC_PREFERENCES

  return false;
});

export {};
