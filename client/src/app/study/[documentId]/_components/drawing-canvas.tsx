'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  tool: 'pen' | 'highlighter' | 'eraser';
  color: string;
  points: Point[];
  zoom: number; // The zoom level at which it was drawn
}

interface DrawingCanvasProps {
  documentId: string;
  pageNum: number;
  zoom: number;
  tool: 'pen' | 'highlighter' | 'eraser' | null;
  color: string;
}

export function DrawingCanvas({ documentId, pageNum, zoom, tool, color }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const currentPointsRef = useRef<Point[]>([]);

  // Load saved strokes from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(`annotations_${documentId}_${pageNum}`);
    if (saved) {
      try {
        setStrokes(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse annotations', e);
      }
    }
  }, [documentId, pageNum]);

  // Save strokes to localStorage
  useEffect(() => {
    if (strokes.length > 0) {
      localStorage.setItem(`annotations_${documentId}_${pageNum}`, JSON.stringify(strokes));
    } else {
      localStorage.removeItem(`annotations_${documentId}_${pageNum}`);
    }
  }, [strokes, documentId, pageNum]);

  // Match canvas internal resolution to display size
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      redraw(strokes); // redraw on resize
    };

    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);
    
    // Initial size
    resizeCanvas();

    return () => observer.disconnect();
  }, [strokes, zoom]);

  const redraw = useCallback((currentStrokes: Stroke[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Smooth lines
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    currentStrokes.forEach((stroke) => {
      if (stroke.points.length === 0) return;
      
      const scaleRatio = zoom / stroke.zoom;
      
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * scaleRatio, stroke.points[0].y * scaleRatio);
      
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * scaleRatio, stroke.points[i].y * scaleRatio);
      }

      if (stroke.tool === 'highlighter') {
        ctx.lineWidth = 20 * zoom;
        ctx.strokeStyle = stroke.color;
        ctx.globalAlpha = 0.4;
        ctx.globalCompositeOperation = 'multiply';
      } else if (stroke.tool === 'pen') {
        ctx.lineWidth = 3 * zoom;
        ctx.strokeStyle = stroke.color;
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';
      }
      
      ctx.stroke();
    });
    
    // Reset composite operation
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1.0;
  }, [zoom]);

  // Redraw when zoom changes
  useEffect(() => {
    redraw(strokes);
  }, [zoom, strokes, redraw]);

  const getCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!tool) return;
    
    // Prevent default scrolling on touch
    if (e.pointerType === 'touch') {
       // Wait, we can't preventDefault in React pointer events easily without ref
       // We'll rely on CSS touch-action: none on the canvas when tool is active
    }

    const coords = getCoordinates(e);
    if (!coords) return;

    if (tool === 'eraser') {
      // Find and remove strokes that intersect with eraser click
      const eraseRadius = 20;
      setStrokes(prev => prev.filter(stroke => {
        const scaleRatio = zoom / stroke.zoom;
        const hit = stroke.points.some(p => {
          const px = p.x * scaleRatio;
          const py = p.y * scaleRatio;
          const dx = px - coords.x;
          const dy = py - coords.y;
          return Math.sqrt(dx * dx + dy * dy) < eraseRadius;
        });
        return !hit;
      }));
      return;
    }

    setIsDrawing(true);
    currentPointsRef.current = [coords];
    
    // Draw initial dot
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (tool === 'highlighter') {
          ctx.lineWidth = 20 * zoom;
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.4;
          ctx.globalCompositeOperation = 'multiply';
        } else {
          ctx.lineWidth = 3 * zoom;
          ctx.strokeStyle = color;
          ctx.globalAlpha = 1.0;
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.beginPath();
        ctx.moveTo(coords.x, coords.y);
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !tool || tool === 'eraser') return;
    
    const coords = getCoordinates(e);
    if (!coords) return;

    const points = currentPointsRef.current;
    const lastPoint = points[points.length - 1];
    
    points.push(coords);

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.beginPath();
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
      }
    }
  };

  const handlePointerUp = () => {
    if (!isDrawing || !tool || tool === 'eraser') return;
    setIsDrawing(false);

    if (currentPointsRef.current.length > 0) {
      const newStroke: Stroke = {
        tool,
        color,
        points: [...currentPointsRef.current],
        zoom,
      };
      setStrokes(prev => [...prev, newStroke]);
      currentPointsRef.current = [];
    }
  };

  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 z-10 pointer-events-none"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{
          // Only capture pointer events when a tool is selected
          pointerEvents: tool ? 'auto' : 'none',
          touchAction: tool ? 'none' : 'auto',
          cursor: tool === 'eraser' ? 'crosshair' : tool ? 'crosshair' : 'default'
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
    </div>
  );
}
