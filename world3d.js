import * as THREE from 'three';

/**
 * Builds the atmospheric 3D Golden Lanka Temple Bridge arena:
 * - Carved stone bridge with golden inlaid trim & parapet walls
 * - Towering temple columns with blazing 3D fire braziers & flickering point lights
 * - Distant Golden Lanka Palace Gateway & spires silhouetted against a huge crimson moon
 * - Progressive 3D Diwali Diyas along both sides of the bridge that light up during combat!
 */
export class World3D {
  constructor(scene) {
    this.scene = scene;
    this.diyas = [];
    this.brazierLights = [];
    this.brazierFlames = [];
    this.embers = null;
    this.stars = null;
    this.moon = null;
    this.keyLight = null;
    this.ambientLight = null;

    this._buildLighting();
    this._buildBridge();
    this._buildLankaPalace();
    this._buildDiyas();
    this._buildAtmosphere();
  }

  _buildLighting() {
    this.scene.background = new THREE.Color(0x120714);
    this.scene.fog = new THREE.FogExp2(0x1c0a16, 0.017);

    this.ambientLight = new THREE.HemisphereLight(0xffb86c, 0x2b1024, 0.75);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0xffd28a, 1.85);
    this.keyLight.position.set(16, 26, 18);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    this.keyLight.shadow.camera.left = -22;
    this.keyLight.shadow.camera.right = 22;
    this.keyLight.shadow.camera.top = 24;
    this.keyLight.shadow.camera.bottom = -24;
    this.scene.add(this.keyLight);

