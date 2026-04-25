import { AppState, Conversation, Note, KnowledgePoint, Message, Card } from './types';

// 生成唯一ID
export const generateId = (): string => {
  return `conv_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
};

// 从localStorage读取数据
export const loadData = (): AppState => {
  const saved = localStorage.getItem('ai-note-app-data');
  if (!saved) return { conversations: [], notes: [], knowledgePoints: [] };

  const data = JSON.parse(saved);

  // 兼容旧数据：补充缺失字段
  data.notes = (data.notes || []).map((note: any) => {
    // 如果有 analysis.keyPoints 但没有 cards，自动生成卡片
    let cards = note.cards || [];
    if ((!cards || cards.length === 0) && note.analysis && note.analysis.keyPoints && note.analysis.keyPoints.length > 0) {
      cards = generateCardsFromKeyPoints(note.analysis.keyPoints, note.id, note.messages);
    }

    return {
      id: note.id || `note_${Date.now()}`,
      title: note.title || '未命名笔记',
      content: note.content || note.rawContent || '',
      knowledgePoints: note.knowledgePoints || [],
      outgoingLinks: note.outgoingLinks || [],
      backlinks: note.backlinks || [],
      createdAt: note.createdAt || new Date().toISOString(),
      lastModified: note.lastModified || new Date().toISOString(),
      analysis: note.analysis || { summary: '', keyPoints: [], todos: [] },
      cards: cards,
      rawContent: note.rawContent,
      messages: note.messages || [],
    };
  });

  data.knowledgePoints = data.knowledgePoints || [];
  data.conversations = data.conversations || [];

  return data;
};

// 保存数据到localStorage
export const saveData = (data: AppState): void => {
  localStorage.setItem('ai-note-app-data', JSON.stringify(data));
};

// 创建新对话
export const createConversation = (title?: string): { conversation: Conversation; note: Note } => {
  const id = generateId();
  const now = new Date().toISOString();

  const conversation: Conversation = {
    id,
    title: title || '新对话',
    createdAt: now,
    messages: [],
  };

  const note: Note = {
    id,
    title: title || '新对话',
    content: '',
    knowledgePoints: [],
    outgoingLinks: [],
    backlinks: [],
    createdAt: now,
    lastModified: now,
    analysis: {
      summary: '',
      keyPoints: [],
      todos: [],
    },
    cards: [],
    messages: [],
  };

  return { conversation, note };
};

// 更新笔记
export const updateNote = (note: Note, updates: Partial<Note>): Note => {
  return {
    ...note,
    ...updates,
    lastModified: new Date().toISOString(),
  };
};

// 添加消息到对话
export const addMessageToConversation = (
  conversation: Conversation,
  message: Message
): Conversation => {
  return {
    ...conversation,
    messages: [...conversation.messages, message],
  };
};

// 创建新笔记
export const createNote = (id: string, title: string): Note => {
  const now = new Date().toISOString();
  return {
    id,
    title,
    content: '',
    knowledgePoints: [],
    outgoingLinks: [],
    backlinks: [],
    createdAt: now,
    lastModified: now,
    analysis: {
      summary: '',
      keyPoints: [],
      todos: [],
    },
    cards: [],
    messages: [],
  };
};

// 更新对话标题
export const updateConversationTitle = (
  conversation: Conversation,
  title: string
): Conversation => {
  return {
    ...conversation,
    title,
  };
};

// 提取知识点
export const extractKnowledgePoints = (content: string, aiKeyPoints: string[] = []): string[] => {
  // 从AI返回的关键知识点提取
  const aiPoints = aiKeyPoints || [];

  // 从文本中提取 [[xxx]] 语法
  const linkRegex = /\[\[(.*?)\]\]/g;
  const linkPoints: string[] = [];
  let match;
  while ((match = linkRegex.exec(content)) !== null) {
    linkPoints.push(match[1].trim());
  }

  // 合并去重
  const combinedPoints = aiPoints.concat(linkPoints);
  const uniquePoints = [];
  const seen = new Set();
  for (const point of combinedPoints) {
    if (!seen.has(point)) {
      seen.add(point);
      uniquePoints.push(point);
    }
  }
  return uniquePoints;
};

// 从对话消息中提取与知识点相关的内容
function extractContentFromMessages(messages: Message[], point: string): string {
  if (!messages || messages.length === 0) {
    return `关于 ${point} 的详细解释`;
  }

  // 处理长知识点，提取核心关键词
  const coreKeywords = extractCoreKeywords(point);
  
  // 收集与知识点相关的消息
  const relevantMessages = messages.filter(message => {
    const content = message.content.toLowerCase();
    // 检查消息内容是否包含知识点或核心关键词
    if (content.includes(point.toLowerCase())) {
      return true;
    }
    // 检查是否包含核心关键词
    return coreKeywords.some(keyword => content.includes(keyword.toLowerCase()));
  });

  if (relevantMessages.length > 0) {
    // 只使用与知识点相关的消息
    const relevantContent = relevantMessages
      .map(msg => `${msg.role === 'user' ? '用户' : 'AI'}: ${msg.content}`)
      .join('\n\n');
    return relevantContent.substring(0, 1000); // 增加长度限制
  }

  // 如果没有找到直接相关的消息，尝试查找包含相关概念的消息
  const relatedMessages = messages.filter(message => {
    const content = message.content.toLowerCase();
    // 简单的相关概念匹配
    const relatedTerms = getRelatedTerms(point);
    return relatedTerms.some(term => content.includes(term.toLowerCase()));
  });

  if (relatedMessages.length > 0) {
    const relatedContent = relatedMessages
      .map(msg => `${msg.role === 'user' ? '用户' : 'AI'}: ${msg.content}`)
      .join('\n\n');
    return relatedContent.substring(0, 1000);
  }

  // 作为最后的尝试，使用AI的回复消息，因为AI的回复通常包含详细内容
  const aiMessages = messages.filter(msg => msg.role === 'assistant');
  if (aiMessages.length > 0) {
    const aiContent = aiMessages
      .map(msg => `AI: ${msg.content}`)
      .join('\n\n');
    return aiContent.substring(0, 1000);
  }

  // 如果仍然没有找到相关内容，返回默认解释
  return `关于 ${point} 的详细解释`;
}

// 提取知识点的核心关键词
function extractCoreKeywords(point: string): string[] {
  // 移除常见的修饰词和结构词
  const stopWords = ['的', '和', '与', '或', '及其', '以及', '过程', '阶段', '特征', '特点', '发展', '核心'];
  
  // 分割知识点为词语
  let keywords = point.split(/[\s,，.。:：;；]/).filter(word => word.trim());
  
  // 移除停用词
  keywords = keywords.filter(word => !stopWords.includes(word));
  
  // 对于长知识点，提取主要概念
  if (keywords.length > 3) {
    // 保留前3个关键词
    return keywords.slice(0, 3);
  }
  
  return keywords;
}

// 获取与知识点相关的术语
function getRelatedTerms(point: string): string[] {
  // 简单的相关术语映射，可根据需要扩展
  const relatedTermsMap: Record<string, string[]> = {
    '机器学习': ['machine learning', 'ML', '算法', '模型', '训练', '预测'],
    '人工智能': ['AI', 'artificial intelligence', '智能', '机器人', '自动化'],
    '深度学习': ['deep learning', '神经网络', 'neural network', 'CNN', 'RNN'],
    '自然语言处理': ['NLP', 'natural language processing', '语言模型', '文本分析'],
    '计算机视觉': ['computer vision', 'CV', '图像处理', '图像识别'],
    '数据科学': ['data science', '数据分析', '大数据', '统计'],
    '编程': ['coding', 'programming', '代码', '开发', '软件'],
    'Python': ['python', 'py', '脚本', '库', '包'],
    'JavaScript': ['js', 'javascript', '前端', '脚本', 'web'],
    'React': ['react', '组件', '前端', '框架'],
  };
  
  return relatedTermsMap[point] || [];
}

// 生成卡片从知识点
export const generateCardsFromKeyPoints = (keyPoints: string[], noteId: string, messages: Message[] = []): Card[] => {
  return keyPoints.map((point, index) => ({
    id: `card_${noteId}_${index}`,
    name: point,
    content: extractContentFromMessages(messages, point),
    category: '',
    knowledgePoints: keyPoints, // 包含所有相关知识点，实现智能连接
    outgoingLinks: [],
    backlinks: [],
    createdAt: new Date().toISOString(),
  }));
};

// 生成图谱数据
export const generateGraphData = (currentNoteId: string, allNotes: Note[], allPoints: KnowledgePoint[]) => {
  const currentNote = allNotes.find(n => n.id === currentNoteId);
  if (!currentNote) return { nodes: [], edges: [] };

  const nodes: any[] = [];
  const edges: any[] = [];

  // 中心节点
  nodes.push({
    id: currentNote.id,
    label: currentNote.title,
    type: 'center'
  });

  // 知识点节点
  currentNote.knowledgePoints.forEach(point => {
    nodes.push({
      id: point,
      label: point,
      type: 'knowledge'
    });
    edges.push({
      from: currentNote.id,
      to: point,
      type: 'contains'
    });

    // 找到包含该知识点的其他笔记
    const pointData = allPoints.find(p => p.id === point);
    const otherNotes = pointData?.noteIds || [];

    otherNotes.forEach(noteId => {
      if (noteId !== currentNoteId) {
        const otherNote = allNotes.find(n => n.id === noteId);
        if (otherNote) {
          nodes.push({
            id: noteId,
            label: otherNote.title,
            type: 'related-note'
          });
          edges.push({
            from: point,
            to: noteId,
            type: 'cooccurrence'
          });
        }
      }
    });
  });

  return { nodes, edges };
};

// 更新知识图谱
export const updateKnowledgeGraph = (data: AppState): AppState => {
  const { notes } = data;
  const knowledgePoints: KnowledgePoint[] = [];

  // 收集所有知识点
  const allPointsMap = new Map<string, KnowledgePoint>();

  notes.forEach(note => {
    note.knowledgePoints.forEach(pointName => {
      if (!allPointsMap.has(pointName)) {
        allPointsMap.set(pointName, {
          id: pointName,
          noteIds: [],
          relatedPoints: [],
        });
      }

      const point = allPointsMap.get(pointName)!;
      if (!point.noteIds.includes(note.id)) {
        point.noteIds.push(note.id);
      }

      // 收集共现的知识点
      note.knowledgePoints.forEach(otherPoint => {
        if (otherPoint !== pointName && !point.relatedPoints.includes(otherPoint)) {
          point.relatedPoints.push(otherPoint);
        }
      });
    });
  });

  // 转换为数组
  allPointsMap.forEach(point => knowledgePoints.push(point));

  return {
    ...data,
    knowledgePoints,
  };
};

// 添加知识点到笔记
export const addKnowledgePointToNote = (note: Note, pointName: string): Note => {
  if (!note.knowledgePoints.includes(pointName)) {
    return updateNote(note, {
      knowledgePoints: [...note.knowledgePoints, pointName],
      content: note.content ? `${note.content}\n[[${pointName}]]` : `[[${pointName}]]`,
    });
  }
  return note;
};

// 从笔记中删除知识点
export const removeKnowledgePointFromNote = (note: Note, pointName: string): Note => {
  return updateNote(note, {
    knowledgePoints: note.knowledgePoints.filter(p => p !== pointName),
    content: note.content.replace(new RegExp(`\\[\\[${pointName}\\]\\]`, 'g'), ''),
  });
};

// 从对话生成笔记
export const generateNoteFromConversation = (conversation: Conversation, aiResponse: string, summary: string, keyPoints: string[], todos: string[]): Note => {
  // 为每个知识点创建卡片，传递对话消息
  const cards = generateCardsFromKeyPoints(keyPoints, conversation.id, conversation.messages);

  return {
    id: conversation.id,
    title: conversation.title,
    content: `## 总结\n${summary}\n\n## 关键知识点\n${keyPoints.map(p => `- [[${p}]]`).join('\n')}\n\n## 待办事项\n${todos.map(t => `- [ ] ${t}`).join('\n')}`,
    knowledgePoints: keyPoints,
    outgoingLinks: [],
    backlinks: [],
    createdAt: conversation.createdAt,
    lastModified: new Date().toISOString(),
    analysis: {
      summary,
      keyPoints,
      todos,
    },
    cards,
    messages: conversation.messages,
  };
};

