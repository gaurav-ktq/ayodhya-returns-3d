import * as THREE from 'three';

/**
 * Procedural PBR textures (weathered bronze, woven silk, dark forged iron)
 * so 3D characters look like sculpted materials rather than flat plastic shapes.
 */
function makeSurfaceTexture(baseHex, grainHex, streaks = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = grainHex;
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    ctx.fillRect(x, y, streaks ? 14 : 2, streaks ? 1 : 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const bronzeTex = makeSurfaceTexture('#b8893c', 'rgba(40,25,10,0.22)', true);
const ironTex = makeSurfaceTexture('#24181b', 'rgba(255,220,180,0.08)', false);
const clothTex = makeSurfaceTexture('#b54d1b', 'rgba(30,10,5,0.18)', true);
const skinTex = makeSurfaceTexture('#3c4f76', 'rgba(15,20,38,0.16)', false);
const demonSkinTex = makeSurfaceTexture('#5c1d1d', 'rgba(20,5,5,0.24)', false);

const MATS = {
  bronze: new THREE.MeshStandardMaterial({ map: bronzeTex, metalness: 0.78, roughness: 0.34 }),
  goldTip: new THREE.MeshStandardMaterial({ color: 0xe6be70, emissive: 0x7c4a0d, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.22 }),
  saffron: new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.82, metalness: 0.05 }),
  heroSkin: new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.58, metalness: 0.1 }),
  darkIron: new THREE.MeshStandardMaterial({ map: ironTex, metalness: 0.68, roughness: 0.42 }),
  crimsonArmor: new THREE.MeshStandardMaterial({ map: demonSkinTex, metalness: 0.42, roughness: 0.48 }),
  violetDemon: new THREE.MeshStandardMaterial({ color: 0x3b235a, metalness: 0.35, roughness: 0.55 }),
  bone: new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.6, metalness: 0.05 }),
  eyeAmber: new THREE.MeshBasicMaterial({ color: 0xf5c25b }),
  eyeEmber: new THREE.MeshBasicMaterial({ color: 0xd9381e }),
  hair: new THREE.MeshStandardMaterial({ color: 0x141216, roughness: 0.85 }),
};

/**
 * Grounded, natural-proportioned 3D Lord Ram with weathered bronze armor,
 * woven saffron drape, articulated upper/lower limbs, natural hair topknot & crown,
 * and sculpted recurve Kodanda bow (no neon floor rings).
 */
