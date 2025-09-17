import { getRandomInt } from "./helpers.js";

/**
 * 小红书专用XPath配置
 */
const XIAOHONGSHU_XPATH_STRATEGIES = {
  // 用户数据 (基于实际验证的XPath)
  userData: {
    userName: [
      "//div[contains(@class, 'user-name')]/text()",
      "//h1[contains(@class, 'name')]/text()",
      "//span[contains(@class, 'username')]/text()"
    ],
    userId: [
      "//span[contains(text(), '小红书号：')]/following-sibling::text()",
      "//span[contains(text(), '小红书号:')]/following-sibling::span/text()",
      "//span[@class='user-redId']/text()"
    ],
    userIp: [
      "//span[contains(text(), 'IP属地：')]/text()",
      "//span[contains(@class, 'user-IP')]/text()"
    ],
    userDesc: [
      "//div[contains(@class, 'desc')]/text()",
      "//div[contains(@class, 'user-desc')]/text()"
    ],
    userFollowers: [
      "//span[contains(@class, 'fans')]/text()",
      "//span[contains(@class, 'follower')]/text()"
    ],
    userSub: [
      "//span[contains(@class, 'follow')]/text()",
      "//span[contains(@class, 'following')]/text()"
    ],
    userLikes: [
      "//span[contains(@class, 'liked')]/text()",
      "//span[contains(@class, 'like')]/text()"
    ]
  },
  
  // 笔记数据 (MVP版本 - 只采集列表)
  noteList: {
    allNoteCards: [
      "//div[@id='userPostedFeeds']//section[contains(@class, 'note-item')]",
      "//div[contains(@class, 'feeds-container')]//article",
      "//div[contains(@class, 'note-list')]//div[contains(@class, 'note-card')]"
    ],
    noteId_inCard: [
      ".//div[@note-id]/@note-id",
      ".//a[contains(@href, '/explore/')]/@href",
      ".//@data-note-id"
    ],
    noteTitle_inCard: [
      ".//a[contains(@class, 'title')]/text()",
      ".//h3[contains(@class, 'title')]/text()",
      ".//div[contains(@class, 'note-title')]/text()"
    ],
    noteCover_inCard: [
      ".//img[contains(@class, 'cover')]/@src",
      ".//img[contains(@class, 'image')]/@src"
    ]
  },
  
  // 通用元素
  common: {
    loadMoreButton: [
      "//button[contains(text(), '加载更多')]",
      "//div[contains(@class, 'load-more')]/button",
      "//span[contains(text(), '查看更多')]"
    ],
    noMoreContent: [
      "//div[contains(text(), '没有更多')]",
      "//div[contains(text(), '已经到底')]",
      "//span[contains(text(), '暂无更多内容')]"
    ]
  }
};

/**
 * 数据验证器
 */
const XIAOHONGSHU_DATA_VALIDATORS = {
  userId: (value: string) => {
    const cleaned = value.replace('小红书号：', '').trim();
    return /^\d{6,}$/.test(cleaned);
  },
  userFollowers: (value: string) => {
    return /^[\d.]+[万wWkK]?$/.test(value);
  },
  noteId: (value: string) => {
    return value.length >= 10 && /^[a-zA-Z0-9]+$/.test(value);
  }
};

/**
 * 数据清洗器
 */
const XIAOHONGSHU_DATA_CLEANERS = {
  userId: (value: string) => {
    return value.replace(/小红书号[：:]\s*/g, '').trim();
  },
  userFollowers: (value: string) => {
    const match = value.match(/([\d.]+)\s*([万wWkK])?/);
    if (!match) return '0';
    
    let num = parseFloat(match[1]);
    const unit = match[2];
    
    if (unit) {
      if (['万', 'w', 'W'].includes(unit)) {
        num *= 10000;
      } else if (['k', 'K'].includes(unit)) {
        num *= 1000;
      }
    }
    
    return Math.floor(num).toString();
  }
};

/**
 * 智能XPath选择器 - 自动生成和优化XPath表达式
 */
export class SmartXPathSelector {
  private fallbackToCSS: boolean;
  private cache: Map<Element, string>;
  private xiaohongshuMode: boolean;

