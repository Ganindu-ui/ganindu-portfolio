import { useEffect, useRef } from 'react';

// The animated object is an original, solid folded ribbon, not a spinning flat image.
export default function HeroSculpture({ reduced }) {
  const host = useRef(null);
  useEffect(() => {
    const element = host.current;
    if (!element || reduced) return;
    let disposed = false, cleanup = () => {};
    Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')]).then(([THREE, { RoomEnvironment }]) => {
      if (disposed) return;
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      } catch { return; }
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
      camera.position.set(0, .1, 8.8);
      camera.lookAt(0, 0, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      renderer.setClearColor(0, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      const environment = pmrem.fromScene(room, .05);
      scene.environment = environment.texture;
      room.dispose();
      pmrem.dispose();

      const count = 160, widthSegments = 12, positions = [], indices = [];
      const tau = Math.PI * 2;
      const vertex = (s, w, thickness) => {
        const angle = s * tau * 1.23 - 1.1;
        const radius = 1.36 + .28 * Math.sin(angle * 1.6 + .5);
        const center = new THREE.Vector3(Math.cos(angle) * radius, (s - .5) * 3.15, Math.sin(angle) * radius * .82);
        const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
        const tilt = .31 * Math.sin(angle * 1.5) + .12;
        const axis = new THREE.Vector3(0, 1, 0).multiplyScalar(Math.cos(tilt)).addScaledVector(radial, Math.sin(tilt));
        return center.addScaledVector(axis, w * (.99 + .15 * Math.cos(angle))).addScaledVector(radial, thickness + .045 * w * w);
      };
      const stride = widthSegments + 1, layerSize = (count + 1) * stride;
      for (let side = 0; side < 2; side++) {
        for (let i = 0; i <= count; i++) for (let j = 0; j <= widthSegments; j++) {
          const v = vertex(i / count, j / widthSegments - .5, side ? -.022 : .022);
          positions.push(v.x, v.y, v.z);
        }
      }
      const quad = (a,b,c,d) => indices.push(a,b,c,a,c,d);
      for (let i = 0; i < count; i++) for (let j = 0; j < widthSegments; j++) {
        const a = i * stride + j, b = a + stride;
        quad(a,b,b+1,a+1); quad(a+layerSize,a+1+layerSize,b+1+layerSize,b+layerSize);
      }
      for (let i = 0; i < count; i++) for (const j of [0,widthSegments]) {
        const a = i*stride+j,b = a+stride;
        quad(a,a+layerSize,b+layerSize,b);
      }
      for (const i of [0,count]) for (let j=0;j<widthSegments;j++) {
        const a=i*stride+j; quad(a,a+1,a+1+layerSize,a+layerSize);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices); geometry.computeVertexNormals();
      const material = new THREE.MeshPhysicalMaterial({ color: 0xc4c0b4, metalness: 1, roughness: .24, clearcoat: .22, clearcoatRoughness: .3, side: THREE.DoubleSide, envMapIntensity: 1.25 });
      const sculpture = new THREE.Mesh(geometry, material);
      const group = new THREE.Group();
      group.add(sculpture); scene.add(group);
      sculpture.rotation.z = -.24;
      const light = new THREE.DirectionalLight(0xffe3b6, 3);
      light.position.set(-4, 6, 5); scene.add(light);
      element.appendChild(renderer.domElement);
      renderer.domElement.setAttribute('aria-hidden', 'true');
      let frame = 0, visible = true, last = 0, rotation = .65;
      let targetX = 0, targetY = 0, pointerX = 0, pointerY = 0;
      const resize = () => {
        const { width, height } = renderer.domElement.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.position.z = camera.aspect < .85 ? 10.2 : 8.6;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      const draw = (time) => {
        frame = 0;
        if (disposed || !visible || document.hidden) { last = 0; return; }
        const dt = last ? Math.min((time-last)/1000,.2) : 0; last = time;
        rotation += dt * .28;
        pointerX += (targetX-pointerX)*.04; pointerY += (targetY-pointerY)*.04;
        group.rotation.set(.14+pointerY*.16, rotation+pointerX*.3, -.08);
        group.position.y = Math.sin(rotation*2)*.07;
        renderer.render(scene,camera);
        frame = requestAnimationFrame(draw);
      };
      function start() { if (!frame && visible && !document.hidden) frame=requestAnimationFrame(draw); }
      const pointer = e => { targetX = e.clientX / window.innerWidth * 2 - 1; targetY = e.clientY / window.innerHeight * 2 - 1; };
      const observer = new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; if (visible) start(); else { cancelAnimationFrame(frame); frame=0; last=0; } });
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(element); observer.observe(element);
      document.addEventListener('visibilitychange', start);
      window.addEventListener('pointermove',pointer,{passive:true});
      const lost = () => { element.removeAttribute('data-renderer'); cancelAnimationFrame(frame); visible=false; };
      renderer.domElement.addEventListener('webglcontextlost',lost);
      resize(); element.dataset.renderer='webgl'; start();
      cleanup = () => {
        cancelAnimationFrame(frame); observer.disconnect(); resizeObserver.disconnect();
        window.removeEventListener('pointermove',pointer); document.removeEventListener('visibilitychange', start);
        renderer.domElement.removeEventListener('webglcontextlost',lost);
        geometry.dispose();material.dispose();environment.dispose(); renderer.dispose(); renderer.domElement.remove(); element.removeAttribute('data-renderer');
      };
    }).catch(() => { /* Keep the static artwork if WebGL is unavailable. */ });
    return () => { disposed=true; cleanup(); };
  }, [reduced]);
  return <div ref={host} className="studio-sculpture" aria-hidden="true"><img src="/images/studio-hero.webp" alt="" fetchPriority="high" /></div>;
}