export function createHeroModel() {
  const root = new THREE.Group();

  // Articulated Legs
  const legGeo = new THREE.CapsuleGeometry(0.16, 0.72, 6, 12);
  const legL = new THREE.Mesh(legGeo, MATS.heroSkin);
  legL.position.set(-0.22, 0.55, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, MATS.heroSkin);
  legR.position.set(0.22, 0.55, 0);
  legR.castShadow = true;
  root.add(legL, legR);

  // Layered Saffron Dhoti
  const dhoti = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.54, 0.88, 12), MATS.saffron);
  dhoti.position.y = 0.88;
  dhoti.castShadow = true;
  root.add(dhoti);

  // Tapered Athletic Torso + Bronze Kavach Breastplate
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 1.02, 12), MATS.heroSkin);
  torso.position.y = 1.68;
  torso.castShadow = true;
  root.add(torso);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.37, 0.62, 10), MATS.bronze);
  plate.position.y = 1.78;
  plate.castShadow = true;
  root.add(plate);

  // Sculpted Shoulder Pauldrons
  [-0.54, 0.54].forEach((sx) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), MATS.bronze);
    p.scale.set(1.15, 0.78, 1.0);
    p.position.set(sx, 2.04, 0);
    p.castShadow = true;
    root.add(p);
  });

  // Flowing Woven Uttariya Cape
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.55, 4, 4), MATS.saffron);
  cape.material.side = THREE.DoubleSide;
  cape.position.set(0, 1.4, 0.36);
  cape.rotation.x = 0.14;
  cape.castShadow = true;
  root.add(cape);

  // Bronze Quiver on Back
  const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.92, 8), MATS.bronze);
  quiver.position.set(-0.3, 1.88, 0.34);
  quiver.rotation.z = 0.25;
  root.add(quiver);

  // Sculpted Head, Hair Topknot (Jata) & Weathered Bronze Crown
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), MATS.heroSkin);
  head.position.y = 2.46;
  head.castShadow = true;
  root.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), MATS.hair);
  hair.position.set(0, 2.52, 0.06);
  root.add(hair);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.52, 10), MATS.bronze);
  crown.position.y = 2.94;
  root.add(crown);

  // Subtle thin brass halo behind head (grounded, not neon)
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 8, 32), MATS.goldTip);
  halo.position.set(0, 2.55, 0.22);
  root.add(halo);

  // Articulated Bow Arm & Ornate Kodanda Recurve Bow
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0.58, 1.86, -0.32);

  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.55, 6, 8), MATS.heroSkin);
  arm.rotation.x = Math.PI * 0.5;
  arm.position.set(0, 0, -0.32);
  bowGroup.add(arm);

  const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.048, 8, 24, Math.PI), MATS.bronze);
  bowArc.rotation.z = -Math.PI * 0.5;
  bowArc.rotation.y = Math.PI * 0.5;
  bowGroup.add(bowArc);

  const nockedTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.45, 6),
    new THREE.MeshBasicMaterial({ color: 0xf3c878 })
  );
  nockedTip.rotation.x = -Math.PI * 0.5;
  nockedTip.position.set(0, 0, -1.0);
  bowGroup.add(nockedTip);

  root.add(bowGroup);

  // Keep a hidden dummy auraRing object so existing code references stay clean
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.1, 0.12, 8),
    new THREE.MeshBasicMaterial({ color: 0xf3c878, visible: false })
  );
  root.add(auraRing);

  return { root, legL, legR, cape, halo, bowGroup, nockedTip, auraRing };
}

/**
 * Grounded dark-bronze & iron 3D Rakshasa / Pisacha / Fire Asura enemies.
 */
export function createEnemyModel(type) {
  const root = new THREE.Group();

  if (type === 'grunt') {
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.65, 6, 8), MATS.darkIron);
    legL.position.set(-0.26, 0.52, 0);
    const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.65, 6, 8), MATS.darkIron);
    legR.position.set(0.26, 0.52, 0);
    root.add(legL, legR);
    root.userData.legs = [legL, legR];

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.42, 1.15, 10), MATS.crimsonArmor);
    body.position.y = 1.42;
    body.castShadow = true;
    root.add(body);

    const armor = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.68, 8), MATS.darkIron);
    armor.position.y = 1.56;
    root.add(armor);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), MATS.crimsonArmor);
    head.position.y = 2.28;
    root.add(head);

    [-0.28, 0.28].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.58, 7), MATS.bone);
      horn.position.set(hx, 2.66, 0.05);
      horn.rotation.z = hx < 0 ? 0.52 : -0.52;
      root.add(horn);
    });

    [-0.12, 0.12].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), MATS.eyeAmber);
      eye.position.set(ex, 2.32, 0.32);
      root.add(eye);
    });

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), MATS.darkIron);
    shaft.position.set(-0.82, 1.55, 0.25);
    shaft.rotation.z = 0.28;
    root.add(shaft);
    const gada = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), MATS.bronze);
    gada.position.set(-0.98, 2.1, 0.25);
    root.add(gada);
  } else if (type === 'flyer') {
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 1), MATS.violetDemon);
    body.castShadow = true;
    root.add(body);

    const wingGeo = new THREE.BoxGeometry(1.65, 0.06, 0.68);
    const wingL = new THREE.Mesh(wingGeo, MATS.darkIron);
    wingL.position.set(-1.05, 0.12, 0);
    const wingR = new THREE.Mesh(wingGeo, MATS.darkIron);
    wingR.position.set(1.05, 0.12, 0);
    root.add(wingL, wingR);
    root.userData.wings = [wingL, wingR];

    [-0.15, 0.15].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), MATS.eyeEmber);
      eye.position.set(ex, 0.08, 0.44);
      root.add(eye);
    });
  } else {
    // Heavy Armored Fire Asura
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.68, 2.05, 10), MATS.darkIron);
    body.position.y = 1.52;
    body.castShadow = true;
    root.add(body);

    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.07, 6, 16), MATS.bronze);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = 2.25;
    root.add(trim);

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), MATS.eyeEmber);
    core.position.set(0, 1.78, 0.68);
    root.add(core);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 12), MATS.crimsonArmor);
    head.position.y = 2.86;
    root.add(head);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.68, 8), MATS.bronze);
    crown.position.y = 3.45;
    root.add(crown);

    [-0.18, 0.18].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), MATS.eyeAmber);
      eye.position.set(ex, 2.9, 0.41);
      root.add(eye);
    });
  }

  return root;
}

