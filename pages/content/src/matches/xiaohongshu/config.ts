/**
 * 小红书采集器配置文件
 */

import type { CollectionConfig, ValidationRule } from './types';

/**
 * 默认采集配置（MVP版本）
 */
export const DEFAULT_COLLECTION_CONFIG: CollectionConfig = {
  maxNotes: 100, // 最大采集100个笔记（MVP限制）
  scrollDelay: 2000, // 滚动延迟2秒（标准版反爬虫）
  maxScrollCount: 50, // 最大滚动50次
  enableCheckpoint: true, // 启用断点续传
  smartDelay: true, // 启用智能延迟
  errorHandling: 'smart' // 智能错误处理模式
};

/**
 * 采集器常量
 */
export const COLLECTOR_CONSTANTS = {
  // 页面相关
  SCROLL_STEP_SIZE: 300, // 每次滚动300像素
  WAIT_AFTER_SCROLL: 1500, // 滚动后等待1.5秒
  MAX_CONSECUTIVE_EMPTY_SCROLLS: 3, // 最大连续空滚动次数
  
  // 超时设置
  ELEMENT_WAIT_TIMEOUT: 10000, // 元素等待超时10秒
  PAGE_LOAD_TIMEOUT: 30000, // 页面加载超时30秒
  COLLECTION_TIMEOUT: 3600000, // 采集总超时1小时
  
  // 重试设置
  MAX_RETRY_ATTEMPTS: 3, // 最大重试次数
  RETRY_BASE_DELAY: 2000, // 重试基础延迟2秒
  
  // 验证设置
  MIN_USER_NAME_LENGTH: 1, // 最小用户名长度
  MAX_USER_NAME_LENGTH: 50, // 最大用户名长度
  MIN_NOTE_ID_LENGTH: 10, // 最小笔记ID长度
  
  // 性能设置
  MEMORY_CHECK_INTERVAL: 30000, // 内存检查间隔30秒
  MAX_MEMORY_USAGE: 0.8, // 最大内存使用率80%
  
  // 日志设置
  LOG_LEVEL: 'info', // 日志级别
  MAX_LOG_ENTRIES: 1000, // 最大日志条数
  
  // UI设置
  PROGRESS_UPDATE_INTERVAL: 1000, // 进度更新间隔1秒
  TOAST_DURATION: 3000, // 提示持续时间3秒
} as const;

/**
 * 小红书页面选择器配置
 */
export const XIAOHONGSHU_SELECTORS = {
  // 页面标识
  pageIdentifier: {
    hostname: ['xiaohongshu.com', 'www.xiaohongshu.com'],
    pathPatterns: ['/user/profile/', '/explore/']
  },
  
  // 用户信息选择器
  user: {
    name: [
      '//div[contains(@class, "user-name")]/text()',
      '//h1[contains(@class, "name")]/text()',
      '//span[contains(@class, "username")]/text()'
    ],
    id: [
      '//span[contains(text(), "小红书号：")]/following-sibling::text()',
      '//span[contains(text(), "小红书号:")]/following-sibling::span/text()',
      '//span[@class="user-redId"]/text()'
    ],
    ip: [
      '//span[contains(text(), "IP属地：")]/text()',
      '//span[contains(@class, "user-IP")]/text()'
    ],
    description: [
      '//div[contains(@class, "desc")]/text()',
      '//div[contains(@class, "user-desc")]/text()'
    ],
    followers: [
      '//span[contains(@class, "fans")]/text()',
      '//span[contains(@class, "follower")]/text()'
    ],
    following: [
      '//span[contains(@class, "follow")]/text()',
      '//span[contains(@class, "following")]/text()'
    ],
    likes: [
      '//span[contains(@class, "liked")]/text()',
      '//span[contains(@class, "like")]/text()'
    ]
  },
  
  // 笔记列表选择器（MVP版本）
  noteList: {
    container: [
      '//div[@id="userPostedFeeds"]',
      '//div[contains(@class, "feeds-container")]',
      '//div[contains(@class, "note-list")]'
    ],
    noteCard: [
      '//section[contains(@class, "note-item")]',
      '//article',
      '//div[contains(@class, "note-card")]'
    ],
    noteId: [
      './/div[@note-id]/@note-id',
      './/a[contains(@href, "/explore/")]/@href',
      './/@data-note-id'
    ],
    title: [
      './/a[contains(@class, "title")]/text()',
      './/h3[contains(@class, "title")]/text()',
      './/div[contains(@class, "note-title")]/text()'
    ],
    cover: [
      './/img[contains(@class, "cover")]/@src',
      './/img[contains(@class, "image")]/@src'
    ],
    link: [
      './/a[contains(@href, "/explore/")]/@href'
    ]
  },
  
  // 通用元素选择器
  common: {
    loadMore: [
      '//button[contains(text(), "加载更多")]',
      '//div[contains(@class, "load-more")]/button',
      '//span[contains(text(), "查看更多")]'
    ],
    noMore: [
      '//div[contains(text(), "没有更多")]',
      '//div[contains(text(), "已经到底")]',
      '//span[contains(text(), "暂无更多内容")]'
    ],
    loading: [
      '//div[contains(@class, "loading")]',
      '//span[contains(@class, "loading")]',
      '//div[contains(@class, "spinner")]'
    ]
  }
};

