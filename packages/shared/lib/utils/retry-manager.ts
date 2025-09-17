/**
 * 重试管理器 - 智能模式
 * 根据错误类型智能选择重试策略
 */
export class RetryManager {
  private static readonly MAX_RETRIES = 3;
  private static readonly BASE_DELAY = 2000; // 基础延迟2秒
  private static readonly MAX_DELAY = 30000; // 最大延迟30秒

  /**
   * 带指数退避和智能策略的重试
   */
  static async retryWithBackoff<T>(
    fn: () => Promise<T>,
    options?: {
      maxRetries?: number;
      baseDelay?: number;
      context?: string;
      onRetry?: (attempt: number, error: any, delay: number) => void;
      onSuccess?: (attempt: number, result: T) => void;
    }
  ): Promise<T> {
    const maxRetries = options?.maxRetries || this.MAX_RETRIES;
    const baseDelay = options?.baseDelay || this.BASE_DELAY;
    const context = options?.context || 'Unknown';
    
    let lastError: any;
    let consecutiveFailures = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // 第一次尝试不延迟
        if (attempt > 0) {
          // 智能延迟计算
          const delay = this.calculateSmartDelay(attempt, baseDelay, lastError);
          
          console.log(`🔄 Retry attempt ${attempt}/${maxRetries} for ${context}, waiting ${Math.round(delay)}ms...`);
          
          if (options?.onRetry) {
            options.onRetry(attempt, lastError, delay);
          }

          await new Promise(resolve => setTimeout(resolve, delay));
        }

        // 执行函数
        const result = await fn();

        // 成功回调
        if (attempt > 0 && options?.onSuccess) {
          options.onSuccess(attempt, result);
        }

        if (attempt > 0) {
          console.log(`✅ ${context} succeeded after ${attempt} retries`);
        }

        return result;

      } catch (error) {
        lastError = error;
        consecutiveFailures++;

        // 错误分类和智能处理
        const errorType = this.classifyError(error);
        
        console.error(`❌ Attempt ${attempt + 1} failed for ${context}:`, errorType, (error as Error)?.message || error);

        // 检查是否应该立即重试
        if (this.shouldImmediateRetry(errorType)) {
          console.log(`⚡ Immediate retry for ${errorType}`);
          continue;
        }

        // 检查是否应该放弃重试
        if (this.shouldGiveUp(errorType, attempt)) {
          console.log(`🛑 Giving up on ${context} due to ${errorType}`);
          throw this.enhanceError(error, errorType, attempt);
        }

        // 如果是最后一次尝试，抛出错误
        if (attempt === maxRetries) {
          throw this.enhanceError(error, errorType, attempt);
        }
      }
    }

    throw lastError;
  }

  /**
   * 智能延迟计算
   */
  private static calculateSmartDelay(attempt: number, baseDelay: number, error: any): number {
    // 指数退避
    let delay = Math.min(baseDelay * Math.pow(2, attempt - 1), this.MAX_DELAY);
    
    // 根据错误类型调整延迟
    const errorType = this.classifyError(error);
    
    switch (errorType) {
      case 'network':
        // 网络错误：较长延迟
        delay *= 1.5;
        break;
      case 'rate_limit':
        // 限流：更长延迟
        delay *= 2;
        break;
      case 'timeout':
        // 超时：中等延迟
        delay *= 1.2;
        break;
      case 'not_found':
        // 找不到元素：较短延迟
        delay *= 0.5;
        break;
      default:
        // 其他错误：标准延迟
        break;
    }

    // 添加随机性，避免 thundering herd 问题
    const jitter = delay * 0.2 * Math.random();
    delay += jitter;

    return Math.min(delay, this.MAX_DELAY);
  }

  /**
   * 错误分类
   */
  private static classifyError(error: any): string {
    const message = (error?.message || '').toLowerCase();
    const name = (error?.name || '').toLowerCase();

    // 网络错误
    if (message.includes('network') || message.includes('fetch') || name.includes('network')) {
      return 'network';
    }

    // 限流错误
    if (message.includes('rate limit') || message.includes('too many requests') || 
        message.includes('frequency') || message.includes('请求过快')) {
      return 'rate_limit';
    }

    // 超时错误
    if (message.includes('timeout') || message.includes('time out')) {
      return 'timeout';
    }

    // 元素未找到
    if (message.includes('not found') || message.includes('element') || 
        message.includes('selector') || message.includes('xpath')) {
      return 'not_found';
    }

    // 权限错误
    if (message.includes('permission') || message.includes('access') || 
        message.includes('forbidden')) {
      return 'permission';
    }

    // 数据验证错误
    if (message.includes('validation') || message.includes('invalid') || 
        message.includes('format')) {
      return 'validation';
    }

    // 未知错误
    return 'unknown';
  }

  /**
   * 判断是否应该立即重试
   */
  private static shouldImmediateRetry(errorType: string): boolean {
    const immediateRetryTypes = ['not_found', 'timeout'];
    return immediateRetryTypes.includes(errorType);
  }

  /**
   * 判断是否应该放弃重试
   */
  private static shouldGiveUp(errorType: string, attempt: number): boolean {
    // 权限错误和验证错误立即放弃
    const giveUpTypes = ['permission', 'validation'];
    
    if (giveUpTypes.includes(errorType)) {
      return true;
    }

    // 限流错误在多次重试后放弃
    if (errorType === 'rate_limit' && attempt >= 2) {
      return true;
    }

    // 网络错误在多次重试后放弃
    if (errorType === 'network' && attempt >= 3) {
      return true;
    }

    return false;
  }

  /**
   * 增强错误信息
   */
  private static enhanceError(error: any, errorType: string, attempt: number): Error {
    const enhancedError = new Error(error?.message || 'Unknown error');
    
    enhancedError.name = `${errorType.toUpperCase()}Error`;
    enhancedError.stack = error?.stack;
    
    // 添加额外信息
    (enhancedError as any).errorType = errorType;
    (enhancedError as any).attempt = attempt;
    (enhancedError as any).originalError = error;

    return enhancedError;
  }

  /**
   * 条件重试 - 只在满足条件时重试
   */
  static async conditionalRetry<T>(
    condition: (error: any) => boolean,
    fn: () => Promise<T>,
    options?: {
      maxRetries?: number;
      baseDelay?: number;
      context?: string;
      onRetry?: (attempt: number, error: any, delay: number) => void;
    }
  ): Promise<T> {
    return this.retryWithBackoff(fn, {
      ...options,
      onRetry: (attempt, error, delay) => {
        if (!condition(error)) {
          throw error; // 不满足条件，直接抛出错误
        }
        options?.onRetry?.(attempt, error, delay);
      }
    });
  }

  /**
   * 并发重试 - 用于提高成功率
   */
  static async concurrentRetry<T>(
    fn: () => Promise<T>,
    options?: {
      maxConcurrent?: number;
      timeout?: number;
    }
  ): Promise<T> {
    const maxConcurrent = options?.maxConcurrent || 2;
    const timeout = options?.timeout || 10000;

    const promises: Promise<T>[] = [];
    
    for (let i = 0; i < maxConcurrent; i++) {
      promises.push(
        Promise.race([
          fn(),
          new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Concurrent retry timeout')), timeout)
          )
        ])
      );
    }

    try {
      // 等待任意一个成功
      return await Promise.race(promises);
    } catch (error) {
      // 如果都失败了，抛出最后一个错误
      throw error;
    }
  }

  /**
   * 获取重试统计信息
   */
  static getRetryStats(attempt: number, maxRetries: number): {
    attempt: number;
    maxRetries: number;
    progress: number;
    estimatedRemainingTime: number;
  } {
    const progress = attempt / maxRetries;
    const estimatedRemainingTime = this.calculateSmartDelay(
      attempt + 1, 
      this.BASE_DELAY, 
      null
    );

    return {
      attempt,
      maxRetries,
      progress,
      estimatedRemainingTime
    };
  }
}