import React from 'react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

/**
 * Code editor component using textarea.
 * Users can write JavaScript code here to execute on the page.
 */
export function CodeEditor({ value, onChange, disabled }: CodeEditorProps) {
  return (
    <div className="code-editor">
      <label htmlFor="code-input" className="label">
        ✏️ JavaScript Code
      </label>
      <textarea
        id="code-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={`// Example: Get all tagged elements
const elements = claw.getAll();
console.log('Found', elements.length, 'elements');

// Return the count
return elements.length;`}
        spellCheck={false}
      />
    </div>
  );
}