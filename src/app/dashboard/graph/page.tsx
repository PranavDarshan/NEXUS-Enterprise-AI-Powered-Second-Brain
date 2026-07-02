'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Network, Loader2, RefreshCw, ZoomIn, ZoomOut } from 'lucide-react';
import { graphApi } from '@/lib/api';

interface GraphNode {
  id: string;
  label: string;
  type: string;
  metadata: Record<string, unknown>;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: string;
  weight: number;
}

const nodeColors: Record<string, string> = {
  NOTE: '#8b5cf6',
  DOCUMENT: '#a78bfa',
  TAG: '#fbbf24',
  TOPIC: '#34d399',
  CONCEPT: '#6366f1',
  PERSON: '#ef4444',
  COMPANY: '#ec4899',
  PROJECT: '#a78bfa',
};

export default function KnowledgeGraphPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const animFrameRef = useRef<number | null>(null);
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });

  const loadGraph = async () => {
    try {
      setLoading(true);
      const data = await graphApi.get(200);
      setNodes(data.nodes as GraphNode[]);
      setEdges(data.edges as GraphEdge[]);
    } catch (error) {
      console.error('Failed to load graph:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGraph();
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const initializePositions = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    nodes.forEach((node, i) => {
      const angle = (2 * Math.PI * i) / nodes.length;
      const radius = 120 + Math.random() * 80;
      node.x = cx + Math.cos(angle) * radius;
      node.y = cy + Math.sin(angle) * radius;
      node.vx = 0;
      node.vy = 0;
    });
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(offset.x, offset.y);
    ctx.scale(zoom, zoom);

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));

    // Draw edges
    for (const edge of edges) {
      const source = nodeMap.get(edge.source);
      const target = nodeMap.get(edge.target);
      if (!source?.x || !source?.y || !target?.x || !target?.y) continue;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = 'rgba(124,58,237,0.14)';
      ctx.lineWidth = Math.min(edge.weight, 2);
      ctx.stroke();
    }

    // Draw nodes
    for (const node of nodes) {
      if (!node.x || !node.y) continue;

      const color = nodeColors[node.type] || '#8b5cf6';
      const radius = node.type === 'TAG' ? 5 : 7;

      // Glow halo
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius + 3, 0, 2 * Math.PI);
      ctx.fillStyle = color + '1e';
      ctx.fill();

      // Core Node
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();

      // Label text
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        node.label.length > 18 ? node.label.substring(0, 18) + '...' : node.label,
        node.x,
        node.y + radius + 12
      );
    }

    ctx.restore();
  }, [nodes, edges, zoom, offset]);

  const startSimulation = () => {
    let iterations = 0;
    const maxIterations = 200;

    const tick = () => {
      if (iterations >= maxIterations) return;
      iterations++;

      const nodeMap = new Map(nodes.map((n) => [n.id, n]));

      // Repulsion force
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          if (!a.x || !a.y || !b.x || !b.y) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
          const force = 600 / (dist * dist);

          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          a.vx = (a.vx || 0) - fx;
          a.vy = (a.vy || 0) - fy;
          b.vx = (b.vx || 0) + fx;
          b.vy = (b.vy || 0) + fy;
        }
      }

      // Attraction force
      for (const edge of edges) {
        const source = nodeMap.get(edge.source);
        const target = nodeMap.get(edge.target);
        if (!source?.x || !source?.y || !target?.x || !target?.y) continue;

        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
        const force = (dist - 90) * 0.015;

        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        source.vx = (source.vx || 0) + fx;
        source.vy = (source.vy || 0) + fy;
        target.vx = (target.vx || 0) - fx;
        target.vy = (target.vy || 0) - fy;
      }

      // Center gravity pull
      const canvas = canvasRef.current;
      if (canvas) {
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        for (const node of nodes) {
          if (!node.x || !node.y) continue;
          node.vx = (node.vx || 0) + (cx - node.x) * 0.001;
          node.vy = (node.vy || 0) + (cy - node.y) * 0.001;
        }
      }

      // Update positions
      const damping = 0.85;
      for (const node of nodes) {
        node.vx = (node.vx || 0) * damping;
        node.vy = (node.vy || 0) * damping;
        node.x = (node.x || 0) + (node.vx || 0);
        node.y = (node.y || 0) + (node.vy || 0);
      }

      draw();
      animFrameRef.current = requestAnimationFrame(tick);
    };

    tick();
  };

  useEffect(() => {
    if (nodes.length > 0) {
      initializePositions();
      startSimulation();
    }
  }, [nodes.length]);

  const handleBuild = async () => {
    setBuilding(true);
    try {
      await graphApi.build();
      await loadGraph();
    } catch (error) {
      console.error('Failed to build graph:', error);
    } finally {
      setBuilding(false);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left - offset.x) / zoom;
    const my = (e.clientY - rect.top - offset.y) / zoom;

    for (const node of nodes) {
      if (!node.x || !node.y) continue;
      const dx = mx - node.x;
      const dy = my - node.y;
      if (dx * dx + dy * dy < 144) {
        setSelectedNode(node);
        return;
      }
    }
    setSelectedNode(null);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    lastMouse.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - lastMouse.current.x;
    const dy = e.clientY - lastMouse.current.y;
    setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    lastMouse.current = { x: e.clientX, y: e.clientY };
    draw();
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 800;
      canvas.height = canvas.parentElement?.clientHeight || 550;
      draw();
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [draw]);

  return (
    <div style={{ padding: '28px 28px 60px', maxWidth: '1200px', margin: '0 auto' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Network size={24} color="#8b5cf6" /> Knowledge Graph Map
          </h1>
          <p style={{ fontSize: '13.5px', color: '#64748b' }}>
            {nodes.length} concepts · {edges.length} associative links
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => { setZoom((z) => Math.min(z + 0.2, 3.0)); setTimeout(draw, 50); }}
            className="btn-secondary"
            style={{ width: '32px', height: '32px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            title="Zoom In"
          >
            <ZoomIn size={15} />
          </button>
          <button
            onClick={() => { setZoom((z) => Math.max(z - 0.2, 0.4)); setTimeout(draw, 50); }}
            className="btn-secondary"
            style={{ width: '32px', height: '32px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            title="Zoom Out"
          >
            <ZoomOut size={15} />
          </button>
          <button
            onClick={handleBuild}
            disabled={building}
            className="btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer' }}
          >
            {building ? (
              <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <RefreshCw size={14} />
            )}
            {building ? 'Mapping...' : 'Rebuild Model'}
          </button>
        </div>
      </div>

      {/* Main Canvas view */}
      <div style={{
        position: 'relative',
        height: 'calc(100vh - 200px)',
        minHeight: '480px',
        background: 'var(--color-bg-tertiary)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
      }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <Loader2 size={24} color="#8b5cf6" style={{ animation: 'spin 1s linear infinite' }} />
          </div>
        ) : nodes.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '24px', textAlign: 'center' }}>
            <Network size={40} color="#334155" style={{ marginBottom: '16px' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>No associations mapped yet</h3>
            <p style={{ fontSize: '13.5px', color: '#475569', maxWidth: '360px', marginBottom: '20px', lineHeight: 1.5 }}>
              Add notes and files to your workspace first. Then click build to compile the knowledge graph associations.
            </p>
            <button onClick={handleBuild} disabled={building} className="btn-primary" style={{ padding: '9px 18px', fontSize: '13px' }}>
              <RefreshCw size={13} /> Compile Graph Model
            </button>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ display: 'block', width: '100%', height: '100%', cursor: isDragging.current ? 'grabbing' : 'grab' }}
          />
        )}

        {/* Legend overlay */}
        {nodes.length > 0 && (
          <div style={{
            position: 'absolute',
            bottom: '16px',
            left: '16px',
            background: 'rgba(5,13,29,0.85)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '12px',
            padding: '12px 16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            maxWidth: '220px',
            pointerEvents: 'none',
          }}>
            <p style={{ fontSize: '10px', fontWeight: 750, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
              Node Legend
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px 12px' }}>
              {Object.entries(nodeColors).map(([type, color]) => (
                <div key={type} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#cbd5e1' }}>
                  <div style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: color }} />
                  {type.charAt(0) + type.slice(1).toLowerCase()}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Detail Panel overlay */}
        {selectedNode && (
          <div style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'rgba(5,13,29,0.92)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(124,58,237,0.22)',
            borderRadius: '12px',
            padding: '16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            width: '260px',
            animation: 'fadeIn 0.2s ease-out',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <div style={{
                width: '8px', height: '8px', borderRadius: '50%',
                backgroundColor: nodeColors[selectedNode.type] || '#8b5cf6',
              }} />
              <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#f0f6ff', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                {selectedNode.type}
              </span>
            </div>
            
            <h4 style={{ fontSize: '14px', fontWeight: 650, color: '#f0f6ff', margin: '0 0 12px', lineHeight: 1.4 }}>
              {selectedNode.label}
            </h4>

            {selectedNode.type === 'NOTE' && (
              <a
                href={`/dashboard/notes/${selectedNode.id}`}
                className="btn-secondary"
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  padding: '5px 10px', fontSize: '11.5px', textDecoration: 'none', width: '100%',
                }}
              >
                Open Note Record
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
