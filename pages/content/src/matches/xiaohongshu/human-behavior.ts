export class HumanBehaviorSimulator {
  static async randomDelay(minMs: number = 500, maxMs: number = 1500): Promise<void> {
    const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  static async simulateTyping(element: HTMLElement, text: string, speedMs: number = 100): Promise<void> {
    for (let i = 0; i < text.length; i++) {
      element.textContent += text[i];
      await this.randomDelay(speedMs / 2, speedMs * 2);
    }
  }

  static async simulateMouseMovement(element: HTMLElement): Promise<void> {
    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    // 模拟鼠标移动到元素中心
    const mouseEvent = new MouseEvent('mousemove', {
      clientX: centerX,
      clientY: centerY,
      bubbles: true
    });
    element.dispatchEvent(mouseEvent);
    
    await this.randomDelay(100, 300);
  }

  static async simulateClick(element: HTMLElement): Promise<void> {
    await this.simulateMouseMovement(element);
    await this.randomDelay(200, 500);
    
    element.click();
    await this.randomDelay(300, 800);
  }
}