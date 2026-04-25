'use client';

import { useState, useEffect } from 'react';
import { FileText, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Note } from '../types';
import { loadData, saveData, deleteConversationAndNote } from '../utils';

export default function NotesListPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const router = useRouter();

  // 加载笔记列表
  useEffect(() => {
    const data = loadData();
    setNotes(data.notes);
  }, []);

  // 进入笔记详情
  const handleEnterNote = (id: string) => {
    router.push(`/notes/${id}`);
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
      setNotes(updatedData.notes);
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
        <h1 className="text-xl font-semibold">笔记</h1>
      </header>

      {/* 笔记列表 */}
      <div className="h-[calc(100vh-60px)] overflow-y-auto">
        {notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
            <FileText size={48} className="mb-4 opacity-50" />
            <p>暂无笔记</p>
            <p className="text-sm mt-2">开始与AI对话，自动生成笔记</p>
          </div>
        ) : (
          notes.map(note => (
            <div 
              key={note.id}
              className="note-item relative"
            >
              <div 
                className="w-full"
                onClick={() => handleEnterNote(note.id)}
              >
                <div className="flex justify-between items-start">
                  <h3 className="font-medium">{note.title}</h3>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatDate(note.createdAt)}
                  </span>
                </div>
                <p className="text-sm mt-2 line-clamp-2 text-gray-500 dark:text-gray-400">
                  {note.analysis?.summary || '暂无摘要'}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenDeleteDialog(note.id);
                }}
                className="absolute top-2 right-2 p-1.5 rounded-full hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500 opacity-60 hover:opacity-100 transition-opacity"
                aria-label="删除笔记"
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
              确定删除这条笔记？对应的对话也会一起删除。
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