/**
 * 数据验证规则
 */
export const VALIDATION_RULES: Record<string, ValidationRule[]> = {
  userData: [
    {
      field: 'userName',
      required: true,
      type: 'string',
      min: COLLECTOR_CONSTANTS.MIN_USER_NAME_LENGTH,
      max: COLLECTOR_CONSTANTS.MAX_USER_NAME_LENGTH,
      message: '用户名长度必须在1-50个字符之间'
    },
    {
      field: 'userId',
      required: true,
      type: 'string',
      pattern: /^\d{6,}$/,
      message: '小红书号必须为6位以上数字'
    }
  ],
  
  noteData: [
    {
      field: 'noteId',
      required: true,
      type: 'string',
      min: COLLECTOR_CONSTANTS.MIN_NOTE_ID_LENGTH,
      pattern: /^[a-zA-Z0-9]+$/,
      message: '笔记ID必须为10位以上字母数字组合'
    }
  ]
};

/**
 * 错误消息配置
 */
export const ERROR_MESSAGES = {
  // 页面相关错误
  pageNotLoaded: '页面未完全加载，请等待页面加载完成',
  pageNotXiaohongshu: '当前页面不是小红书页面，无法开始采集',
  elementNotFound: (element: string) => `未找到元素：${element}`,
  elementTimeout: (element: string) => `等待元素超时：${element}`,
  
  // 采集相关错误
  collectionFailed: '采集失败',
  collectionTimeout: '采集超时，请重试',
  collectionStopped: '采集已停止',
  collectionPaused: '采集已暂停',
  
  // 数据相关错误
  dataValidationFailed: '数据验证失败',
  userDataMissing: '用户数据不完整',
  noteDataMissing: '笔记数据不完整',
  
  // 网络相关错误
  networkError: '网络错误，请检查网络连接',
  rateLimitHit: '请求频率过高，请稍后重试',
  requestTimeout: '请求超时，请重试',
  
  // 存储相关错误
  storageQuotaExceeded: '存储空间不足',
  storagePermissionDenied: '存储权限被拒绝',
  checkpointSaveFailed: '检查点保存失败',
  checkpointLoadFailed: '检查点加载失败',
  
  // 配置相关错误
  configInvalid: '配置参数无效',
  configNotFound: '配置文件未找到',
  
  // 系统相关错误
  outOfMemory: '内存不足',
  unknownError: '未知错误，请查看控制台日志'
};

