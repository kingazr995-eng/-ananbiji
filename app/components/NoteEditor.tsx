'use client';

import React, { useState } from 'react';

interface NoteEditorProps {
  content: string;
  onSave: (content: string) => void;
  isDarkMode: boolean;
}

const NoteEditor: React.FC<NoteEditorProps> = ({ 
  content, 
  onSave, 
  isDarkMode 
}) => {
  const [editedContent, setEditedContent] = useState(content);
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = () => {
    onSave(editedContent);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedContent(content);
    setIsEditing(false);
  };

  if (!isEditing) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ 
          padding: '12px', 
          border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`, 
          borderRadius: '6px', 
          backgroundColor: isDarkMode ? '#1f2937' : '#f9fafb'
        }}>
          <p style={{ 
            color: isDarkMode ? '#f9fafb' : '#111827', 
            margin: 0 
          }}>
            {content || '点击编辑添加知识点'}
          </p>
        </div>
        <button 
          onClick={() => setIsEditing(true)}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            padding: '6px 12px', 
            backgroundColor: isDarkMode ? '#1f2937' : '#f3f4f6', 
            borderRadius: '6px', 
            fontSize: '14px', 
            cursor: 'pointer', 
            width: 'fit-content',
            border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
            color: isDarkMode ? '#f9fafb' : '#111827'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#374151' : '#e5e7eb'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#1f2937' : '#f3f4f6'}
        >
          编辑内容
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <textarea 
        value={editedContent}
        onChange={(e) => setEditedContent(e.target.value)}
        style={{ 
          width: '100%', 
          padding: '12px', 
          border: `1px solid ${isDarkMode ? '#374151' : '#d1d5db'}`, 
          borderRadius: '6px', 
          backgroundColor: isDarkMode ? '#111827' : '#ffffff', 
          color: isDarkMode ? '#f9fafb' : '#111827', 
          resize: 'vertical', 
          minHeight: '200px',
          fontSize: '14px',
          fontFamily: 'inherit'
        }}
        placeholder="输入 [[知识点]] 创建链接"
        rows={6}
      />
      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
        <button 
          onClick={handleCancel}
          style={{ 
            padding: '8px 16px', 
            border: `1px solid ${isDarkMode ? '#374151' : '#d1d5db'}`, 
            borderRadius: '6px', 
            cursor: 'pointer',
            backgroundColor: isDarkMode ? '#111827' : '#ffffff',
            color: isDarkMode ? '#f9fafb' : '#111827'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#1f2937' : '#f3f4f6'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#111827' : '#ffffff'}
        >
          取消
        </button>
        <button 
          onClick={handleSave}
          style={{ 
            padding: '8px 16px', 
            backgroundColor: '#3b82f6', 
            color: '#ffffff', 
            borderRadius: '6px', 
            cursor: 'pointer',
            border: 'none'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#2563eb'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#3b82f6'}
        >
          保存
        </button>
      </div>
    </div>
  );
};

export default NoteEditor;