  /**
   * 创建智能XPath选择器实例
   * @param fallbackToCSS 是否在XPath失败时回退到CSS选择器
   * @param xiaohongshuMode 是否启用小红书模式
   */
  constructor(fallbackToCSS = true, xiaohongshuMode = false) {
    this.fallbackToCSS = fallbackToCSS;
    this.cache = new Map();
    this.xiaohongshuMode = xiaohongshuMode;
  }

  /**
   * 启用小红书模式
   */
  public enableXiaohongshuMode(): void {
    this.xiaohongshuMode = true;
  }

  /**
   * 小红书专用数据提取
   * @param dataType 数据类型
   * @returns 提取的数据或null
   */
  public extractXiaohongshuData(dataType: keyof typeof XIAOHONGSHU_XPATH_STRATEGIES.userData): string | null {
    if (!this.xiaohongshuMode) {
      console.warn('Xiaohongshu mode is not enabled');
      return null;
    }

    const strategies = XIAOHONGSHU_XPATH_STRATEGIES.userData[dataType];
    if (!strategies) {
      console.warn(`Unknown data type: ${dataType}`);
      return null;
    }

    for (const xpath of strategies) {
      try {
        const result = this.evaluateXPath(xpath);
        if (result && this.validateXiaohongshuData(dataType, result)) {
          console.log(`✓ ${dataType} extracted using XPath: ${xpath}`);
          return this.cleanXiaohongshuData(dataType, result);
        }
      } catch (error) {
        console.log(`✗ XPath failed for ${dataType}: ${xpath}`);
      }
    }

    return null;
  }

  /**
   * 小红书笔记列表提取
   * @param extractorType 提取器类型
   * @param context 上下文元素
   * @returns 提取的数据数组
   */
  public extractXiaohongshuNotes(extractorType: keyof typeof XIAOHONGSHU_XPATH_STRATEGIES.noteList, context?: Element): string[] {
    if (!this.xiaohongshuMode) {
      console.warn('Xiaohongshu mode is not enabled');
      return [];
    }

    const strategies = XIAOHONGSHU_XPATH_STRATEGIES.noteList[extractorType];
    if (!strategies) {
      console.warn(`Unknown extractor type: ${extractorType}`);
      return [];
    }

    const results: string[] = [];
    
    for (const xpath of strategies) {
      try {
        const elements = this.findAllByXPath(xpath, context);
        if (elements.length > 0) {
          console.log(`✓ ${extractorType} found ${elements.length} elements using XPath: ${xpath}`);
          
          for (const element of elements) {
            const text = element.textContent?.trim() || element.getAttribute('href') || '';
            if (text) {
              results.push(text);
            }
          }
          
          break; // 找到有效的就停止
        }
      } catch (error) {
        console.log(`✗ XPath failed for ${extractorType}: ${xpath}`);
      }
    }

    return results;
  }

  /**
   * 验证小红书数据
   */
  private validateXiaohongshuData(dataType: string, value: string): boolean {
    const validator = XIAOHONGSHU_DATA_VALIDATORS[dataType as keyof typeof XIAOHONGSHU_DATA_VALIDATORS];
    if (validator) {
      return validator(value);
    }
    return value.length > 0;
  }

  /**
   * 清洗小红书数据
   */
  private cleanXiaohongshuData(dataType: string, value: string): string {
    const cleaner = XIAOHONGSHU_DATA_CLEANERS[dataType as keyof typeof XIAOHONGSHU_DATA_CLEANERS];
    if (cleaner) {
      return cleaner(value);
    }
    return value.trim();
  }

  /**
   * 执行XPath查询
   */
  private evaluateXPath(xpath: string): string {
    const result = document.evaluate(
      xpath,
      document,
      null,
      XPathResult.STRING_TYPE,
      null
    );
    return result.stringValue.trim();
  }

  /**
   * 检查小红书页面特征
   */
  public isXiaohongshuPage(): boolean {
    const hostname = window.location.hostname;
    const pathname = window.location.pathname;
    
    return hostname.includes('xiaohongshu.com') && 
           (pathname.includes('/user/profile/') || pathname.includes('/explore/'));
  }

