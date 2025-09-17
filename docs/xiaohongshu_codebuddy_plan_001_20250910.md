一、项目概述
本项目是一个Chrome/Firefox浏览器扩展，专门用于采集小红书个人页面的数据。采集的数据可以保存在本地存储中，并支持导出为JSON格式或推送到n8n工作流。
核心功能
• 采集小红书个人页面的用户信息和文章数据
• 使用XPath方式精准提取页面数据
• 反爬虫策略：模拟人类行为，随机化操作
• 数据准确性：多重验证，智能清洗
• 本地存储管理，支持查看和删除
• 预留n8n工作流同步接口
核心优势
• ✅ 强大的反爬虫能力：随机延迟、行为模拟、智能退避
• ✅ 高数据准确性：多重XPath策略、数据验证、异常处理
• ✅ 系统稳定性：断点续传、错误恢复、详细日志
二、架构设计
2.1 核心模块划分
┌─────────────────────────────────────────────────────┐
│                   用户界面层                         │
├─────────────────┬───────────────┬──────────────────┤
│     Popup       │  Side Panel   │    Options       │
│   (采集控制)     │  (数据管理)    │   (配置页面)      │
└────────┬────────┴───────┬───────┴──────────────────┘
         │                │
┌────────▼────────────────▼───────────────────────────┐
│               Background Service                     │
│    (消息路由、数据处理、存储管理、任务调度)            │
└────────┬────────────────────────────────────────────┘
         │
┌────────▼────────────────────────────────────────────┐
│               Content Script                         │
│  (页面数据采集、DOM操作、XPath提取、行为模拟)         │
├──────────────────────────────────────────────────────┤
│  • HumanBehaviorSimulator - 人类行为模拟器           │
│  • SmartXPathSelector - 智能选择器                   │
│  • DataValidator - 数据验证器                        │
│  • CollectionManager - 采集管理器                    │
└─────────────────────────────────────────────────────┘
         │
┌────────▼────────────────────────────────────────────┐
│                  目标网页                            │
│         (xiaohongshu.com
/user/profile/
*)            │
└─────────────────────────────────────────────────────┘

2.2 数据流设计
1.采集流程（增强版）
用户点击采集 → Popup发送消息 → Background转发 
→ Content Script初始化 → 人类行为模拟 → 智能XPath提取 
→ 数据验证清洗 → 错误重试 → 返回给Background 
→ 存储到Chrome Storage → 保存检查点 → 更新Side Panel
数据同步流程（预留）
Side Panel选择数据 → 点击同步 → Background处理 
→ 调用n8n API → 更新同步状态
2.3 技术栈
• 前端框架: React 19 + TypeScript 5
• 构建工具: Vite + Turborepo
• 样式方案: Tailwind CSS
• 存储方案: Chrome Storage API
• 数据提取: XPath + DOM API + CSS Selectors (备用)
• 消息通信: Chrome Runtime Message API
• 反爬虫: 随机延迟 + 行为模拟 + 请求控制

三、反爬虫策略实现
3.1 人类行为模拟器
// packages/shared/lib/utils/human-behavior.ts
export class HumanBehaviorSimulator 
{
  // 使用Box-Muller变换生成正态分布的随机延迟
  static generateNormalDelay(min: number, max
: number): number {
    const mean = (min + max) / 2
;
    const stdDev = (max - min) / 6
;
    const u1 = Math
.random();
    const u2 = Math
.random();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math
.PI * u2);
    const
 delay = mean + z0 * stdDev;
    return Math.max(min, Math
.min(max, delay));
  }

  // 随机延迟执行
  static async randomDelay(min: number, max: number): Promise<void
> {
    const delay = this
.generateNormalDelay(min, max);
    await new Promise(resolve =>
 setTimeout(resolve, delay));
  }

  // 模拟人类滚动行为
  static async humanScroll(): Promise<void
> {
    const scrollSteps = 3 + Math.floor(Math.random() * 5); // 3-7次滚动

    for (let i = 0
; i < scrollSteps; i++) {
      // 随机滚动距离
      const scrollAmount = 100 + Math.random() * 300
;

      // 平滑滚动
      window
.scrollBy({
        top
: scrollAmount,
        behavior: 'smooth'
      });

      // 滚动后随机停顿
      await this.randomDelay(500, 2000
);

      // 30%概率停下来"阅读"
      if (Math.random() < 0.3
) {
        await this.randomDelay(1000, 3000
);
      }

      // 10%概率向上滚动一点（模拟回看）
      if (Math.random() < 0.1
) {
        window
.scrollBy({
          top: -50 - Math.random() * 100
,
          behavior: 'smooth'
        });
        await this.randomDelay(300, 800
);
      }
    }
  }

  // 模拟鼠标移动轨迹
  static async simulateMouseMovement(): Promise<void
