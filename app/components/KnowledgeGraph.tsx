'use client';

import React, { useRef, useEffect, useCallback } from 'react';

interface GraphNode {
  id: string;
  label: string;
  type: 'center' | 'knowledge' | 'related-note';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  isDragging: boolean;
  isHovered: boolean;
  color: string;
  strokeColor: string;
}

interface GraphEdge {
  source: string;
  target: string;
  type: 'contains' | 'cooccurrence' | 'related';
  relation?: string;
}

interface GraphSettings {
  nodeRadius: number;
  lineWidth: number;
  repulsionStrength: number;
  attractionStrength: number;
  centerGravity: number;
  damping: number;
  showLabels: boolean;
}

// 默认值
const defaultSettings: GraphSettings = {
  nodeRadius: 25,
  lineWidth: 2,
  repulsionStrength: 500,
  attractionStrength: 0.05,
  centerGravity: 0.01,
  damping: 0.9,
  showLabels: true
};

interface KnowledgeGraphProps {
  nodes: { id: string; label: string; type: 'center' | 'knowledge' | 'related-note' }[];
  edges: { from: string; to: string; type: 'contains' | 'cooccurrence' | 'related'; relation?: string }[];
  isDarkMode: boolean;
  onNodeClick: (node: { id: string; label: string; type: 'center' | 'knowledge' | 'related-note' }) => void;
  settings?: Partial<GraphSettings>;
}

