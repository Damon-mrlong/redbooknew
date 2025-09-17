import { getRandomInt, getRandomFloat } from "./helpers.js";

/**
 * 人类行为模拟器 - 模拟真实用户行为模式
 */
export class HumanBehaviorSimulator {
  private mean: number;
  private stdDev: number;
  private minDelay: number;
  private maxDelay: number;

  /**
   * 创建人类行为模拟器实例
   * @param mean 平均延迟时间（毫秒）
   * @param stdDev 标准差
   * @param minDelay 最小延迟时间
   * @param maxDelay 最大延迟时间
   */
  constructor(mean = 1500, stdDev = 500, minDelay = 500, maxDelay = 5000) {
    this.mean = mean;
    this.stdDev = stdDev;
    this.minDelay = minDelay;
    this.maxDelay = maxDelay;
  }

  /**
   * Box-Muller变换生成正态分布随机数
   * @returns 正态分布的随机数
   */
  private boxMullerTransform(): number {
    let u = 0, v = 0;
    while(u === 0) u = Math.random(); // 避免log(0)
    while(v === 0) v = Math.random();
    
    const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    return z;
  }

  /**
   * 生成人类行为延迟时间
   * @returns 延迟时间（毫秒）
   */
  public async humanDelay(): Promise<number> {
    // 使用Box-Muller变换生成正态分布延迟
    let delay = this.boxMullerTransform() * this.stdDev + this.mean;
    
    // 确保延迟在合理范围内
    delay = Math.max(this.minDelay, Math.min(this.maxDelay, delay));
    
    return new Promise(resolve => {
      setTimeout(resolve, delay);
    });
  }

  /**
   * 模拟人类滚动行为
   * @param scrollContainer 滚动容器元素
   * @param targetScrollY 目标滚动位置
   * @param steps 滚动步数
   */
  public async humanScroll(
    scrollContainer: Element,
    targetScrollY: number,
    steps: number = 10
  ): Promise<void> {
    const startY = scrollContainer.scrollTop;
    const distance = targetScrollY - startY;
    const stepSize = distance / steps;

    for (let i = 0; i < steps; i++) {
      const currentY = startY + (stepSize * (i + 1));
      
      // 使用平滑滚动
      scrollContainer.scrollTo({
        top: currentY,
        behavior: "smooth"
      });

      // 随机延迟模拟人类滚动节奏
      const delay = getRandomInt(100, 300);
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    // 最终滚动到精确位置
    scrollContainer.scrollTop = targetScrollY;
  }

  /**
   * 模拟鼠标移动
   * @param element 目标元素
   */
  public async humanMouseMove(element: Element): Promise<void> {
    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // 创建鼠标移动事件
    const mouseMoveEvent = new MouseEvent("mousemove", {
      clientX: centerX,
      clientY: centerY,
      bubbles: true,
      cancelable: true,
      view: window
    });

    element.dispatchEvent(mouseMoveEvent);
    
    // 短暂延迟模拟鼠标悬停
    await new Promise(resolve => setTimeout(resolve, getRandomInt(100, 500)));
  }

  /**
   * 模拟阅读时间
   * @param textLength 文本长度
   * @returns 阅读时间（毫秒）
   */
  public simulateReadingTime(textLength: number): Promise<number> {
    // 假设人类阅读速度为每分钟200-300字
    const minReadingSpeed = 200;
    const maxReadingSpeed = 300;
    const readingSpeed = getRandomInt(minReadingSpeed, maxReadingSpeed);
    
    // 计算基础阅读时间（毫秒）
    const baseTime = (textLength / readingSpeed) * 60 * 1000;
    
    // 添加随机变化（±20%）
    const variation = baseTime * 0.2;
    const finalTime = baseTime + (getRandomFloat(-1, 1) * variation);
    
    return new Promise(resolve => {
      setTimeout(resolve, Math.max(1000, finalTime));
    });
  }

  /**
   * 模拟点击前的人类行为序列
   * @param element 要点击的元素
   */
  public async preClickSequence(element: Element): Promise<void> {
    // 1. 移动鼠标到元素
    await this.humanMouseMove(element);
    
    // 2. 随机延迟
    await this.humanDelay();
    
    // 3. 模拟鼠标悬停效果
    const mouseOverEvent = new MouseEvent("mouseover", {
      bubbles: true,
      cancelable: true,
      view: window
    });
    element.dispatchEvent(mouseOverEvent);
    
    // 4. 再次随机延迟
    await new Promise(resolve => setTimeout(resolve, getRandomInt(100, 300)));
  }
}
