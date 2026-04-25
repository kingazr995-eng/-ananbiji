'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Send, Loader2, Trash2, Edit, Save, X, AlertCircle, CheckCircle, FileText, Search, Sparkles, Clock, Plus, ChevronDown, ChevronRight, Tag, Calendar, Moon, Sun, Settings } from 'lucide-react';
import { AppState, Conversation, Message, Note, Analysis, ApiConfig } from '../../types';
import {
  loadData,
  saveData,
  addMessageToConversation,
  updateNote,
  updateConversationTitle,
  deleteConversationAndNote,
  generateNoteFromConversation,
  updateConversation,
  generateCardsFromKeyPoints
} from '../../utils';

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEditTitle, setShowEditTitle] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [apiConfig, setApiConfig] = useState<ApiConfig>(() => {
    // 从localStorage读取API配置
    try {
      const savedConfig = localStorage.getItem('api-config');
      if (savedConfig) {
        return JSON.parse(savedConfig);
      }
    } catch (error) {
      console.error('Failed to load API config:', error);
    }
    // 默认配置
    return {
      provider: 'deepseek',
      apiKey: '',
      model: 'deepseek-chat',
    };
  });
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showApiSettings, setShowApiSettings] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkDarkMode = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setIsDarkMode(prefersDark);
    };

    checkDarkMode();
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', checkDarkMode);

    return () => {
      window.matchMedia('(prefers-color-scheme: dark)').removeEventListener('change', checkDarkMode);
    };
  }, []);

  // 保存API配置到localStorage
  useEffect(() => {
    try {
      localStorage.setItem('api-config', JSON.stringify(apiConfig));
    } catch (error) {
      console.error('Failed to save API config:', error);
    }
  }, [apiConfig]);

  useEffect(() => {
    const loadConversationData = () => {
      const data = loadData();
      const conversation = data.conversations.find(c => c.id === id);
      const note = data.notes.find(n => n.id === id);

      if (conversation) {
        setConversation(conversation);
        setNewTitle(conversation.title);
      }

      if (note) {
        setNote(note);
      }
    };

    loadConversationData();
  }, [id]);

  const colors = {
    background: isDarkMode ? '#1f2937' : '#ffffff',
    text: isDarkMode ? '#f9fafb' : '#111827',
    primary: isDarkMode ? '#3b82f6' : '#2563eb',
    secondary: isDarkMode ? '#6b7280' : '#6b7280',
    border: isDarkMode ? '#374151' : '#e5e7eb',
    hover: isDarkMode ? '#374151' : '#f3f4f6',
    inputBg: isDarkMode ? '#374151' : '#f3f4f6',
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages]);

  const handleSend = async () => {
    if (!message.trim() || !conversation) return;

    setIsLoading(true);
    setError(null);

    try {
      const userMessage: Message = {
        id: `msg_${Date.now()}`,
        role: 'user',
        content: message.trim(),
        timestamp: new Date(),
      };

      const updatedConversation = addMessageToConversation(conversation, userMessage);
      setConversation(updatedConversation);
      setMessage('');

      const aiReply = await getAIResponse(updatedConversation, apiConfig);

      const aiMessage: Message = {
        id: `msg_${Date.now() + 1}`,
        role: 'assistant',
        content: aiReply,
        timestamp: new Date(),
      };

      const conversationWithAI = addMessageToConversation(updatedConversation, aiMessage);
      setConversation(conversationWithAI);

      setIsAnalyzing(true);
      try {
        const analysisResponse = await getAnalysisResponse(conversationWithAI, apiConfig);
        const { summary, keyPoints, todos, knowledgePoints } = parseAnalysis(analysisResponse);

        const newAnalysis: Analysis = {
          summary,
          keyPoints,
          todos,
        };

        // 生成卡片，每张卡片只包含对应知识点的内容
        const cards = knowledgePoints.map((point, index) => ({
          id: `card_${conversationWithAI.id}_${index}`,
          name: point.name,           // 完整的知识点名称
          content: point.content,     // 只放该知识点的原文阐述
          category: '',
          knowledgePoints: [point.name],
          outgoingLinks: [],
          backlinks: [],
          createdAt: new Date().toISOString(),
        }));

        let updatedNote = note;
        if (!note) {
          updatedNote = {
            id: conversationWithAI.id,
            title: conversationWithAI.title,
            content: `## 总结\n${summary}\n\n## 关键知识点\n${keyPoints.map(p => `- [[${p}]]`).join('\n')}`,
            knowledgePoints: keyPoints,
            outgoingLinks: [],
            backlinks: [],
            createdAt: conversationWithAI.createdAt,
            lastModified: new Date().toISOString(),
            analysis: newAnalysis,
            cards,
            messages: conversationWithAI.messages,
          };
        } else {
          updatedNote = updateNote(note, {
            messages: conversationWithAI.messages,
            analysis: newAnalysis,
            knowledgePoints: keyPoints,
            content: `## 总结\n${summary}\n\n## 关键知识点\n${keyPoints.map(p => `- [[${p}]]`).join('\n')}`,
            cards,
          });
        }

        setNote(updatedNote);

        const data = loadData();
        let updatedNotes = data.notes;
        if (!note) {
          updatedNotes = data.notes.concat(updatedNote);
        } else {
          updatedNotes = data.notes.map(n => n.id === conversationWithAI.id ? updatedNote : n);
        }

        const updatedData: AppState = {
          ...data,
          conversations: data.conversations.map(c => c.id === conversationWithAI.id ? conversationWithAI : c),
          notes: updatedNotes,
        };

        saveData(updatedData);
      } catch (analysisError) {
        console.error('分析生成失败:', analysisError);
      } finally {
        setIsAnalyzing(false);
      }

    } catch (err) {
      setError('AI回复生成失败，请检查API配置');
      console.error('API调用失败:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const getAIResponse = async (conversation: Conversation, apiConfig: ApiConfig): Promise<string> => {
    if (apiConfig.provider === 'openai') {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: apiConfig.model,
          messages: conversation.messages.map(msg => ({
            role: msg.role,
            content: msg.content,
          })),
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${await response.text()}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } else if (apiConfig.provider === 'claude') {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiConfig.apiKey,
        },
        body: JSON.stringify({
          model: apiConfig.model,
          messages: conversation.messages.map(msg => ({
            role: msg.role,
            content: msg.content,
          })),
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`Claude API error: ${await response.text()}`);
      }

      const data = await response.json();
      return data.content[0].text;
    } else if (apiConfig.provider === 'deepseek') {
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: apiConfig.model,
          messages: conversation.messages.map(msg => ({
            role: msg.role,
            content: msg.content,
          })),
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`DeepSeek API error: ${await response.text()}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } else if (apiConfig.provider === 'lipstick') {
      const response = await fetch('https://api.lipstickai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: apiConfig.model || 'Lipstick V3.2',
          messages: conversation.messages.map(msg => ({
            role: msg.role,
            content: msg.content,
          })),
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`Lipstick API error: ${await response.text()}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } else {
      throw new Error('Unsupported API provider');
    }
  };

  const getAnalysisResponse = async (conversation: Conversation, apiConfig: ApiConfig): Promise<string> => {
    const analysisPrompt = `请根据以下对话，生成结构化知识笔记。

要求：
1. 先写一段"总体摘要"（2-3句话概括对话主题）
2. 然后列出每个关键知识点，每个知识点必须包含：
   - 知识点名称（用 [[名称]] 标记，名称要完整准确，不要省略）
   - 该知识点的详细阐述（只写这个知识点本身的内容，不要写其他知识点）

输出格式示例：

总体摘要
本文讨论了人工智能发展的四个阶段...

关键知识点

[[人工智能发展范式转变]]
人工智能的发展经历了从符号主义到连接主义，再到行为主义的范式转变。符号主义基于逻辑推理，连接主义基于神经网络，行为主义强调感知-动作回路。

[[深度学习革命的关键要素]]
深度学习的突破依赖于三大要素：大数据、大算力和深层神经网络结构。大数据提供了训练样本，GPU提供了并行计算能力，ReLU等激活函数解决了梯度消失问题。

[[生成式AI的核心突破与趋势]]
生成式AI通过预训练+微调/提示的方式，让单一模型通过海量无标注数据学习通用表示。其核心突破在于规模化效应（Scaling Law）和涌现能力。

对话内容：
${conversation.messages.map(msg => `${msg.role === 'user' ? '用户' : 'AI'}: ${msg.content}`).join('\n')}`;

    if (apiConfig.provider === 'openai') {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: apiConfig.model,
          messages: [
            {
              role: 'system',
              content: '你是一个专业的对话分析助手，擅长从对话中提取关键信息和知识点。',
            },
            {
              role: 'user',
              content: analysisPrompt,
            },
          ],
          temperature: 0.5,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${await response.text()}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } else if (apiConfig.provider === 'claude') {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiConfig.apiKey,
        },
        body: JSON.stringify({
          model: apiConfig.model,
          messages: [
            {
              role: 'user',
              content: analysisPrompt,
            },
          ],
          temperature: 0.5,
        }),
      });

      if (!response.ok) {
        throw new Error(`Claude API error: ${await response.text()}`);
      }

      const data = await response.json();
      return data.content[0].text;
    } else if (apiConfig.provider === 'deepseek') {
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: apiConfig.model,
          messages: [
            {
              role: 'system',
              content: '你是一个专业的对话分析助手，擅长从对话中提取关键信息和知识点。',
            },
            {
              role: 'user',
              content: analysisPrompt,
            },
          ],
          temperature: 0.5,
        }),
      });

      if (!response.ok) {
        throw new Error(`DeepSeek API error: ${await response.text()}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } else if (apiConfig.provider === 'lipstick') {
      const response = await fetch('https://api.lipstickai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: apiConfig.model || 'Lipstick V3.2',
          messages: [
            {
              role: 'system',
              content: '你是一个专业的对话分析助手，擅长从对话中提取关键信息和知识点。',
            },
            {
              role: 'user',
              content: analysisPrompt,
            },
          ],
          temperature: 0.5,
        }),
      });

      if (!response.ok) {
        throw new Error(`Lipstick API error: ${await response.text()}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } else {
      throw new Error('Unsupported API provider');
    }
  };

  // 解析知识点和内容
  const parseKnowledgePoints = (aiReply: string) => {
    const points = [];
    
    // 匹配 [[名称]] 后面的内容，直到下一个 [[ 或结束
    const regex = /\[\[(.*?)\]\]\s*\n([\s\S]*?)(?=(\[\[|$))/g;
    let match;
    
    while ((match = regex.exec(aiReply)) !== null) {
      const name = match[1].trim();      // 知识点名称（保留完整，不截断）
      const content = match[2].trim();     // 该知识点的原文阐述
      
      points.push({
        name,
        content,
        id: `card_${Date.now()}_${points.length}`
      });
    }
    
    return points;
  };

  const parseAnalysis = (analysisResponse: string) => {
    let summary = '';
    let keyPoints: string[] = [];
    let todos: string[] = [];
    let knowledgePoints = [];

    // 提取总体摘要
    const summaryMatch = analysisResponse.match(/总体摘要\s*([\s\S]*?)\s*关键知识点/);
    if (summaryMatch) {
      summary = summaryMatch[1].trim();
    }

    // 解析知识点
    knowledgePoints = parseKnowledgePoints(analysisResponse);
    keyPoints = knowledgePoints.map(point => point.name);

    return { 
      summary, 
      keyPoints, 
      todos, 
      knowledgePoints 
    };
  };

  const handleUpdateTitle = () => {
    if (!conversation || !newTitle.trim()) return;

    const updatedConversation = updateConversationTitle(conversation, newTitle.trim());
    setConversation(updatedConversation);
    setShowEditTitle(false);

    if (note) {
      const updatedNote = updateNote(note, { title: newTitle.trim() });
      setNote(updatedNote);

      const data = loadData();
      const updatedData: AppState = {
        ...data,
        conversations: data.conversations.map(c => c.id === updatedConversation.id ? updatedConversation : c),
        notes: data.notes.map(n => n.id === updatedNote.id ? updatedNote : n),
      };

      saveData(updatedData);
    }
  };

  const handleDeleteConversation = () => {
    if (!id) return;

    const data = loadData();
    const updatedData = deleteConversationAndNote(data, id);
    saveData(updatedData);
    router.push('/chat');
  };

  if (!conversation) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        backgroundColor: colors.background,
        color: colors.text
      }}>
        <div style={{ textAlign: 'center' }}>
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: colors.background,
      color: colors.text
    }}>
      <div style={{
        padding: '16px',
        borderBottom: `1px solid ${colors.border}`,
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        backgroundColor: colors.background,
      }}>
        <button
          onClick={() => router.push('/chat')}
          style={{
            padding: '8px',
            borderRadius: '50%',
            cursor: 'pointer',
            color: colors.text,
          }}
        >
          <ArrowLeft size={20} />
        </button>
        {showEditTitle ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleUpdateTitle()}
              style={{
                padding: '4px 8px',
                borderRadius: '4px',
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.background,
                color: colors.text,
                fontSize: '16px',
                fontWeight: '600',
                flex: 1,
              }}
            />
            <button
              onClick={handleUpdateTitle}
              style={{
                padding: '4px 8px',
                borderRadius: '4px',
                backgroundColor: colors.primary,
                color: 'white',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Save size={16} />
            </button>
            <button
              onClick={() => setShowEditTitle(false)}
              style={{
                padding: '4px',
                borderRadius: '4px',
                cursor: 'pointer',
                color: colors.text,
              }}
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{
              fontSize: '16px',
              fontWeight: '600',
              margin: 0,
              flex: 1
            }}>
              {conversation.title}
            </h1>
          </div>
        )}
        <button
          onClick={() => setShowEditTitle(true)}
          style={{
            padding: '8px',
            borderRadius: '4px',
            cursor: 'pointer',
            color: colors.text,
          }}
        >
          <Edit size={16} />
        </button>
        <button
          onClick={() => setShowApiSettings(!showApiSettings)}
          style={{
            padding: '8px',
            borderRadius: '4px',
            cursor: 'pointer',
            color: colors.text,
          }}
        >
          <Settings size={16} />
        </button>
        <button
          onClick={() => setShowDeleteDialog(true)}
          style={{
            padding: '8px',
            borderRadius: '4px',
            cursor: 'pointer',
            color: isDarkMode ? '#ef4444' : '#dc2626',
          }}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}>
        {conversation.messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              maxWidth: '80%',
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              padding: '12px',
              borderRadius: '12px',
              backgroundColor: msg.role === 'user' ? colors.primary : colors.inputBg,
              color: msg.role === 'user' ? 'white' : colors.text,
            }}
          >
            <div style={{ fontSize: '14px', lineHeight: '1.4' }}>
              {msg.content}
            </div>
            <div style={{
              fontSize: '12px',
              marginTop: '4px',
              opacity: 0.7,
              textAlign: 'right',
            }}>
              {new Date(msg.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ))}

        {isLoading && (
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '12px',
              borderRadius: '12px',
              backgroundColor: colors.inputBg,
              color: colors.text,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>AI正在思考...</span>
          </div>
        )}

        {isAnalyzing && (
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '12px',
              borderRadius: '12px',
              backgroundColor: colors.inputBg,
              color: colors.text,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span>正在生成分析...</span>
          </div>
        )}

        {error && (
          <div
            style={{
              alignSelf: 'center',
              padding: '12px',
              borderRadius: '12px',
              backgroundColor: isDarkMode ? '#7f1d1d' : '#fee2e2',
              color: isDarkMode ? '#fecaca' : '#b91c1c',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              maxWidth: '80%',
            }}
          >
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div style={{
        padding: '16px',
        paddingBottom: '80px',
        borderTop: `1px solid ${colors.border}`,
        backgroundColor: colors.background,
      }}>
        {showApiSettings && (
          <div style={{
            marginBottom: '12px',
            padding: '12px',
            borderRadius: '8px',
            backgroundColor: colors.inputBg,
            border: `1px solid ${colors.border}`,
          }}>
            <h3 style={{
              fontSize: '14px',
              fontWeight: '600',
              margin: '0 0 12px 0',
            }}>
              API设置
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  marginBottom: '4px',
                }}>
                  API提供商
                </label>
                <select
                  value={apiConfig.provider}
                  onChange={(e) => {
                    const newProvider = e.target.value;
                    let defaultModel = 'deepseek-chat';
                    
                    if (newProvider === 'openai') {
                      defaultModel = 'gpt-3.5-turbo';
                    } else if (newProvider === 'claude') {
                      defaultModel = 'claude-3-sonnet-20240229';
                    } else if (newProvider === 'deepseek') {
                      defaultModel = 'deepseek-chat';
                    } else if (newProvider === 'lipstick') {
                      defaultModel = 'Lipstick V3.2';
                    }
                    
                    setApiConfig({ ...apiConfig, provider: newProvider as 'deepseek' | 'openai' | 'claude' | 'lipstick', model: defaultModel });
                  }}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.background,
                    color: colors.text,
                  }}
                >
                  <option value="deepseek">DeepSeek</option>
                  <option value="openai">OpenAI</option>
                  <option value="claude">Claude</option>
                  <option value="lipstick">Lipstick</option>
                </select>
              </div>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  marginBottom: '4px',
                }}>
                  API Key
                </label>
                <input
                  type="text"
                  value={apiConfig.apiKey}
                  onChange={(e) => setApiConfig({ ...apiConfig, apiKey: e.target.value })}
                  placeholder="输入你的API Key"
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.background,
                    color: colors.text,
                  }}
                />
              </div>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  marginBottom: '4px',
                }}>
                  模型
                </label>
                <select
                  value={apiConfig.model}
                  onChange={(e) => setApiConfig({ ...apiConfig, model: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.background,
                    color: colors.text,
                  }}
                >
                  {apiConfig.provider === 'openai' && (
                    <>
                      <option value="gpt-4-turbo">GPT-4 Turbo</option>
                      <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                    </>
                  )}
                  {apiConfig.provider === 'claude' && (
                    <>
                      <option value="claude-3-opus-20240229">Claude 3 Opus</option>
                      <option value="claude-3-sonnet-20240229">Claude 3 Sonnet</option>
                    </>
                  )}
                  {apiConfig.provider === 'deepseek' && (
                    <>
                      <option value="deepseek-chat">DeepSeek Chat</option>
                      <option value="deepseek-coder">DeepSeek Coder</option>
                    </>
                  )}
                  {apiConfig.provider === 'lipstick' && (
                    <>
                      <option value="Lipstick V3.2">Lipstick V3.2</option>
                    </>
                  )}
                </select>
              </div>
            </div>
          </div>
        )}
        
        <div style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
        }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="输入你的问题..."
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '24px',
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.inputBg,
                color: colors.text,
                fontSize: '14px',
                resize: 'none',
                maxHeight: '100px',
              }}

            />
            {message.trim() && (
              <button
                onClick={() => setMessage('')}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  padding: '4px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  color: colors.text,
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <button
            onClick={handleSend}
            disabled={!message.trim() || isLoading}
            style={{
              padding: '12px 20px',
              borderRadius: '24px',
              backgroundColor: isLoading ? colors.secondary : colors.primary,
              color: 'white',
              border: 'none',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px',
            }}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Send size={16} style={{ marginRight: '4px' }} />
                发送
              </>
            )}
          </button>
        </div>
      </div>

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
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: colors.background,
            borderRadius: '12px',
            padding: '24px',
            width: '90%',
            maxWidth: '400px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '600',
              margin: '0 0 12px 0',
            }}>
              确认删除
            </h3>
            <p style={{
              fontSize: '14px',
              margin: '0 0 24px 0',
              color: colors.secondary,
            }}>
              确定要删除这个对话和相关笔记吗？此操作无法撤销。
            </p>
            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'flex-end',
            }}>
              <button
                onClick={() => setShowDeleteDialog(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  backgroundColor: colors.inputBg,
                  color: colors.text,
                  border: `1px solid ${colors.border}`,
                  cursor: 'pointer',
                }}
              >
                取消
              </button>
              <button
                onClick={handleDeleteConversation}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  backgroundColor: isDarkMode ? '#ef4444' : '#dc2626',
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