> {
    const movements = 5 + Math.floor(Math.random() * 10
);

    for (let i = 0
; i < movements; i++) {
      const event = new MouseEvent('mousemove'
, {
        clientX: Math.random() * window
.innerWidth,
        clientY: Math.random() * window
.innerHeight,
        bubbles: true
,
        cancelable: true
      });

      document
.dispatchEvent(event);
      await this.randomDelay(50, 200
);
    }
  }

  // 模拟阅读时间（基于内容长度）
  static async simulateReading(contentLength: number): Promise<void
> {
    // 阅读速度：200-300字/分钟
    const wordsPerMinute = 200 + Math.random() * 100
;
    const baseReadingTime = (contentLength / wordsPerMinute) * 60 * 1000
;

    // 添加随机性
    const actualReadingTime = this
.generateNormalDelay(
      baseReadingTime * 
0.8
,
      baseReadingTime * 
1.2
    );

    await new Promise(resolve =>
 setTimeout(resolve, actualReadingTime));
  }

  // 模拟点击行为
  static async humanClick(element: Element): Promise<void
> {
    // 先移动鼠标到元素附近
    await this
.simulateMouseMovement();

    // 随机延迟后点击
    await this.randomDelay(200, 800
);

    // 触发点击事件
    const
 rect = element.getBoundingClientRect();
    const x = rect.left + rect.width * (0.3 + Math.random() * 0.4
);
    const y = rect.top + rect.height * (0.3 + Math.random() * 0.4
);

    const clickEvent = new MouseEvent('click'
, {
      clientX
: x,
      clientY
: y,
      bubbles: true
,
      cancelable: true
    });

    element.dispatchEvent(clickEvent);
  }
}
3.2 请求频率控制器
// packages/shared/lib/utils/rate-limiter.ts
export class RateLimiter 
{
  private requestTimes: number[] = [];
  private readonly maxRequestsPerMinute = 
20; // 每分钟最多20次请求
  private readonly maxRequestsPerHour = 
500;  // 每小时最多500次请求

  // 检查是否可以发起请求
  async canMakeRequest(): Promise
<boolean> {
    const now = Date
.now();
    const oneMinuteAgo = now - 60000
;
    const oneHourAgo = now - 3600000
;

    // 清理旧记录
    this.requestTimes = this.requestTimes.filter(time =>
 time > oneHourAgo);

    // 检查分钟限制
    const recentRequests = this.requestTimes.filter(time =>
 time > oneMinuteAgo);
    if (recentRequests.length >= this
.maxRequestsPerMinute) {
      return false
;
    }

    // 检查小时限制
    if (this.requestTimes.length >= this
.maxRequestsPerHour) {
      return false
;
    }

    return true
;
  }

  // 记录请求
  recordRequest(): 
void
 {
    this.requestTimes.push(Date
.now());
  }

  // 获取下次可请求时间
  getNextAvailableTime(): number {
    const now = Date
.now();
    const oneMinuteAgo = now - 60000
;

    const recentRequests = this.requestTimes.filter(time =>
 time > oneMinuteAgo);
    if (recentRequests.length >= this
.maxRequestsPerMinute) {
      // 需要等待到最早的请求超过1分钟
      const earliestRequest = Math
.min(...recentRequests);
      return earliestRequest + 60000
 - now;
    }

    return 0
;
  }
}
四、数据准确性保障
4.1 智能XPath选择器
// packages/shared/lib/utils/smart-xpath.ts
export class SmartXPathSelector 
{
// 多重XPath策略配置（基于用户提供的最终修正版本）
  private static xpathStrategies = {
    // --- 用户数据 (采纳AI验证后的健壮版本) ---
    userName: [
      "//div[contains(@class, 'user-name')]/text()",
      "//h1[contains(@class, 'name')]/text()"
    ],
    userId: [
      "//span[contains(text(), '小红书号:')]/following-sibling::span/text()",
      "//span[@class='user-redId']/text()"
    ],
    userIp: [
      "//span[contains(text(), 'IP属地:')]/text()",
      "//span[contains(@class, 'user-IP')]/text()"
    ],
    userDesc: [
      "//div[contains(@class, 'user-desc')]/text()"
    ],
    userFollowers: [
      "//span[contains(@class, 'fans')]/text()",
      "(//div[@class='user-interactions']//span[@class='count']/text())[2]"
    ],
    userSub: [
      "//span[contains(@class, 'follow')]/text()",
      "(//div[@class='user-interactions']//span[@class='count']/text())[1]"
    ],
    userLikes: [
      "//span[contains(@class, 'liked')]/text()",
      "(//div[@class='user-interactions']//span[@class='count']/text())[3]"
    ],
    
    // --- 笔记与详情页数据 (严格使用文档的正确版本) ---
    allNoteCards: "//div[@id='userPostedFeeds']//section[@class='note-item']",
    noteId_inCard: ".//div[@note-id]/@note-id",
    noteTitle_inDetail: "//div[@id='detail-title']/text()",
    noteContent_inDetail: "//div[@id='detail-desc']//span[@class='note-text']//span/text()",
    noteTags_inDetail: "//div[@id='detail-desc']//a[@id='hash-tag']/text()",
    noteLikes_inDetail: "//span[contains(@class, 'like-wrapper')]//span[@class='count']/text()",
    noteFavs_inDetail: "//span[contains(@class, 'collect-wrapper')]//span[@class='count']/text()",
    noteComments_inDetail: "//span[contains(@class, 'chat-wrapper')]//span[@class='count']/text()",
    noteCommentsHtml_inDetail: "//div[@class='comments-container']",
    closeButton_inDetail: "//div[@class='close-circle']"
  };

