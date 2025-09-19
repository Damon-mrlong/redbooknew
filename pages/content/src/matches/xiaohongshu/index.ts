import { XiaohongshuCollector } from '../../../../../../packages/shared/lib/utils/collector';

console.log('✅ XHS Content Script Injected. Version: manual-fix-final-2');

(window as any).startCollection = async () => {
  console.log('▶️ Manually triggered: startCollection()');
  try {
    const collector = new XiaohongshuCollector();
    const data = await collector.collect();
    return data;
  } catch (error) {
    console.error('❌ Error during startCollection:', error);
  }
};