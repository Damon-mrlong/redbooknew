import { HumanBehaviorSimulator } from '../../../../../../packages/shared/lib/utils/human-behavior';
import { SmartXPathSelector } from '../../../../../../packages/shared/lib/utils/smart-xpath';
import { RetryManager } from '../../../../../../packages/shared/lib/utils/retry-manager';
import { UserProfile, NoteInfo, CollectionRecord } from './types';

export class XiaohongshuCollector {
  async collect(): Promise<Partial<CollectionRecord>> {
    try {
      console.log('🚀 Starting collection process...');
      await HumanBehaviorSimulator.randomDelay(500, 1500);

      const userData = await this.collectUserData();
      const notes = await this.collectNotesProgressive(); 

      const finalData = {
        profile: userData,
        notes: notes,
        notesCount: notes.length,
      };

      console.log('✅ Collection completed successfully', finalData);
      return finalData;
    } catch (error) {
      console.error('❌ Collection failed:', error);
      throw error;
    }
  }

  private async collectUserData(): Promise<UserProfile> {
    console.log('👤 Collecting user data...');
    return await RetryManager.retryWithBackoff(async () => {
      const data: UserProfile = {
        userName: await SmartXPathSelector.getData('userName') || '',
        userId: await SmartXPathSelector.getData('userId') || '',
        userIp: await SmartXPathSelector.getData('userIp') || undefined,
        userDesc: await SmartXPathSelector.getData('userDesc') || undefined,
        userSubCount: parseInt(await SmartXPathSelector.getData('userSub') || '0', 10),
        userFollowersCount: parseInt(await SmartXPathSelector.getData('userFollowers') || '0', 10),
        userLikesAndFavsCount: parseInt(await SmartXPathSelector.getData('userLikes') || '0', 10),
      };
      if (!data.userName || !data.userId) {
        throw new Error('User data validation failed: userName or userId is missing.');
      }
      return data;
    });
  }

  private async collectNotesProgressive(): Promise<NoteInfo[]> {
     console.log('📝 Collecting notes... (MVP: currently collects 0 notes)');
     return [];
  }
}