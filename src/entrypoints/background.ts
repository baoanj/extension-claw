import type {
  ExecuteScriptMessage,
  ScriptResultMessage,
  ScriptResultForwardMessage,
  TaggedCountResultMessage,
  GetTaggedCountMessage,
} from '@/types/messages';

export default defineBackground(() => {
  // Enable side panel to open on action button click
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

  // Listen for messages from side panel and content scripts
  chrome.runtime.onMessage.addListener(
    (msg: any, sender, sendResponse) => {
      const msgType = msg?.type;

      switch (msgType) {
        // Side panel → Background → Content script: Execute user script
        case 'EXECUTE_SCRIPT': {
          const { tabId, code } = msg as ExecuteScriptMessage;
          chrome.tabs.sendMessage(tabId, {
            type: 'FORWARD_EXECUTE',
            code,
          });
          break;
        }

        // Side panel → Background → Content script: Get tagged elements count
        case 'GET_TAGGED_COUNT': {
          const { tabId } = msg as GetTaggedCountMessage;
          chrome.tabs.sendMessage(tabId, {
            type: 'GET_TAGGED_COUNT',
          }, (response: TaggedCountResultMessage) => {
            sendResponse(response);
          });
          return true; // Keep channel open for async response
        }

        // Content script → Background → Side panel: Script execution result
        case 'SCRIPT_RESULT': {
          const { tabId, result, error } = msg as ScriptResultMessage;
          // Forward result to side panel
          const forwardMsg: ScriptResultForwardMessage = {
            type: 'SCRIPT_RESULT_FORWARD',
            result,
            error,
          };
          // Broadcast to all extension pages (side panel)
          chrome.runtime.sendMessage(forwardMsg).catch(() => {
            // Side panel might not be open, ignore error
          });
          break;
        }

        // Content script → Background → Side panel: Tagged count result
        case 'TAGGED_COUNT_RESULT': {
          const { tabId, count } = msg as TaggedCountResultMessage;
          chrome.runtime.sendMessage({
            type: 'TAGGED_COUNT_RESULT',
            tabId,
            count,
          }).catch(() => {});
          break;
        }
      }
    }
  );
});