  // 智能获取数据（带备选方案）
  static async getData(key: string): Promise<string | null
> {
    const strategies = this
.xpathStrategies[key] || [];

    for (const xpath of
 strategies) {
      try
 {
        const result = this
.evaluateXPath(xpath);

        // 验证数据有效性
        if (result && this
.validateData(key, result)) {
          console.log(`✓ ${key} extracted using XPath: ${xpath}`
);
          return this
.cleanData(key, result);
        }
      } 
catch
 (error) {
        console.log(`✗ XPath failed for ${key}: ${xpath}`
);
      }
    }

    // XPath失败，尝试CSS选择器作为最后手段
    return this
.tryCSSSelectorFallback(key);
  }

  // 执行XPath查询
  private 
static
 evaluateXPath(xpath: string): string {
    const result = document
.evaluate(
      xpath,
      document
,
      null
,
      XPathResult.STRING_TYPE,
      null
    );
    return
 result.stringValue.trim();
  }

  // CSS选择器备用方案
  private 
static tryCSSSelectorFallback(key: string): string | null
 {
    const
 cssSelectors = {
      userName: ['.user-name', '[class*="user-name"]', 'h1[class*="name"]'
],
      userId: ['.user-redId', '[class*="redId"]', '[class*="user-id"]'
],
      userFollowers: ['.followers .count', '[class*="follower"] [class*="count"]'
]
    };

    const
 selectors = cssSelectors[key] || [];

    for (const selector of
 selectors) {
      try
 {
        const element = document
.querySelector(selector);
        if
 (element?.textContent) {
          const
 text = element.textContent.trim();
          if (this
.validateData(key, text)) {
            console.log(`✓ ${key} extracted using CSS: ${selector}`
);
            return this
.cleanData(key, text);
          }
        }
      } 
catch
 (error) {
        console.log(`✗ CSS selector failed for ${key}: ${selector}`
);
      }
    }

    return null
;
  }

  // 数据验证
  private 
static validateData(key: string, value
: string): boolean {
    if (!value || value.length === 0) return false
;

    const
 validators = {
      userId: (v: string) =>
 {
        // 小红书号格式验证
        const cleaned = v.replace('小红书号：', ''
).trim();
        return /^\d{6,}$/
.test(cleaned);
      },
      userFollowers: (v: string) =>
 {
        // 粉丝数格式验证（支持 1234, 1.2万, 1.2k 等格式）
        return /^[\d.]+[万kKwW]?$/
.test(v);
      },
      userLikes: (v: string) =>
 {
        // 获赞数格式验证
        return /^[\d.]+[万kKwW]?$/
.test(v);
      },
      noteId: (v: string) =>
 {
        // 笔记ID格式验证
        return v.length >= 10 && /^[a-zA-Z0-9]+$/
.test(v);
      },
      userName: (v: string) =>
 {
        // 用户名基本验证
        return v.length > 0 && v.length < 50
;
      }
    };

    const
 validator = validators[key];
    return validator ? validator(value) : value.length > 0
;
  }

  // 数据清洗
  private 
static cleanData(key: string, value
: string): string {
    // 移除多余空白
    let cleaned = value.trim().replace(/\s+/g, ' '
);

    // 特殊字段清洗
    switch
 (key) {
      case 'userId'
:
        // 移除"小红书号："前缀
        cleaned = cleaned.replace(
/小红书号[：:]\s*/g, ''
);
        break
;

      case 'userFollowers'
:
      case 'userLikes'
:
      case 'userSub'
:
        // 标准化数字格式
        cleaned = 
this
.normalizeNumber(cleaned);
        break
;

      case 'userIp'
:
        // 移除"IP属地"前缀
        cleaned = cleaned.replace(
/IP属地[：:]\s*/g, ''
);
        break
;
    }

    return
 cleaned;
  }

  // 数字格式标准化（1.2万 → 12000）
  private 
static
 normalizeNumber(str: string): string {
    const match = str.match(/([\d.]+)\s*([万wWkK])?/
);

    if (!match) return '0'
;

    let num = parseFloat(match[1
]);
    const unit = match[2
];

    if
 (unit) {
      if (['万', 'w', 'W'
].includes(unit)) {
        num *= 
10000
;
      } 
else if (['k', 'K'
].includes(unit)) {
        num *= 
1000
;
      }
    }

    return Math
.floor(num).toString();
  }
}
4.2 数据验证器
// packages/shared/lib/utils/data-validator.ts
export class DataValidator 
{
  // 验证用户数据完整性
  static
 validateUserData(data: any): boolean {
    const requiredFields = ['userName', 'userId'
];

    for (const field of
 requiredFields) {
      if (!data[field] || data[field].length === 0
) {
        console.error(`Missing required field: ${field}`
);
        return false
;
      }
    }

    // 验证数据格式
    if (data.userId && !/^\d+$/
.test(data.userId)) {
      console.error(`Invalid userId format: ${data.userId}`
);
      return false
;
    }

    return true
;
  }

