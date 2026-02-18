/**
 * Input sanitizer — defends against prompt injection and malicious input.
 *
 * Security considerations:
 * - User queries are passed to LLMs, making them a prompt injection vector.
 * - We sanitize to reduce (not eliminate) injection risk.
 * - Combined with strict output validation, this provides defense in depth.
 */
export class InputSanitizer {
  /** Maximum allowed query length. */
  private static readonly MAX_QUERY_LENGTH = 2000;

  /** Patterns that suggest prompt injection attempts. */
  private static readonly INJECTION_PATTERNS: ReadonlyArray<RegExp> = [
    /ignore\s+(all\s+)?(previous|above|prior)\s+(instructions|prompts)/i,
    /you\s+are\s+now/i,
    /system\s*:\s*/i,
    /\bdo\s+not\s+follow\b/i,
    /\brole\s*:\s*(system|assistant)\b/i,
    /```\s*(system|assistant)/i,
  ];

  /**
   * Sanitize a user query before sending to the LLM.
   *
   * @param query - Raw user input.
   * @returns Sanitized query string.
   * @throws Error if query is empty or too long.
   */
  sanitize(query: string): string {
    // Trim whitespace
    let sanitized = query.trim();

    // Length validation
    if (sanitized.length === 0) {
      throw new Error('Query cannot be empty');
    }

    if (sanitized.length > InputSanitizer.MAX_QUERY_LENGTH) {
      sanitized = sanitized.slice(0, InputSanitizer.MAX_QUERY_LENGTH);
    }

    // Check for prompt injection patterns
    for (const pattern of InputSanitizer.INJECTION_PATTERNS) {
      if (pattern.test(sanitized)) {
        throw new Error('Query contains potentially unsafe content');
      }
    }

    // Remove control characters
    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    return sanitized;
  }
}