  /**
   * 等待元素出现
   */
  public async waitForElement(xpath: string, timeout = 10000): Promise<Element | null> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      const element = this.findByXPath(xpath);
      if (element) {
        const rect = element.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return element;
        }
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return null;
  }

  /**
   * 检查是否有更多内容
   */
  public hasMoreContent(): boolean {
    const noMoreIndicators = XIAOHONGSHU_XPATH_STRATEGIES.common.noMoreContent;
    
    for (const xpath of noMoreIndicators) {
      const element = this.findByXPath(xpath);
      if (element) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * 查找加载更多按钮
   */
  public findLoadMoreButton(): Element | null {
    const loadMoreSelectors = XIAOHONGSHU_XPATH_STRATEGIES.common.loadMoreButton;
    
    for (const xpath of loadMoreSelectors) {
      const element = this.findByXPath(xpath);
      if (element) {
        return element;
      }
    }
    
    return null;
  }

  /**
   * 生成元素的XPath
   * @param element 目标元素
   * @returns XPath表达式
   */
  public generateXPath(element: Element): string {
    if (element.id) {
      return `//*[@id="${element.id}"]`;
    }

    if (this.cache.has(element)) {
      return this.cache.get(element)!;
    }

    const path = [];
    let current = element;

    while (current && current.nodeType === Node.ELEMENT_NODE) {
      let selector = current.tagName.toLowerCase();
      
      // 添加class选择器
      if (current.className && typeof current.className === "string") {
        const classes = current.className.trim().split(/\s+/).filter(Boolean);
        if (classes.length > 0) {
          selector += `[contains(@class, "${classes[0]}")]`;
        }
      }

      // 添加位置索引
      if (current.parentElement) {
        const siblings = Array.from(current.parentElement.children);
        const similarSiblings = siblings.filter(child => 
          child.tagName === current.tagName
        );
        
        if (similarSiblings.length > 1) {
          const index = similarSiblings.indexOf(current) + 1;
          selector += `[${index}]`;
        }
      }

      path.unshift(selector);
      current = current.parentElement!;
    }

    const xpath = "/" + path.join("/");
    this.cache.set(element, xpath);
    return xpath;
  }

  /**
   * 生成相对XPath
   * @param element 目标元素
   * @param context 上下文元素
   * @returns 相对XPath表达式
   */
  public generateRelativeXPath(element: Element, context: Element): string {
    if (!context.contains(element)) {
      throw new Error("Context element does not contain the target element");
    }

    const path = [];
    let current = element;

    while (current && current !== context) {
      let selector = current.tagName.toLowerCase();
      
      // 添加class选择器
      if (current.className && typeof current.className === "string") {
        const classes = current.className.trim().split(/\s+/).filter(Boolean);
        if (classes.length > 0) {
          selector += `[contains(@class, "${classes[0]}")]`;
        }
      }

      // 添加位置索引
      if (current.parentElement) {
        const siblings = Array.from(current.parentElement.children);
        const similarSiblings = siblings.filter(child => 
          child.tagName === current.tagName
        );
        
        if (similarSiblings.length > 1) {
          const index = similarSiblings.indexOf(current) + 1;
          selector += `[${index}]`;
        }
      }

      path.unshift(selector);
      current = current.parentElement!;
    }

    return "./" + path.join("/");
  }

  /**
   * 生成文本内容XPath
   * @param text 文本内容
   * @param exact 是否精确匹配
   * @returns XPath表达式
   */
  public generateTextXPath(text: string, exact = false): string {
    const escapedText = text.replace(/"/g, '\\"');
    if (exact) {
      return `//*[text()="${escapedText}"]`;
    } else {
      return `//*[contains(text(), "${escapedText}")]`;
    }
  }

  /**
   * 生成属性XPath
   * @param attributeName 属性名
   * @param attributeValue 属性值
   * @param exact 是否精确匹配
   * @returns XPath表达式
   */
  public generateAttributeXPath(
    attributeName: string,
    attributeValue: string,
    exact = true
  ): string {
    const escapedValue = attributeValue.replace(/"/g, '\\"');
    if (exact) {
      return `//*[@${attributeName}="${escapedValue}"]`;
    } else {
      return `//*[contains(@${attributeName}, "${escapedValue}")]`;
    }
  }

  /**
   * 使用XPath查找元素
   * @param xpath XPath表达式
   * @param context 上下文元素
   * @returns 找到的元素或null
   */
  public findByXPath(xpath: string, context: Element = document.documentElement): Element | null {
    try {
      const result = document.evaluate(
        xpath,
        context,
        null,
        XPathResult.FIRST_ORDERED_NODE_TYPE,
        null
      );
      return result.singleNodeValue as Element;
    } catch (error) {
      console.warn(`XPath execution failed: ${xpath}`, error);
      return null;
    }
  }

  /**
   * 使用CSS选择器查找元素（XPath失败时的回退方案）
   * @param cssSelector CSS选择器
   * @param context 上下文元素
   * @returns 找到的元素或null
   */
  public findByCSS(cssSelector: string, context: Element = document.documentElement): Element | null {
    try {
      return context.querySelector(cssSelector);
    } catch (error) {
      console.warn(`CSS selector execution failed: ${cssSelector}`, error);
      return null;
    }
  }

  /**
   * 智能查找元素（优先使用XPath，失败时回退到CSS）
   * @param selector 选择器表达式
   * @param context 上下文元素
   * @returns 找到的元素或null
   */
  public findSmart(selector: string, context: Element = document.documentElement): Element | null {
    // 尝试作为XPath执行
    let element = this.findByXPath(selector, context);
    
    if (element) {
      return element;
    }

    // 如果XPath失败且启用了CSS回退，尝试作为CSS选择器执行
    if (this.fallbackToCSS) {
      element = this.findByCSS(selector, context);
      if (element) {
        console.log(`Fell back to CSS selector: ${selector}`);
        return element;
      }
    }

    console.warn(`Element not found with selector: ${selector}`);
    return null;
  }

  /**
   * 生成多种备选选择器
   * @param element 目标元素
   * @returns 选择器数组（按优先级排序）
   */
  public generateAlternativeSelectors(element: Element): string[] {
    const selectors: string[] = [];

    // 1. ID选择器
    if (element.id) {
      selectors.push(`#${element.id}`);
      selectors.push(`//*[@id="${element.id}"]`);
    }

    // 2. Class选择器
    if (element.className && typeof element.className === "string") {
      const classes = element.className.trim().split(/\s+/).filter(Boolean);
      if (classes.length > 0) {
        selectors.push(`.${classes.join(".")}`);
        selectors.push(`//*[contains(@class, "${classes[0]}")]`);
      }
    }

    // 3. 标签选择器
    selectors.push(element.tagName.toLowerCase());

    // 4. 属性选择器
    if (element.hasAttribute("data-testid")) {
      selectors.push(`[data-testid="${element.getAttribute("data-testid")}"]`);
    }
    if (element.hasAttribute("data-role")) {
      selectors.push(`[data-role="${element.getAttribute("data-role")}"]`);
    }

    // 5. 完整XPath
    selectors.push(this.generateXPath(element));

    return selectors;
  }

  /**
   * 验证XPath表达式
   * @param xpath XPath表达式
   * @param context 上下文元素
   * @returns 是否找到元素
   */
  public validateXPath(xpath: string, context: Element = document.documentElement): boolean {
    return this.findByXPath(xpath, context) !== null;
  }

  /**
   * 批量查找元素
   * @param xpath XPath表达式
   * @param context 上下文元素
   * @returns 元素数组
   */
  public findAllByXPath(xpath: string, context: Element = document.documentElement): Element[] {
    try {
      const result = document.evaluate(
        xpath,
        context,
        null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
        null
      );
      
      const elements: Element[] = [];
      for (let i = 0; i < result.snapshotLength; i++) {
        elements.push(result.snapshotItem(i) as Element);
      }
      return elements;
    } catch (error) {
      console.warn(`Batch XPath execution failed: ${xpath}`, error);
      return [];
    }
  }

  /**
   * 清除缓存
   */
  public clearCache(): void {
    this.cache.clear();
  }
}