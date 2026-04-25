'use client';

import { useState, useEffect } from 'react';
import { Plus, MessageCircle, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { AppState, Conversation } from '../types';
import { loadData, saveData, createConversation, deleteConversationAndNote } from '../utils';

export default function ChatListPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const router = useRouter();

  // 加载对话列表
  useEffect(() => {
    const data = loadData();
    setConversations(data.conversations);
  }, []);

  // 新建对话
  const handleNewConversation = () => {
    const { conversation, note } = createConversation();
    const data = loadData();
    const updatedData: AppState = {
      conversations: [conversation, ...data.conversations],
      notes: [note, ...data.notes],
      knowledgePoints: data.knowledgePoints || [],
    };
    saveData(updatedData);
    setConversations(updatedData.conversations);
    router.push(`/chat/${conversation.id}`);
  };

  // 进入对话
  const handleEnterConversation = (id: string) => {
    router.push(`/chat/${id}`);
  };

  // 打开删除确认对话框
  const handleOpenDeleteDialog = (id: string) => {
    setDeleteId(id);
    setShowDeleteDialog(true);
  };

  // 关闭删除确认对话框
  const handleCloseDeleteDialog = () => {
    setShowDeleteDialog(false);
    setDeleteId(null);
  };

  // 确认删除
  const handleConfirmDelete = () => {
    if (deleteId) {
      const data = loadData();
      const updatedData = deleteConversationAndNote(data, deleteId);
      saveData(updatedData);
      setConversations(updatedData.conversations);
      handleCloseDeleteDialog();
    }
  };

  // 格式化日期
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  return (
    <div className="h-screen">
      {/* 顶部标题栏 */}
      <header className="sticky top-0 bg-white dark:bg-black z-50 border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex justify-between items-center">
        <h1 className="text-xl font-semibold">对话</h1>
        <button 
          onClick={handleNewConversation}
          className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <Plus size={20} />
        </button>
      </header>

      {/* 对话列表 */}
      <div className="h-[calc(100vh-60px)] overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
            <MessageCircle size={48} className="mb-4 opacity-50" />
            <p>暂无对话</p>
            <p className="text-sm mt-2">点击右上角创建新对话</p>
          </div>
        ) : (
          conversations.map(conversation => (
            <div 
              key={conversation.id}
              className="note-item relative"
            >
              <div 
                className="w-full"
                onClick={() => handleEnterConversation(conversation.id)}
              >
                <div className="flex justify-between items-start">
                  <h3 className="font-medium">{conversation.title}</h3>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatDate(conversation.createdAt)}
                  </span>
                </div>
                <p className="text-sm mt-2 line-clamp-2 text-gray-500 dark:text-gray-400">
                  {conversation.messages.length > 0 ? 
                    conversation.messages[conversation.messages.length - 1].content.substring(0, 100) + '...' :
                    '暂无消息'}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenDeleteDialog(conversation.id);
                }}
                className="absolute top-2 right-2 p-1.5 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500 opacity-60 hover:opacity-100 transition-opacity"
                aria-label="删除对话"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* 删除确认对话框 */}
      {showDeleteDialog && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          backdropFilter: 'blur(2px)'
        }}>
          <div style={{
            backgroundColor: 'var(--background)',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            padding: '20px',
            maxWidth: '400px',
            width: '90%',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
          }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '600',
              margin: '0 0 12px 0',
              color: 'var(--foreground)'
            }}>
              确认删除
            </h3>
            <p style={{
              margin: '0 0 20px 0',
              color: 'var(--muted-foreground)'
            }}>
              确定删除这个对话？对应的笔记也会一起删除。
            </p>
            <div style={{
              display: 'flex',
              gap: '10px',
              justifyContent: 'flex-end'
            }}>
              <button
                onClick={handleCloseDeleteDialog}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'transparent',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                取消
              </button>
              <button
                onClick={handleConfirmDelete}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  cursor: 'pointer',
                  border: 'none',
                  fontSize: '14px'
                }}
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}