const KnowledgeGraph: React.FC<KnowledgeGraphProps> = ({
  nodes: inputNodes,
  edges: inputEdges,
  isDarkMode,
  onNodeClick,
  settings = {},
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const graphNodesRef = useRef<GraphNode[]>([]);
  const animationRef = useRef<number>(0);
  const draggedNodeRef = useRef<GraphNode | null>(null);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hasDraggedRef = useRef<boolean>(false);
  const scaleRef = useRef<number>(1);
  const offsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isPanningRef = useRef<boolean>(false);
  const lastPanPointRef = useRef<{ x: number; y: number } | null>(null);
  const canvasSizeRef = useRef<{ width: number; height: number }>({ width: 500, height: 500 });

  const mergedSettings = { ...defaultSettings, ...settings };

  const getNodeColor = (type: string, isDark: boolean) => {
    switch (type) {
      case 'center':
        return { fill: '#3b82f6', stroke: '#1e40af' };
      case 'knowledge':
        return { fill: isDark ? '#4b5563' : '#9ca3af', stroke: isDark ? '#374151' : '#6b7280' };
      case 'related-note':
        return { fill: isDark ? '#374151' : '#6b7280', stroke: isDark ? '#1f2937' : '#4b5563' };
      default:
        return { fill: '#6b7280', stroke: '#4b5563' };
    }
  };

  const getEdgeColor = (type: string, isDark: boolean) => {
    switch (type) {
      case 'contains':
        return isDark ? '#60a5fa' : '#3b82f6';
      case 'cooccurrence':
        return isDark ? '#4b5563' : '#9ca3af';
      case 'related':
        return isDark ? '#10b981' : '#10b981';
      default:
        return isDark ? '#4b5563' : '#9ca3af';
    }
  };

  const initializeNodes = useCallback(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const centerX = canvasSizeRef.current.width / 2;
    const centerY = canvasSizeRef.current.height / 2;

    graphNodesRef.current = inputNodes.map((node, index) => {
      const { fill, stroke } = getNodeColor(node.type, isDarkMode);
      let x = centerX;
      let y = centerY;
      let radius = node.type === 'center' ? mergedSettings.nodeRadius + 5 : node.type === 'knowledge' ? mergedSettings.nodeRadius : mergedSettings.nodeRadius - 5;

      if (node.type === 'center') {
        x = centerX;
        y = centerY;
      } else if (node.type === 'knowledge') {
        const angle = (index / inputNodes.filter(n => n.type === 'knowledge').length) * Math.PI * 2 - Math.PI / 2;
        const dist = 120 + Math.random() * 20;
        x = centerX + Math.cos(angle) * dist;
        y = centerY + Math.sin(angle) * dist;
      } else if (node.type === 'related-note') {
        const angle = Math.random() * Math.PI * 2;
        const dist = 200 + Math.random() * 40;
        x = centerX + Math.cos(angle) * dist;
        y = centerY + Math.sin(angle) * dist;
      }

      return {
        id: node.id,
        label: node.label,
        type: node.type,
        x,
        y,
        vx: 0,
        vy: 0,
        radius,
        isDragging: false,
        isHovered: false,
        color: fill,
        strokeColor: stroke,
      };
    });
  }, [inputNodes, isDarkMode, mergedSettings.nodeRadius]);

  const updatePhysics = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const nodes = graphNodesRef.current;
    const width = canvasSizeRef.current.width;
    const height = canvasSizeRef.current.height;
    const centerX = width / 2 + offsetRef.current.x;
    const centerY = height / 2 + offsetRef.current.y;

    const repulsionForce = mergedSettings.repulsionStrength;
    const attractionForce = mergedSettings.attractionStrength;
    const centerForce = mergedSettings.centerGravity;
    const damping = mergedSettings.damping;
    const minDistance = 30;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;

        if (dist < minDistance * 3) {
          const force = repulsionForce / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          nodes[i].vx -= fx;
          nodes[i].vy -= fy;
          nodes[j].vx += fx;
          nodes[j].vy += fy;
        }
      }
    }

    const edgeMap = new Map<string, string[]>();
    inputEdges.forEach(edge => {
      if (!edgeMap.has(edge.from)) edgeMap.set(edge.from, []);
      if (!edgeMap.has(edge.to)) edgeMap.set(edge.to, []);
      edgeMap.get(edge.from)!.push(edge.to);
      edgeMap.get(edge.to)!.push(edge.from);
    });

    nodes.forEach(node => {
      const connectedIds = edgeMap.get(node.id) || [];
      connectedIds.forEach(connectedId => {
        const connectedNode = nodes.find(n => n.id === connectedId);
        if (!connectedNode) return;

        const dx = connectedNode.x - node.x;
        const dy = connectedNode.y - node.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const targetDist = node.type === 'center' ? 120 : node.type === 'knowledge' ? 80 : 60;

        if (dist > targetDist) {
          const force = (dist - targetDist) * attractionForce;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          node.vx += fx;
          node.vy += fy;
        }
      });

      if (node.type !== 'center') {
        const dx = centerX - node.x;
        const dy = centerY - node.y;
        node.vx += dx * centerForce;
        node.vy += dy * centerForce;
      }
    });

    nodes.forEach(node => {
      if (node.isDragging || node.type === 'center') {
        if (node.type === 'center' && !node.isDragging) {
          node.x = centerX;
          node.y = centerY;
          node.vx = 0;
          node.vy = 0;
        }
        return;
      }

      node.vx *= damping;
      node.vy *= damping;
      node.x += node.vx;
      node.y += node.vy;

      node.x = Math.max(node.radius, Math.min(width - node.radius, node.x));
      node.y = Math.max(node.radius, Math.min(height - node.radius, node.y));
    });
  }, [inputEdges, mergedSettings]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvasSizeRef.current.width, canvasSizeRef.current.height);
    ctx.save();
    ctx.translate(offsetRef.current.x, offsetRef.current.y);
    ctx.scale(scaleRef.current, scaleRef.current);

    const nodes = graphNodesRef.current;
    const centerX = canvasSizeRef.current.width / 2;
    const centerY = canvasSizeRef.current.height / 2;

    const nodeMap = new Map(nodes.map(n => [n.id, n]));

    inputEdges.forEach(edge => {
      const source = nodeMap.get(edge.from);
      const target = nodeMap.get(edge.to);
      if (!source || !target) return;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = getEdgeColor(edge.type, isDarkMode);
      ctx.lineWidth = edge.type === 'contains' ? mergedSettings.lineWidth * 1.25 : edge.type === 'related' ? mergedSettings.lineWidth : mergedSettings.lineWidth * 0.75;
      if (edge.type === 'cooccurrence') {
        ctx.setLineDash([6, 4]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (edge.relation) {
        const midX = (source.x + target.x) / 2;
        const midY = (source.y + target.y) / 2;
        ctx.fillStyle = isDarkMode ? '#f3f4f6' : '#1f2937';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(edge.relation, midX, midY - 10);
      }
    });

    nodes.forEach(node => {
      const displayRadius = node.isHovered ? node.radius * 1.25 : node.radius;
      const strokeWidth = node.isHovered || node.isDragging ? 3 : 2;

      ctx.beginPath();
      ctx.arc(node.x, node.y, displayRadius, 0, Math.PI * 2);
      ctx.fillStyle = node.isDragging
        ? (isDarkMode ? '#60a5fa' : '#3b82f6')
        : node.color;
      ctx.fill();

      if (node.isHovered) {
        ctx.shadowColor = isDarkMode ? '#60a5fa' : '#3b82f6';
        ctx.shadowBlur = 15;
      }

      ctx.strokeStyle = node.isHovered
        ? (isDarkMode ? '#93c5fd' : '#60a5fa')
        : node.strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (mergedSettings.showLabels) {
        ctx.fillStyle = node.type === 'center'
          ? (isDarkMode ? '#e0e7ff' : '#1e40af')
          : (isDarkMode ? '#f3f4f6' : '#1f2937');
        ctx.font = `${node.isHovered ? 'bold ' : ''}${node.type === 'center' ? 12 : 10}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const maxLength = node.type === 'center' ? 10 : 8;
        const label = node.label.length > maxLength
          ? node.label.substring(0, maxLength) + '...'
          : node.label;
        ctx.fillText(label, node.x, node.y + displayRadius + 14);

        if (node.isHovered && node.type === 'knowledge') {
          ctx.fillStyle = isDarkMode ? 'rgba(55, 65, 81, 0.95)' : 'rgba(255, 255, 255, 0.95)';
          const textWidth = ctx.measureText(node.label).width;
          const tooltipX = node.x - textWidth / 2 - 8;
          const tooltipY = node.y - displayRadius - 32;
          ctx.fillRect(tooltipX, tooltipY, textWidth + 16, 22);
          ctx.strokeStyle = isDarkMode ? '#6b7280' : '#d1d5db';
          ctx.lineWidth = 1;
          ctx.strokeRect(tooltipX, tooltipY, textWidth + 16, 22);
          ctx.fillStyle = isDarkMode ? '#f3f4f6' : '#1f2937';
          ctx.font = '11px Arial';
          ctx.fillText(node.label, node.x, tooltipY + 13);
        }
      }
    });

    ctx.restore();

    updatePhysics();
    animationRef.current = requestAnimationFrame(render);
  }, [isDarkMode, updatePhysics, inputEdges, mergedSettings]);

  const findNodeAtPosition = useCallback((clientX: number, clientY: number): GraphNode | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const mouseX = clientX - rect.left;
    const mouseY = clientY - rect.top;
    
    // 转换为世界坐标
    const worldX = (mouseX - offsetRef.current.x) / scaleRef.current;
    const worldY = (mouseY - offsetRef.current.y) / scaleRef.current;

    for (const node of graphNodesRef.current) {
      const dx = worldX - node.x;
      const dy = worldY - node.y;
      if (Math.sqrt(dx * dx + dy * dy) < node.radius * 1.2) {
        return node;
      }
    }
    return null;
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // 转换为世界坐标
    const worldX = (mouseX - offsetRef.current.x) / scaleRef.current;
    const worldY = (mouseY - offsetRef.current.y) / scaleRef.current;
    
    const clickedNode = graphNodesRef.current.find(node => {
      const dx = worldX - node.x;
      const dy = worldY - node.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < node.radius;
    });
    
    if (clickedNode) {
      clickedNode.isDragging = true;
      draggedNodeRef.current = clickedNode;
      hasDraggedRef.current = false;
    } else {
      isPanningRef.current = true;
      lastPanPointRef.current = { x: mouseX, y: mouseY };
      hasDraggedRef.current = false;
    }
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const dx = e.clientX - lastMouseRef.current.x;
    const dy = e.clientY - lastMouseRef.current.y;

    if (draggedNodeRef.current) {
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        hasDraggedRef.current = true;
      }
      
      // 转换为世界坐标
      const worldX = (mouseX - offsetRef.current.x) / scaleRef.current;
      const worldY = (mouseY - offsetRef.current.y) / scaleRef.current;
      
      draggedNodeRef.current.x = worldX;
      draggedNodeRef.current.y = worldY;
      draggedNodeRef.current.vx = dx;
      draggedNodeRef.current.vy = dy;
    } else if (isPanningRef.current && lastPanPointRef.current) {
      hasDraggedRef.current = true;
      offsetRef.current.x += dx;
      offsetRef.current.y += dy;
      lastPanPointRef.current = { x: mouseX, y: mouseY };
    } else {
      // 转换为世界坐标
      const worldX = (mouseX - offsetRef.current.x) / scaleRef.current;
      const worldY = (mouseY - offsetRef.current.y) / scaleRef.current;
      
      const hoveredNode = graphNodesRef.current.find(node => {
        const nodeDx = worldX - node.x;
        const nodeDy = worldY - node.y;
        return Math.sqrt(nodeDx * nodeDx + nodeDy * nodeDy) < node.radius * 1.2;
      });
      
      graphNodesRef.current.forEach(n => {
        n.isHovered = n.id === hoveredNode?.id;
      });
    }

    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseUp = useCallback(() => {
    if (draggedNodeRef.current) {
      draggedNodeRef.current.isDragging = false;
      draggedNodeRef.current = null;
    }
    isPanningRef.current = false;
    lastPanPointRef.current = null;
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (hasDraggedRef.current) return;

    const node = findNodeAtPosition(e.clientX, e.clientY);
    if (node) {
      onNodeClick({ id: node.id, label: node.label, type: node.type });
    }
  }, [findNodeAtPosition, onNodeClick]);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const scaleFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.max(0.3, Math.min(3, scaleRef.current * scaleFactor));

    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      offsetRef.current.x = mouseX - (mouseX - offsetRef.current.x) * (newScale / scaleRef.current);
      offsetRef.current.y = mouseY - (mouseY - offsetRef.current.y) * (newScale / scaleRef.current);
    }

    scaleRef.current = newScale;
  }, []);

  const handleDoubleClick = useCallback(() => {
    scaleRef.current = 1;
    offsetRef.current = { x: 0, y: 0 };
    initializeNodes();
  }, [initializeNodes]);

  useEffect(() => {
    initializeNodes();
    animationRef.current = requestAnimationFrame(render);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [initializeNodes, render]);

  // 监听 canvas 尺寸变化
  useEffect(() => {
    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      // 获取 canvas 的实际显示尺寸
      const rect = canvas.getBoundingClientRect();
      const newWidth = Math.max(100, Math.floor(rect.width));
      const newHeight = Math.max(100, Math.floor(rect.height));

      // 只有当尺寸真正改变时才更新
      if (newWidth !== canvasSizeRef.current.width || newHeight !== canvasSizeRef.current.height) {
        canvas.width = newWidth;
        canvas.height = newHeight;
        canvasSizeRef.current = { width: newWidth, height: newHeight };
        
        // 重新初始化节点位置
        initializeNodes();
      }
    };

    // 初始调整
    resizeCanvas();

    // 监听窗口大小变化
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [initializeNodes]);

  useEffect(() => {
    graphNodesRef.current.forEach(node => {
      const { fill, stroke } = getNodeColor(node.type, isDarkMode);
      node.color = fill;
      node.strokeColor = stroke;
    });
  }, [isDarkMode]);

  return (
    <canvas
      ref={canvasRef}
      width={500}
      height={500}
      style={{ width: '100%', height: '100%', cursor: 'grab' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onClick={handleClick}
      onWheel={handleWheel}
      onDoubleClick={handleDoubleClick}
    />
  );
};

export default KnowledgeGraph;