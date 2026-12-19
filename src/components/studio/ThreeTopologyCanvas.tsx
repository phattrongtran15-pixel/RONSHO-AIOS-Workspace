import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Pause, Play, RotateCcw } from 'lucide-react';

interface TopologyNodeInfo {
  id: string;
  label: string;
  domain: string;
  status: string;
  color: string;
  detail: string;
}

const TOPOLOGY_NODES: TopologyNodeInfo[] = [
  {
    id: 'core',
    label: 'RON-SHO Unified OS Core',
    domain: 'Trung tâm Điều hành',
    status: 'Ổn định · 100%',
    color: '#FF790F',
    detail: 'Hợp nhất Dual-Mode Adapter, Command Palette (Ctrl+K) và Split-View Context.',
  },
  {
    id: 'sys',
    label: 'Miền 1 · System Control',
    domain: '6 Tab · 54 Mô-đun',
    status: 'Ổn định · Wave 4/5',
    color: '#10B981',
    detail: 'KPI Điều hành, Công việc T4, Kiểm định GP-07, Tài sản B09 và Giám sát 5-Trụ.',
  },
  {
    id: 'ai',
    label: 'Miền 2 · Workspace AI',
    domain: '3 Tab · 43 Models',
    status: 'Sẵn sàng · 96%',
    color: '#38BDF8',
    detail: 'Visual Routing Studio 43 Models, BlockNote Mantine 9 và Chat Cloud Preview.',
  },
  {
    id: 'more',
    label: 'Miền 3 · Dự án & Tri thức',
    domain: '2 Tab · 33 Hạng mục',
    status: 'Đang theo dõi · 95%',
    color: '#F59E0B',
    detail: 'Dự án Sống, Kho SOP/Quy trình, Xuất bản Báo cáo và Mode Studio.',
  },
];

interface ThreeTopologyCanvasProps {
  heightClass?: string;
}

export const ThreeTopologyCanvas: React.FC<ThreeTopologyCanvasProps> = ({
  heightClass = 'h-72',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const [selectedNode, setSelectedNode] = useState<TopologyNodeInfo>(TOPOLOGY_NODES[0]);
  const pausedRef = useRef(false);
  const resetSignalRef = useRef(0);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    let frame = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let observer: ResizeObserver | null = null;

    try {
      const width = Math.max(260, el.clientWidth || 480);
      const height = Math.max(200, el.clientHeight || 280);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 1.4, 5.2);
      camera.lookAt(0, 0, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
      renderer.setSize(width, height);
      el.innerHTML = '';
      el.appendChild(renderer.domElement);

      const group = new THREE.Group();
      scene.add(group);

      // Core OS Icosahedron
      const coreMesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.0, 1),
        new THREE.MeshBasicMaterial({ color: 0xff790f, wireframe: true })
      );
      group.add(coreMesh);

      // Inner glowing core
      const innerCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshBasicMaterial({ color: 0xff9a44, wireframe: false, transparent: true, opacity: 0.75 })
      );
      group.add(innerCore);

      // 3 Domain Satellites + connecting lines
      const satellites: Array<{ pos: [number, number, number]; color: number }> = [
        { pos: [-2.1, 0.75, 0.4], color: 0x10b981 }, // System Control
        { pos: [2.1, 0.65, -0.35], color: 0x38bdf8 }, // Workspace AI
        { pos: [0.0, -1.55, 0.85], color: 0xf59e0b }, // Projects & Knowledge
      ];

      satellites.forEach((sat) => {
        const satMesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.38, 1),
          new THREE.MeshBasicMaterial({ color: sat.color, wireframe: true })
        );
        satMesh.position.set(...sat.pos);
        group.add(satMesh);

        const lineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(...sat.pos),
        ]);
        const lineMat = new THREE.LineBasicMaterial({ color: sat.color, transparent: true, opacity: 0.5 });
        group.add(new THREE.Line(lineGeo, lineMat));
      });

      // Outer orbit ring
      const ringGeo = new THREE.RingGeometry(2.35, 2.38, 48);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x64748b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.3,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.2;
      group.add(ring);

      observer = new ResizeObserver(() => {
        if (!el || !renderer) return;
        const w = Math.max(260, el.clientWidth);
        const h = Math.max(200, el.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.render(scene, camera);
      });
      observer.observe(el);

      // Render first frame immediately; throttle animation cleanly on software WebGL
      renderer.render(scene, camera);
      let lastTick = performance.now();
      let lastResetSeen = resetSignalRef.current;

      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        if (resetSignalRef.current !== lastResetSeen) {
          lastResetSeen = resetSignalRef.current;
          group.rotation.set(0, 0, 0);
          renderer?.render(scene, camera);
          return;
        }
        if (pausedRef.current) return;
        const minDelta = isSoftwareGl ? 120 : 16;
        if (now - lastTick < minDelta) return;
        lastTick = now;
        group.rotation.y += isSoftwareGl ? 0.015 : 0.0045;
        coreMesh.rotation.x += isSoftwareGl ? 0.008 : 0.0025;
        renderer?.render(scene, camera);
      };
      frame = requestAnimationFrame(tick);
    } catch {
      setWebglFallback(true);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, []);

  return (
    <div className="space-y-3" data-testid="three-topology-canvas">
      <div className="relative rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden">
        <div
          ref={hostRef}
          className={`w-full ${heightClass} flex items-center justify-center text-[12px] text-[var(--text-muted)]`}
        >
          {webglFallback && (
            <div className="p-4 text-center space-y-1">
              <div className="font-semibold text-[var(--text-primary)]">
                Chế độ dự phòng 3D Topology (WebGL không khả dụng)
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)]">
                Bản đồ 3 Miền vẫn tương tác đầy đủ ở thanh nút phía dưới.
              </div>
            </div>
          )}
        </div>

        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Tiếp tục xoay 3D' : 'Tạm dừng xoay 3D'}
            className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1 hover:border-[var(--border-strong)] cursor-pointer"
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span>{paused ? 'Chạy' : 'Dừng'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetSignalRef.current += 1;
            }}
            aria-label="Đặt lại góc nhìn 3D"
            className="h-7 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Interactive 3-Domain Node Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {TOPOLOGY_NODES.map((node) => {
          const active = selectedNode.id === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedNode(node)}
              className={`text-left rounded-lg border p-2.5 transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                  {node.label}
                </span>
                <span
                  className="font-mono-tech text-[10px] font-semibold shrink-0"
                  style={{ color: node.color }}
                >
                  {node.status}
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{node.domain}</div>
            </button>
          );
        })}
      </div>

      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[12px] text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--text-primary)]">{selectedNode.label}: </span>
        {selectedNode.detail}
      </div>
    </div>
  );
};