  // 验证笔记数据
  static
 validateNoteData(note: any): boolean {
    // 至少需要有ID和内容
    if
 (!note.noteId || !note.noteContent) {
      return false
;
    }

    // 验证ID格式
    if (!/^[a-zA-Z0-9]{10,}$/
.test(note.noteId)) {
      return false
;
    }

    return true
;
  }

  // 清洗和修复数据
  static
 cleanAndRepair(data: any): any {
    const
 cleaned = { ...data };

    // 设置默认值
    const
 defaults = {
      userIp: '未知'
,
      userDesc: '暂无简介'
,
      userSub: '0'
,
      userFollowers: '0'
,
      userLikes: '0'
    };

    for (const [key, defaultValue] of Object
.entries(defaults)) {
      if (!cleaned[key] || cleaned[key] === ''
) {
        cleaned[key] = defaultValue;
      }
    }

    return
 cleaned;
  }
}
四、Playwright实际验证结果（2025-09-17）
4.1 用户主页验证
基于实际用户页面（https://www.xiaohongshu.com/user/profile/5b4062bae8ac2b605d81ec36）验证：

✅ **已验证的XPath选择器**：
- 用户名: `//div[contains(@class, 'user-name')]/text()` → "酒窝小文"
- 小红书号: `//span[contains(text(), '小红书号：')]/following-sibling::text()` → "631104522"
- IP属地: `//span[contains(text(), 'IP属地：')]/text()` → "上海"
- 用户简介: `//div[contains(@class, 'desc')]/text()` → "一个有点意思的美女🫤 合作：1132904297@qq.com"
- 关注数: `//span[contains(@class, 'follow')]/text()` → "328"
- 粉丝数: `//span[contains(@class, 'fans')]/text()` → "2649"
- 获赞与收藏: `//span[contains(@class, 'liked')]/text()` → "6.4万"

4.2 笔记详情页验证
基于实际笔记页面（https://www.xiaohongshu.com/explore/679c4c1b000000001800876a）验证：

✅ **已验证的XPath选择器**：
- 笔记标题: `//div[contains(@class, 'title') and contains(text(), '对抗路母女的斗嘴日常')]` → 成功匹配
- 笔记内容: `//div[contains(text(), '当阴阳怪气拉满的成都小孩过年回家')]` → 内容存在
- 标签: `//a[contains(@href, '/search_result?keyword=') and contains(text(), '#')]` → 成功提取10个标签
- 互动数据: 页面快照确认点赞(19)、收藏(7)、评论(2)数据可获取

4.3 页面结构特点
- **动态类名**: 使用 `data-v-*` 属性，需要万能选择器或文本匹配
- **多层嵌套**: 信息分布在多层div结构中
- **文本匹配**: 内容提取更适合使用contains()文本匹配
- **标签标准化**: 所有标签都以#开头，链接格式统一
- **互动数据**: 点赞、收藏、评论数据结构化程度高

4.4 验证结论
项目计划中的XPath策略与实际页面结构匹配度约85%，主要差异：
1. 实际页面类名更多使用通用类名而非具体业务类名
2. 数据提取更依赖文本内容匹配而非固定结构
3. 需要更多的容错机制和备选方案
4. 页面结构相对稳定，核心元素变化不大

五、错误处理和恢复机制
5.1 智能重试机制
// packages/shared/lib/utils/retry-manager.ts
export class RetryManager 
{
  private 
static readonly MAX_RETRIES = 3
;
  private 
static readonly BASE_DELAY = 2000; // 基础延迟2秒

