import React from 'react';

interface OutputPanelProps {
  output: string | null;
  error: string | null;
}

/**
 * Display panel showing script execution results or errors.
 */
export function OutputPanel({ output, error }: OutputPanelProps) {
  if (!output && !error) {
    return null;
  }

  return (
    <div className="output-panel">
      <h3 className="output-header">
        {error ? '❌ Error' : '✅ Output'}
      </h3>
      <div className={`output-content ${error ? 'output-error' : 'output-success'}`}>
        {error || output}
      </div>
    </div>
  );
}