import React from 'react';

interface ElementListProps {
  count: number;
  loading: boolean;
}

/**
 * Display panel showing count of tagged DOM elements.
 */
export function ElementList({ count, loading }: ElementListProps) {
  return (
    <div className="element-list">
      <h3 className="element-list-header">🏷️ Tagged Elements</h3>
      <div className="element-list-content">
        {loading ? (
          <span className="loading">
            <span className="loading-spinner"></span>
            Loading...
          </span>
        ) : (
          <>
            <span className="element-count">{count}</span>
            <span className="element-label">elements tagged with</span>
            <code className="element-code">data-claw-id</code>
          </>
        )}
      </div>
    </div>
  );
}