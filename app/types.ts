// 消息类型
export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

// 对话类型
export type Conversation = {
  id: string;
  title: string;
  createdAt: string;
  messages: Message[];
};

// 笔记类型
export type Note = {
  id: string; // 与对话ID一致
  title: string;
  createdAt: string;
  summary: string;
  keyPoints: string[];
  todos: string[];
  messages: Message[]; // 复制对应对话的原始记录
};

// 应用状态类型
export type AppState = {
  conversations: Conversation[];
  notes: Note[];
};