/**
 * 成功消息配置
 */
export const SUCCESS_MESSAGES = {
  collectionStarted: '采集已开始',
  collectionCompleted: '采集已完成',
  collectionPaused: '采集已暂停',
  collectionResumed: '采集已恢复',
  userDataCollected: '用户信息采集完成',
  noteCollected: (count: number) => `已采集 ${count} 个笔记`,
  checkpointSaved: '检查点已保存',
  checkpointLoaded: '检查点已加载',
  dataExported: '数据导出完成',
  dataCleared: '数据已清除'
};

/**
 * 事件类型配置
 */
export const EVENT_TYPES = {
  // 采集生命周期事件
  COLLECTION_START: 'start',
  COLLECTION_PAUSE: 'pause',
  COLLECTION_RESUME: 'resume',
  COLLECTION_STOP: 'stop',
  COLLECTION_COMPLETE: 'complete',
  COLLECTION_ERROR: 'error',
  
  // 进度事件
  PROGRESS_UPDATE: 'progress',
  NOTE_COLLECTED: 'note_collected',
  USER_DATA_COLLECTED: 'user_data_collected',
  
  // 系统事件
  CHECKPOINT_SAVED: 'checkpoint_saved',
  RATE_LIMIT_HIT: 'rate_limit_hit',
  RETRY_ATTEMPT: 'retry_attempt',
  
  // 性能事件
  MEMORY_WARNING: 'memory_warning',
  PERFORMANCE_UPDATE: 'performance_update'
} as const;

/**
 * 调试配置
 */
export const DEBUG_CONFIG = {
  enabled: process.env.NODE_ENV === 'development',
  logLevel: process.env.LOG_LEVEL || 'info',
  showPerformanceMetrics: true,
  enableDetailedLogging: false,
  mockDataForTesting: false
};

/**
 * 导出配置
 */
export const EXPORT_CONFIG = {
  defaultFormat: 'json',
  supportedFormats: ['json', 'csv', 'xlsx'],
  maxExportSize: 50 * 1024 * 1024, // 50MB
  includeMetadata: true,
  prettyPrint: true
};

/**
 * 版本信息
 */
export const VERSION_INFO = {
  version: '1.0.0',
  build: '20250917',
  compatibility: {
    chrome: '88+',
    firefox: '90+',
    edge: '88+'
  }
};

/**
 * 实验性功能配置
 */
export const EXPERIMENTAL_FEATURES = {
  enableAiDetection: false,
  enableAdvancedFilters: false,
  enableRealTimeSync: false,
  enableAutoUpdates: false
};

/**
 * 配置验证函数
 */
export function validateConfig(config: Partial<CollectionConfig>): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // 验证maxNotes
  if (config.maxNotes !== undefined) {
    if (typeof config.maxNotes !== 'number' || config.maxNotes <= 0) {
      errors.push('maxNotes必须为正数');
    } else if (config.maxNotes > 1000) {
      warnings.push('maxNotes设置过大可能影响性能');
    }
  }
  
  // 验证scrollDelay
  if (config.scrollDelay !== undefined) {
    if (typeof config.scrollDelay !== 'number' || config.scrollDelay < 500) {
      errors.push('scrollDelay不能小于500ms');
    } else if (config.scrollDelay < 1000) {
      warnings.push('scrollDelay设置过小可能触发反爬虫');
    }
  }
  
  // 验证maxScrollCount
  if (config.maxScrollCount !== undefined) {
    if (typeof config.maxScrollCount !== 'number' || config.maxScrollCount <= 0) {
      errors.push('maxScrollCount必须为正数');
    }
  }
  
  // 验证errorHandling
  if (config.errorHandling !== undefined) {
    const validModes = ['strict', 'tolerant', 'smart'];
    if (!validModes.includes(config.errorHandling)) {
      errors.push(`errorHandling必须为${validModes.join(', ')}之一`);
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}