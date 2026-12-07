"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uScroll;
  varying vec2 vUv;

  float wave(vec2 p, float t) {
    return sin(p.x * 2.4 + t * 0.35) * cos(p.y * 2.1 - t * 0.25);
  }

  void main() {
    vec2 uv = vUv;
    vec2 drift = uv + uPointer * 0.04;
    float w1 = wave(drift, uTime);
    float w2 = wave(drift * 1.45 + vec2(0.8, 0.3), uTime * 0.7);
    float mist = smoothstep(-1.1, 1.2, w1 * 0.55 + w2 * 0.45);

    vec3 deepSlate = vec3(0.16, 0.31, 0.40);
    vec3 midSlate = vec3(0.27, 0.46, 0.55);
    vec3 softSage = vec3(0.32, 0.51, 0.52);

    vec3 base = mix(deepSlate, midSlate, clamp(uv.x * 0.7 + mist * 0.35, 0.0, 1.0));
    base = mix(base, softSage, smoothstep(0.25, 0.9, mist) * 0.38);

    float glow = smoothstep(0.95, 0.05, distance(uv, vec2(0.76 + uPointer.x * 0.05, 0.65 - uScroll * 0.15)));
    base += vec3(0.11, 0.12, 0.10) * glow;

    vec3 cream = vec3(0.980, 0.973, 0.961);
    float bottomFade = smoothstep(0.34, 0.0, uv.y);
    vec3 finalColor = mix(base, cream, bottomFade);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

function CalmFlowScene({
  onSampleMetrics,
}: {
  onSampleMetrics: (fps: number, heapMb: number | null) => void;
}) {
  const scrollRatioRef = useRef(0);
  const frameCountRef = useRef(0);
  const lastSampleRef = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const h = window.innerHeight || 1;
      scrollRatioRef.current = Math.min(window.scrollY / h, 1);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const planeGeo = useMemo(() => new THREE.PlaneGeometry(14, 9, 1, 1), []);
  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uPointer: { value: new THREE.Vector2(0, 0) },
          uScroll: { value: 0 },
        },
        depthWrite: false,
      }),
    []
  );

  // Subtle 3D breathing wireframe geometry
  const orbGeo = useMemo(() => new THREE.IcosahedronGeometry(1.45, 2), []);
  const orbMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#f4efe8"),
        wireframe: true,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
    []
  );

  const particleGeo = useMemo(() => {
    const count = 48;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      positions[i * 3] = Math.cos(angle * 2.7) * (2.5 + (i % 5) * 0.7);
      positions[i * 3 + 1] = ((i % 9) - 4) * 0.65;
      positions[i * 3 + 2] = 0.2 + (i % 3) * 0.15;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const particleMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: new THREE.Color("#f4efe8"),
        size: 0.045,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      }),
    []
  );

  const pointsRef = useRef<THREE.Points>(null);
  const orbRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    return () => {
      planeGeo.dispose();
      shaderMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    };
  }, [planeGeo, shaderMat, orbGeo, orbMat, particleGeo, particleMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (shaderMat.uniforms.uTime) {
      shaderMat.uniforms.uTime.value += dt;
    }
    if (shaderMat.uniforms.uPointer) {
      const target = shaderMat.uniforms.uPointer.value as THREE.Vector2;
      target.lerp(state.pointer, 0.04);
    }
    if (shaderMat.uniforms.uScroll) {
      shaderMat.uniforms.uScroll.value = THREE.MathUtils.lerp(
        shaderMat.uniforms.uScroll.value as number,
        scrollRatioRef.current,
        0.08
      );
    }
    if (pointsRef.current) {
      pointsRef.current.rotation.z += dt * 0.015;
      pointsRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 0.25) * 0.12;
    }
    if (orbRef.current) {
      orbRef.current.rotation.y += dt * 0.08;
      orbRef.current.rotation.x += dt * 0.04;
      const breath = 1 + Math.sin(state.clock.elapsedTime * 0.65) * 0.06;
      orbRef.current.scale.setScalar(breath);
      orbRef.current.position.x = THREE.MathUtils.lerp(
        orbRef.current.position.x,
        -1.5 + state.pointer.x * 0.25,
        0.05
      );
    }

    frameCountRef.current += 1;
    const now = performance.now();
    if (lastSampleRef.current === 0) {
      lastSampleRef.current = now;
    } else if (now - lastSampleRef.current >= 1000) {
      const fps = Math.round(
        (frameCountRef.current * 1000) / (now - lastSampleRef.current)
      );
      const perfMem = (
        performance as Performance & {
          memory?: { usedJSHeapSize: number };
        }
      ).memory;
      const heapMb = perfMem
        ? Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10
        : null;
      onSampleMetrics(fps, heapMb);
      frameCountRef.current = 0;
      lastSampleRef.current = now;
    }
  });

  return (
    <>
      <mesh geometry={planeGeo} material={shaderMat} position={[0, 0, -1]} />
      <mesh
        ref={orbRef}
        geometry={orbGeo}
        material={orbMat}
        position={[-1.5, 0.15, -0.35]}
      />
      <points ref={pointsRef} geometry={particleGeo} material={particleMat} />
    </>
  );
}

export default function HeroWebGLCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);

  useEffect(() => {
    let inView = true;
    let tabVisible = document.visibilityState === "visible";

    const sync = () => setActive(inView && tabVisible);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          inView = entry.isIntersecting;
          sync();
        }
      },
      { threshold: 0.05 }
    );

    if (hostRef.current) {
      observer.observe(hostRef.current);
    }

    const onVisChange = () => {
      tabVisible = document.visibilityState === "visible";
      sync();
    };
    document.addEventListener("visibilitychange", onVisChange);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
    };
  }, []);

  return (
    <div
      ref={hostRef}
      data-webgl-canvas="active"
      className="pointer-events-none absolute inset-0"
    >
      <Canvas
        dpr={[1, 1.5]}
        frameloop={active ? "always" : "never"}
        camera={{ position: [0, 0, 4.5], fov: 45 }}
        gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}
      >
        <CalmFlowScene
          onSampleMetrics={(fps, heapMb) => {
            if (!hostRef.current) return;
            hostRef.current.dataset.webglFps = String(fps);
            if (heapMb !== null) {
              hostRef.current.dataset.webglHeapMb = String(heapMb);
            }
          }}
        />
      </Canvas>
    </div>
  );
}