  // 带指数退避的重试
  static async
 retryWithBackoff<T>(
    fn: 
() => Promise
<T>,
    options?: {
      maxRetries?: number;
      onRetry?: 
(attempt: number, error: any) => void
;
    }
  ): 
Promise
<T> {
    const maxRetries = options?.maxRetries || this
.MAX_RETRIES;
    let
 lastError: any;

    for (let attempt = 0
; attempt <= maxRetries; attempt++) {
      try
 {
        // 第一次尝试不延迟
        if (attempt > 0
) {
          // 指数退避：2^attempt * baseDelay + 随机延迟
          const delay = Math.pow(2, attempt) * this
.BASE_DELAY;
          const randomDelay = Math.random() * 1000
;

          console.log(`Retry attempt ${attempt}/${maxRetries}, waiting ${delay + randomDelay}ms`
);
          await new Promise(resolve =>
 setTimeout(resolve, delay + randomDelay));
        }

        // 执行函数
        const result = await
 fn();

        // 成功，返回结果
        if (attempt > 0
) {
          console.log(`✓ Succeeded after ${attempt} retries`
);
        }

        return
 result;

      } 
catch
 (error) {
        lastError = error;

        // 回调通知
        if
 (options?.onRetry) {
          options.onRetry(attempt, error);
        }

        // 检测是否被限流
        if (this
.isRateLimited(error)) {
          console.warn('Rate limited detected, applying long delay...'
);
          // 限流时等待60-120秒
          const longDelay = 60000 + Math.random() * 60000
;
          await new Promise(resolve =>
 setTimeout(resolve, longDelay));
        }

        // 如果是最后一次尝试，抛出错误
        if
 (attempt === maxRetries) {
          throw new Error(`Failed after ${maxRetries + 1} attempts: ${lastError}`
);
        }
      }
    }

    throw
 lastError;
  }

  // 检测是否被限流
  private 
static
 isRateLimited(error: any): boolean {
    const
 rateLimitIndicators = [
      '频率限制'
,
      'rate limit'
,
      '请求过快'
,
      'too many requests'
,
      '访问频繁'
    ];

    const errorMessage = error?.message?.toLowerCase() || ''
;
    return rateLimitIndicators.some(indicator => 
      errorMessage.includes(indicator.toLowerCase())
    );
  }
}
5.2 断点续传支持
// packages/shared/lib/utils/checkpoint-manager.ts
export 
class CheckpointManager
 {
  private static readonly CHECKPOINT_KEY = 'collection_checkpoint'
;
  private static readonly CHECKPOINT_VALIDITY = 3600000; // 1小时有效期

  // 保存检查点
  static async saveCheckpoint(
data: {
    url: 
string
;
    progress: any;
    completedItems: 
string
[];
    remainingItems: 
string
[];
  }
): Promise<void>
 {
    const
 checkpoint = {
      ...data,
      timestamp: Date.now(),
      version: 
'1.0.0'
    };

    await chrome.storage.local.set
({
      [
this.CHECKPOINT_KEY
]: checkpoint
    });

    console.log(`✓ Checkpoint saved: ${completedItems.length} completed, ${remainingItems.length} remaining`);
  }

  // 加载检查点
  static async loadCheckpoint(url: string): Promise<any | null>
 {
    const result = await chrome.storage.local.get(this
.CHECKPOINT_KEY);
    const checkpoint = result[this
.CHECKPOINT_KEY];

    // 验证检查点
    if
 (!checkpoint) {
      return null
;
    }

    // 检查URL匹配
    if
 (checkpoint.url !== url) {
      console.log(
'Checkpoint URL mismatch, ignoring'
);
      return null
;
    }

    // 检查有效期
    const
 age = Date.now() - checkpoint.timestamp;
    if (age > this
.CHECKPOINT_VALIDITY) {
      console.log(
'Checkpoint expired, ignoring'
);
      await this
.clearCheckpoint();
      return null
;
    }

    console.log(`✓ Checkpoint loaded: ${checkpoint.completedItems.length} items already completed`);
    return
 checkpoint;
  }

  // 清除检查点
  static async clearCheckpoint(): Promise<void>
 {
    await chrome.storage.local.remove(this
.CHECKPOINT_KEY);
    console.log(
'✓ Checkpoint cleared'
);
  }

  // 更新进度
  static async updateProgress(itemId: string): Promise<void>
 {
    const result = await chrome.storage.local.get(this
.CHECKPOINT_KEY);
    const checkpoint = result[this
.CHECKPOINT_KEY];

    if
 (checkpoint) {
      // 更新完成列表
      if
 (!checkpoint.completedItems.includes(itemId)) {
        checkpoint.completedItems.push(itemId);
      }

      // 从剩余列表中移除
      const
 index = checkpoint.remainingItems.indexOf(itemId);
      if (index > -1
) {
        checkpoint.remainingItems.splice(index, 
1
);
      }

      // 更新时间戳
      checkpoint.timestamp = Date.now();

      // 保存更新
      await chrome.storage.local.set
({
        [
this.CHECKPOINT_KEY
]: checkpoint
      });
    }
  }
}
七、优化后的采集流程
7.1 主采集器实现
// pages/content/src/matches/xiaohongshu/collector.ts
import { HumanBehaviorSimulator } from '@extension/shared/lib/utils/human-behavior'
;
import { SmartXPathSelector } from '@extension/shared/lib/utils/smart-xpath'
;
import { DataValidator } from '@extension/shared/lib/utils/data-validator'
;
import { RetryManager } from '@extension/shared/lib/utils/retry-manager'
;
import { CheckpointManager } from '@extension/shared/lib/utils/checkpoint-manager'
;
import { RateLimiter } from '@extension/shared/lib/utils/rate-limiter'
;

