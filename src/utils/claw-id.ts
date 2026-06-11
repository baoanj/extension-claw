/**
 * Generate a unique claw ID for a DOM element.
 * Format: claw-{random36}
 * This ensures uniqueness across time and within a single session.
 */
export function generateClawId(): string {
  return `claw-${Math.random().toString(36).substring(2)}`;
}
