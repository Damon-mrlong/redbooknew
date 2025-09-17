/**
 * 断点续传管理器 - IndexedDB版本
 * 支持采集进度的保存和恢复
 */
export class CheckpointManager {
  private static readonly DB_NAME = 'XiaohongshuCheckpointDB';
  private static readonly STORE_NAME = 'checkpoints';
  private static readonly CHECKPOINT_VALIDITY = 24 * 60 * 60 * 1000; // 24小时有效期
  private db: IDBDatabase | null = null;

  /**
   * 初始化IndexedDB
   */
  private async initDB(): Promise<IDBDatabase> {
    if (this.db) {
      return this.db;
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(CheckpointManager.DB_NAME, 1);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // 创建对象存储
        if (!db.objectStoreNames.contains(CheckpointManager.STORE_NAME)) {
          const store = db.createObjectStore(CheckpointManager.STORE_NAME, { keyPath: 'id' });
          store.createIndex('url', 'url', { unique: false });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('status', 'status', { unique: false });
        }
      };
    });
  }

  /**
   * 保存检查点
   */
  async saveCheckpoint(data: {
    url: string;
    progress: any;
    completedItems: string[];
    remainingItems: string[];
    userData?: any;
    collectedNotes?: any[];
    status?: 'running' | 'paused' | 'completed' | 'error';
  }): Promise<void> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([CheckpointManager.STORE_NAME], 'readwrite');
      const store = transaction.objectStore(CheckpointManager.STORE_NAME);

      const checkpoint = {
        id: this.generateCheckpointId(data.url),
        url: data.url,
        progress: data.progress,
        completedItems: data.completedItems || [],
        remainingItems: data.remainingItems || [],
        userData: data.userData || null,
        collectedNotes: data.collectedNotes || [],
        status: data.status || 'running',
        timestamp: Date.now(),
        version: '1.0.0'
      };

      await new Promise<void>((resolve, reject) => {
        const request = store.put(checkpoint);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });

      console.log(`✅ Checkpoint saved: ${data.completedItems.length} completed, ${data.remainingItems.length} remaining`);
    } catch (error) {
      console.error('❌ Failed to save checkpoint:', error);
      throw error;
    }
  }

  /**
   * 加载检查点
   */
  async loadCheckpoint(url: string): Promise<any | null> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([CheckpointManager.STORE_NAME], 'readonly');
      const store = transaction.objectStore(CheckpointManager.STORE_NAME);
      const index = store.index('url');

      const request = index.openCursor(IDBKeyRange.only(url));
      
      return new Promise((resolve, reject) => {
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) {
            resolve(null);
            return;
          }

          const checkpoint = cursor.value;

          // 检查有效期
          const age = Date.now() - checkpoint.timestamp;
          if (age > CheckpointManager.CHECKPOINT_VALIDITY) {
            console.log('⏰ Checkpoint expired, removing...');
            this.deleteCheckpoint(checkpoint.id).catch(() => {});
            resolve(null);
            return;
          }

          console.log(`✅ Checkpoint loaded: ${checkpoint.completedItems.length} items already completed`);
          resolve(checkpoint);
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('❌ Failed to load checkpoint:', error);
      return null;
    }
  }

  /**
   * 更新检查点进度
   */
  async updateProgress(
    url: string, 
    itemId: string, 
    additionalData?: {
      progress?: any;
      collectedNotes?: any[];
      status?: string;
    }
  ): Promise<void> {
    try {
      const checkpoint = await this.loadCheckpoint(url);
      if (!checkpoint) {
        console.warn('⚠️ No checkpoint found to update');
        return;
      }

      // 更新完成列表
      if (!checkpoint.completedItems.includes(itemId)) {
        checkpoint.completedItems.push(itemId);
      }

      // 从剩余列表中移除
      const index = checkpoint.remainingItems.indexOf(itemId);
      if (index > -1) {
        checkpoint.remainingItems.splice(index, 1);
      }

      // 更新额外数据
      if (additionalData) {
        Object.assign(checkpoint, additionalData);
      }

      // 更新时间戳
      checkpoint.timestamp = Date.now();

      // 保存更新
      await this.saveCheckpoint(checkpoint);
    } catch (error) {
      console.error('❌ Failed to update checkpoint progress:', error);
      throw error;
    }
  }

  /**
   * 删除检查点
   */
  async deleteCheckpoint(checkpointId: string): Promise<void> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([CheckpointManager.STORE_NAME], 'readwrite');
      const store = transaction.objectStore(CheckpointManager.STORE_NAME);

      await new Promise<void>((resolve, reject) => {
        const request = store.delete(checkpointId);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });

      console.log(`🗑️ Checkpoint deleted: ${checkpointId}`);
    } catch (error) {
      console.error('❌ Failed to delete checkpoint:', error);
      throw error;
    }
  }

  /**
   * 清除过期检查点
   */
  async cleanExpiredCheckpoints(): Promise<number> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([CheckpointManager.STORE_NAME], 'readwrite');
      const store = transaction.objectStore(CheckpointManager.STORE_NAME);
      const index = store.index('timestamp');

      const cutoffTime = Date.now() - CheckpointManager.CHECKPOINT_VALIDITY;
      const range = IDBKeyRange.upperBound(cutoffTime);

      const request = index.openCursor(range);
      let deletedCount = 0;

      return new Promise((resolve, reject) => {
        request.onsuccess = () => {
          const cursor = request.result;
          if (cursor) {
            cursor.delete();
            deletedCount++;
            cursor.continue();
          } else {
            console.log(`🧹 Cleaned ${deletedCount} expired checkpoints`);
            resolve(deletedCount);
          }
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('❌ Failed to clean expired checkpoints:', error);
      throw error;
    }
  }

  /**
   * 获取所有检查点
   */
  async getAllCheckpoints(): Promise<any[]> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([CheckpointManager.STORE_NAME], 'readonly');
      const store = transaction.objectStore(CheckpointManager.STORE_NAME);

      return new Promise((resolve, reject) => {
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('❌ Failed to get all checkpoints:', error);
      return [];
    }
  }

  /**
   * 获取检查点统计信息
   */
  async getStats(): Promise<{
    totalCheckpoints: number;
    activeCheckpoints: number;
    expiredCheckpoints: number;
    totalItems: number;
    averageProgress: number;
  }> {
    try {
      const checkpoints = await this.getAllCheckpoints();
      const now = Date.now();
      
      let activeCheckpoints = 0;
      let expiredCheckpoints = 0;
      let totalItems = 0;
      let totalProgress = 0;

      checkpoints.forEach(checkpoint => {
        const age = now - checkpoint.timestamp;
        if (age > CheckpointManager.CHECKPOINT_VALIDITY) {
          expiredCheckpoints++;
        } else {
          activeCheckpoints++;
        }

        const completed = checkpoint.completedItems?.length || 0;
        const remaining = checkpoint.remainingItems?.length || 0;
        const total = completed + remaining;
        
        if (total > 0) {
          totalItems += total;
          totalProgress += completed / total;
        }
      });

      return {
        totalCheckpoints: checkpoints.length,
        activeCheckpoints,
        expiredCheckpoints,
        totalItems,
        averageProgress: totalItems > 0 ? totalProgress / activeCheckpoints : 0
      };
    } catch (error) {
      console.error('❌ Failed to get checkpoint stats:', error);
      return {
        totalCheckpoints: 0,
        activeCheckpoints: 0,
        expiredCheckpoints: 0,
        totalItems: 0,
        averageProgress: 0
      };
    }
  }

  /**
   * 恢复采集
   */
  async resumeCollection(url: string): Promise<{
    canResume: boolean;
    checkpoint?: any;
    message: string;
  }> {
    try {
      const checkpoint = await this.loadCheckpoint(url);
      
      if (!checkpoint) {
        return {
          canResume: false,
          message: '没有找到可恢复的采集进度'
        };
      }

      // 检查状态
      if (checkpoint.status === 'completed') {
        return {
          canResume: false,
          message: '采集已完成，无法恢复'
        };
      }

      // 检查进度
      const completed = checkpoint.completedItems?.length || 0;
      const remaining = checkpoint.remainingItems?.length || 0;
      
      return {
        canResume: true,
        checkpoint,
        message: `可恢复采集进度：已完成 ${completed} 项，剩余 ${remaining} 项`
      };
    } catch (error) {
      console.error('❌ Failed to resume collection:', error);
      return {
        canResume: false,
        message: '恢复采集失败'
      };
    }
  }

  /**
   * 暂停采集
   */
  async pauseCollection(url: string): Promise<void> {
    try {
      const checkpoint = await this.loadCheckpoint(url);
      if (checkpoint) {
        checkpoint.status = 'paused';
        checkpoint.timestamp = Date.now();
        await this.saveCheckpoint(checkpoint);
        console.log('⏸️ Collection paused');
      }
    } catch (error) {
      console.error('❌ Failed to pause collection:', error);
      throw error;
    }
  }

  /**
   * 生成检查点ID
   */
  private generateCheckpointId(url: string): string {
    // 使用URL的哈希值作为ID
    let hash = 0;
    for (let i = 0; i < url.length; i++) {
      const char = url.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 转换为32位整数
    }
    return `checkpoint_${Math.abs(hash)}`;
  }

  /**
   * 关闭数据库连接
   */
  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}