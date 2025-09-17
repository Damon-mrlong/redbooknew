/**
 * 小红书采集器类型定义
 */

/**
 * 用户基本信息
 */
export interface UserData {
  userName: string;
  userId: string;
  userIp?: string;
  userDesc?: string;
  userSub?: string;
  userFollowers?: string;
  userLikes?: string;
}

/**
 * 笔记基本信息（MVP版本）
 */
export interface NoteData {
  noteId: string;
  noteTitle?: string;
  noteCover?: string;
  noteUrl?: string;
  collectedAt: number;
}

/**
 * 采集进度信息
 */
export interface CollectionProgress {
  totalNotes: number;
  collectedNotes: number;
  currentPage: number;
  scrollCount: number;
  startTime: number;
  estimatedTimeLeft?: number;
}

/**
 * 采集状态
 */
export type CollectionStatus = 'idle' | 'running' | 'paused' | 'completed' | 'error' | 'stopped';

/**
 * 采集配置
 */
export interface CollectionConfig {
  maxNotes?: number; // 最大采集笔记数，默认100
  scrollDelay?: number; // 滚动延迟，默认2000ms
  maxScrollCount?: number; // 最大滚动次数，默认50
  enableCheckpoint?: boolean; // 启用断点续传，默认true
  smartDelay?: boolean; // 启用智能延迟，默认true
  errorHandling?: 'strict' | 'tolerant' | 'smart'; // 错误处理模式，默认smart
}

/**
 * 采集结果
 */
export interface CollectionResult {
  id: string;
  url: string;
  timestamp: number;
  userData: UserData;
  notes: NoteData[];
  progress: CollectionProgress;
  status: CollectionStatus;
  error?: string;
  syncStatus: 'pending' | 'synced' | 'failed';
}

/**
 * 检查点数据
 */
export interface CheckpointData {
  id: string;
  url: string;
  progress: CollectionProgress;
  completedItems: string[];
  remainingItems: string[];
  userData: UserData;
  collectedNotes: NoteData[];
  status: CollectionStatus;
  timestamp: number;
  version: string;
}

/**
 * 采集统计信息
 */
export interface CollectionStats {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  rateLimitHits: number;
  retryCount: number;
  dataValidationPassed: number;
  dataValidationFailed: number;
}

/**
 * 采集事件类型
 */
export type CollectionEventType = 
  | 'start'
  | 'pause'
  | 'resume'
  | 'stop'
  | 'complete'
  | 'error'
  | 'progress'
  | 'note_collected'
  | 'user_data_collected'
  | 'checkpoint_saved'
  | 'rate_limit_hit'
  | 'retry_attempt';

/**
 * 采集事件数据
 */
export interface CollectionEvent {
  type: CollectionEventType;
  timestamp: number;
  data?: any;
  message?: string;
}

/**
 * 采集控制器接口
 */
export interface ICollectionController {
  start(): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  getProgress(): CollectionProgress;
  getStatus(): CollectionStatus;
  getConfig(): CollectionConfig;
  updateConfig(config: Partial<CollectionConfig>): void;
  getStats(): CollectionStats;
  getEvents(): CollectionEvent[];
  onEvent(callback: (event: CollectionEvent) => void): void;
  offEvent(callback: (event: CollectionEvent) => void): void;
}

/**
 * 消息类型（用于扩展内部通信）
 */
export type CollectorMessageType = 
  | 'start_collection'
  | 'pause_collection'
  | 'resume_collection'
  | 'stop_collection'
  | 'get_status'
  | 'get_progress'
  | 'get_config'
  | 'update_config'
  | 'get_result'
  | 'clear_data'
  | 'export_data';

/**
 * 消息数据格式
 */
export interface CollectorMessage {
  type: CollectorMessageType;
  payload?: any;
  messageId?: string;
  timestamp: number;
}

/**
 * 消息响应格式
 */
export interface CollectorResponse {
  success: boolean;
  data?: any;
  error?: string;
  messageId?: string;
  timestamp: number;
}

/**
 * 导出格式选项
 */
export type ExportFormat = 'json' | 'csv' | 'xlsx';

/**
 * 导出配置
 */
export interface ExportConfig {
  format: ExportFormat;
  includeUserData: boolean;
  includeNotes: boolean;
  includeProgress: boolean;
  includeStats: boolean;
  filter?: {
    dateRange?: {
      start: number;
      end: number;
    };
    noteCount?: {
      min: number;
      max: number;
    };
  };
}

/**
 * 导出结果
 */
export interface ExportResult {
  success: boolean;
  downloadUrl?: string;
  filename?: string;
  size?: number;
  recordCount?: number;
  error?: string;
  timestamp: number;
}

/**
 * 采集错误类型
 */
export type CollectionErrorType = 
  | 'network_error'
  | 'rate_limit_error'
  | 'validation_error'
  | 'timeout_error'
  | 'permission_error'
  | 'not_found_error'
  | 'unknown_error';

/**
 * 采集错误详情
 */
export interface CollectionError {
  type: CollectionErrorType;
  message: string;
  code?: string;
  details?: any;
  timestamp: number;
  stack?: string;
}

/**
 * 性能监控数据
 */
export interface PerformanceMetrics {
  memoryUsage: {
    used: number;
    total: number;
    percentage: number;
  };
  cpuUsage?: number;
  networkRequests: {
    total: number;
    successful: number;
    failed: number;
    averageTime: number;
  };
  timing: {
    startTime: number;
    elapsed: number;
    estimatedRemaining: number;
  };
}

/**
 * 验证规则
 */
export interface ValidationRule {
  field: string;
  required?: boolean;
  type?: 'string' | 'number' | 'boolean' | 'array' | 'object';
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: any) => boolean;
  message?: string;
}

/**
 * 验证结果
 */
export interface ValidationResult {
  valid: boolean;
  errors: {
    field: string;
    message: string;
    value: any;
  }[];
  warnings?: {
    field: string;
    message: string;
    value: any;
  }[];
}