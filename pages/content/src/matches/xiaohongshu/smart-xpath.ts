export class SmartXPathSelector {
  private static readonly selectors = {
    userName: '//a[contains(@class, "user-name")]//span | //span[contains(@class, "user-name")] | //div[contains(@class, "user-name")]',
    userId: '//a[contains(@href, "/user/")] | //div[contains(@data-user-id)]',
    userIp: '//span[contains(@class, "ip")] | //div[contains(@class, "location")]',
    userDesc: '//div[contains(@class, "desc")] | //p[contains(@class, "bio")]',
    userSub: '//span[contains(@class, "sub")] | //div[contains(@class, "following")]',
    userFollowers: '//span[contains(@class, "follower")] | //div[contains(@class, "fans")]',
    userLikes: '//span[contains(@class, "like")] | //div[contains(@class, "favorite")]',
  };

  static async getData(dataType: keyof typeof this.selectors): Promise<string | null> {
    try {
      const xpath = this.selectors[dataType];
      const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
      const element = result.singleNodeValue as HTMLElement;
      
      if (element) {
        return element.textContent?.trim() || null;
      }
      
      // 如果XPath找不到，尝试使用CSS选择器
      return this.getDataByCSS(dataType);
    } catch (error) {
      console.warn(`Error getting data for ${dataType}:`, error);
      return null;
    }
  }

  private static getDataByCSS(dataType: keyof typeof this.selectors): Promise<string | null> {
    const cssSelectors: Record<string, string> = {
      userName: '.user-name, .username, [class*="user"] span',
      userId: 'a[href*="/user/"], [data-user-id]',
      userIp: '.ip, .location, [class*="location"]',
      userDesc: '.desc, .bio, .description, [class*="desc"]',
      userSub: '.sub, .following, [class*="follow"]',
      userFollowers: '.follower, .fans, [class*="fan"]',
      userLikes: '.like, .favorite, [class*="like"]',
    };

    const selector = cssSelectors[dataType];
    const element = document.querySelector(selector) as HTMLElement;
    
    if (element) {
      return element.textContent?.trim() || null;
    }
    
    return Promise.resolve(null);
  }

  static async getElement(dataType: keyof typeof this.selectors): Promise<HTMLElement | null> {
    try {
      const xpath = this.selectors[dataType];
      const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
      return result.singleNodeValue as HTMLElement;
    } catch (error) {
      console.warn(`Error getting element for ${dataType}:`, error);
      return null;
    }
  }

  static async waitForElement(selector: string, timeout: number = 5000): Promise<HTMLElement | null> {
    return new Promise((resolve) => {
      const startTime = Date.now();
      
      const checkInterval = setInterval(() => {
        const element = document.querySelector(selector) as HTMLElement;
        if (element) {
          clearInterval(checkInterval);
          resolve(element);
          return;
        }
        
        if (Date.now() - startTime > timeout) {
          clearInterval(checkInterval);
          resolve(null);
          return;
        }
      }, 100);
    });
  }
}