import { XiaohongshuCollector } from './collector';

function initialize() {
  // 这条日志现在只会在页面完全准备好后才打印
  console.log('✅ XHS Content Script Initialized and Ready (v3).');
  
  // 将采集函数暴露到 window 对象，方便我们从控制台手动触发
  (window as any).startCollection = async () => {
    console.log('▶️ Manually triggered: startCollection()');
    try {
      const collector = new XiaohongshuCollector();
      const data = await collector.collect();
      console.log('✅ Collection finished successfully. Data:', data);
      return data;
    } catch (error) {
      console.error('❌ Error during startCollection:', error);
    }
  };
}

// 这是关键：确保在整个页面DOM加载完成后再执行我们的初始化函数
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  // 如果 DOMContentLoaded 已经发生，则直接初始化
  initialize();
}