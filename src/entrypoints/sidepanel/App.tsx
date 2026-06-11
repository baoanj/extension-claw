import React, { useState, useEffect, useCallback } from 'react';
import { CodeEditor } from '@/components/CodeEditor';
import { OutputPanel } from '@/components/OutputPanel';
import { ElementList } from '@/components/ElementList';

/**
 * Check if a URL is a supported page for content script injection.
 * chrome://, edge://, about:, chrome-extension:// pages are not supported.
 */
function isSupportedUrl(url: string | undefined): boolean {
  if (!url) return false;
  const unsupportedPrefixes = [
    'chrome://',
    'edge://',
    'about:',
    'chrome-extension://',
    'devtools://',
    'chrome-search://',
  ];
  return !unsupportedPrefixes.some(prefix => url.startsWith(prefix));
}

/**
 * Extract a short display name from a URL.
 */
function getShortUrl(url: string | undefined): string {
  if (!url) return '';
  try {
    const u = new URL(url);
    return u.hostname + (u.pathname !== '/' ? u.pathname : '');
  } catch {
    return url;
  }
}

/**
 * Main side panel application component.
 * Tracks the current active tab and updates context when switching tabs.
 */
export default function App() {
  const [code, setCode] = useState<string>('');
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [taggedCount, setTaggedCount] = useState(0);
  const [countLoading, setCountLoading] = useState(true);
  const [currentTabId, setCurrentTabId] = useState<number | null>(null);
  const [currentTabUrl, setCurrentTabUrl] = useState<string>('');
  const [isSupportedPage, setIsSupportedPage] = useState(true);

  // Initialize: get current tab on mount
  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      if (tab?.id) {
        setCurrentTabId(tab.id);
        setCurrentTabUrl(tab.url || '');
        setIsSupportedPage(isSupportedUrl(tab.url));
      }
    });
  }, []);

  // Listen for Tab activation (switching tabs)
  useEffect(() => {
    const handleTabActivated = (activeInfo: chrome.tabs.TabActiveInfo) => {
      // Update tab ID and fetch tab details
      chrome.tabs.get(activeInfo.tabId).then((tab) => {
        setCurrentTabId(activeInfo.tabId);
        setCurrentTabUrl(tab.url || '');
        setIsSupportedPage(isSupportedUrl(tab.url));

        // Clear stale output from previous tab
        setOutput(null);
        setError(null);
      });
    };

    chrome.tabs.onActivated.addListener(handleTabActivated);
    return () => {
      chrome.tabs.onActivated.removeListener(handleTabActivated);
    };
  }, []);

  // Also listen for tab URL changes (navigation within same tab)
  useEffect(() => {
    const handleTabUpdated = (tabId: number, changeInfo: chrome.tabs.TabChangeInfo) => {
      // Only care about URL changes on the current tab
      if (tabId !== currentTabId) return;
      if (changeInfo.url) {
        setCurrentTabUrl(changeInfo.url);
        setIsSupportedPage(isSupportedUrl(changeInfo.url));

        // Clear stale output after navigation
        setOutput(null);
        setError(null);
      }
    };

    chrome.tabs.onUpdated.addListener(handleTabUpdated);
    return () => {
      chrome.tabs.onUpdated.removeListener(handleTabUpdated);
    };
  }, [currentTabId]);

  // Listen for script results from background
  useEffect(() => {
    const handleMessage = (msg: any) => {
      if (msg?.type === 'SCRIPT_RESULT_FORWARD') {
        setIsExecuting(false);
        if (msg.error) {
          setError(msg.error);
          setOutput(null);
        } else {
          setOutput(formatResult(msg.result));
          setError(null);
        }
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);
    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  // Fetch tagged elements count (auto-refreshes when tab changes)
  const fetchTaggedCount = useCallback(async () => {
    if (!currentTabId) return;

    setCountLoading(true);
    try {
      if (!isSupportedPage) {
        setTaggedCount(0);
        setCountLoading(false);
        return;
      }

      const response = await chrome.tabs.sendMessage(currentTabId, {
        type: 'GET_TAGGED_COUNT',
      });
      if (response?.count !== undefined) {
        setTaggedCount(response.count);
      }
    } catch {
      // Content script might not be loaded yet (e.g., page just opened)
      setTaggedCount(0);
    } finally {
      setCountLoading(false);
    }
  }, [currentTabId, isSupportedPage]);

  // Auto-fetch count when tab changes or page support status changes
  useEffect(() => {
    fetchTaggedCount();
  }, [fetchTaggedCount]);

  // Execute the user's script
  const handleExecute = async () => {
    if (!currentTabId || !code.trim() || !isSupportedPage) return;

    setIsExecuting(true);
    setOutput(null);
    setError(null);

    try {
      await chrome.runtime.sendMessage({
        type: 'EXECUTE_SCRIPT',
        tabId: currentTabId,
        code,
      });
    } catch (err: any) {
      setIsExecuting(false);
      setError(err?.message || 'Failed to send script');
    }
  };

  // Clear output
  const handleClear = () => {
    setOutput(null);
    setError(null);
  };

  // Refresh tagged count
  const handleRefresh = () => {
    fetchTaggedCount();
  };

  // Determine if execute button should be disabled
  const canExecute = currentTabId && code.trim() && isSupportedPage && !isExecuting;

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <h1>
          <span className="emoji">🦀</span>
          Claw Script Executor
        </h1>
        <p className="subtitle">
          {isSupportedPage && currentTabUrl
            ? `📄 ${getShortUrl(currentTabUrl)}`
            : !isSupportedPage
              ? '⚠️ This page does not support content scripts'
              : 'Execute JavaScript on any webpage'}
        </p>
      </header>

      {/* Unsupported page warning */}
      {!isSupportedPage && (
        <div className="unsupported-warning">
          <span className="warning-icon">⚠️</span>
          <span>This page (e.g. chrome://, edge://) cannot be injected with scripts.
            Switch to a regular web page to use Claw.</span>
        </div>
      )}

      {/* Code Editor */}
      <CodeEditor
        value={code}
        onChange={setCode}
        disabled={!isSupportedPage}
      />

      {/* Action Buttons */}
      <div className="btn-group">
        <button
          onClick={handleExecute}
          disabled={!canExecute}
          className="btn btn-primary"
        >
          {isExecuting ? (
            <>
              <span className="loading-spinner"></span>
              Executing...
            </>
          ) : (
            '▶ Execute'
          )}
        </button>
        <button
          onClick={handleClear}
          className="btn btn-secondary"
        >
          Clear
        </button>
      </div>

      {/* Output Panel */}
      <OutputPanel output={output} error={error} />

      {/* Element List */}
      {isSupportedPage && (
        <ElementList count={taggedCount} loading={countLoading} />
      )}

      {/* Refresh Button */}
      {isSupportedPage && (
        <button
          onClick={handleRefresh}
          className="btn-refresh"
        >
          ↻ Refresh element count
        </button>
      )}

      {/* Help Section */}
      <div className="help-section">
        <h3 className="help-title">📖 Quick Reference</h3>
        <ul className="help-list">
          <li><code>claw.get(id)</code> Get element by ID</li>
          <li><code>claw.getAll()</code> Get all tagged elements</li>
          <li><code>claw.query(sel)</code> CSS selector query</li>
          <li><code>claw.count()</code> Count tagged elements</li>
          <li><code>claw.findByText(text)</code> Find by text content</li>
          <li><code>claw.findByTag(tag)</code> Find by tag name</li>
        </ul>
      </div>
    </div>
  );
}

/**
 * Format the result for display.
 */
function formatResult(result: unknown): string {
  if (result === undefined) return 'undefined';
  if (result === null) return 'null';
  if (typeof result === 'object') {
    try {
      return JSON.stringify(result, null, 2);
    } catch {
      return String(result);
    }
  }
  return String(result);
}