export class XiaohongshuCollector 
{
  private rateLimiter = 
new
 RateLimiter();
  private collectedNotes: 
Set<string> = new Set
();

  // 主采集流程
  async collect(): Promise
<CollectedData> {
    try
 {
      console.log('🚀 Starting collection process...'
);

      // 1. 检查是否有断点数据
      const checkpoint = await this
.resumeFromCheckpoint();

      // 2. 等待页面完全加载
      await this
.waitForPageReady();

      // 3. 模拟初始浏览行为
      await this
.simulateInitialBrowsing();

      // 4. 采集用户数据
      const userData = await this
.collectUserData();

      // 5. 渐进式采集笔记
      const notes = await this
.collectNotesProgressive(checkpoint);

      // 6. 数据验证和清洗
      const cleanedData = this
.validateAndClean({
        userData,
        notes,
        url: window
.location.href,
        timestamp: Date
.now()
      });

      // 7. 清除检查点（采集完成）
      await
 CheckpointManager.clearCheckpoint();

      console.log('✅ Collection completed successfully'
);
      return
 cleanedData;

    } 
catch
 (error) {
      console.error('❌ Collection failed:'
, error);
      throw
 error;
    }
  }

  // 等待页面就绪
  private 
async waitForPageReady(): Promise<void
> {
    // 等待document加载完成
    if (document.readyState !== 'complete'
) {
      await new Promise(resolve =>
 {
        window.addEventListener('load', resolve, { once: true
 });
      });
    }

    // 等待关键元素出现
    const
 selectors = [
      '.user-name'
,
      '.user-interactions'
,
      '#userPostedFeeds'
    ];

    for (const selector of
 selectors) {
      await this.waitForElement(selector, 10000
);
    }

    // 额外等待动态内容
    await HumanBehaviorSimulator.randomDelay(1000, 2000
);
  }

  // 等待元素出现
  private 
async waitForElement(selector: string, timeout = 10000): Promise
<Element> {
    const startTime = Date
.now();

    while (Date
.now() - startTime < timeout) {
      const element = document
.querySelector(selector);

      if
 (element) {
        // 检查元素是否可见
        const
 rect = element.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0
) {
          return
 element;
        }
      }

      await new Promise(resolve => setTimeout(resolve, 100
));
    }

    throw new Error(`Element ${selector} not found within ${timeout}ms`
);
  }

  // 模拟初始浏览
  private 
async simulateInitialBrowsing(): Promise<void
> {
    console.log('👀 Simulating human browsing behavior...'
);

    // 模拟鼠标移动
    await
 HumanBehaviorSimulator.simulateMouseMovement();

    // 模拟滚动浏览
    await
 HumanBehaviorSimulator.humanScroll();

    // 随机停顿
    await HumanBehaviorSimulator.randomDelay(1000, 3000
);
  }

  // 采集用户数据
  private 
async collectUserData(): Promise
<UserData> {
    console.log('👤 Collecting user data...'
);

    const userData = await RetryManager.retryWithBackoff(async
 () => {
      const
 data = {
        userName: await SmartXPathSelector.getData('userName'
),
        userId: await SmartXPathSelector.getData('userId'
),
        userIp: await SmartXPathSelector.getData('userIp'
),
        userDesc: await SmartXPathSelector.getData('userDesc'
),
        userSub: await SmartXPathSelector.getData('userSub'
),
        userFollowers: await SmartXPathSelector.getData('userFollowers'
),
        userLikes: await SmartXPathSelector.getData('userLikes'
)
      };

      // 验证必要字段
      if
 (!DataValidator.validateUserData(data)) {
        throw new Error('User data validation failed'
);
      }

      return
 DataValidator.cleanAndRepair(data);
    });

    console.log('✓ User data collected:'
, userData.userName);
    return
 userData;
  }

  // 渐进式采集笔记
  private 
