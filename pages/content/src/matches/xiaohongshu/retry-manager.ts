export class RetryManager {
  private static readonly DEFAULT_CONFIG = {
    maxRetries: 3,
    baseDelay: 1000,
    maxDelay: 10000,
    backoffFactor: 2,
  };

  static async retryWithBackoff<T>(
    fn: () => Promise<T>,
    config: Partial<typeof this.DEFAULT_CONFIG> = {}
  ): Promise<T> {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    let lastError: Error;

    for (let attempt = 1; attempt <= finalConfig.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        console.warn(`Attempt ${attempt} failed:`, lastError.message);
        
        if (attempt === finalConfig.maxRetries) {
          throw lastError;
        }

        const delay = Math.min(
          finalConfig.baseDelay * Math.pow(finalConfig.backoffFactor, attempt - 1),
          finalConfig.maxDelay
        );

        console.log(`Retrying in ${delay}ms...`);
        await this.delay(delay);
      }
    }

    throw lastError!;
  }

  static async retryWithCondition<T>(
    fn: () => Promise<T>,
    condition: (error: Error) => boolean,
    config: Partial<typeof this.DEFAULT_CONFIG> = {}
  ): Promise<T> {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    let lastError: Error;

    for (let attempt = 1; attempt <= finalConfig.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        if (!condition(lastError) || attempt === finalConfig.maxRetries) {
          throw lastError;
        }

        const delay = Math.min(
          finalConfig.baseDelay * Math.pow(finalConfig.backoffFactor, attempt - 1),
          finalConfig.maxDelay
        );

        console.log(`Retrying in ${delay}ms...`);
        await this.delay(delay);
      }
    }

    throw lastError!;
  }

  static async retryWithJitter<T>(
    fn: () => Promise<T>,
    config: Partial<typeof this.DEFAULT_CONFIG> = {}
  ): Promise<T> {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    let lastError: Error;

    for (let attempt = 1; attempt <= finalConfig.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        if (attempt === finalConfig.maxRetries) {
          throw lastError;
        }

        const baseDelay = Math.min(
          finalConfig.baseDelay * Math.pow(finalConfig.backoffFactor, attempt - 1),
          finalConfig.maxDelay
        );

        // 添加随机抖动以避免同步重试
        const jitter = Math.random() * baseDelay * 0.1;
        const delay = baseDelay + jitter;

        console.log(`Retrying in ${Math.round(delay)}ms...`);
        await this.delay(delay);
      }
    }

    throw lastError!;
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async createCircuitBreaker<T>(
    fn: () => Promise<T>,
    config: {
      failureThreshold?: number;
      resetTimeout?: number;
      monitoringPeriod?: number;
    } = {}
  ) {
    const { 
      failureThreshold = 5, 
      resetTimeout = 60000, 
      monitoringPeriod = 60000 
    } = config;

    let state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
    let failures = 0;
    let lastFailureTime = 0;
    let nextAttemptTime = 0;

    return async (): Promise<T> => {
      const now = Date.now();

      // 重置计数器如果监控期已过
      if (now - lastFailureTime > monitoringPeriod) {
        failures = 0;
      }

      // 检查断路器状态
      if (state === 'OPEN') {
        if (now < nextAttemptTime) {
          throw new Error('Circuit breaker is OPEN');
        } else {
          state = 'HALF_OPEN';
        }
      }

      try {
        const result = await fn();
        
        // 成功时重置状态
        if (state === 'HALF_OPEN') {
          state = 'CLOSED';
          failures = 0;
        }
        
        return result;
      } catch (error) {
        failures++;
        lastFailureTime = now;

        if (failures >= failureThreshold) {
          state = 'OPEN';
          nextAttemptTime = now + resetTimeout;
        }

        throw error;
      }
    };
  }
}