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

// 分析类型
export type Analysis = {
  summary: string; // 一句话总结，不超过50字
  keyPoints: string[]; // 3-5个bullet point，每个不超过20字
  todos: string[]; // 3个具体可执行的待办事项
};

// 卡片类型
export type Card = {
  id: string;
  name: string;           // 卡片名称（知识点名称）
  content: string;        // 卡片内容（知识点解释）
  category: string;
  knowledgePoints: string[];
  outgoingLinks: string[]; // 我链接到哪些卡片ID
  backlinks: string[];     // 哪些卡片链接到我
  createdAt: string;
};

// 知识点类型
export type KnowledgePoint = {
  id: string;        // 知识点名称，如 "Python"
  noteIds: string[]; // 包含该知识点的所有笔记ID
  relatedPoints: string[]; // 共现过的其他知识点
};

// 笔记类型
export type Note = {
  id: string; // 与对话ID一致
  title: string;
  content: string;           // 用户可编辑的Markdown内容
  knowledgePoints: string[]; // 从content中提取的 [[xxx]]，如 ["Python", "AI"]
  outgoingLinks: string[];   // 显式创建的双向链接
  backlinks: string[];      // 被其他笔记链接的记录
  createdAt: string;
  lastModified: string;
  analysis: Analysis; // 优化后的分析结构
  rawContent?: string;
  cards: Card[];          // 知识点卡片
  graphPosition?: { x: number; y: number }; // 图谱中的位置
  messages: Message[]; // 复制对应对话的原始记录
};

// API 配置类型
export type ApiConfig = {
  provider: 'openai' | 'claude' | 'deepseek' | 'lipstick';
  apiKey: string;
  model: string;
};

// 应用状态类型
export type AppState = {
  conversations: Conversation[];
  notes: Note[];
  knowledgePoints: KnowledgePoint[];
};
