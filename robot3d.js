/**
 * NoTokenLimit — Interactive 3D Companion Robot using Three.js
 * Features:
 * - High-fidelity glossy dark PBR materials with subtle warm reflections
 * - Glowing yellow/amber eyes, mouth, antenna orb, and chest reactor
 * - Clean, spike-free RoundedBoxGeometry & ShapeGeometry
 * - Mouse cursor tracking with smooth lerp inertia
 * - Sinusoidal floating/breathing animation
 * - Interactive click feedback (nod / blink)
 */

(function () {
  const container = document.getElementById('robot3dContainer');
  const canvas = document.getElementById('robotCanvas');
  if (!container || !canvas) return;

  // Check if THREE is loaded
  if (typeof THREE === 'undefined') {
    console.warn('Three.js not loaded, using fallback.');
    return;
  }

  let scene, camera, renderer, clock;
  let robotGroup, headGroup, bodyGroup, antennaOrb, eyeLeft, eyeRight, mouth;
  let pointLightOrange, pointLightYellow;

  let mouseX = 0;
  let mouseY = 0;
  let targetRotX = 0;
  let targetRotY = 0;
  let targetTorsoY = 0;

  let isBlinking = false;
  let blinkProgress = 0;
  let nodAngle = 0;

  // Official Three.js RoundedBoxGeometry implementation: perfectly smooth, 0 artifacts
  class RoundedBoxGeometry extends THREE.BoxGeometry {
    constructor(width = 1, height = 1, depth = 1, segments = 2, radius = 0.1) {
      const totalSegments = segments * 2 + 1;
      radius = Math.min(width / 2, height / 2, depth / 2, radius);
      super(1, 1, 1, totalSegments, totalSegments, totalSegments);
      this.type = 'RoundedBoxGeometry';
      if (totalSegments === 1) return;

      const geometry2 = this.toNonIndexed();
      this.index = null;
      this.attributes.position = geometry2.attributes.position;
      this.attributes.normal = geometry2.attributes.normal;
      this.attributes.uv = geometry2.attributes.uv;

      const position = new THREE.Vector3();
      const normal = new THREE.Vector3();
      const box = new THREE.Vector3(width, height, depth).divideScalar(2).subScalar(radius);
      const positions = this.attributes.position.array;
      const normals = this.attributes.normal.array;
      const halfSegmentSize = 0.5 / totalSegments;

      for (let i = 0; i < positions.length; i += 3) {
        position.fromArray(positions, i);
        normal.copy(position);
        normal.x -= Math.sign(normal.x) * halfSegmentSize;
        normal.y -= Math.sign(normal.y) * halfSegmentSize;
        normal.z -= Math.sign(normal.z) * halfSegmentSize;
        normal.normalize();

        positions[i + 0] = box.x * Math.sign(position.x) + normal.x * radius;
        positions[i + 1] = box.y * Math.sign(position.y) + normal.y * radius;
        positions[i + 2] = box.z * Math.sign(position.z) + normal.z * radius;

        normals[i + 0] = normal.x;
        normals[i + 1] = normal.y;
        normals[i + 2] = normal.z;
      }
    }
  }

  // 2D rounded rectangle shape for flat, pristine emissive decals (eyes & mouth)
  function createRoundedRectShape(w, h, r) {
    const shape = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r);
    shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h);
    shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);
    return shape;
  }

  function init() {
    scene = new THREE.Scene();
    clock = new THREE.Clock();

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 540;

    // Perspective Camera
    camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.12, 8.2);

    // Renderer
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;

    // Lighting
    setupLights();

    // Robot Geometry
    createRobot();

    // Event Listeners
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('click', onClickRobot);

    animate();
  }

  function setupLights() {
    // Ambient light - dark warm tone
    const ambientLight = new THREE.AmbientLight(0x28201a, 1.8);
    scene.add(ambientLight);

    // Key light (soft warm white from front-right)
    const keyLight = new THREE.DirectionalLight(0xfff8ee, 2.2);
    keyLight.position.set(4, 6, 6);
    scene.add(keyLight);

    // Fill light (subtle cool/warm balance from left)
    const fillLight = new THREE.DirectionalLight(0xd4d4d8, 0.6);
    fillLight.position.set(-4, 3, 4);
    scene.add(fillLight);

    // Warm orange backlight / rim light
    pointLightOrange = new THREE.PointLight(0xf97316, 5.5, 12);
    pointLightOrange.position.set(0, 0.8, -2.6);
    scene.add(pointLightOrange);

    // Subtle bottom-up warm bounce
    const bounceLight = new THREE.DirectionalLight(0x451a03, 0.4);
    bounceLight.position.set(0, -4, 2);
    scene.add(bounceLight);
  }

  let leftArmGroup, rightArmGroup;

  function createRobot() {
    robotGroup = new THREE.Group();
    scene.add(robotGroup);

    // Materials
    // Glossy dark body material with smooth specular shine & clearcoat
    const darkBodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x141312,
      roughness: 0.16,
      metalness: 0.72,
      clearcoat: 0.5,
      clearcoatRoughness: 0.12
    });

    // Inset screen face material
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x080807,
      roughness: 0.32,
      metalness: 0.3
    });

    // Glowing warm yellow emissive material
    const glowingYellowMat = new THREE.MeshStandardMaterial({
      color: 0xffe277,
      emissive: 0xffb300,
      emissiveIntensity: 2.8,
      roughness: 0.1,
      metalness: 0.05
    });

    // Inner dark connector / bezel material
    const darkJointMat = new THREE.MeshStandardMaterial({
      color: 0x1c1a18,
      roughness: 0.3,
      metalness: 0.85
    });

    /* ================= TORSO & BODY ================= */
    bodyGroup = new THREE.Group();
    robotGroup.add(bodyGroup);

    // Torso rounded box
    const torsoGeo = new RoundedBoxGeometry(1.68, 1.35, 1.15, 6, 0.26);
    const torsoMesh = new THREE.Mesh(torsoGeo, darkBodyMat);
    torsoMesh.position.y = -0.7;
    bodyGroup.add(torsoMesh);

    // Outer bezel around chest reactor
    const bezelGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.04, 36);
    const bezelMesh = new THREE.Mesh(bezelGeo, darkJointMat);
    bezelMesh.rotation.x = Math.PI / 2;
    bezelMesh.position.set(0, -0.65, 0.57);
    bodyGroup.add(bezelMesh);

    // Glowing Core / Chest Reactor
    const coreGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.08, 36);
    const coreMesh = new THREE.Mesh(coreGeo, glowingYellowMat);
    coreMesh.rotation.x = Math.PI / 2;
    coreMesh.position.set(0, -0.65, 0.59);
    bodyGroup.add(coreMesh);

    // Soft point light from chest core
    const chestLight = new THREE.PointLight(0xffb703, 1.1, 3.5);
    chestLight.position.set(0, -0.65, 0.85);
    bodyGroup.add(chestLight);

    // Neck Cylinder
    const neckGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.32, 24);
    const neckMesh = new THREE.Mesh(neckGeo, darkJointMat);
    neckMesh.position.set(0, 0.08, 0);
    bodyGroup.add(neckMesh);

    // Floating Capsule Arms
    const armGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.82, 20);
    const armCapGeo = new THREE.SphereGeometry(0.13, 20, 20);

    // Left Arm
    leftArmGroup = new THREE.Group();
    const leftArmCyl = new THREE.Mesh(armGeo, darkBodyMat);
    const leftArmTop = new THREE.Mesh(armCapGeo, darkBodyMat);
    leftArmTop.position.y = 0.41;
    const leftArmBtm = new THREE.Mesh(armCapGeo, darkBodyMat);
    leftArmBtm.position.y = -0.41;
    leftArmGroup.add(leftArmCyl, leftArmTop, leftArmBtm);
    leftArmGroup.position.set(-1.26, -0.65, 0.05);
    leftArmGroup.rotation.z = Math.PI * 0.12;
    leftArmGroup.rotation.x = -Math.PI * 0.05;
    bodyGroup.add(leftArmGroup);

    // Right Arm
    rightArmGroup = new THREE.Group();
    const rightArmCyl = new THREE.Mesh(armGeo, darkBodyMat);
    const rightArmTop = new THREE.Mesh(armCapGeo, darkBodyMat);
    rightArmTop.position.y = 0.41;
    const rightArmBtm = new THREE.Mesh(armCapGeo, darkBodyMat);
    rightArmBtm.position.y = -0.41;
    rightArmGroup.add(rightArmCyl, rightArmTop, rightArmBtm);
    rightArmGroup.position.set(1.26, -0.65, 0.05);
    rightArmGroup.rotation.z = -Math.PI * 0.12;
    rightArmGroup.rotation.x = -Math.PI * 0.05;
    bodyGroup.add(rightArmGroup);

    /* ================= HEAD GROUP ================= */
    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.75, 0);
    robotGroup.add(headGroup);

    // Head Shell (Rounded Box)
    const headGeo = new RoundedBoxGeometry(2.1, 1.55, 1.45, 6, 0.28);
    const headMesh = new THREE.Mesh(headGeo, darkBodyMat);
    headGroup.add(headMesh);

    // Face Screen (Slightly recessed)
    const screenGeo = new RoundedBoxGeometry(1.84, 1.30, 0.06, 4, 0.16);
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 0, 0.71);
    headGroup.add(screenMesh);

    // Glowing Eyes (Pristine 2D Rounded Rectangle Decals)
    const eyeShape = createRoundedRectShape(0.36, 0.44, 0.09);
    const eyeGeo = new THREE.ShapeGeometry(eyeShape, 12);

    eyeLeft = new THREE.Mesh(eyeGeo, glowingYellowMat);
    eyeLeft.position.set(-0.46, 0.1, 0.745);
    headGroup.add(eyeLeft);

    eyeRight = new THREE.Mesh(eyeGeo, glowingYellowMat);
    eyeRight.position.set(0.46, 0.1, 0.745);
    headGroup.add(eyeRight);

    // Face point light illuminating screen border
    const faceLight = new THREE.PointLight(0xffbe0b, 0.9, 3.2);
    faceLight.position.set(0, 0.15, 1.1);
    headGroup.add(faceLight);

    // Glowing Mouth (Horizontal Rounded Rectangle)
    const mouthShape = createRoundedRectShape(0.72, 0.10, 0.04);
    const mouthGeo = new THREE.ShapeGeometry(mouthShape, 12);
    mouth = new THREE.Mesh(mouthGeo, glowingYellowMat);
    mouth.position.set(0, -0.28, 0.745);
    headGroup.add(mouth);

    // Ears (Left and Right cylindrical pegs with glowing caps)
    const earPegGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.22, 24);
    const earCapGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24);

    // Left Ear
    const leftEar = new THREE.Mesh(earPegGeo, darkBodyMat);
    leftEar.rotation.z = Math.PI / 2;
    leftEar.position.set(-1.12, 0, 0);
    const leftEarCap = new THREE.Mesh(earCapGeo, glowingYellowMat);
    leftEarCap.rotation.z = Math.PI / 2;
    leftEarCap.position.set(-1.24, 0, 0);
    headGroup.add(leftEar, leftEarCap);

    // Right Ear
    const rightEar = new THREE.Mesh(earPegGeo, darkBodyMat);
    rightEar.rotation.z = Math.PI / 2;
    rightEar.position.set(1.12, 0, 0);
    const rightEarCap = new THREE.Mesh(earCapGeo, glowingYellowMat);
    rightEarCap.rotation.z = Math.PI / 2;
    rightEarCap.position.set(1.24, 0, 0);
    headGroup.add(rightEar, rightEarCap);

    // Antenna Stalk
    const stalkGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.65, 16);
    const stalkMesh = new THREE.Mesh(stalkGeo, darkBodyMat);
    stalkMesh.position.set(0, 1.05, 0);
    headGroup.add(stalkMesh);

    // Antenna Base Ring
    const antBaseGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.08, 18);
    const antBaseMesh = new THREE.Mesh(antBaseGeo, darkJointMat);
    antBaseMesh.position.set(0, 0.76, 0);
    headGroup.add(antBaseMesh);

    // Glowing Antenna Orb
    const orbGeo = new THREE.SphereGeometry(0.22, 28, 28);
    antennaOrb = new THREE.Mesh(orbGeo, glowingYellowMat);
    antennaOrb.position.set(0, 1.45, 0);
    headGroup.add(antennaOrb);

    // Antenna light
    const orbLight = new THREE.PointLight(0xffbe0b, 1.2, 3.5);
    orbLight.position.set(0, 1.45, 0.3);
    headGroup.add(orbLight);

    // Adjust entire robot position in frame - perfectly centered and proportioned
    robotGroup.position.set(0.12, -0.05, 0);
    robotGroup.scale.set(1.04, 1.04, 1.04);
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = (e.clientX - centerX) / (window.innerWidth * 0.5);
    const dy = (e.clientY - centerY) / (window.innerHeight * 0.5);

    // Clamped tracking range
    targetRotY = THREE.MathUtils.clamp(dx * 0.75, -0.65, 0.65);
    targetRotX = THREE.MathUtils.clamp(dy * 0.55, -0.45, 0.45);
    targetTorsoY = targetRotY * 0.35;
  }

  function onClickRobot() {
    nodAngle = 0.28;
    isBlinking = true;
    blinkProgress = 0;
  }

  function onWindowResize() {
    if (!container || !renderer || !camera) return;
    const width = container.clientWidth;
    const height = container.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  function animate() {
    requestAnimationFrame(animate);

    const elapsedTime = clock.getElapsedTime();

    // Idle floating bobbing - gentle and smooth
    const floatY = Math.sin(elapsedTime * 1.6) * 0.055;
    const floatRoll = Math.sin(elapsedTime * 1.1) * 0.015;

    // Smooth head tracking with inertia
    headGroup.rotation.y += (targetRotY - headGroup.rotation.y) * 0.08;
    headGroup.rotation.x += (targetRotX + nodAngle - headGroup.rotation.x) * 0.08;
    headGroup.rotation.z = -targetRotY * 0.15 + floatRoll;

    // Body follows with softer inertia
    bodyGroup.rotation.y += (targetTorsoY - bodyGroup.rotation.y) * 0.04;
    bodyGroup.rotation.x += (targetRotX * 0.3 - bodyGroup.rotation.x) * 0.04;

    // Gentle floating arms breath
    if (leftArmGroup && rightArmGroup) {
      leftArmGroup.rotation.z = Math.PI * 0.12 + Math.sin(elapsedTime * 1.4) * 0.035;
      rightArmGroup.rotation.z = -Math.PI * 0.12 - Math.sin(elapsedTime * 1.4) * 0.035;
    }

    robotGroup.position.y = -0.05 + floatY;

    // Decay nod
    if (nodAngle > 0.005) {
      nodAngle *= 0.9;
    } else {
      nodAngle = 0;
    }

    // Blink animation
    if (isBlinking) {
      blinkProgress += 0.18;
      const eyeScaleY = Math.max(0.08, Math.abs(Math.cos(blinkProgress)));
      eyeLeft.scale.y = eyeScaleY;
      eyeRight.scale.y = eyeScaleY;

      if (blinkProgress >= Math.PI) {
        isBlinking = false;
        eyeLeft.scale.y = 1;
        eyeRight.scale.y = 1;
      }
    } else {
      if (Math.random() < 0.0035) {
        isBlinking = true;
        blinkProgress = 0;
      }
    }

    // Pulse antenna orb
    const orbPulse = 2.4 + Math.sin(elapsedTime * 3.5) * 0.5;
    antennaOrb.material.emissiveIntensity = orbPulse;

    renderer.render(scene, camera);
  }

  init();
})();
