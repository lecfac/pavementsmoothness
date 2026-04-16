import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import './PointCloudViewer.css';

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface Props {
  pointCloud: Point3D[];
  mtd: number;
}

function PointCloudViewer({ pointCloud, mtd }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.Camera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current || pointCloud.length === 0) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    sceneRef.current = scene;

    // Camera setup
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.01, 1000);
    camera.position.set(0.5, 0.5, 0.5);
    cameraRef.current = camera;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Point cloud geometry
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(pointCloud.length * 3);
    const colors = new Float32Array(pointCloud.length * 3);

    // Find bounds
    let minZ = Infinity,
      maxZ = -Infinity;
    pointCloud.forEach(p => {
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    });

    const zRange = maxZ - minZ || 0.001;

    // Fill geometry data
    pointCloud.forEach((p, i) => {
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;

      // Color by height (red = high, blue = low)
      const normalizedZ = (p.z - minZ) / zRange;
      colors[i * 3] = normalizedZ; // R
      colors[i * 3 + 1] = 0.5 - Math.abs(normalizedZ - 0.5); // G
      colors[i * 3 + 2] = 1 - normalizedZ; // B
    });

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Material and mesh
    const material = new THREE.PointsMaterial({
      size: 0.003,
      vertexColors: true,
      sizeAttenuation: true
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(1, 1, 1);
    scene.add(directionalLight);

    // Camera controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 4;
    controlsRef.current = controls;

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Handle window resize
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      containerRef.current?.removeChild(renderer.domElement);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [pointCloud]);

  return (
    <div className="point-cloud-viewer">
      <div className="viewer-header">
        <h3>3D Surface Texture Visualization</h3>
        <p className="viewer-hint">Drag to rotate • Scroll to zoom • Double-click to reset</p>
      </div>
      <div ref={containerRef} className="viewer-container" />
      <div className="viewer-legend">
        <div className="legend-item">
          <div className="legend-color" style={{ background: 'linear-gradient(90deg, blue, cyan, green, yellow, red)' }}></div>
          <span>Surface Height</span>
        </div>
        <div className="legend-info">
          Points: {pointCloud.length.toLocaleString()} | MTD: {mtd.toFixed(2)}mm
        </div>
      </div>
    </div>
  );
}

// Simple orbit controls implementation
class OrbitControls {
  object: THREE.Camera;
  domElement: HTMLElement;
  enableDamping: boolean = false;
  dampingFactor: number = 0.05;
  autoRotate: boolean = false;
  autoRotateSpeed: number = 2;

  theta: number = 0;
  phi: number = Math.PI / 2;
  radius: number = 1;
  targetTheta: number = 0;
  targetPhi: number = Math.PI / 2;
  targetRadius: number = 1;

  constructor(camera: THREE.Camera, domElement: HTMLElement) {
    this.object = camera;
    this.domElement = domElement;

    this.domElement.addEventListener('mousedown', this.onMouseDown.bind(this));
    this.domElement.addEventListener('wheel', this.onMouseWheel.bind(this));
    this.domElement.addEventListener('dblclick', this.onDoubleClick.bind(this));
  }

  onMouseDown = (event: MouseEvent) => {
    if (event.button !== 0) return;

    const startX = event.clientX;
    const startY = event.clientY;
    const startTheta = this.theta;
    const startPhi = this.phi;

    const onMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      this.targetTheta = startTheta + deltaX * 0.01;
      this.targetPhi = Math.max(0.1, Math.min(Math.PI - 0.1, startPhi + deltaY * 0.01));
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  onMouseWheel = (event: WheelEvent) => {
    event.preventDefault();
    this.targetRadius *= event.deltaY > 0 ? 1.1 : 0.9;
    this.targetRadius = Math.max(0.1, Math.min(5, this.targetRadius));
  };

  onDoubleClick = () => {
    this.targetTheta = 0;
    this.targetPhi = Math.PI / 2;
    this.targetRadius = 1;
  };

  update = () => {
    if (this.autoRotate) {
      this.targetTheta += this.autoRotateSpeed * 0.001;
    }

    if (this.enableDamping) {
      this.theta += (this.targetTheta - this.theta) * this.dampingFactor;
      this.phi += (this.targetPhi - this.phi) * this.dampingFactor;
      this.radius += (this.targetRadius - this.radius) * this.dampingFactor;
    } else {
      this.theta = this.targetTheta;
      this.phi = this.targetPhi;
      this.radius = this.targetRadius;
    }

    const x = this.radius * Math.sin(this.phi) * Math.cos(this.theta);
    const y = this.radius * Math.sin(this.phi) * Math.sin(this.theta);
    const z = this.radius * Math.cos(this.phi);

    this.object.position.set(x, y, z);
    (this.object as THREE.PerspectiveCamera).lookAt(0, 0, 0);
  };
}

export default PointCloudViewer;
