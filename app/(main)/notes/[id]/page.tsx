'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Trash2, Edit, Save, X, Plus, ChevronRight, Link, Pencil } from 'lucide-react';
import { AppState, Note, Card } from '../../types';
import { loadData, saveData, updateNote, deleteConversationAndNote, generateCardsFromKeyPoints, addKnowledgePointToNote, updateKnowledgeGraph, saveCardLink } from '../../utils';
import NoteEditor from '../../../components/NoteEditor';
import KnowledgeGraph from '../../../components/KnowledgeGraph';
import CreateLinkModal from '../../../components/CreateLinkModal';

export default function NotePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [note, setNote] = useState<Note | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showCreateLinkModal, setShowCreateLinkModal] = useState(false);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [newCardName, setNewCardName] = useState('');
  const [newCardContent, setNewCardContent] = useState('');
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [summaryText, setSummaryText] = useState('');
  const [showGraphSettings, setShowGraphSettings] = useState(false);
  const [graphSettings, setGraphSettings] = useState(() => {
    // 从 localStorage 读取设置，如果没有则使用默认值
    try {
      const savedSettings = localStorage.getItem('graph-settings');
      if (savedSettings) {
        return JSON.parse(savedSettings);
      }
    } catch (error) {
      console.error('Failed to load graph settings:', error);
    }
    return {
      nodeRadius: 25,
      repulsionStrength: 500,
      attractionStrength: 0.05,
      lineWidth: 2,
    };
  });
  // 卡片编辑状态
  const [editingCard, setEditingCard] = useState<any>(null);
  const [editCardName, setEditCardName] = useState('');
  const [editCardContent, setEditCardContent] = useState('');
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState>({ conversations: [], notes: [], knowledgePoints: [] });
  const [isLoading, setIsLoading] = useState(true);
  // 关联知识相关状态
  const [showKnowledgeDropdown, setShowKnowledgeDropdown] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0 });
  const [currentEditor, setCurrentEditor] = useState<'add' | 'edit' | null>(null);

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

  // 保存图谱设置到 localStorage
  useEffect(() => {
    try {
      localStorage.setItem('graph-settings', JSON.stringify(graphSettings));
    } catch (error) {
      console.error('Failed to save graph settings:', error);
    }
  }, [graphSettings]);

  useEffect(() => {
    const loadNoteData = () => {
      const data = loadData();
      setAppState(data);
      const foundNote = data.notes.find(n => n.id === id);
      if (foundNote) {
        setNote(foundNote);
        setEditedContent(foundNote.content);
        setSummaryText(foundNote.analysis?.summary || '');
      }
      setIsLoading(false);
    };

    loadNoteData();
  }, [id]);

  const colors = {
    background: isDarkMode ? '#1f2937' : '#ffffff',
    text: isDarkMode ? '#f9fafb' : '#111827',
    primary: isDarkMode ? '#3b82f6' : '#2563eb',
    secondary: isDarkMode ? '#6b7280' : '#6b7280',
    border: isDarkMode ? '#374151' : '#e5e7eb',
    borderDark: isDarkMode ? '#374151' : '#d1d5db',
    hover: isDarkMode ? '#374151' : '#f3f4f6',
    inputBg: isDarkMode ? '#374151' : '#f3f4f6',
  };

  const handleSaveEdit = () => {
    if (!note) return;

    const updatedNote = updateNote(note, { content: editedContent });
    setNote(updatedNote);
    setIsEditing(false);

    const data = loadData();
    const updatedData: AppState = {
      ...data,
      notes: data.notes.map(n => n.id === updatedNote.id ? updatedNote : n),
    };

    saveData(updatedData);
  };

  const handleSaveSummary = () => {
    if (!note) return;

    const updatedNote = updateNote(note, {
      analysis: {
        ...note.analysis,
        summary: summaryText,
      },
    });
    setNote(updatedNote);
    setIsEditingSummary(false);

    const data = loadData();
    const updatedData: AppState = {
      ...data,
      notes: data.notes.map(n => n.id === updatedNote.id ? updatedNote : n),
    };

    saveData(updatedData);
  };

  // 开始编辑卡片
  const handleEditCard = (card: any) => {
    setEditingCard(card);
    setEditCardName(card.name);
    setEditCardContent(card.content || '');
  };

  // 保存卡片编辑
  const handleSaveCardEdit = () => {
    if (!editingCard || !editCardName.trim()) return;
    
    const updatedCards = note.cards.map(card => {
      if (card.id === editingCard.id) {
        return {
          ...card,
          name: editCardName,
          content: editCardContent,
          lastModified: new Date().toISOString()
        };
      }
      return card;
    });
    
    const updatedNote = updateNote(note, {
      cards: updatedCards
    });
    
    setNote(updatedNote);
    setEditingCard(null);

    const data = loadData();
    const updatedData: AppState = {
      ...data,
      notes: data.notes.map(n => n.id === updatedNote.id ? updatedNote : n),
    };

    saveData(updatedData);
  };

  // 取消卡片编辑
  const handleCancelCardEdit = () => {
    setEditingCard(null);
  };

  // 处理关联知识按钮点击
  const handleAssociateKnowledge = (editorType: 'add' | 'edit', event: React.MouseEvent) => {
    // 记录当前编辑器类型
    setCurrentEditor(editorType);
    
    // 计算下拉列表位置
    const buttonRect = event.currentTarget.getBoundingClientRect();
    setDropdownPosition({
      x: buttonRect.left,
      y: buttonRect.bottom + 5
    });
    
    // 显示下拉列表
    setShowKnowledgeDropdown(true);
    
    // 在卡片内容中插入 [[]]
    if (editorType === 'add') {
      setNewCardContent(prev => prev + '[[]]');
    } else {
      setEditCardContent(prev => prev + '[[]]');
    }
  };

  // 选择知识点
  const handleSelectKnowledge = (knowledgePoint: string) => {
    if (currentEditor === 'add') {
      // 替换最后一个 [[]] 为 [[knowledgePoint]]
      setNewCardContent(prev => {
        const lastIndex = prev.lastIndexOf('[[]]');
        if (lastIndex === -1) return prev;
        return prev.substring(0, lastIndex) + `[[${knowledgePoint}]]` + prev.substring(lastIndex + 4);
      });
    } else if (currentEditor === 'edit') {
      // 替换最后一个 [[]] 为 [[knowledgePoint]]
      setEditCardContent(prev => {
        const lastIndex = prev.lastIndexOf('[[]]');
        if (lastIndex === -1) return prev;
        return prev.substring(0, lastIndex) + `[[${knowledgePoint}]]` + prev.substring(lastIndex + 4);
      });
    }
    
    // 隐藏下拉列表
    setShowKnowledgeDropdown(false);
    setCurrentEditor(null);
  };

  const handleDeleteNote = () => {
    if (!id) return;

    const data = loadData();
    const updatedData = deleteConversationAndNote(data, id);
    saveData(updatedData);
    router.push('/notes');
  };

  const handleAddCard = () => {
    setShowAddCardModal(true);
  };

  const handleCreateCard = () => {
    if (!note || !newCardName.trim()) return;

    // 构建知识点数组
    const knowledgePoints = [newCardName.trim()];

    const newCard: Card = {
      id: `card_${note.id}_${Date.now()}`,
      name: newCardName.trim(),
      content: newCardContent.trim() || `关于 ${newCardName.trim()} 的详细解释`,
      category: '',
      knowledgePoints: knowledgePoints,
      outgoingLinks: [],
      backlinks: [],
      createdAt: new Date().toISOString(),
    };

    // 构建更新后的知识点数组（去重）
    const combinedPoints = (note.knowledgePoints || []).concat(knowledgePoints);
    const uniquePoints = [];
    const seen = new Set();
    for (const point of combinedPoints) {
      if (!seen.has(point)) {
        seen.add(point);
        uniquePoints.push(point);
      }
    }
    const updatedKnowledgePoints = uniquePoints;

    const updatedNote = updateNote(note, {
      cards: [...(note.cards || []), newCard],
      knowledgePoints: updatedKnowledgePoints,
    });

    setNote(updatedNote);
    setShowAddCardModal(false);
    setNewCardName('');
    setNewCardContent('');

    const data = loadData();
    const updatedData: AppState = {
      ...data,
      notes: data.notes.map(n => n.id === updatedNote.id ? updatedNote : n),
    };

    const dataWithGraph = updateKnowledgeGraph(updatedData);
    saveData(dataWithGraph);
  };

  const handleAddLink = (pointName: string) => {
    if (!note) return;

    const updatedNote = addKnowledgePointToNote(note, pointName);
    setNote(updatedNote);

    const data = loadData();
    const updatedData: AppState = {
      ...data,
      notes: data.notes.map(n => n.id === updatedNote.id ? updatedNote : n),
    };

    const dataWithGraph = updateKnowledgeGraph(updatedData);
    saveData(dataWithGraph);
  };

  const handleNodeClick = (node: { id: string; label: string; type: 'center' | 'knowledge' | 'related-note' }) => {
    if (node.type === 'related-note') {
      router.push(`/notes/${node.id}`);
    }
  };

  if (isLoading) {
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
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  if (!note) {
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
          <p>笔记不存在</p>
          <button
            onClick={() => router.push('/notes')}
            style={{
              marginTop: '16px',
              padding: '8px 16px',
              borderRadius: '6px',
              backgroundColor: colors.primary,
              color: 'white',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            返回笔记列表
          </button>
        </div>
      </div>
    );
  }

  // 从卡片生成图谱节点
  const graphNodes = (() => {
    const nodes = [];
    const nodeIds = new Set<string>();
    
    // 添加笔记中心节点
    nodes.push({
      id: note.id,
      label: note.title,
      type: 'center' as const,
    });
    nodeIds.add(note.id);
    
    // 添加卡片节点
    note.cards?.forEach(card => {
      if (!nodeIds.has(card.id)) {
        nodes.push({
          id: card.id,
          label: card.name,
          type: 'knowledge' as const,
        });
        nodeIds.add(card.id);
      }
      
      // 添加卡片关联的知识点节点
      card.knowledgePoints?.forEach(point => {
        if (!nodeIds.has(point) && point !== card.name) {
          nodes.push({
            id: point,
            label: point,
            type: 'knowledge' as const,
          });
          nodeIds.add(point);
        }
      });
    });
    
    return nodes;
  })();

  // 生成卡片之间的连接
  const graphEdges = (() => {
    const edges = [];
    const edgeKeys = new Set<string>();
    
    // 卡片与知识点之间的连接
    note.cards?.forEach(card => {
      card.knowledgePoints?.forEach(point => {
        if (point !== card.name) {
          const edgeKey1 = `${card.id}->${point}`;
          const edgeKey2 = `${point}->${card.id}`;
          if (!edgeKeys.has(edgeKey1) && !edgeKeys.has(edgeKey2)) {
            edges.push({
              from: card.id,
              to: point,
              type: 'related' as const,
            });
            edgeKeys.add(edgeKey1);
            edgeKeys.add(edgeKey2);
          }
        }
      });
      
      // 卡片之间的连接
      card.outgoingLinks?.forEach(toCardId => {
        const edgeKey = `${card.id}->${toCardId}`;
        if (!edgeKeys.has(edgeKey)) {
          edges.push({
            from: card.id,
            to: toCardId,
            type: 'related' as const,
          });
          edgeKeys.add(edgeKey);
        }
      });
    });
    
    return edges;
  })();

  return (
    <div style={{ display: 'flex', flexDirection: 'row', height: '100vh', overflow: 'hidden', backgroundColor: colors.background }}>
      {/* 左侧：笔记内容区域 */}
      <div style={{ 
        width: '60%', 
        height: '100%', 
        borderRight: `2px solid ${colors.borderDark}`, 
        overflowY: 'auto',
        backgroundColor: colors.background
      }}>
        {/* 顶部导航栏 */}
        <div style={{
          padding: '16px',
          borderBottom: `1px solid ${colors.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          backgroundColor: colors.background,
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}>
          <button
            onClick={() => router.push('/notes')}
            style={{
              padding: '8px',
              borderRadius: '50%',
              cursor: 'pointer',
              color: colors.text,
            }}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ 
            fontSize: '16px', 
            fontWeight: '600',
            margin: 0,
            flex: 1
          }}>
            {note.title}
          </h1>
          <button
            onClick={() => router.push(`/chat/${note.id}`)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              backgroundColor: colors.inputBg,
              color: colors.text,
              border: `1px solid ${colors.border}`,
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            查看对话 <ChevronRight size={14} />
          </button>
          <button
            onClick={() => setIsEditing(!isEditing)}
            style={{
              padding: '8px',
              borderRadius: '4px',
              cursor: 'pointer',
              color: colors.text,
            }}
          >
            {isEditing ? <Save size={16} /> : <Edit size={16} />}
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

        {/* 内容区域 - 只在编辑模式下显示 */}
        <div style={{ padding: '16px' }}>
          {isEditing && (
            <NoteEditor
              content={editedContent}
              onSave={handleSaveEdit}
              isDarkMode={isDarkMode}
            />
          )}

          {/* 分析摘要 - 非编辑模式下显示 */}
          {!isEditing && note.analysis && (
            <div style={{ 
              marginTop: '24px', 
              padding: '16px', 
              borderRadius: '8px', 
              backgroundColor: colors.inputBg,
              border: `1px solid ${colors.border}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <h3 style={{ 
                  fontSize: '14px', 
                  fontWeight: '600',
                  margin: 0,
                }}>
                  对话摘要
                </h3>
                {!isEditingSummary && (
                  <button
                    onClick={() => setIsEditingSummary(true)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      backgroundColor: 'transparent',
                      color: colors.secondary,
                      border: `1px solid ${colors.border}`,
                      cursor: 'pointer',
                      fontSize: '12px',
                      opacity: 0.7,
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                    onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
                  >
                    <Pencil size={12} />
                    编辑
                  </button>
                )}
              </div>
              
              {isEditingSummary ? (
                <div>
                  <textarea
                    value={summaryText}
                    onChange={(e) => setSummaryText(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '6px',
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.background,
                      color: colors.text,
                      fontSize: '14px',
                      minHeight: '80px',
                      resize: 'vertical',
                    }}
                    rows={3}
                    onKeyDown={(e) => {
                      if (e.ctrlKey && e.key === 'Enter') {
                        handleSaveSummary();
                      } else if (e.key === 'Escape') {
                        setIsEditingSummary(false);
                        setSummaryText(note.analysis.summary || '');
                      }
                    }}
                  />
                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px', justifyContent: 'flex-end' }}>
                    <button
                      onClick={() => {
                        setIsEditingSummary(false);
                        setSummaryText(note.analysis.summary || '');
                      }}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '4px',
                        backgroundColor: colors.inputBg,
                        color: colors.text,
                        border: `1px solid ${colors.border}`,
                        cursor: 'pointer',
                        fontSize: '12px',
                      }}
                    >
                      取消
                    </button>
                    <button
                      onClick={handleSaveSummary}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '4px',
                        backgroundColor: colors.primary,
                        color: 'white',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '12px',
                      }}
                    >
                      保存
                    </button>
                  </div>
                </div>
              ) : (
                <p style={{ 
                  fontSize: '14px',
                  lineHeight: '1.4',
                  margin: '0 0 12px 0',
                  color: colors.text,
                }}>
                  {note.analysis.summary || '暂无摘要'}
                </p>
              )}
              
              {note.analysis.keyPoints && note.analysis.keyPoints.length > 0 && (
                <div style={{ marginBottom: '12px' }}>
                  <h4 style={{ 
                    fontSize: '12px', 
                    fontWeight: '600',
                    margin: '12px 0 8px 0',
                    color: colors.secondary,
                  }}>
                    关键知识点
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {note.analysis.keyPoints.map((point, index) => (
                      <span 
                        key={index} 
                        style={{
                          padding: '4px 8px',
                          borderRadius: '12px',
                          backgroundColor: isDarkMode ? '#3b82f620' : '#dbeafe',
                          color: colors.primary,
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                        onClick={() => handleAddLink(point)}
                      >
                        {point}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 卡片列表 */}
          <div style={{ marginTop: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', fontWeight: '600' }}>卡片列表 ({note.cards?.length || 0})</span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={handleAddCard} style={{ 
                  padding: '4px 8px',
                  borderRadius: '4px',
                  backgroundColor: colors.primary,
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}>
                  <Plus size={12} /> 添加卡片
                </button>
                <button onClick={() => setShowCreateLinkModal(true)} style={{ 
                  padding: '4px 8px',
                  borderRadius: '4px',
                  backgroundColor: colors.inputBg,
                  color: colors.text,
                  border: `1px solid ${colors.border}`,
                  cursor: 'pointer',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}>
                  <Link size={12} /> 新建链接
                </button>
              </div>
            </div>
            
            {note.cards && note.cards.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {note.cards.map(card => (
                  <div key={card.id} style={{ 
                    border: `1px solid ${colors.border}`,
                    borderRadius: '8px',
                    padding: '12px',
                    backgroundColor: 'white',
                    position: 'relative',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <div style={{ 
                        fontSize: '14px',
                        fontWeight: '600',
                        color: colors.text,
                      }}>{card.name}</div>
                      <button
                        onClick={() => handleEditCard(card)}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          backgroundColor: colors.inputBg,
                          color: colors.text,
                          border: `1px solid ${colors.border}`,
                          cursor: 'pointer',
                          fontSize: '12px',
                        }}
                      >
                        编辑
                      </button>
                    </div>
                    <div style={{ 
                      fontSize: '13px',
                      color: '#6b7280',
                      marginTop: '4px',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}>{card.content || '暂无详细内容，点击编辑'}</div>
                    <div style={{ 
                      display: 'flex', 
                      gap: '12px', 
                      marginTop: '8px',
                      fontSize: '11px',
                      color: isDarkMode ? '#9ca3af' : '#6b7280',
                    }}>
                      <span>→ 链接到: {card.outgoingLinks?.length || 0}</span>
                      <span>← 被链接: {card.backlinks?.length || 0}</span>
                    </div>
                    {card.content && card.content.length > 100 && (
                      <button 
                        onClick={() => setExpandedCard(card.id === expandedCard ? null : card.id)}
                        style={{
                          fontSize: '12px',
                          color: colors.primary,
                          marginTop: '4px',
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      >
                        {card.id === expandedCard ? '收起' : '展开'}
                      </button>
                    )}
                    {card.id === expandedCard && card.content && (
                      <div style={{ 
                        fontSize: '13px',
                        color: '#6b7280',
                        marginTop: '4px',
                      }}>{card.content}</div>
                    )}
                    {card.knowledgePoints && card.knowledgePoints.length > 0 && (
                      <div style={{ 
                        marginTop: '8px',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '4px',
                      }}>
                        {card.knowledgePoints.map((point, index) => (
                          <span 
                            key={index} 
                            style={{
                              padding: '2px 6px',
                              borderRadius: '10px',
                              backgroundColor: isDarkMode ? '#3b82f620' : '#dbeafe',
                              color: colors.primary,
                              fontSize: '11px',
                            }}
                          >
                            {point}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ 
                textAlign: 'center',
                color: colors.secondary,
                padding: '32px 0',
                backgroundColor: colors.inputBg,
                borderRadius: '8px',
              }}>
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>📝</div>
                <div>暂无卡片</div>
                <div style={{ fontSize: '12px', marginTop: '4px' }}>AI生成的知识点将自动显示在这里</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 右侧：知识图谱区域 */}
      <div style={{ 
        width: '40%', 
        height: '100%', 
        backgroundColor: isDarkMode ? '#1f2937' : '#f9fafb',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <div style={{
          padding: '16px',
          borderBottom: `1px solid ${colors.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: colors.background,
        }}>
          <h2 style={{ 
            fontSize: '16px', 
            fontWeight: '600',
            margin: 0,
          }}>
            知识图谱
          </h2>
          <button
            onClick={() => setShowGraphSettings(true)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              backgroundColor: colors.inputBg,
              color: colors.text,
              border: `1px solid ${colors.border}`,
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            设置
          </button>
        </div>
        <KnowledgeGraph 
          nodes={graphNodes}
          edges={graphEdges}
          isDarkMode={isDarkMode}
          onNodeClick={handleNodeClick}
          settings={graphSettings}
        />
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
              确定要删除这个笔记吗？此操作无法撤销。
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
                onClick={handleDeleteNote}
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

      {/* 新建链接弹窗 */}
      {showCreateLinkModal && (
        <CreateLinkModal
          isOpen={showCreateLinkModal}
          onClose={() => setShowCreateLinkModal(false)}
          onCreate={handleAddLink}
          isDarkMode={isDarkMode}
        />
      )}

      {/* 卡片编辑弹窗 */}
      {editingCard && (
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
              margin: '0 0 16px 0',
            }}>
              编辑卡片
            </h3>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ 
                display: 'flex', 
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px',
              }}>
                卡片名称
                <button
                  onClick={(e) => handleAssociateKnowledge('edit', e)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '4px',
                    backgroundColor: colors.primary,
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  关联知识
                </button>
              </label>
              <input
                type="text"
                value={editCardName}
                onChange={(e) => setEditCardName(e.target.value)}
                placeholder="输入知识点名称"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.inputBg,
                  color: colors.text,
                  fontSize: '14px',
                }}
              />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ 
                display: 'block', 
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px',
              }}>
                卡片内容
              </label>
              <textarea
                value={editCardContent}
                onChange={(e) => setEditCardContent(e.target.value)}
                placeholder="输入知识点内容（来自对话）"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.inputBg,
                  color: colors.text,
                  fontSize: '14px',
                  minHeight: '100px',
                  resize: 'vertical',
                }}
              />

            </div>
            {editingCard && (
              <div style={{ marginBottom: '24px' }}>
                <label style={{ 
                  display: 'block', 
                  fontSize: '14px',
                  fontWeight: '500',
                  marginBottom: '8px',
                  color: colors.text,
                }}>
                  已连接到 ({editingCard.outgoingLinks?.length || 0})
                </label>
                <div style={{
                  padding: '8px',
                  borderRadius: '6px',
                  backgroundColor: colors.inputBg,
                  border: `1px solid ${colors.border}`,
                  minHeight: '40px',
                }}>
                  {editingCard.outgoingLinks && editingCard.outgoingLinks.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {editingCard.outgoingLinks.map(linkId => {
                        const linkedCard = note.cards?.find(c => c.id === linkId);
                        return linkedCard ? (
                          <span 
                            key={linkId}
                            style={{
                              padding: '4px 12px',
                              borderRadius: '16px',
                              backgroundColor: isDarkMode ? '#3b82f6' : '#dbeafe',
                              color: isDarkMode ? '#93c5fd' : '#1e40af',
                              fontSize: '13px',
                            }}
                          >
                            [[{linkedCard.name}]]
                          </span>
                        ) : null;
                      })}
                    </div>
                  ) : (
                    <span style={{ 
                      color: colors.text,
                      fontSize: '13px',
                      opacity: 0.6 
                    }}>
                      暂无链接，选择上方卡片添加链接
                    </span>
                  )}
                </div>
              </div>
            )}
            <div style={{ 
              display: 'flex', 
              gap: '12px',
              justifyContent: 'flex-end',
            }}>
              <button
                onClick={handleCancelCardEdit}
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
                onClick={handleSaveCardEdit}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  backgroundColor: colors.primary,
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 知识图谱设置弹窗 */}
      {showGraphSettings && (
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
              margin: '0 0 16px 0',
            }}>
              知识图谱设置
            </h3>
            
            <div style={{ marginBottom: '16px' }}>
              <label style={{ 
                display: 'block', 
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px',
              }}>
                节点大小: {graphSettings.nodeRadius}
              </label>
              <input
                type="range"
                min="15"
                max="40"
                value={graphSettings.nodeRadius}
                onChange={(e) => setGraphSettings({ ...graphSettings, nodeRadius: parseInt(e.target.value) })}
                style={{
                  width: '100%',
                }}
              />
            </div>
            
            <div style={{ marginBottom: '16px' }}>
              <label style={{ 
                display: 'block', 
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px',
              }}>
                排斥力: {graphSettings.repulsionStrength}
              </label>
              <input
                type="range"
                min="100"
                max="1000"
                value={graphSettings.repulsionStrength}
                onChange={(e) => setGraphSettings({ ...graphSettings, repulsionStrength: parseInt(e.target.value) })}
                style={{
                  width: '100%',
                }}
              />
            </div>
            
            <div style={{ marginBottom: '16px' }}>
              <label style={{ 
                display: 'block', 
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px',
              }}>
                吸引力: {graphSettings.attractionStrength.toFixed(2)}
              </label>
              <input
                type="range"
                min="0.01"
                max="0.2"
                step="0.01"
                value={graphSettings.attractionStrength}
                onChange={(e) => setGraphSettings({ ...graphSettings, attractionStrength: parseFloat(e.target.value) })}
                style={{
                  width: '100%',
                }}
              />
            </div>
            
            <div style={{ marginBottom: '24px' }}>
              <label style={{ 
                display: 'block', 
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px',
              }}>
                线条粗细: {graphSettings.lineWidth}
              </label>
              <input
                type="range"
                min="1"
                max="5"
                value={graphSettings.lineWidth}
                onChange={(e) => setGraphSettings({ ...graphSettings, lineWidth: parseInt(e.target.value) })}
                style={{
                  width: '100%',
                }}
              />
            </div>
            
            <div style={{ 
              display: 'flex', 
              gap: '12px',
              justifyContent: 'flex-end',
            }}>
              <button
                onClick={() => setShowGraphSettings(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  backgroundColor: colors.inputBg,
                  color: colors.text,
                  border: `1px solid ${colors.border}`,
                  cursor: 'pointer',
                }}
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 知识点下拉列表 */}
      {showKnowledgeDropdown && (
        <div style={{
          position: 'fixed',
          top: dropdownPosition.y,
          left: dropdownPosition.x,
          backgroundColor: colors.background,
          borderRadius: '8px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          border: `1px solid ${colors.border}`,
          zIndex: 1001,
          minWidth: '200px',
          maxHeight: '200px',
          overflowY: 'auto',
        }}>
          {note.knowledgePoints && note.knowledgePoints.length > 0 ? (
            note.knowledgePoints.map((point, index) => (
              <div
                key={index}
                onClick={() => handleSelectKnowledge(point)}
                style={{
                  padding: '8px 12px',
                  cursor: 'pointer',
                  borderBottom: index < note.knowledgePoints.length - 1 ? `1px solid ${colors.border}` : 'none',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = colors.hover;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                [[{point}]]
              </div>
            ))
          ) : (
            <div style={{
              padding: '8px 12px',
              color: colors.secondary,
              fontSize: '14px',
            }}>
              暂无知识点
            </div>
          )}
        </div>
      )}

      {/* 添加卡片弹窗 */}
      {showAddCardModal && (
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
              margin: '0 0 16px 0',
            }}>
              添加卡片
            </h3>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ 
                display: 'flex', 
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px',
              }}>
                卡片名称
                <button
                  onClick={(e) => handleAssociateKnowledge('add', e)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '4px',
                    backgroundColor: colors.primary,
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  关联知识
                </button>
              </label>
              <input
                type="text"
                value={newCardName}
                onChange={(e) => setNewCardName(e.target.value)}
                placeholder="输入知识点名称"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.inputBg,
                  color: colors.text,
                  fontSize: '14px',
                }}
              />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ 
                display: 'block', 
                fontSize: '14px',
                fontWeight: '500',
                marginBottom: '8px',
              }}>
                卡片内容
              </label>
              <textarea
                value={newCardContent}
                onChange={(e) => setNewCardContent(e.target.value)}
                placeholder="输入知识点内容"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.inputBg,
                  color: colors.text,
                  fontSize: '14px',
                  minHeight: '100px',
                  resize: 'vertical',
                }}
              />

            </div>
            <div style={{ 
              display: 'flex', 
              gap: '12px',
              justifyContent: 'flex-end',
            }}>
              <button
                onClick={() => {
                  setShowAddCardModal(false);
                  setNewCardName('');
                  setNewCardContent('');
                }}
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
                onClick={handleCreateCard}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  backgroundColor: colors.primary,
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                创建
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
