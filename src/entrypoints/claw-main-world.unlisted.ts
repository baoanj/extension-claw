/**
 * MAIN world script - runs in the page's JavaScript context.
 * This script receives user code from the content script via postMessage
 * and executes it with access to the page's full JavaScript context.
 */

const CLAW_ID_ATTR = 'data-claw-id';

/**
 * Create the claw helper object that provides convenient DOM selection methods.
 */
function createClawHelper() {
  return {
    /**
     * Get a single element by its claw ID.
     */
    get: (id: string): Element | null => {
      return document.querySelector(`[${CLAW_ID_ATTR}="${id}"]`);
    },

    /**
     * Get all elements that have claw IDs.
     */
    getAll: (): NodeListOf<Element> => {
      return document.querySelectorAll(`[${CLAW_ID_ATTR}]`);
    },

    /**
     * Get elements by claw IDs (multiple).
     */
    getMany: (ids: string[]): Element[] => {
      return ids
        .map(id => document.querySelector(`[${CLAW_ID_ATTR}="${id}"]`))
        .filter((el): el is Element => el !== null);
    },

    /**
     * Query elements within the page using CSS selector.
     */
    query: (selector: string): NodeListOf<Element> => {
      return document.querySelectorAll(selector);
    },

    /**
     * Query a single element within the page using CSS selector.
     */
    queryOne: (selector: string): Element | null => {
      return document.querySelector(selector);
    },

    /**
     * Get the claw ID of an element.
     */
    getId: (element: Element): string | null => {
      return element.getAttribute(CLAW_ID_ATTR);
    },

    /**
     * Get the count of tagged elements.
     */
    count: (): number => {
      return document.querySelectorAll(`[${CLAW_ID_ATTR}]`).length;
    },

    /**
     * Find elements by tag name.
     */
    findByTag: (tagName: string): Element[] => {
      const result: Element[] = [];
      document.querySelectorAll(`[${CLAW_ID_ATTR}]`).forEach(el => {
        if (el.tagName.toLowerCase() === tagName.toLowerCase()) {
          result.push(el);
        }
      });
      return result;
    },

    /**
     * Find elements that contain specific text.
     */
    findByText: (text: string, exact = false): Element[] => {
      const result: Element[] = [];
      document.querySelectorAll(`[${CLAW_ID_ATTR}]`).forEach(el => {
        const content = el.textContent || '';
        if (exact ? content === text : content.includes(text)) {
          result.push(el);
        }
      });
      return result;
    },
  };
}

export default defineUnlistedScript(() => {
  // Listen for execute requests from content script
  window.addEventListener('message', (event) => {
    // Only accept messages from same window
    if (event.source !== window) return;

    const data = event.data;
    if (data?.type !== 'CLAW_EXECUTE') return;

    const code = data.code as string;

    try {
      // Create the claw helper
      const claw = createClawHelper();

      // Execute user code using Function constructor
      // This runs in the page's context with full access to page variables
      const fn = new Function('claw', code);
      const result = fn(claw);

      // Handle async results
      if (result instanceof Promise) {
        result
          .then((resolvedResult) => {
            window.postMessage(
              { type: 'CLAW_RESULT', result: resolvedResult },
              '*'
            );
          })
          .catch((error) => {
            window.postMessage(
              { type: 'CLAW_RESULT', error: error?.message || String(error) },
              '*'
            );
          });
      } else {
        // Sync result
        window.postMessage({ type: 'CLAW_RESULT', result }, '*');
      }
    } catch (error: any) {
      // Execution error
      window.postMessage(
        {
          type: 'CLAW_RESULT',
          error: error?.message || String(error),
        },
        '*'
      );
    }
  });
});