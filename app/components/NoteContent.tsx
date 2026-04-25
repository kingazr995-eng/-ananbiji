'use client';

import React, { useState } from 'react';

interface NoteContentProps {
  content: string;
  isDarkMode: boolean;
  onKnowledgePointClick: (point: string) => void;
  onKnowledgePointDelete: (point: string) => void;
}

const NoteContent: React.FC<NoteContentProps> = ({ 
  content, 
  isDarkMode, 
  onKnowledgePointClick, 
  onKnowledgePointDelete 
}) => {
  const [showMenu, setShowMenu] = useState<{ show: boolean; point: string; x: number; y: number }>({
    show: false,
    point: '',
    x: 0,
    y: 0
  });

  // 渲染笔记内容，将 [[知识点]] 转换为可点击的链接
  const renderContent = () => {
    if (!content) {
      return <p style={{ color: isDarkMode ? '#9ca3af' : '#6b7280' }}>点击编辑添加知识点</p>;
    }

    const parts = content.split(/(\[\[.*?\]\])/g);
    
    return (
      <div>
        {parts.map((part, index) => {
          const match = part.match(/\[\[(.*?)\]\]/);
          if (match) {
            const point = match[1];
            return (
              <span key={index}>
                <span
                  style={{
                    color: '#3b82f6',
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    onKnowledgePointClick(point);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setShowMenu({
                      show: true,
                      point,
                      x: e.clientX,
                      y: e.clientY
                    });
                  }}
                >
                  [[{point}]]
                </span>
              </span>
            );
          }
          return <span key={index}>{part}</span>;
        })}
      </div>
    );
  };

  return (
    <div style={{ position: 'relative' }}>
      {renderContent()}
      
      {/* 知识点菜单 */}
      {showMenu.show && (
        <div
          style={{
            position: 'fixed',
            left: showMenu.x,
            top: showMenu.y,
            backgroundColor: isDarkMode ? '#1f2937' : '#ffffff',
            border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
            borderRadius: '6px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            zIndex: 1000,
            minWidth: '150px'
          }}
        >
          <div style={{ padding: '4px' }}>
            <button
              onClick={() => {
                onKnowledgePointClick(showMenu.point);
                setShowMenu({ ...showMenu, show: false });
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '8px 12px',
                border: 'none',
                backgroundColor: 'transparent',
                color: isDarkMode ? '#f9fafb' : '#111827',
                cursor: 'pointer',
                borderRadius: '4px'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#374151' : '#f3f4f6'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              查看
            </button>
            <button
              onClick={() => {
                onKnowledgePointDelete(showMenu.point);
                setShowMenu({ ...showMenu, show: false });
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '8px 12px',
                border: 'none',
                backgroundColor: 'transparent',
                color: '#ef4444',
                cursor: 'pointer',
                borderRadius: '4px'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#7f1d1d' : '#fee2e2'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              删除链接
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NoteContent;