// 保存卡片之间的链接
export const saveCardLink = (noteId: string, fromCardId: string, toCardId: string): void => {
  const data = loadData();
  const note = data.notes.find(n => n.id === noteId);
  if (!note) return;
  
  const fromCard = note.cards.find(c => c.id === fromCardId);
  const toCard = note.cards.find(c => c.id === toCardId);
  if (!fromCard || !toCard) return;
  
  // 1. 在 fromCard 的 outgoingLinks 中添加 toCardId（如果还没有）
  if (!fromCard.outgoingLinks) fromCard.outgoingLinks = [];
  if (!fromCard.outgoingLinks.includes(toCardId)) {
    fromCard.outgoingLinks.push(toCardId);
  }
  
  // 2. 在 toCard 的 backlinks 中添加 fromCardId（如果还没有）
  if (!toCard.backlinks) toCard.backlinks = [];
  if (!toCard.backlinks.includes(fromCardId)) {
    toCard.backlinks.push(fromCardId);
  }
  
  // 3. 保存到 localStorage
  saveData(data);
};

// 删除对话和对应笔记
export const deleteConversationAndNote = (data: AppState, conversationId: string): AppState => {
  // 删除对话
  const updatedConversations = data.conversations.filter(c => c.id !== conversationId);

  // 删除笔记
  const updatedNotes = data.notes.filter(n => n.id !== conversationId);

  // 更新知识点
  const updatedKnowledgePoints = data.knowledgePoints.map(point => ({
    ...point,
    noteIds: point.noteIds.filter(id => id !== conversationId),
  })).filter(point => point.noteIds.length > 0);

  return {
    conversations: updatedConversations,
    notes: updatedNotes,
    knowledgePoints: updatedKnowledgePoints,
  };
};

// 删除对话（只删除对话，保留笔记）
export const deleteConversation = (data: AppState, conversationId: string): AppState => {
  return {
    ...data,
    conversations: data.conversations.filter(c => c.id !== conversationId),
  };
};

// 删除笔记（只删除笔记，保留对话）
export const deleteNote = (data: AppState, noteId: string): AppState => {
  return {
    ...data,
    notes: data.notes.filter(n => n.id !== noteId),
  };
};

// 更新对话
export const updateConversation = (conversation: Conversation, updates: Partial<Conversation>): Conversation => {
  return {
    ...conversation,
    ...updates,
  };
};

// 添加笔记到数据
function addNoteToData(notes: Note[], newNote: Note): Note[] {
  return [...notes, newNote];
}
