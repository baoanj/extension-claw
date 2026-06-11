// Message types for communication between extension components

/** Side panel → Background: Request to execute user script */
export interface ExecuteScriptMessage {
  type: 'EXECUTE_SCRIPT';
  tabId: number;
  code: string;
}

/** Background → Content script: Forward execute request */
export interface ForwardExecuteMessage {
  type: 'FORWARD_EXECUTE';
  code: string;
}

/** Content script → MAIN world: Execute code via postMessage */
export interface ClawExecuteMessage {
  type: 'CLAW_EXECUTE';
  code: string;
}

/** MAIN world → Content script: Script execution result via postMessage */
export interface ClawResultMessage {
  type: 'CLAW_RESULT';
  result?: unknown;
  error?: string;
}

/** Content script → Background: Script result */
export interface ScriptResultMessage {
  type: 'SCRIPT_RESULT';
  tabId: number;
  result?: unknown;
  error?: string;
}

/** Background → Side panel: Forward script result */
export interface ScriptResultForwardMessage {
  type: 'SCRIPT_RESULT_FORWARD';
  result?: unknown;
  error?: string;
}

/** Side panel → Background: Request tagged elements count */
export interface GetTaggedCountMessage {
  type: 'GET_TAGGED_COUNT';
  tabId: number;
}

/** Content script → Background: Tagged elements info */
export interface TaggedCountResultMessage {
  type: 'TAGGED_COUNT_RESULT';
  tabId: number;
  count: number;
}

/** Content script → Background: Tagging status update */
export interface TaggingStatusMessage {
  type: 'TAGGING_STATUS';
  tabId: number;
  status: 'idle' | 'tagging' | 'done';
  count: number;
}

/** Union type for all messages */
export type MessageType =
  | ExecuteScriptMessage
  | ForwardExecuteMessage
  | ClawExecuteMessage
  | ClawResultMessage
  | ScriptResultMessage
  | ScriptResultForwardMessage
  | GetTaggedCountMessage
  | TaggedCountResultMessage
  | TaggingStatusMessage;