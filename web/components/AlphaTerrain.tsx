"use client";

// Three.js hero: GobbleAlpha as a 3D bar terrain (assets x horizons, height = excess return).
// Decorative restatement of the heatmap below it, so it is aria-hidden and has a 2D fallback.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { useLang } from "./LangProvider";
import { useThemeVersion } from "./ThemeToggle";

export interface TerrainCell {
  row: number;
  col: number;
  value: number;
}

function readColor(name: string, fallback: string): THREE.Color {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return new THREE.Color(v || fallback);
}

export default function AlphaTerrain({ cells, rows, cols }: { cells: TerrainCell[]; rows: number; cols: number }) {
  const host = useRef<HTMLDivElement>(null);
  const lang = useLang();
  const [failed, setFailed] = useState(false);
  // Colors come from CSS variables, so rebuild the scene when light/dark changes.
  const themeVersion = useThemeVersion();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      console.warn("WebGL unavailable; showing 2D fallback", e);
      setFailed(true);
      return;
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(9, 8, 11);
    scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(6, 12, 8);
    scene.add(sun);

    const up = readColor("--up", "#2a78d6");
    const down = readColor("--down", "#eb6834");
    const max = Math.max(0.01, ...cells.map((c) => Math.abs(c.value)));
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(0.78, 1, 0.78);
    for (const c of cells) {
      const h = Math.max(0.06, (Math.abs(c.value) / max) * 3.2);
      const mat = new THREE.MeshStandardMaterial({ color: c.value >= 0 ? up : down, roughness: 0.55 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.scale.y = h;
      mesh.position.set(c.col - (cols - 1) / 2, c.value >= 0 ? h / 2 : -h / 2, c.row - (rows - 1) / 2);
      group.add(mesh);
    }
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(cols + 1, rows + 1),
      new THREE.MeshStandardMaterial({ color: readColor("--line", "#e3d9c8"), transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
    );
    plane.rotation.x = -Math.PI / 2;
    group.add(plane);
    scene.add(group);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.8;
    controls.enableDamping = true;

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let frame = 0;
    const tick = () => {
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      geo.dispose();
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [cells, rows, cols, themeVersion]);

  if (failed) {
    return (
      <div className="flex h-full items-center justify-center rounded-box border border-dashed border-line text-sm text-ink-3">
        {lang === "zh" ? "此裝置不支援 WebGL, 請看下方 2D 熱度圖" : "WebGL is not available here; see the 2D heatmap below"}
      </div>
    );
  }
  return <div ref={host} aria-hidden className="h-full w-full cursor-grab overflow-hidden active:cursor-grabbing" />;
}
