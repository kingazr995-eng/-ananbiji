import { Conversation, Note, AppState } from './types';

// 生成唯一ID
export const generateId = (): string => {
  const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, '');
  return `conv_${timestamp}`;
};

// 从LocalStorage加载数据
export const loadData = (): AppState => {
  try {
    const saved = localStorage.getItem('appState');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.error('Failed to load data:', error);
  }
  return {
    conversations: [],
    notes: [],
  };
};

// 保存数据到LocalStorage
export const saveData = (data: AppState): void => {
  try {
    localStorage.setItem('appState', JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save data:', error);
  }
};

// 创建新对话
export const createConversation = (): { conversation: Conversation; note: Note } => {
  const id = generateId();
  const now = new Date().toISOString();
  
  const conversation: Conversation = {
    id,
    title: '新对话',
    createdAt: now,
    messages: [],
  };
  
  const note: Note = {
    id,
    title: '新对话',
    createdAt: now,
    summary: '',
    keyPoints: [],
    todos: [],
    messages: [],
  };
  
  return { conversation, note };
};

// 更新对话标题
export const updateConversationTitle = (conversation: Conversation, title: string): Conversation => {
  return {
    ...conversation,
    title,
  };
};

// 添加消息到对话
export const addMessageToConversation = (conversation: Conversation, message: any): Conversation => {
  return {
    ...conversation,
    messages: [...conversation.messages, message],
  };
};

// 更新笔记
export const updateNote = (note: Note, updates: Partial<Note>): Note => {
  return {
    ...note,
    ...updates,
  };
};

// 根据ID获取对话
export const getConversationById = (conversations: Conversation[], id: string): Conversation | undefined => {
  return conversations.find(conv => conv.id === id);
};

// 根据ID获取笔记
export const getNoteById = (notes: Note[], id: string): Note | undefined => {
  return notes.find(note => note.id === id);
};

// 删除对话和对应笔记
export const deleteConversationAndNote = (data: AppState, id: string): AppState => {
  return {
    conversations: data.conversations.filter(conv => conv.id !== id),
    notes: data.notes.filter(note => note.id !== id),
  };
};