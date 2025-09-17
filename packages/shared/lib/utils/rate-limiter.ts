/**
 * 请求频率控制器 - 标准版
 * 用于控制对小红书的请求频率，防止被限流
 */
export class RateLimiter {
  private requestTimes: number[] = [];
  private readonly maxRequestsPerMinute = 15; // 每分钟最多15次请求（标准版）
  private readonly maxRequestsPerHour = 300;  // 每小时最多300次请求
  private readonly minInterval = 2000;       // 最小间隔2秒

  /**
   * 检查是否可以发起请求
   */
  async canMakeRequest(): Promise<boolean> {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    const oneHourAgo = now - 3600000;

    // 清理旧记录
    this.requestTimes = this.requestTimes.filter(time => time > oneHourAgo);

    // 检查分钟限制
    const recentRequests = this.requestTimes.filter(time => time > oneMinuteAgo);
    if (recentRequests.length >= this.maxRequestsPerMinute) {
      return false;
    }

    // 检查小时限制
    if (this.requestTimes.length >= this.maxRequestsPerHour) {
      return false;
    }

    // 检查最小间隔
    const lastRequest = this.requestTimes[this.requestTimes.length - 1];
    if (lastRequest && (now - lastRequest) < this.minInterval) {
      return false;
    }

    return true;
  }

  /**
   * 记录请求
   */
  recordRequest(): void {
    this.requestTimes.push(Date.now());
  }

  /**
   * 获取下次可请求时间
   */
  getNextAvailableTime(): number {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    const oneHourAgo = now - 3600000;

    // 检查分钟限制
    const recentRequests = this.requestTimes.filter(time => time > oneMinuteAgo);
    if (recentRequests.length >= this.maxRequestsPerMinute) {
      const earliestRequest = Math.min(...recentRequests);
      return earliestRequest + 60000 - now;
    }

    // 检查小时限制
    if (this.requestTimes.length >= this.maxRequestsPerHour) {
      const earliestRequest = Math.min(...this.requestTimes);
      return earliestRequest + 3600000 - now;
    }

    // 检查最小间隔
    const lastRequest = this.requestTimes[this.requestTimes.length - 1];
    if (lastRequest) {
      const timeSinceLastRequest = now - lastRequest;
      if (timeSinceLastRequest < this.minInterval) {
        return this.minInterval - timeSinceLastRequest;
      }
    }

    return 0;
  }

  /**
   * 等待直到可以发起请求
   */
  async waitForAvailable(): Promise<void> {
    while (!(await this.canMakeRequest())) {
      const waitTime = this.getNextAvailableTime();
      if (waitTime > 0) {
        // 添加随机延迟，避免规律性请求
        const randomDelay = Math.random() * 1000;
        const totalWait = waitTime + randomDelay;
        
        console.log(`⏳ Rate limit reached, waiting ${Math.round(totalWait)}ms...`);
        await new Promise(resolve => setTimeout(resolve, totalWait));
      }
    }
  }

  /**
   * 智能延迟 - 根据请求类型调整延迟
   */
  async smartDelay(requestType: 'page' | 'click' | 'scroll' | 'extract'): Promise<void> {
    let baseDelay: number;
    
    switch (requestType) {
      case 'page':
        baseDelay = 3000 + Math.random() * 2000; // 3-5秒
        break;
      case 'click':
        baseDelay = 1500 + Math.random() * 1500; // 1.5-3秒
        break;
      case 'scroll':
        baseDelay = 1000 + Math.random() * 1000; // 1-2秒
        break;
      case 'extract':
        baseDelay = 2000 + Math.random() * 1000; // 2-3秒
        break;
      default:
        baseDelay = 2000;
    }

    // 等待频率限制
    await this.waitForAvailable();
    
    // 应用智能延迟
    await new Promise(resolve => setTimeout(resolve, baseDelay));
    
    // 记录请求
    this.recordRequest();
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    requestsInLastMinute: number;
    requestsInLastHour: number;
    totalRequests: number;
    nextAvailableIn: number;
  } {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    const oneHourAgo = now - 3600000;

    const requestsInLastMinute = this.requestTimes.filter(time => time > oneMinuteAgo).length;
    const requestsInLastHour = this.requestTimes.filter(time => time > oneHourAgo).length;
    const nextAvailableIn = this.getNextAvailableTime();

    return {
      requestsInLastMinute,
      requestsInLastHour,
      totalRequests: this.requestTimes.length,
      nextAvailableIn
    };
  }

  /**
   * 重置计数器
   */
  reset(): void {
    this.requestTimes = [];
    console.log('🔄 Rate limiter reset');
  }

  /**
   * 检查是否被限流
   */
  isRateLimited(): boolean {
    return !(this.canMakeRequest());
  }
}