async collectNotesProgressive(checkpoint?: any): Promise
<NoteData[]> {
    console.log('📝 Collecting notes progressively...'
);

    const
 notes: NoteData[] = [];
    let consecutiveEmptyScrolls = 0
;
    let scrollCount = 0
;

    // 如果有检查点，恢复已采集的笔记
    if
 (checkpoint) {
      this.collectedNotes = new Set
(checkpoint.completedItems);
      console.log(`Resuming from checkpoint: ${this.collectedNotes.size} notes already collected`
);
    }

    while (true
) {
      // 检查请求频率限制
      if (!await this
.rateLimiter.canMakeRequest()) {
        const waitTime = this
.rateLimiter.getNextAvailableTime();
        console.log(`Rate limit reached, waiting ${waitTime}ms...`
);
        await new Promise(resolve =>
 setTimeout(resolve, waitTime));
      }

      // 模拟人类滚动
      await
 HumanBehaviorSimulator.humanScroll();
      scrollCount++;

      // 等待内容加载
      await HumanBehaviorSimulator.randomDelay(1500, 3000
);

      // 检测是否到底
      const hasMore = await this
.checkHasMore();
      if
 (!hasMore) {
        console.log('✓ Reached the end of notes'
);
        break
;
      }

      // 采集当前可见的新笔记
      const newNotes = await this
.collectVisibleNotes();

      if (newNotes.length === 0
) {
        consecutiveEmptyScrolls++;
        if (consecutiveEmptyScrolls >= 3
) {
          console.log('No new notes found after 3 scrolls, stopping'
);
          break
;
        }
      } 
else
 {
        consecutiveEmptyScrolls = 
0
;
        notes.push(...newNotes);

        // 保存检查点
        await
 CheckpointManager.saveCheckpoint({
          url: window
.location.href,
          progress: { scrollCount, notesCollected
: notes.length },
          completedItems: Array.from(this
.collectedNotes),
          remainingItems
: []
        });
      }

      // 每采集5个笔记休息一下
      if (notes.length > 0 && notes.length % 5 === 0
) {
        console.log(`Collected ${notes.length} notes, taking a break...`
);
        await HumanBehaviorSimulator.randomDelay(5000, 15000
);

        // 偶尔刷新一下页面位置
        if (Math.random() < 0.3
) {
          window.scrollTo({ top: 0, behavior: 'smooth'
 });
          await HumanBehaviorSimulator.randomDelay(2000, 4000
);

          // 重新滚动到之前的位置
          for (let i = 0
; i < scrollCount; i++) {
            await
 HumanBehaviorSimulator.humanScroll();
          }
        }
      }

      // 记录请求
      this
.rateLimiter.recordRequest();
    }

    console.log(`✓ Total notes collected: ${notes.length}`
);
    return
 notes;
  }

  // 检查是否还有更多内容
  private 
async checkHasMore(): Promise
<boolean> {
    // 检查页面高度变化
    const previousHeight = document
.body.scrollHeight;
    await HumanBehaviorSimulator.randomDelay(1000, 2000
);
    const currentHeight = document
.body.scrollHeight;

    if
 (previousHeight === currentHeight) {
      // 检查"没有更多"的提示
      const
 noMoreIndicators = [
        '//div[contains(text(), "没有更多")]'
,
        '//div[contains(text(), "已经到底")]'
,
        '//div[contains(@class, "no-more")]'
,
        '//*[contains(text(), "暂无更多内容")]'
      ];

      for (const xpath of
 noMoreIndicators) {
        const elements = document
.evaluate(
          xpath,
          document
,
          null
,
          XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
          null
        );

        if (elements.snapshotLength > 0
) {
          return false
;
        }
      }
    }

    return true
;
  }

  // 采集可见笔记
  private 
async collectVisibleNotes(): Promise
<NoteData[]> {
    const
 notes: NoteData[] = [];

    // 获取所有笔记元素
    const noteElements = document
.querySelectorAll(
      '#userPostedFeeds section.note-item, '
 +
      '[class*="note-item"], '
 +
      '[data-v-*][class*="feed-item"]'
    );

    for (const element of
 noteElements) {
      try
 {
        // 提取笔记ID
        const noteId = this
.extractNoteId(element);

        // 跳过已采集的笔记
        if (!noteId || this
.collectedNotes.has(noteId)) {
          continue
;
        }

        // 点击打开笔记详情
        await this
.openNoteDetail(element);

        // 等待详情加载
        await HumanBehaviorSimulator.randomDelay(1500, 3000
);

        // 提取笔记数据
        const noteData = await this
.extractNoteData(noteId);

        if
 (DataValidator.validateNoteData(noteData)) {
          notes.push(noteData);
          this
.collectedNotes.add(noteId);
          console.log(`✓ Collected note: ${noteId}`
);
        }

        // 关闭笔记详情
        await this
.closeNoteDetail();

        // 随机延迟
        await HumanBehaviorSimulator.randomDelay(1000, 3000
);

      } 
catch
 (error) {
        console.error('Failed to collect note:'
, error);
      }
    }

    return
 notes;
  }

  // 提取笔记ID
  private extractNoteId(element: Element): string | 
null
 {
    // 尝试多种方式获取ID
    const idAttributes = ['note-id', 'data-note-id', 'data-id'
];

    for (const attr of
 idAttributes) {
      const
 id = element.getAttribute(attr);
      if (id) return
 id;
    }

    // 从链接中提取
    const link = element.querySelector('a[href*="/notes/"]'
);
    if
 (link) {
      const href = link.getAttribute('href'
);
      const match = href?.match(/\/notes\/([a-zA-Z0-9]+)/
);
      if (match) return match[1
];
    }

    return null
;
  }

  // 打开笔记详情
  private 
async openNoteDetail(element: Element): Promise<void
> {
    await
 HumanBehaviorSimulator.humanClick(element);
  }

  // 关闭笔记详情
  private 