    // Warm volcanic under-glow from Lanka moat below the bridge
    const underLight = new THREE.PointLight(0xff4500, 3.5, 55);
    underLight.position.set(0, -6, -8);
    this.scene.add(underLight);
  }

  _buildBridge() {
    // Procedural carved stone tile texture via offscreen canvas (no external texture failures!)
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d1c22';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#180d12';
    ctx.lineWidth = 4;
    for (let y = 0; y < 256; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
      for (let x = (y % 128 === 0 ? 0 : 32); x < 256; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 64); ctx.stroke();
      }
    }
    // Subtle gold dust speckle
    ctx.fillStyle = 'rgba(247, 201, 109, 0.08)';
    for (let i = 0; i < 80; i++) {
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
    }

    const stoneTex = new THREE.CanvasTexture(c);
    stoneTex.wrapS = THREE.RepeatWrapping;
    stoneTex.wrapT = THREE.RepeatWrapping;
    stoneTex.repeat.set(6, 16);

    const bridgeMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.72,
      metalness: 0.18,
    });

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(20, 2, 68), bridgeMat);
    bridge.position.set(0, -1, -12);
    bridge.receiveShadow = true;
    this.scene.add(bridge);

    // Glowing molten moat far below
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0x3b0c0a });
    const chasm = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), lavaMat);
    chasm.rotation.x = -Math.PI / 2;
    chasm.position.y = -11;
    this.scene.add(chasm);

    // Gold-trimmed side parapet walls
    const parapetMat = new THREE.MeshStandardMaterial({ color: 0x3a2024, roughness: 0.6, metalness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.3, metalness: 0.85 });

    [-10.2, 10.2].forEach((px) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 68), parapetMat);
      wall.position.set(px, 0.45, -12);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.scene.add(wall);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 68), goldMat);
      trim.position.set(px, 1.15, -12);
      this.scene.add(trim);
    });

    // Ornate Carved Temple Pillars + Blazing Fire Braziers along the bridge!
    const pillarGeo = new THREE.CylinderGeometry(0.62, 0.78, 9.5, 8);
    const capGeo = new THREE.BoxGeometry(2.0, 0.55, 2.0);
    const bowlGeo = new THREE.ConeGeometry(0.9, 0.7, 8);
    const flameGeo = new THREE.ConeGeometry(0.55, 1.45, 7);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9f1c });

    for (let z = 12; z >= -36; z -= 12) {
      [-10.4, 10.4].forEach((px, sideIdx) => {
        const pillar = new THREE.Mesh(pillarGeo, parapetMat);
        pillar.position.set(px, 4.75, z);
        pillar.castShadow = true;
        this.scene.add(pillar);

        const cap = new THREE.Mesh(capGeo, goldMat);
        cap.position.set(px, 9.5, z);
        this.scene.add(cap);

        // Brazier bowl on inner side of pillar
        const bx = px + (sideIdx === 0 ? 1.1 : -1.1);
        const bowl = new THREE.Mesh(bowlGeo, goldMat);
        bowl.rotation.x = Math.PI;
        bowl.position.set(bx, 2.1, z);
        this.scene.add(bowl);

        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.set(bx, 3.0, z);
        this.scene.add(flame);
        this.brazierFlames.push(flame);

        // Add real warm point lights on closest 4 braziers for crisp PBR highlights
        if (z >= -12) {
          const pl = new THREE.PointLight(0xff7b29, 2.8, 22);
          pl.position.set(bx, 3.8, z);
          this.scene.add(pl);
          this.brazierLights.push({ light: pl, base: 2.8, phase: z + sideIdx * 2 });
        }
      });
    }
  }

  _buildLankaPalace() {
    // Towering Golden Lanka Palace Gateway & Dravidian Gopuram Spires at far end of bridge
    const goldPalaceMat = new THREE.MeshStandardMaterial({
      color: 0xc88a1e,
      roughness: 0.35,
      metalness: 0.78,
      emissive: 0x3a1804,
      emissiveIntensity: 0.45,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x26121a, roughness: 0.75, metalness: 0.25 });

    const palaceGroup = new THREE.Group();
    palaceGroup.position.set(0, 0, -48);

    // Grand twin gate towers
    [-12, 12].forEach((tx) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(8, 22, 8), darkStoneMat);
      base.position.set(tx, 11, 0);
      palaceGroup.add(base);

      // Tiered golden shikhara spire
      for (let t = 0; t < 4; t++) {
        const s = 7.4 - t * 1.5;
        const tier = new THREE.Mesh(new THREE.BoxGeometry(s, 3.2, s), goldPalaceMat);
        tier.position.set(tx, 23 + t * 3.1, 0);
        palaceGroup.add(tier);
      }
      const kalash = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.5, 8), goldPalaceMat);
      kalash.position.set(tx, 36.5, 0);
      palaceGroup.add(kalash);
    });

    // Ornate central archway lintel
    const arch = new THREE.Mesh(new THREE.BoxGeometry(22, 4.5, 6), goldPalaceMat);
    arch.position.set(0, 18.5, 0);
    palaceGroup.add(arch);

    // Central grand palace citadel spire behind gateway
    const citadel = new THREE.Mesh(new THREE.ConeGeometry(8.5, 28, 8), goldPalaceMat);
    citadel.position.set(0, 32, -14);
    palaceGroup.add(citadel);

    this.scene.add(palaceGroup);

    // Huge dramatic Crimson-Gold Moon behind Golden Lanka
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xffd28a });
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(13, 24, 24), moonMat);
    this.moon.position.set(0, 30, -88);
    this.scene.add(this.moon);
  }

  _buildDiyas() {
    // 18 3D Clay Diwali Diyas lining both sides of the bridge
    const clayMat = new THREE.MeshStandardMaterial({ color: 0x9e4720, roughness: 0.7 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd54f });

    for (let i = 0; i < 9; i++) {
      const z = 11 - i * 4.5;
      [-9.35, 9.35].forEach((x) => {
        const group = new THREE.Group();
        group.position.set(x, 1.32, z);

        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.22, 10), clayMat);
        group.add(bowl);

        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 7), flameMat);
        flame.position.y = 0.34;
        flame.visible = false;
        group.add(flame);

        this.scene.add(group);
        this.diyas.push({ group, flame, phase: i * 1.3 + x });
      });
    }
  }

  _buildAtmosphere() {
    // Floating 3D glowing embers rising from Lanka
    const count = 180;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = Math.random() * 22;
      pos[i * 3 + 2] = -40 + Math.random() * 58;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffb347, size: 0.24, transparent: true, opacity: 0.85 });
    this.embers = new THREE.Points(geo, mat);
    this.scene.add(this.embers);

    // High night sky stars
    const sCount = 260;
    const sPos = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 160;
      sPos[i * 3 + 1] = 16 + Math.random() * 65;
      sPos[i * 3 + 2] = -95 + Math.random() * 40;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    this.stars = new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xfff3d1, size: 0.35 }));
    this.scene.add(this.stars);
  }

  setDiwaliVictoryMode(active) {
    if (active) {
      this.scene.background.setHex(0x161238);
      this.scene.fog.color.setHex(0x281b4a);
      this.keyLight.color.setHex(0xffe8a3);
      this.keyLight.intensity = 2.4;
      this.moon.material.color.setHex(0xfff5cc);
    } else {
      this.scene.background.setHex(0x120714);
      this.scene.fog.color.setHex(0x1c0a16);
      this.keyLight.color.setHex(0xffd28a);
      this.keyLight.intensity = 1.85;
      this.moon.material.color.setHex(0xffd28a);
    }
  }

  update(dt, time, diyasLit, isVictory = false) {
    // Flicker brazier lights & flames
    for (const bl of this.brazierLights) {
      bl.light.intensity = bl.base + Math.sin(time * 12 + bl.phase) * 0.55;
    }
    for (let i = 0; i < this.brazierFlames.length; i++) {
      const f = this.brazierFlames[i];
      const sc = 0.88 + Math.sin(time * 15 + i * 2.1) * 0.18;
      f.scale.set(1, sc, 1);
    }

    // Light up progressive 3D diyas along the bridge!
    const litTarget = isVictory ? this.diyas.length : Math.min(this.diyas.length, Math.max(2, diyasLit));
    for (let i = 0; i < this.diyas.length; i++) {
      const d = this.diyas[i];
      const lit = i < litTarget;
      d.flame.visible = lit;
      if (lit) {
        const s = 0.88 + Math.sin(time * 16 + d.phase) * 0.2;
        d.flame.scale.set(1, s, 1);
      }
    }

    // Drift embers upward
    const pos = this.embers.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] += dt * 1.4;
      pos[i] += Math.sin(time * 2 + i) * dt * 0.3;
      if (pos[i + 1] > 22) pos[i + 1] = 0.2;
    }
    this.embers.geometry.attributes.position.needsUpdate = true;
  }
}
