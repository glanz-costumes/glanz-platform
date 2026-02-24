/**
 * HTTP Utilities - Resilient Fetching
 * 
 * Provides a fetch wrapper with built-in retry logic using exponential backoff.
 */

export interface RetryOptions {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  retryOn?: (response: Response | null, error: any) => boolean;
}

const DEFAULT_RETRY_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  initialDelay: 1000,
  maxDelay: 30000,
  retryOn: (response, error) => {
    // Retry on network errors
    if (error) return true;
    
    // Retry on 5xx errors (server errors)
    if (response && response.status >= 500) return true;
    
    // Retry on 429 (Too Many Requests)
    if (response && response.status === 429) return true;
    
    return false;
  }
};

/**
 * Fetch with exponential backoff retry logic
 */
export async function fetchWithRetry(
  url: string | URL | Request,
  init?: RequestInit,
  options: RetryOptions = {}
): Promise<Response> {
  const { maxRetries, initialDelay, maxDelay, retryOn } = {
    ...DEFAULT_RETRY_OPTIONS,
    ...options
  };

  let lastError: any = null;
  let lastResponse: Response | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      if (attempt > 0) {
        const delay = Math.min(initialDelay * Math.pow(2, attempt - 1), maxDelay);
        await new Promise(resolve => setTimeout(resolve, delay));
        console.log(`[HTTP] Retry attempt ${attempt} for ${url}`);
      }

      lastResponse = await fetch(url, init);
      
      if (!retryOn(lastResponse, null)) {
        return lastResponse;
      }
    } catch (error) {
      lastError = error;
      if (!retryOn(null, error) || attempt === maxRetries) {
        throw error;
      }
    }
  }

  if (lastResponse) return lastResponse;
  throw lastError || new Error(`Failed after ${maxRetries} retries`);
}
