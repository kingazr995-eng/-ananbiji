'use client';

import { useState, useEffect } from 'react';
import { MessageCircle, FileText } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'chat' | 'notes'>('chat');

  // 根据当前路径更新活跃Tab
  useEffect(() => {
    if (pathname.startsWith('/chat')) {
      setActiveTab('chat');
    } else if (pathname.startsWith('/notes')) {
      setActiveTab('notes');
    }
  }, [pathname]);

  // 切换Tab
  const handleTabChange = (tab: 'chat' | 'notes') => {
    setActiveTab(tab);
    if (tab === 'chat') {
      router.push('/chat');
    } else {
      router.push('/notes');
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* 页面内容 */}
      {children}

      {/* 底部导航 */}
      <nav className="bottom-nav">
        <div 
          className={`nav-item ${activeTab === 'chat' ? 'active' : ''}`}
          onClick={() => handleTabChange('chat')}
        >
          <MessageCircle size={24} />
          <span className="text-xs mt-1">对话</span>
        </div>
        <div 
          className={`nav-item ${activeTab === 'notes' ? 'active' : ''}`}
          onClick={() => handleTabChange('notes')}
        >
          <FileText size={24} />
          <span className="text-xs mt-1">笔记</span>
        </div>
      </nav>
    </div>
  );
}