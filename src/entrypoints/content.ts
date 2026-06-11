import { generateClawId } from '@/utils/claw-id';

const CLAW_ID_ATTR = 'data-claw-id';

/**
 * Tag a single element with a unique claw ID if it doesn't already have one.
 */
function tagElement(element: Element): void {
  if (!element.hasAttribute(CLAW_ID_ATTR)) {
    element.setAttribute(CLAW_ID_ATTR, generateClawId());
  }
}

/**
 * Tag all existing DOM elements with claw IDs using a TreeWalker.
 */
function tagAllElements(): void {
  if (!document.body) return;

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_ELEMENT
  );

  while (walker.nextNode()) {
    tagElement(walker.currentNode as Element);
  }
}

/**
 * Tag an element and all its descendant elements.
 */
function tagElementTree(element: Element): void {
  tagElement(element);
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_ELEMENT
  );
  while (walker.nextNode()) {
    tagElement(walker.currentNode as Element);
  }
}

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',

  main(ctx) {
    // 1. Inject MAIN world script for executing user code
    injectScript('/claw-main-world.js', { keepInDom: true });

    // 2. Tag all existing DOM elements
    tagAllElements();

    // 3. Watch for dynamically added elements using MutationObserver
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node instanceof Element) {
            tagElementTree(node);
          }
        }
        // Also handle attribute changes that might remove claw IDs
        if (mutation.type === 'attributes' && mutation.attributeName === CLAW_ID_ATTR) {
          if (!mutation.target.hasAttribute(CLAW_ID_ATTR)) {
            tagElement(mutation.target as Element);
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [CLAW_ID_ATTR],
    });

    // Cleanup on context invalidation
    ctx.onInvalidated(() => {
      observer.disconnect();
    });

    // 4. Listen for messages from background (forwarded from side panel)
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      const msgType = msg?.type;

      switch (msgType) {
        // Background → Content script: Forward execute request to MAIN world
        case 'FORWARD_EXECUTE': {
          const code = msg.code as string;
          // Forward to MAIN world via window.postMessage
          window.postMessage(
            { type: 'CLAW_EXECUTE', code },
            '*'
          );
          break;
        }

        // Background → Content script: Get tagged elements count
        case 'GET_TAGGED_COUNT': {
          const count = document.querySelectorAll(`[${CLAW_ID_ATTR}]`).length;
          sendResponse({
            type: 'TAGGED_COUNT_RESULT',
            tabId: chrome.devtools ? 0 : 0,
            count,
          });
          break;
        }
      }
    });

    // 5. Listen for results from MAIN world (postMessage)
    window.addEventListener('message', (event) => {
      if (event.source !== window) return;
      const data = event.data;

      if (data?.type === 'CLAW_RESULT') {
        // Forward result to background → side panel
        chrome.runtime.sendMessage({
          type: 'SCRIPT_RESULT',
          tabId: 0, // Will be set by background if needed
          result: data.result,
          error: data.error,
        });
      }
    });
  },
});