/**
 * Weathered Bronze & Dark-Iron 10-Headed Dashanan Ravana in his War Chariot.
 */
export function createRavanaModel() {
  const root = new THREE.Group();

  // Heavy Bronze & Iron War Chariot
  const chariot = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.3, 3.6), MATS.darkIron);
  chariot.position.y = 1.3;
  chariot.castShadow = true;
  root.add(chariot);

  const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.28, 3.9), MATS.bronze);
  deckTrim.position.y = 2.05;
  root.add(deckTrim);

  const wheels = [];
  [-3.55, 3.55].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.15, 8, 20), MATS.bronze);
    wheel.rotation.y = Math.PI * 0.5;
    wheel.position.set(wx, 1.22, 0);
    root.add(wheel);
    wheels.push(wheel);
  });

  // Sculpted Armored Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.32, 3.3, 12), MATS.crimsonArmor);
  torso.position.y = 3.85;
  torso.castShadow = true;
  root.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.42, 2.1, 10), MATS.darkIron);
  chest.position.y = 4.05;
  root.add(chest);

  const amritCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xf5c25b })
  );
  amritCore.position.set(0, 3.25, 1.35);
  root.add(amritCore);

  // 6 Armored Arms
  const arms = [];
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const tier = i % 3;
    const arm = new THREE.Group();
    arm.position.set(side * 1.85, 4.85 - tier * 0.65, 0.18);

    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.45, 6, 8), MATS.crimsonArmor);
    limb.rotation.z = side * -1.1;
    limb.position.x = side * 0.82;
    arm.add(limb);

    if (i === 0) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.06), MATS.goldTip);
      blade.position.set(-1.62, 1.2, 0.2);
      blade.rotation.z = 0.22;
      arm.add(blade);
    } else if (i === 3) {
      const mace = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), MATS.bronze);
      mace.position.set(1.7, 0.8, 0.2);
      arm.add(mace);
    }
    root.add(arm);
    arms.push(arm);
  }

  // 10 Sculpted Bronze-Crowned Heads
  const heads = [];
  for (let i = 0; i < 10; i++) {
    const norm = (i - 4.5) / 4.5;
    const hGroup = new THREE.Group();
    hGroup.position.set(norm * 3.75, 6.2 - Math.abs(norm) * 0.82, Math.abs(norm) * -0.42);

    const isCenter = i === 4 || i === 5;
    const r = isCenter ? 0.52 : 0.42;

    const skull = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), MATS.crimsonArmor.clone());
    hGroup.add(skull);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(r * 0.82, r * 1.9, 8), MATS.bronze.clone());
    crown.position.y = r * 1.48;
    hGroup.add(crown);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 6, 6), MATS.eyeAmber);
    eyeL.position.set(-r * 0.32, r * 0.08, r * 0.88);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 6, 6), MATS.eyeAmber);
    eyeR.position.set(r * 0.32, r * 0.08, r * 0.88);
    hGroup.add(eyeL, eyeR);

    root.add(hGroup);
    heads.push({ group: hGroup, skull, crown, eyeL, eyeR, alive: true });
  }

  // Crimson Banners
  [-3.15, 3.15].forEach((bx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6.0, 6), MATS.bronze);
    pole.position.set(bx, 4.3, -1.5);
    root.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.75, 0.06), MATS.crimsonArmor);
    flag.position.set(bx + (bx < 0 ? -0.58 : 0.58), 6.2, -1.5);
    root.add(flag);
  });

  return { root, wheels, arms, heads, amritCore };
}
