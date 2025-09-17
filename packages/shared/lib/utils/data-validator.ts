/**
 * 数据验证器 - 提供数据验证、清洗和修复功能
 */
export class DataValidator {
  /**
   * 验证用户数据完整性
   * @param data 用户数据对象
   * @returns 验证结果
   */
  static validateUserData(data: any): boolean {
    const requiredFields = ['userName', 'userId'];

    for (const field of requiredFields) {
      if (!data[field] || data[field].length === 0) {
        console.error(`Missing required field: ${field}`);
        return false;
      }
    }

    // 验证数据格式
    if (data.userId && !/^\d+$/.test(data.userId)) {
      console.error(`Invalid userId format: ${data.userId}`);
      return false;
    }

    return true;
  }

  /**
   * 验证笔记数据
   * @param note 笔记数据对象
   * @returns 验证结果
   */
  static validateNoteData(note: any): boolean {
    // 至少需要有ID和内容
    if (!note.noteId || !note.noteContent) {
      return false;
    }

    // 验证ID格式
    if (!/^[a-zA-Z0-9]{10,}$/.test(note.noteId)) {
      return false;
    }

    return true;
  }

  /**
   * 清洗和修复数据
   * @param data 原始数据
   * @returns 清洗后的数据
   */
  static cleanAndRepair(data: any): any {
    const cleaned = { ...data };

    // 设置默认值
    const defaults = {
      userIp: '未知',
      userDesc: '暂无简介',
      userSub: '0',
      userFollowers: '0',
      userLikes: '0'
    };

    for (const [key, defaultValue] of Object.entries(defaults)) {
      if (!cleaned[key] || cleaned[key] === '') {
        cleaned[key] = defaultValue;
      }
    }

    return cleaned;
  }

  /**
   * 验证小红书号格式
   * @param userId 小红书号
   * @returns 验证结果
   */
  static validateUserId(userId: string): boolean {
    const cleaned = userId.replace('小红书号：', '').trim();
    return /^\d{6,}$/.test(cleaned);
  }

  /**
   * 验证粉丝数格式
   * @param followers 粉丝数字符串
   * @returns 验证结果
   */
  static validateFollowers(followers: string): boolean {
    return /^[\d.]+[万kKwW]?$/.test(followers);
  }

  /**
   * 验证获赞数格式
   * @param likes 获赞数字符串
   * @returns 验证结果
   */
  static validateLikes(likes: string): boolean {
    return /^[\d.]+[万kKwW]?$/.test(likes);
  }

  /**
   * 验证笔记ID格式
   * @param noteId 笔记ID
   * @returns 验证结果
   */
  static validateNoteId(noteId: string): boolean {
    return noteId.length >= 10 && /^[a-zA-Z0-9]+$/.test(noteId);
  }

  /**
   * 验证用户名格式
   * @param userName 用户名
   * @returns 验证结果
   */
  static validateUserName(userName: string): boolean {
    return userName.length > 0 && userName.length < 50;
  }
}
