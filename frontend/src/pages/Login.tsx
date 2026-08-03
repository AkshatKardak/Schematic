import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { RoundedBox, Html } from '@react-three/drei';
import gsap from 'gsap';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { FlowPacket } from '../components/3d/FlowPacket';
import * as THREE from 'three';

interface NodeConfig {
  id: string;
  label: string;
  targetX: number;
  targetY: number;
  targetZ: number;
  rotation: number;
  stage: number;
}

interface LoginSchematicProps {
  onLoginSuccess: () => void;
}

const loginNodes: NodeConfig[] = [
  { id: 'input', label: 'INPUT', targetX: -3, targetY: 0.5, targetZ: 0, rotation: 0.2, stage: 1 },
  { id: 'process1', label: 'VALIDATE', targetX: 0, targetY: 0, targetZ: 0, rotation: 0.1, stage: 2 },
  { id: 'process2', label: 'AUTH', targetX: 0, targetY: -0.8, targetZ: 0, rotation: 0.15, stage: 2 },
  { id: 'process3', label: 'TOKEN', targetX: 0, targetY: 0.8, targetZ: 0, rotation: 0.05, stage: 2 },
  { id: 'output', label: 'SESSION', targetX: 3, targetY: 0.5, targetZ: 0, rotation: 0.3, stage: 3 },
  { id: 'db', label: 'DATABASE', targetX: 1.5, targetY: -1.5, targetZ: 0, rotation: 0.1, stage: 2 },
  { id: 'api', label: 'API', targetX: -1.5, targetY: 1.5, targetZ: 0, rotation: 0.2, stage: 1 },
  { id: 'cache', label: 'CACHE', targetX: 1.5, targetY: 1.5, targetZ: 0, rotation: 0.15, stage: 3 },
];

const LoginSchematic: React.FC<LoginSchematicProps> = ({ onLoginSuccess }) => {
  const [path, setPath] = useState<THREE.Vector3[]>([]);
  const [scatterDone, setScatterDone] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  // FIX: correct GSAP timeline type — gsap.core.Timeline, not "gsap timeline"
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({ paused: true });

      loginNodes.forEach((node, i) => {
        timeline.to(
          `#node-${node.id}`,
          {
            x: node.targetX,
            y: node.targetY,
            z: node.targetZ,
            rotation: { x: 0, y: 0, z: node.rotation },
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
          },
          i * 0.1
        );
      });

      timeline.add(() => setScatterDone(true), '+=0.2');

      const connectorProgress: Record<number, number> = {};
      loginNodes.forEach((_, i) => {
        if (i > 0) {
          timeline.to(
            connectorProgress,
            { [i]: 1, duration: 0.4, ease: 'power2.out' },
            0.1
          );
        }
      });

      timeline.call(
        () => {
          loginNodes.forEach((node) => {
            gsap.to(`#node-${node.id}`, {
              scale: 1.2,
              duration: 0.2,
              yoyo: true,
              repeat: 1,
              ease: 'power2.in',
            });
          });
        },
        [],
        '+=0.4'
      );

      timeline.call(
        () => {
          const packetTimeline = gsap.timeline({ repeat: -1, repeatRefresh: true });
          packetTimeline.to('.flow-packet', { progress: 1, duration: 4, ease: 'none' });
        },
        [],
        '+=0.1'
      );

      timeline.play();
      tlRef.current = timeline;
    });

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const computedPath = loginNodes.map(
      (node) => new THREE.Vector3(node.targetX, node.targetY, node.targetZ)
    );
    setPath(computedPath);
  }, []);

  const handleLoginComplete = () => {
    const ctx = gsap.context(() => {
      const exitTl = gsap.timeline({ onComplete: onLoginSuccess });
      exitTl
        .to('.login-node', {
          scale: 0,
          duration: 0.2,
          stagger: { each: 0.04, from: 'end' },
          ease: 'power2.in',
        })
        .to(
          canvasRef.current,
          { backgroundColor: '#FFFFFF', duration: 0.4, ease: 'power2.in' },
          '-=0.3'
        );
    });
    return () => ctx.revert();
  };

  useAuthStore.getState().setLoginSuccessCallback?.(handleLoginComplete);

  return (
    <div ref={canvasRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Canvas camera={{ position: [0, 0, 8], fov: 50 }} gl={{ antialias: true, alpha: false }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 10, 7]} intensity={0.8} />
        <group>
          {loginNodes.map((node) => (
            <group key={node.id} id={`node-${node.id}`} className="login-node">
              <RoundedBox args={[0.8, 0.8, 0.8]} radius={0.12}>
                <meshStandardMaterial color="#B08D57" />
              </RoundedBox>
              <Html
                position={[0, 1.2, 0]}
                center
                style={{
                  color: '#1A2530',
                  fontSize: '0.7rem',
                  fontFamily: 'JetBrains Mono',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                }}
              >
                {node.label}
              </Html>
            </group>
          ))}
          {path.length > 1 && (
            <FlowPacket path={path} progress={0.5} color="#B08D57" className="flow-packet" />
          )}
        </group>
      </Canvas>
    </div>
  );
};

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      const response = await fetch('http://localhost:8000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) throw new Error('Invalid credentials');

      const data = await response.json();
      useAuthStore.getState().setAuth(data.access_token, { id: 1, name: 'User', email });
      navigate('/dashboard');
    } catch (err) {
      setError('Incorrect email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-blueprint-ink text-graphite-text">
      <div className="w-1/2 h-full relative">
        <Canvas camera={{ position: [0, 0, 8], fov: 50 }} gl={{ antialias: true }}>
          <ambientLight intensity={0.4} />
          <directionalLight position={[5, 10, 7]} intensity={0.8} color="#0E2238" />
          <LoginSchematic onLoginSuccess={() => navigate('/dashboard')} />
        </Canvas>
      </div>

      <div className="w-1/2 h-full flex items-center justify-center bg-blueprint-paper">
        <div className="w-full max-w-md p-12">
          <div className="mb-12">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14" stroke="#1A2530" strokeWidth="1.5" />
              {[0, 90, 180, 270].map((angle) => (
                <line
                  key={angle}
                  x1="16" y1="4"
                  x2="16" y2="28"
                  stroke="#1A2530" strokeWidth="1"
                  transform={`rotate(${angle} 16 16)`}
                />
              ))}
            </svg>
            <h1 className="text-3xl font-display text-graphite-text mt-4">Sign in to Schematic</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div>
              <label className="block text-sm font-mono text-graphite-muted mb-2">Email</label>
              <div className="border-b border-chalk-line pb-2">
                <input
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  className="w-full bg-transparent text-graphite-text font-body placeholder-graphite-muted focus:outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-mono text-graphite-muted mb-2">Password</label>
              <div className="border-b border-chalk-line pb-2">
                <input
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  className="w-full bg-transparent text-graphite-text font-body placeholder-graphite-muted focus:outline-none transition-all"
                  required
                  minLength={8}
                />
              </div>
            </div>

            {error && <p className="text-sm font-mono text-signal-amber">{error}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full relative overflow-hidden bg-brass text-blueprint-ink py-3 px-6 font-display uppercase text-sm tracking-wider transition-colors duration-300 hover:bg-signal-amber"
              style={{ borderRadius: '2px' }}
            >
              {isLoading ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-5 h-px bg-chalk-line animate-pulse"></div>
                </div>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="text-xs font-mono text-graphite-muted mt-8 text-center">
            Don&apos;t have an account?{' '}
            <a href="/register" className="text-brass hover:underline">
              Get started
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
