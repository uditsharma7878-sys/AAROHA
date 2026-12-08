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
    return sin(p.x * 2.5 + t * 0.45) * cos(p.y * 2.2 - t * 0.35);
  }

  void main() {
    vec2 uv = vUv;
    vec2 drift = uv + uPointer * 0.035;
    float w1 = wave(drift, uTime);
    float w2 = wave(drift * 1.45 + vec2(0.7, 0.25), uTime * 0.7);
    float mist = smoothstep(-1.0, 1.15, w1 * 0.55 + w2 * 0.45);

    vec3 butterGold = vec3(0.961, 0.804, 0.278);
    vec3 sunAmber = vec3(0.976, 0.867, 0.467);
    vec3 warmCream = vec3(0.996, 0.945, 0.745);

    vec3 base = mix(butterGold, sunAmber, clamp(uv.x * 0.65 + mist * 0.35, 0.0, 1.0));
    base = mix(base, warmCream, smoothstep(0.3, 0.95, mist) * 0.32);

    float glow = smoothstep(0.85, 0.05, distance(uv, vec2(0.55 + uPointer.x * 0.06, 0.58 - uScroll * 0.14)));
    base += vec3(0.05, 0.04, 0.02) * glow;

    vec3 studioWhite = vec3(1.0, 1.0, 1.0);
    float bottomFade = smoothstep(0.26, 0.0, uv.y);
    vec3 finalColor = mix(base, studioWhite, bottomFade);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const CORE_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CORE_FRAGMENT = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float waveA = sin(vUv.x * 7.0 + uTime * 1.4) * 0.5 + 0.5;
    float waveB = cos(vUv.y * 6.0 - uTime * 1.1) * 0.5 + 0.5;
    vec3 cyan = vec3(0.18, 0.76, 0.95);
    vec3 cobalt = vec3(0.22, 0.38, 0.92);
    vec3 rose = vec3(0.92, 0.38, 0.72);
    vec3 col = mix(cobalt, cyan, waveA);
    col = mix(col, rose, smoothstep(0.55, 1.0, waveB) * 0.65);
    gl_FragColor = vec4(col, 0.92);
  }
`;

/**
 * HeroScene renders the warm butter-gold studio shader backdrop and a floating
 * translucent 3D sculpture (refractive crystal torus + iridescent wave screen +
 * dark titanium orbital rings) inspired by creative 3D studio hero showcases.
 */
function HeroSculptureScene({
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

  const planeGeo = useMemo(() => new THREE.PlaneGeometry(15, 9.5, 1, 1), []);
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

  // Floating translucent outer shell & orbital sculpture
  const glassShellGeo = useMemo(
    () => new THREE.CapsuleGeometry(0.62, 0.72, 16, 32),
    []
  );
  const glassShellMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#f8fbff"),
        roughness: 0.14,
        metalness: 0.08,
        transmission: 0.68,
        thickness: 0.9,
        transparent: true,
        opacity: 0.68,
      }),
    []
  );

  const innerScreenGeo = useMemo(
    () => new THREE.PlaneGeometry(0.76, 1.02, 1, 1),
    []
  );
  const innerScreenMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: CORE_VERTEX,
        fragmentShader: CORE_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
        },
        transparent: true,
      }),
    []
  );

  const ringGeo = useMemo(
    () => new THREE.TorusGeometry(0.95, 0.02, 18, 80),
    []
  );
  const ringMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#090d12"),
        metalness: 0.72,
        roughness: 0.28,
      }),
    []
  );

  const particleGeo = useMemo(() => {
    const count = 42;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      positions[i * 3] = Math.cos(angle * 2.5) * (2.6 + (i % 4) * 0.65);
      positions[i * 3 + 1] = ((i % 9) - 4) * 0.58;
      positions[i * 3 + 2] = 0.25 + (i % 3) * 0.15;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const particleMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: new THREE.Color("#090d12"),
        size: 0.04,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
    []
  );

  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const pointsRef = useRef<THREE.Points>(null);

  useEffect(() => {
    return () => {
      planeGeo.dispose();
      shaderMat.dispose();
      glassShellGeo.dispose();
      glassShellMat.dispose();
      innerScreenGeo.dispose();
      innerScreenMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    };
  }, [
    planeGeo,
    shaderMat,
    glassShellGeo,
    glassShellMat,
    innerScreenGeo,
    innerScreenMat,
    ringGeo,
    ringMat,
    particleGeo,
    particleMat,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (shaderMat.uniforms.uTime) {
      shaderMat.uniforms.uTime.value += dt;
    }
    if (innerScreenMat.uniforms.uTime) {
      innerScreenMat.uniforms.uTime.value += dt;
    }
    if (shaderMat.uniforms.uPointer) {
      const target = shaderMat.uniforms.uPointer.value as THREE.Vector2;
      target.lerp(state.pointer, 0.05);
    }
    if (shaderMat.uniforms.uScroll) {
      shaderMat.uniforms.uScroll.value = THREE.MathUtils.lerp(
        shaderMat.uniforms.uScroll.value as number,
        scrollRatioRef.current,
        0.08
      );
    }

    if (groupRef.current) {
      const t = state.clock.elapsedTime;
      groupRef.current.position.y = 0.72 + Math.sin(t * 0.9) * 0.08;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        -0.32 + state.pointer.x * 0.45 + Math.sin(t * 0.4) * 0.16,
        0.06
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        0.18 - state.pointer.y * 0.3 - scrollRatioRef.current * 0.35,
        0.06
      );
      groupRef.current.rotation.z = -0.22 + Math.cos(t * 0.5) * 0.04;
    }

    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.22;
    }

    if (pointsRef.current) {
      pointsRef.current.rotation.z += dt * 0.015;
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
      <ambientLight intensity={0.95} />
      <directionalLight position={[4, 5, 6]} intensity={1.8} color="#ffffff" />
      <pointLight position={[-3, -2, 3]} intensity={1.1} color="#38bdf8" />

      <mesh geometry={planeGeo} material={shaderMat} position={[0, 0, -1.6]} />

      <group ref={groupRef} position={[0.78, 0.72, 0.25]} scale={0.52}>
        <mesh geometry={innerScreenGeo} material={innerScreenMat} />
        <mesh geometry={glassShellGeo} material={glassShellMat} />
        <mesh
          ref={ringRef}
          geometry={ringGeo}
          material={ringMat}
          rotation={[0.95, 0.25, 0]}
        />
      </group>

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
        camera={{ position: [0, 0, 4.6], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <HeroSculptureScene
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
