"use client";

import { useEffect, useRef } from "react";

/**
 * 3D "lead funnel": thousands of leads (particles) spiral down a funnel and settle into a glowing
 * ring at the bottom — the won deals. All motion runs on the GPU (vertex shader), so it stays cheap.
 * Three.js is loaded lazily, rendering pauses when the hero is off-screen, and users who prefer
 * reduced motion get a single still frame.
 */
export default function HeroScene({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const small = window.innerWidth < 768;

      const renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
      renderer.setClearColor(0x000000, 0);
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.set(0, 0.6, 8.6);

      const group = new THREE.Group();
      group.rotation.x = 0.32;
      scene.add(group);

      // ---------- funnel particles ----------
      const COUNT = small ? 2600 : 6000;
      const seed = new Float32Array(COUNT * 4); // angle, phase, speed, jitter
      const pos = new Float32Array(COUNT * 3); // unused by the shader, but three needs a position attribute
      for (let i = 0; i < COUNT; i++) {
        seed[i * 4] = Math.random() * Math.PI * 2;
        seed[i * 4 + 1] = Math.random();
        seed[i * 4 + 2] = 0.035 + Math.random() * 0.05;
        seed[i * 4 + 3] = Math.random();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));

      const uniforms = {
        uTime: { value: 0 },
        uPixel: { value: renderer.getPixelRatio() },
        uTop: { value: new THREE.Color("#a5b4fc") },
        uMid: { value: new THREE.Color("#4f46e5") },
        uLow: { value: new THREE.Color("#f97362") },
        uWon: { value: new THREE.Color("#22c55e") },
      };
      const mat = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec4 aSeed;
          uniform float uTime; uniform float uPixel;
          varying float vT; varying float vJ;
          void main() {
            float t = fract(aSeed.y + uTime * aSeed.z);
            float ease = pow(t, 0.75);
            float r = mix(3.3, 0.55, ease) + (aSeed.w - 0.5) * mix(0.9, 0.12, t);
            float a = aSeed.x + t * 7.0 + uTime * 0.12;
            float y = mix(2.2, -1.75, ease);
            // the last stretch settles onto the ring
            float settle = smoothstep(0.86, 1.0, t);
            r = mix(r, 0.95 + (aSeed.w - 0.5) * 0.08, settle);
            y = mix(y, -1.9, settle);
            vec3 p = vec3(cos(a) * r, y, sin(a) * r);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            float size = mix(2.4, 3.6, aSeed.w) * (1.0 + settle * 0.6);
            gl_PointSize = size * uPixel * (7.0 / -mv.z);
            vT = t; vJ = aSeed.w;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uLow; uniform vec3 uWon;
          varying float vT; varying float vJ;
          void main() {
            vec2 c = gl_PointCoord - 0.5;
            float d = length(c);
            if (d > 0.5) discard;
            float glow = smoothstep(0.5, 0.0, d);
            vec3 col = mix(uTop, uMid, smoothstep(0.0, 0.45, vT));
            col = mix(col, uLow, smoothstep(0.55, 0.85, vT) * step(0.62, vJ));
            col = mix(col, uWon, smoothstep(0.88, 1.0, vT));
            float fade = smoothstep(0.0, 0.08, vT) * (1.0 - smoothstep(0.985, 1.0, vT) * 0.6);
            gl_FragColor = vec4(col, glow * fade * 0.85);
          }`,
      });
      const points = new THREE.Points(geo, mat);
      group.add(points);

      // ---------- won ring + soft halo ----------
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.018, 16, 160),
        new THREE.MeshBasicMaterial({ color: "#22c55e", transparent: true, opacity: 0.9 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -1.9;
      group.add(ring);
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 1.6, 96),
        new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
          vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
          fragmentShader: `varying vec2 vUv; void main(){ float d = abs(length(vUv - 0.5) * 2.0 - 0.62); gl_FragColor = vec4(0.13,0.77,0.37, smoothstep(0.38,0.0,d) * 0.35); }`,
        }),
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -1.91;
      group.add(halo);

      // thin guide rings that outline the funnel
      const guides: import("three").Mesh[] = [];
      [[3.3, 2.2], [2.2, 1.05], [1.4, -0.3]].forEach(([r, y], i) => {
        const g = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.006, 8, 200),
          new THREE.MeshBasicMaterial({ color: i === 0 ? "#c7d2fe" : "#818cf8", transparent: true, opacity: 0.35 - i * 0.07 }),
        );
        g.rotation.x = Math.PI / 2;
        g.position.y = y;
        group.add(g);
        guides.push(g);
      });

      // ---------- sizing, pointer, visibility ----------
      const resize = () => {
        const w = el.clientWidth, h = el.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(1, h);
        camera.position.z = camera.aspect < 0.8 ? 11.5 : 8.6;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);

      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      const onMove = (e: PointerEvent) => {
        pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      let visible = true;
      const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 });
      io.observe(el);

      const clock = new THREE.Clock();
      let raf = 0;
      const frame = () => {
        raf = requestAnimationFrame(frame);
        if (!visible || document.hidden) return;
        const t = clock.getElapsedTime();
        uniforms.uTime.value = t;
        pointer.x += (pointer.tx - pointer.x) * 0.04;
        pointer.y += (pointer.ty - pointer.y) * 0.04;
        group.rotation.y = t * 0.05 + pointer.x * 0.35;
        group.rotation.x = 0.32 + pointer.y * 0.12;
        guides.forEach((g, i) => { g.rotation.z = t * (0.05 + i * 0.03); });
        (ring.material as import("three").MeshBasicMaterial).opacity = 0.75 + Math.sin(t * 2.2) * 0.2;
        renderer.render(scene, camera);
      };
      if (reduce) {
        uniforms.uTime.value = 12;
        renderer.render(scene, camera);
      } else {
        frame();
      }
      el.dataset.ready = "1";

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onMove);
        scene.traverse((o) => {
          const m = o as import("three").Mesh;
          m.geometry?.dispose?.();
          const mt = m.material as import("three").Material | undefined;
          mt?.dispose?.();
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => { disposed = true; cleanup(); };
  }, []);

  return <div ref={host} className={className} aria-hidden="true" />;
}