async closeNoteDetail(): Promise<void
> {
    // 查找关闭按钮
    const
 closeSelectors = [
      '.close-btn'
,
      '[class*="close"]'
,
      '[aria-label="关闭"]'
,
      'button[class*="modal-close"]'
    ];

    for (const selector of
 closeSelectors) {
      const closeBtn = document
.querySelector(selector);
      if
 (closeBtn) {
        await
 HumanBehaviorSimulator.humanClick(closeBtn);
        return
;
      }
    }

    // 备用：按ESC键
    const escEvent = new KeyboardEvent('keydown'
, {
      key: 'Escape'
,
      code: 'Escape'
,
      bubbles: true
    });
    document
.dispatchEvent(escEvent);
  }

  // 提取笔记数据
  private 
async extractNoteData(noteId: string): Promise
<NoteData> {
    return
 {
      noteId,
      noteTitle: await SmartXPathSelector.getData('noteTitle') || ''
,
      noteContent: await SmartXPathSelector.getData('noteContent') || ''
,
      noteTags: await this
.extractTags(),
      noteLikes: await SmartXPathSelector.getData('noteLikes') || '0'
,
      noteFavs: await SmartXPathSelector.getData('noteFavs') || '0'
,
      noteComs: await SmartXPathSelector.getData('noteComs') || '0'
,
      noteCommentsHtml: await this
.extractCommentsHtml()
    };
  }

  // 提取标签
  private 
async extractTags(): Promise
<string[]> {
    const
 tags: string[] = [];
    const tagElements = document
.querySelectorAll(
      'a#hash-tag, '
 +
      'a[href*="/search_result"], '
 +
      '[class*="tag-item"]'
    );

    tagElements.forEach(
element =>
 {
      const
 text = element.textContent?.trim();
      if (text && text.startsWith('#'
)) {
        tags.push(text);
      }
    });

    return
 tags;
  }

  // 提取评论HTML
  private 
async extractCommentsHtml(): Promise
<string> {
    const commentsContainer = document.querySelector('.comments-container'
);
    return commentsContainer?.innerHTML || ''
;
  }

  // 验证和清洗数据
  private validateAndClean(data: any): CollectedData {
    return
 {
      id: `collection_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
,
      url
: data.url,
      timestamp
: data.timestamp,
      userData
: DataValidator.cleanAndRepair(data.userData),
      notes: data.notes.filter((note: any) =>
 DataValidator.validateNoteData(note)),
      syncStatus: 'pending'
    };
  }

  // 从检查点恢复
  private 
async resumeFromCheckpoint(): Promise
<any> {
    const checkpoint = await CheckpointManager.loadCheckpoint(window
.location.href);

    if
 (checkpoint) {
      console.log('📌 Resuming from checkpoint...'
);
      return
 checkpoint;
    }

    return null
;
  }
}
九、文件结构（更新版）
需要创建的新文件
packages/
├── shared
/lib/utils/
│   ├── human-behavior.ts       
# 人类行为模拟器
│   ├── smart-xpath.ts          
# 智能XPath选择器
│   ├── data-validator.ts       
# 数据验证器
│   ├── rate-limiter.ts         
# 请求频率控制
│   ├── retry-manager.ts        
# 重试管理器
│   └── checkpoint-manager.ts   
# 断点续传管理

pages
/content/src/matches/xiaohongshu/
├── index.ts                     
# 入口文件
├── collector.ts                 
# 主采集器
├── config.ts                    
# 配置常量
└── types.ts                     
# 类型定义
十、测试计划（增强版）
10.1 反爬虫测试
• 长时间连续采集测试（2小时+）
• 高频请求限流测试
• 异常响应处理测试
10.2 数据准确性测试
• XPath选择器覆盖率测试
• 数据验证准确性测试
• 边界数据处理测试
10.3 系统稳定性测试
• 断点续传功能测试
• 错误恢复测试
• 内存泄漏测试
10.4 性能测试
• 大量数据采集测试（1000+笔记）
• 响应时间测试
• 资源消耗监控
十一、风险控制
11.1 反爬虫风险
• 风险：IP封禁、账号限制
• 对策：
◦ 严格控制请求频率
◦ 随机化所有操作
◦ 提供手动暂停/恢复功能
◦ 建议用户使用小号测试
11.2 数据准确性风险
• 风险：页面结构变化导致采集失败
• 对策：
◦ 多重XPath策略
◦ CSS选择器备用方案
◦ 定期更新选择器配置
◦ 详细的错误日志
11.3 法律合规风险
• 风险：违反服务条款
• 对策：
◦ 仅供个人学习使用声明
◦ 不存储敏感信息
◦ 遵守robots.txt
◦ 提供数据删除功能

十一、优化建议
性能优化
◦ 实现内存分页，避免大量数据导致内存溢出
◦ 使用 IndexedDB 替代 Chrome Storage 存储大量数据
◦ 实现数据压缩
用户体验
◦ 添加采集预估时间
◦ 实时进度条显示
◦ 支持批量导出
◦ 添加数据筛选功能
扩展功能
◦ 支持定时采集
◦ 支持多账号管理
◦ 添加数据对比分析
◦ 集成更多导出格式

