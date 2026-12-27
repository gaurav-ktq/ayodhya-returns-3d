import * as THREE from 'three';
import { ASTRAS, LEVEL1_WAVES, PLAYER_CFG, RAVANA_CFG, STORAGE_BEST_KEY } from './config.js';
import { SoundEngine } from './audio/sound.js';
import { World3D } from './scene/world3d.js';
import { createEnemyModel, createHeroModel, createRavanaModel } from './scene/models3d.js';

class Ayodhya3DGame {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.sound = new SoundEngine();

    // Three.js Renderer, Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 220);
    this.camera.position.set(0, 6.2, 18.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.container.appendChild(this.renderer.domElement);

    this.world = new World3D(this.scene);
    this.hero = createHeroModel();
    this.hero.root.position.set(0, 0, 9.5);
    this.scene.add(this.hero.root);

    this.raycaster = new THREE.Raycaster();
    this.mouseNDC = new THREE.Vector2(0, 0);
    this.aimPoint = new THREE.Vector3(0, 2.5, -18);

    // Game State
    this.state = 'menu'; // 'menu' | 'playing' | 'story' | 'paused' | 'victory' | 'defeat'
    this.level = 1; // 1 = Hard 3-Wave Siege, 2 = 10-Headed Ravana Boss
    this.waveIndex = 0;
    this.waveSpawned = 0;
    this.spawnTimer = 0;
    this.blessingTimer = 10;
    this.fireworkTimer = 0;

    this.time = 0;
    this.score = 0;
    this.bestScore = this._loadBest();
    this.diyasLit = 2;
    this.parries = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.selectedAstra = 0;

    this.shakeTime = 0;
    this.shakeMag = 0;
    this.calloutTimer = null;

    this.keys = { w: false, a: false, s: false, d: false };
    this.player = {
      hp: PLAYER_CFG.maxHp,
      tapas: 45,
      charging: false,
      chargeTime: 0,
      chargeRatio: 0,
      chargeReadyPinged: false,
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: new THREE.Vector3(1, 0, 0),
      invulnTimer: 0,
    };

    this.arrows = [];
    this.enemies = [];
    this.enemyProjs = [];
    this.particles = [];
    this.blessings = [];
    this.boss = null;
    this.brahmaBeam = null;

    // Reusable 3D particle geometry
    this.sparkGeo = new THREE.SphereGeometry(0.18, 6, 6);
    this.arrowGeo = new THREE.CylinderGeometry(0.06, 0.09, 2.1, 6);
    this.arrowGeo.rotateX(Math.PI * 0.5);
    this.orbGeo = new THREE.SphereGeometry(0.48, 10, 10);

    this._cacheDOM();
    this.muteIcon.textContent = this.sound.muted ? 'SFX OFF' : 'SFX ON';
    this._bindEvents();
    this._showScreen('menu');

    this.lastFrame = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _cacheDOM() {
    this.reticle = document.getElementById('reticle');
    this.reticleRing = document.getElementById('reticle-ring');
    this.hud = document.getElementById('hud');
    this.astraBar = document.getElementById('astra-bar');
    this.hpText = document.getElementById('hud-hp-text');
    this.hpFill = document.getElementById('hud-hp-fill');
    this.tapasText = document.getElementById('hud-tapas-text');
    this.tapasFill = document.getElementById('hud-tapas-fill');
    this.hudScore = document.getElementById('hud-score');
    this.hudComboWrap = document.getElementById('hud-combo-wrap');
    this.hudCombo = document.getElementById('hud-combo');
    this.hudDiyas = document.getElementById('hud-diyas');
    this.hudLevelBadge = document.getElementById('hud-level-badge');
    this.hudWaveSub = document.getElementById('hud-wave-sub');
    this.muteIcon = document.getElementById('mute-icon');

    this.bossHud = document.getElementById('boss-hud');
    this.bossPhase = document.getElementById('boss-phase');
    this.bossBarFill = document.getElementById('boss-bar-fill');
    this.ravanaHeadsEl = document.getElementById('ravana-heads');

    this.astraSlots = Array.from(document.querySelectorAll('.astra-slot'));
    this.brahmaSlot = document.getElementById('slot-brahma');

    this.callout = document.getElementById('callout');
    this.calloutEyebrow = document.getElementById('callout-eyebrow');
    this.calloutTitle = document.getElementById('callout-title');
    this.calloutSub = document.getElementById('callout-sub');

    this.overlayMenu = document.getElementById('overlay-menu');
    this.overlayStory = document.getElementById('overlay-story');
    this.overlayPause = document.getElementById('overlay-pause');
    this.overlayEnd = document.getElementById('overlay-end');

    this.endBadge = document.getElementById('end-badge');
    this.endTitle = document.getElementById('end-title');
    this.endSub = document.getElementById('end-sub');
    this.endScore = document.getElementById('end-score');
    this.endDiyas = document.getElementById('end-diyas');
    this.endParries = document.getElementById('end-parries');
    this.endBest = document.getElementById('end-best');
  }

  _loadBest() {
    try { return Number(localStorage.getItem(STORAGE_BEST_KEY)) || 0; } catch { return 0; }
  }

  _saveBest() {
    const s = Math.floor(this.score);
    if (s > this.bestScore) {
      this.bestScore = s;
      try { localStorage.setItem(STORAGE_BEST_KEY, String(s)); } catch { /* ignore */ }
    }
  }

  _clearCallout() {
    if (this.calloutTimer) clearTimeout(this.calloutTimer);
    this.calloutTimer = null;
    this.callout.classList.add('hidden');
  }

  _callout(title, sub = '', eyebrow = 'DIVINE ASTRA', ms = 1450) {
    this._clearCallout();
    this.calloutEyebrow.textContent = eyebrow;
    this.calloutTitle.textContent = title;
    this.calloutSub.textContent = sub;
    this.callout.classList.remove('hidden');
    this.callout.style.animation = 'none';
    void this.callout.offsetWidth;
    this.callout.style.animation = '';
    this.calloutTimer = setTimeout(() => this.callout.classList.add('hidden'), ms);
  }

  _showScreen(screen) {
    this.overlayMenu.classList.toggle('hidden', screen !== 'menu');
    this.overlayStory.classList.toggle('hidden', screen !== 'story');
    this.overlayPause.classList.toggle('hidden', screen !== 'pause');
    this.overlayEnd.classList.toggle('hidden', screen !== 'victory' && screen !== 'defeat');

    const playing = screen === 'playing';
    const inCombat = playing || screen === 'pause';
    this.hud.classList.toggle('hidden', !inCombat);
    this.astraBar.classList.toggle('hidden', !inCombat);
    this.reticle.classList.toggle('hidden', !playing);
    if (!playing) this._clearCallout();
  }

  _clearEntities() {
    for (const a of this.arrows) this.scene.remove(a.mesh);
    for (const e of this.enemies) this.scene.remove(e.mesh);
    for (const ep of this.enemyProjs) this.scene.remove(ep.mesh);
    for (const b of this.blessings) this.scene.remove(b.mesh);
    for (const p of this.particles) this.scene.remove(p.mesh);
    if (this.boss) this.scene.remove(this.boss.model.root);
    if (this.brahmaBeam) this.scene.remove(this.brahmaBeam.mesh);

    this.arrows = [];
    this.enemies = [];
    this.enemyProjs = [];
    this.blessings = [];
    this.particles = [];
    this.boss = null;
    this.brahmaBeam = null;
  }

  startLevel1() {
    this.sound.unlock();
    this.sound.playShankh();
    this._clearEntities();
    this.world.setDiwaliVictoryMode(false);

    this.state = 'playing';
    this.level = 1;
    this.waveIndex = 0;
    this.waveSpawned = 0;
    this.spawnTimer = 0.7;
    this.blessingTimer = 11;

    this.score = 0;
    this.diyasLit = 2;
    this.parries = 0;
    this.combo = 1;
    this.comboTimer = 0;

    this.player.hp = PLAYER_CFG.maxHp;
    this.player.tapas = 45;
    this.player.charging = false;
    this.player.chargeTime = 0;
    this.player.chargeRatio = 0;
    this.player.dashTimer = 0;
    this.player.invulnTimer = 0.6;
    this.hero.root.position.set(0, 0, 9.5);

    this._selectAstra(0, true);
    this.bossHud.classList.add('hidden');
    this.hudLevelBadge.textContent = 'LEVEL 1 • GATES OF GOLDEN LANKA';
    this.hudWaveSub.textContent = LEVEL1_WAVES[0].label;

    this._showScreen('playing');
    this._callout('SIEGE OF LANKA', 'Survive 3 brutal waves to face Ravana!', 'LEVEL 1', 1800);
  }

  startLevel2Boss() {
    this.sound.unlock();
    this.sound.playShankh();
    this.sound.playBossRoar();
    this._clearEntities();

    this.state = 'playing';
    this.level = 2;
    this.player.hp = Math.min(PLAYER_CFG.maxHp, this.player.hp + 45);
    this.player.tapas = Math.max(this.player.tapas, 65);
    this.player.charging = false;
    this.player.chargeTime = 0;
    this.player.chargeRatio = 0;
    this.player.invulnTimer = 0.8;
    this.hero.root.position.set(0, 0, 9.5);

    // Spawn Colossal 3D 10-Headed Dashanan Ravana!
    const model = createRavanaModel();
    model.root.position.set(0, 0, -18);
    this.scene.add(model.root);

    this.boss = {
      model,
      hp: RAVANA_CFG.maxHp,
      maxHp: RAVANA_CFG.maxHp,
      headsAlive: 10,
      attackTimer: 1.5,
      minionTimer: 7.5,
      movePhase: 0,
    };

    this.ravanaHeadsEl.innerHTML = '';
    for (let i = 0; i < 10; i++) {
      const pip = document.createElement('span');
      pip.className = 'head-pip';
      this.ravanaHeadsEl.appendChild(pip);
    }
    this.bossBarFill.style.width = '100%';
    this.bossPhase.textContent = '10 HEADS REMAINING';
    this.bossHud.classList.remove('hidden');
    this.hudLevelBadge.textContent = 'LEVEL 2 • DASHANAN RAVANA';
    this.hudWaveSub.textContent = 'FINAL BOSS • EXTINGUISH ALL 10 HEADS';

    this._showScreen('playing');
    this._callout('DASHANAN RAVANA', 'Extinguish all 10 heads to win Diwali!', 'FINAL BOSS', 1900);
  }

  _selectAstra(index, silent = false) {
    if (index === 3) {
      this._castBrahmastra();
      return;
    }
    const changed = this.selectedAstra !== index;
    this.selectedAstra = index;
    this.astraSlots.forEach((slot, i) => slot.classList.toggle('active', i === index));
    const a = ASTRAS[index];
    this.hero.auraRing.material.color.setHex(a.color);
    this.hero.nockedTip.material.color.setHex(a.color);

    if (changed && !silent && this.state === 'playing') {
      this.sound.unlock();
      this.sound.playAstraSwitch(index);
      this._spawnBurst(this.hero.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), a.color, 10, 6);
    }
  }

  _spawnBurst(pos, colorHex, count = 14, speed = 9) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(pos);
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.25, Math.random() - 0.5).normalize();
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: dir.multiplyScalar(speed * (0.45 + Math.random() * 0.85)),
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
      });
    }
  }

  _spawnEnemy(type) {
    const mesh = createEnemyModel(type);
    const x = (Math.random() - 0.5) * 14.5;
    const y = type === 'flyer' ? 3.2 + Math.random() * 2.8 : 0;
    const z = -34 - Math.random() * 6;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    const isAsura = type === 'asura';
    const isFlyer = type === 'flyer';
    this.enemies.push({
      type,
      mesh,
      hp: isAsura ? 95 : isFlyer ? 46 : 58,
      maxHp: isAsura ? 95 : isFlyer ? 46 : 58,
      speed: isAsura ? 4.4 : isFlyer ? 5.6 : 7.8,
      attackTimer: isAsura ? 1.4 : isFlyer ? 1.6 : 99,
      radius: isAsura ? 1.5 : 1.15,
      seed: Math.random() * 10,
    });
  }

  _computeAimPoint() {
    this.raycaster.setFromCamera(this.mouseNDC, this.camera);
    // Check direct 3D raycast intersection against active enemies, Ravana, and enemy projectiles first!
    const targets = [];
    if (this.boss) targets.push(this.boss.model.root);
    for (const e of this.enemies) targets.push(e.mesh);
    for (const ep of this.enemyProjs) targets.push(ep.mesh);

    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      this.aimPoint.copy(hits[0].point);
      return;
    }
    // Fallback: project ray onto a target plane at z = -16
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 16);
    const out = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(plane, out)) {
      out.y = Math.max(0.8, Math.min(12, out.y));
      this.aimPoint.copy(out);
    }
  }

  _fireArrow() {
    const p = this.player;
    let astra = ASTRAS[this.selectedAstra];
    if (p.tapas < astra.cost) {
      astra = ASTRAS[0];
    } else {
      p.tapas -= astra.cost;
    }

    this._computeAimPoint();
    const startPos = this.hero.root.position.clone().add(new THREE.Vector3(0.65, 1.9, -0.8));
    const baseDir = this.aimPoint.clone().sub(startPos).normalize();
    const charged = p.chargeRatio >= 0.78;
    const dmg = Math.round(astra.damage * (charged ? astra.critMult : 0.85 + p.chargeRatio * 0.35));

    const offsets = astra.spread === 3 ? [-0.09, 0, 0.09] : [0];
    for (const yaw of offsets) {
      const dir = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      const mat = new THREE.MeshBasicMaterial({ color: astra.color });
      const mesh = new THREE.Mesh(this.arrowGeo, mat);
      mesh.position.copy(startPos);
      mesh.lookAt(startPos.clone().add(dir));
      this.scene.add(mesh);

      this.arrows.push({
        mesh,
        vel: dir.multiplyScalar(astra.speed * (charged ? 1.15 : 1)),
        damage: dmg,
        charged,
        astra,
        pierceLeft: astra.pierce,
        hitSet: new Set(),
        life: 2.2,
      });
    }

    this.sound.playBowRelease(charged, astra.id);
    if (charged) this._spawnBurst(startPos, astra.color, 7, 5);
  }

  _castBrahmastra() {
    if (this.state !== 'playing') return;
    if (this.player.tapas < 100) {
      this._callout('NEED 100% TAPAS', 'Parry enemy fireballs to charge faster!', 'LOW TAPAS', 950);
      return;
    }

    this.player.tapas = 0;
    this.sound.playBrahmastra();
    this._triggerShake(0.65, 0.65);
    this._callout('BRAHMASTRA!', 'Celestial Pillar of Light!', 'ULTIMATE ASTRA', 1650);

    // Towering 3D Golden Pillar of Light!
    const targetPos = this.boss ? this.boss.model.root.position.clone() : new THREE.Vector3(0, 0, -16);
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.8, 36, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff5b3, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    beamMesh.position.set(targetPos.x, 16, targetPos.z);
    this.scene.add(beamMesh);
    if (this.brahmaBeam) this.scene.remove(this.brahmaBeam.mesh);
    this.brahmaBeam = { mesh: beamMesh, life: 0.9, maxLife: 0.9 };

    // Wipe enemy projectiles
    for (const ep of this.enemyProjs) {
      this._spawnBurst(ep.mesh.position, 0xffea9f, 6, 6);
      this.scene.remove(ep.mesh);
    }
    this.enemyProjs = [];

    // Devastate all enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      this._damageEnemy(this.enemies[i], 260, true, i);
    }

    // Massive strike on Ravana
    if (this.boss) {
      this._damageBoss(ASTRAS[3].damage, true);
    }
  }

  _triggerDash() {
    if (this.state !== 'playing') return;
    const p = this.player;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;

    const dir = new THREE.Vector3(
      (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0),
      0,
      (this.keys.s ? 1 : 0) - (this.keys.w ? 1 : 0)
    );
    if (dir.lengthSq() < 0.01) dir.set(this.mouseNDC.x >= 0 ? 1 : -1, 0, 0);
    dir.normalize();

    p.dashDir.copy(dir);
    p.dashTimer = PLAYER_CFG.dashDuration;
    p.dashCooldown = PLAYER_CFG.dashCooldown;
    p.invulnTimer = Math.max(p.invulnTimer, PLAYER_CFG.dashDuration + 0.14);
    this.sound.playDash();
    this._spawnBurst(this.hero.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffea9f, 10, 7);
  }

  _damageEnemy(e, dmg, crit, idx) {
    e.hp -= dmg;
    this._spawnBurst(e.mesh.position.clone().add(new THREE.Vector3(0, 1.4, 0)), crit ? 0xffea9f : 0xff7043, crit ? 14 : 8, 8);
    if (e.hp <= 0) {
      this.scene.remove(e.mesh);
      this.enemies.splice(idx, 1);
      this.score += (e.type === 'asura' ? 240 : 130) * this.combo;
      this.combo = Math.min(8, this.combo + 1);
      this.comboTimer = 4.0;
      this.diyasLit += 1;
      this.player.tapas = Math.min(PLAYER_CFG.maxTapas, this.player.tapas + PLAYER_CFG.killTapasGain);
      this.sound.playHit(true);
    } else {
      this.sound.playHit(crit);
    }
  }

  _damageBoss(dmg, crit) {
    const b = this.boss;
    if (!b) return;
    b.hp = Math.max(0, b.hp - dmg);
    this.sound.playHit(crit);
    this._spawnBurst(b.model.root.position.clone().add(new THREE.Vector3(0, 4.5, 1)), crit ? 0xffea9f : 0xff5722, 16, 10);

    const pct = b.hp / b.maxHp;
    this.bossBarFill.style.width = `${Math.round(pct * 100)}%`;

    const newHeads = Math.ceil(pct * 10);
    if (newHeads < b.headsAlive) {
      const lost = b.headsAlive - newHeads;
      b.headsAlive = newHeads;
      this.diyasLit += lost * 2;
      this.sound.playHeadExtinguish();
      this._triggerShake(0.35, 0.45);

      // Visibly extinguish Ravana's 3D heads!
      const pips = this.ravanaHeadsEl.querySelectorAll('.head-pip');
      for (let i = 0; i < 10; i++) {
        const alive = i < b.headsAlive;
        pips[i].classList.toggle('slain', !alive);
        const h = b.model.heads[i];
        if (!alive && h.alive) {
          h.alive = false;
          h.skull.material.color.setHex(0x1a1216);
          h.crown.visible = false;
          h.eyeL.visible = false;
          h.eyeR.visible = false;
          const worldHeadPos = new THREE.Vector3();
          h.group.getWorldPosition(worldHeadPos);
          this._spawnBurst(worldHeadPos, 0xff5722, 22, 11);
        }
      }

      if (b.headsAlive > 0) {
        this.bossPhase.textContent = `${b.headsAlive} HEAD${b.headsAlive > 1 ? 'S' : ''} REMAINING`;
        this._callout('HEAD EXTINGUISHED!', `${b.headsAlive} left on Dashanan Ravana!`, 'RAVANA', 1100);
      }
    }

    if (b.hp <= 0) {
      // VICTORY — DIWALI IN AYODHYA!
      this.score += 3000;
      this.diyasLit = 18;
      this._spawnBurst(b.model.root.position.clone().add(new THREE.Vector3(0, 4, 0)), 0xffd54f, 65, 16);
      this.scene.remove(b.model.root);
      this.boss = null;
      this.bossHud.classList.add('hidden');
      this.world.setDiwaliVictoryMode(true);

      this.state = 'victory';
      this._saveBest();
      this.sound.playDiwaliVictory();
      this.fireworkTimer = 0.1;

      this.endBadge.textContent = 'SHUBH DIWALI • DHARMA TRIUMPHS';
      this.endTitle.textContent = 'AYODHYA ILLUMINATED';
      this.endSub.textContent = 'You conquered Level 1 and extinguished all 10 heads of Ravana! Golden diyas & fireworks celebrate Diwali!';
      this.endScore.textContent = Math.floor(this.score).toString();
      this.endDiyas.textContent = this.diyasLit.toString();
      this.endParries.textContent = this.parries.toString();
      this.endBest.textContent = this.bestScore.toString();
      this._showScreen('victory');
    }
  }

  _hurtPlayer(amount) {
    const p = this.player;
    if (p.invulnTimer > 0) return;
    p.hp = Math.max(0, p.hp - amount);
    p.invulnTimer = 0.72;
    this.combo = 1;
    this.sound.playPlayerHurt();
    this._triggerShake(0.3, 0.4);
    this._spawnBurst(this.hero.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xff2a00, 14, 8);

    if (p.hp <= 0) {
      this.state = 'defeat';
      this._saveBest();
      this.endBadge.textContent = this.level === 1 ? 'LEVEL 1 FAILED' : 'RAVANA PREVAILED';
      this.endTitle.textContent = 'RISE AGAIN, HERO';
      this.endSub.textContent = 'Lanka is unforgiving. Dodge with Shift, parry fireballs for Tapas, and draw Kodanda again!';
      this.endScore.textContent = Math.floor(this.score).toString();
      this.endDiyas.textContent = this.diyasLit.toString();
      this.endParries.textContent = this.parries.toString();
      this.endBest.textContent = this.bestScore.toString();
      this._showScreen('defeat');
    }
  }

  _triggerShake(dur, mag) {
    this.shakeTime = Math.max(this.shakeTime, dur);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this._showScreen('pause');
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this._showScreen('playing');
      this.lastFrame = performance.now();
    }
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const bind = (id, fn) => {
      const el = document.getElementById(id);
      el.addEventListener('click', () => { el.blur(); fn(); });
    };

    bind('btn-play', () => this.startLevel1());
    bind('btn-story-go', () => this.startLevel2Boss());
    bind('btn-pause', () => this.togglePause());
    bind('btn-resume', () => this.togglePause());
    bind('btn-restart', () => (this.level === 1 ? this.startLevel1() : this.startLevel2Boss()));
    bind('btn-menu', () => { this.sound.playClick(); this.state = 'menu'; this._showScreen('menu'); });
    bind('btn-end-replay', () => this.startLevel1());
    bind('btn-end-menu', () => { this.sound.playClick(); this.state = 'menu'; this._showScreen('menu'); });
    bind('btn-mute', () => {
      this.sound.unlock();
      this.muteIcon.textContent = this.sound.toggleMute() ? 'SFX OFF' : 'SFX ON';
    });

    this.astraSlots.forEach((slot) => {
      slot.addEventListener('click', () => {
        slot.blur();
        this._selectAstra(Number(slot.dataset.astra));
      });
    });

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (k === 'w' || k === 'arrowup') this.keys.w = true;
      if (k === 's' || k === 'arrowdown') this.keys.s = true;
      if (k === 'a' || k === 'arrowleft') this.keys.a = true;
      if (k === 'd' || k === 'arrowright') this.keys.d = true;
      if (e.repeat) return;

      if (this.state === 'story' && (k === ' ' || k === 'enter')) {
        this.startLevel2Boss();
        return;
      }
      if (k === '1') this._selectAstra(0);
      if (k === '2') this._selectAstra(1);
      if (k === '3') this._selectAstra(2);
      if (k === '4' || k === 'q') this._castBrahmastra();
      if (k === 'shift') this._triggerDash();
      if (k === 'p' || k === 'escape') {
        if (this.state === 'playing' || this.state === 'paused') this.togglePause();
      }
      if (k === 'm') {
        this.sound.unlock();
        this.muteIcon.textContent = this.sound.toggleMute() ? 'SFX OFF' : 'SFX ON';
      }
    });

    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') this.keys.w = false;
      if (k === 's' || k === 'arrowdown') this.keys.s = false;
      if (k === 'a' || k === 'arrowleft') this.keys.a = false;
      if (k === 'd' || k === 'arrowright') this.keys.d = false;
    });

    window.addEventListener('pointermove', (e) => {
      this.mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.reticle.style.left = `${e.clientX}px`;
      this.reticle.style.top = `${e.clientY}px`;
    });

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing') return;
      this.sound.unlock();
      if (e.button === 2) {
        this._triggerDash();
      } else {
        this.player.charging = true;
        this.player.chargeTime = 0;
        this.player.chargeRatio = 0;
        this.player.chargeReadyPinged = false;
        this.sound.playBowDraw();
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (this.state !== 'playing') return;
      if (e.button !== 2 && this.player.charging) {
        this._fireArrow();
        this.player.charging = false;
        this.player.chargeTime = 0;
        this.player.chargeRatio = 0;
      }
    });

    this.renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _update(dt) {
    this.time += dt;
    this.world.update(dt, this.time, this.diyasLit, this.state === 'victory' || this.state === 'menu');

    // Animate Hero halo
    this.hero.halo.rotation.z = this.time * 0.7;

    // Update 3D particles & Brahmastra beam
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.y -= 14 * dt;
      const sc = Math.max(0.05, p.life / p.maxLife);
      p.mesh.scale.setScalar(sc);
    }

    if (this.brahmaBeam) {
      this.brahmaBeam.life -= dt;
      if (this.brahmaBeam.life <= 0) {
        this.scene.remove(this.brahmaBeam.mesh);
        this.brahmaBeam = null;
      } else {
        const a = this.brahmaBeam.life / this.brahmaBeam.maxLife;
        this.brahmaBeam.mesh.material.opacity = a * 0.85;
        this.brahmaBeam.mesh.scale.set(1 + (1 - a) * 0.6, 1, 1 + (1 - a) * 0.6);
      }
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime <= 0) this.shakeMag = 0;
    }

    // Cinematic Menu & Victory Camera Sweep + 3D Fireworks
    if (this.state === 'menu' || this.state === 'victory') {
      this.camera.position.x = Math.sin(this.time * 0.35) * 4.5;
      this.camera.position.y = 6.4 + Math.sin(this.time * 0.5) * 0.4;
      this.camera.position.z = 18.5;
      this.camera.lookAt(0, 3.6, -24);

      if (this.state === 'victory') {
        this.fireworkTimer -= dt;
        if (this.fireworkTimer <= 0) {
          this.fireworkTimer = 0.5 + Math.random() * 0.55;
          const colors = [0xffea9f, 0xff6b9a, 0x4dd0e1, 0xff9f1c];
          const c = colors[Math.floor(Math.random() * colors.length)];
          this._spawnBurst(new THREE.Vector3((Math.random() - 0.5) * 24, 12 + Math.random() * 10, -28), c, 32, 13);
          this.sound.playFireworkPop();
        }
      }
      return;
    }

    if (this.state !== 'playing') return;

    const p = this.player;
    p.tapas = Math.min(PLAYER_CFG.maxTapas, p.tapas + PLAYER_CFG.tapasRegenPerSec * dt);
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    // 3D Hero Movement on Bridge
    const move = new THREE.Vector3();
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      move.copy(p.dashDir).multiplyScalar(PLAYER_CFG.dashSpeed * dt);
    } else {
      if (this.keys.a) move.x -= 1;
      if (this.keys.d) move.x += 1;
      if (this.keys.w) move.z -= 1;
      if (this.keys.s) move.z += 1;
      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(PLAYER_CFG.moveSpeed * dt);
        const s = Math.sin(this.time * 16) * 0.35;
        this.hero.legL.rotation.x = s;
        this.hero.legR.rotation.x = -s;
      } else {
        this.hero.legL.rotation.x *= 0.85;
        this.hero.legR.rotation.x *= 0.85;
      }
    }

    this.hero.root.position.add(move);
    this.hero.root.position.x = Math.max(-PLAYER_CFG.bridgeHalfW, Math.min(PLAYER_CFG.bridgeHalfW, this.hero.root.position.x));
    this.hero.root.position.z = Math.max(PLAYER_CFG.minZ, Math.min(PLAYER_CFG.maxZ, this.hero.root.position.z));
    this.hero.cape.rotation.x = 0.16 + Math.sin(this.time * 9) * 0.06;

    // 3D Bow Aiming & Charge
    this._computeAimPoint();
    this.hero.bowGroup.lookAt(this.aimPoint);
    if (p.charging) {
      p.chargeTime = Math.min(PLAYER_CFG.maxChargeTime, p.chargeTime + dt);
      p.chargeRatio = p.chargeTime / PLAYER_CFG.maxChargeTime;
      if (p.chargeRatio >= 0.78 && !p.chargeReadyPinged) {
        p.chargeReadyPinged = true;
        this.sound.playChargeReady();
      }
    }
    const rScale = 1 - p.chargeRatio * 0.42;
    this.reticleRing.style.transform = `scale(${rScale.toFixed(2)})`;
    this.reticleRing.classList.toggle('charged', p.chargeRatio >= 0.78);

    // Dynamic Third-Person 3D Camera (subtle zoom while charging + recoil shake)
    const targetCamX = this.hero.root.position.x * 0.62;
    const targetCamZ = this.hero.root.position.z + (p.charging ? 7.2 : 8.8);
    const targetCamY = p.charging ? 5.2 : 5.8;
    this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(1, dt * 7);
    this.camera.position.y += (targetCamY - this.camera.position.y) * Math.min(1, dt * 7);
    this.camera.position.z += (targetCamZ - this.camera.position.z) * Math.min(1, dt * 7);
    if (this.shakeTime > 0) {
      const m = this.shakeMag * (this.shakeTime / 0.4);
      this.camera.position.x += (Math.random() - 0.5) * m;
      this.camera.position.y += (Math.random() - 0.5) * m;
    }
    this.camera.lookAt(this.hero.root.position.x * 0.35, 3.2, -16);

    // Hanuman Sanjeevani Healing Orb Drops
    this.blessingTimer -= dt;
    if (this.blessingTimer <= 0) {
      this.blessingTimer = 13 + Math.random() * 4;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.6, 0),
        new THREE.MeshBasicMaterial({ color: 0x34d399 })
      );
      orb.position.set((Math.random() - 0.5) * 12, 1.4, 6 + Math.random() * 5);
      this.scene.add(orb);
      this.blessings.push({ mesh: orb, life: 9 });
    }
    for (let i = this.blessings.length - 1; i >= 0; i--) {
      const b = this.blessings[i];
      b.life -= dt;
      b.mesh.rotation.y += dt * 3;
      b.mesh.position.y = 1.4 + Math.sin(this.time * 5) * 0.25;
      if (b.mesh.position.distanceTo(this.hero.root.position.clone().add(new THREE.Vector3(0, 1.4, 0))) < 2.2) {
        p.hp = Math.min(PLAYER_CFG.maxHp, p.hp + 28);
        p.tapas = Math.min(PLAYER_CFG.maxTapas, p.tapas + 25);
        this.sound.playHeal();
        this._spawnBurst(b.mesh.position, 0x34d399, 16, 7);
        this.scene.remove(b.mesh);
        this.blessings.splice(i, 1);
        continue;
      }
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        this.blessings.splice(i, 1);
      }
    }

    // LEVEL 1: Hard 3-Wave Progression (MUST clear to unlock Ravana!)
    if (this.level === 1 && this.waveIndex < LEVEL1_WAVES.length) {
      const wave = LEVEL1_WAVES[this.waveIndex];
      if (this.waveSpawned < wave.count) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = wave.interval;
          const t = wave.types[Math.floor(Math.random() * wave.types.length)];
          this._spawnEnemy(t);
          this.waveSpawned += 1;
        }
      } else if (this.enemies.length === 0) {
        this.waveIndex += 1;
        this.waveSpawned = 0;
        this.spawnTimer = 1.1;
        if (this.waveIndex < LEVEL1_WAVES.length) {
          this.hudWaveSub.textContent = LEVEL1_WAVES[this.waveIndex].label;
          this._callout('WAVE CLEARED', LEVEL1_WAVES[this.waveIndex].label, 'LEVEL 1', 1300);
        } else {
          // LEVEL 1 CLEARED -> UNLOCK LEVEL 2 RAVANA STORY CARD!
          this.state = 'story';
          this._showScreen('story');
          return;
        }
      }
    }

    // Update 3D Enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const target = this.hero.root.position;
      if (e.type === 'flyer') {
        e.mesh.position.z += e.speed * dt;
        e.mesh.position.x += Math.sin(this.time * 2.5 + e.seed) * 4.2 * dt;
        if (e.mesh.userData.wings) {
          const flap = Math.sin(this.time * 16 + e.seed) * 0.55;
          e.mesh.userData.wings[0].rotation.z = flap;
          e.mesh.userData.wings[1].rotation.z = -flap;
        }
        if (e.mesh.position.z > -4) e.mesh.position.z = -4;
      } else {
        const dir = target.clone().sub(e.mesh.position);
        dir.y = 0;
        const dist = dir.length();
        if (dist > 0.1) {
          dir.normalize();
          e.mesh.position.addScaledVector(dir, e.speed * dt);
          e.mesh.lookAt(target.x, e.mesh.position.y, target.z);
          if (e.mesh.userData.legs) {
            const s = Math.sin(this.time * 12 + e.seed) * 0.45;
            e.mesh.userData.legs[0].rotation.x = s;
            e.mesh.userData.legs[1].rotation.x = -s;
          }
        }
      }

      // Enemy Projectile Attacks
      e.attackTimer -= dt;
      if (e.attackTimer <= 0 && e.mesh.position.z > -32) {
        e.attackTimer = e.type === 'asura' ? 1.85 : 2.15;
        const origin = e.mesh.position.clone().add(new THREE.Vector3(0, 1.8, 0.8));
        const aim = target.clone().add(new THREE.Vector3(0, 1.4, 0)).sub(origin).normalize();
        this._spawnEnemyProj(origin, aim.multiplyScalar(e.type === 'asura' ? 22 : 19), e.type === 'asura' ? 0xff5722 : 0xc084fc, e.type === 'asura' ? 18 : 13);
      }

      // Melee Hit on Hero
      if (e.mesh.position.distanceTo(target) < e.radius + 1.05) {
        this._hurtPlayer(16);
        e.mesh.position.z -= 4.5;
      }
    }

    // Update 3D Boss: 10-Headed Dashanan Ravana!
    if (this.boss) {
      const b = this.boss;
      b.movePhase += dt * 0.85;
      b.model.root.position.x = Math.sin(b.movePhase) * 5.8;
      for (const w of b.model.wheels) w.rotation.x += dt * 3.2;
      b.model.arms.forEach((arm, idx) => {
        arm.rotation.x = Math.sin(this.time * 3.2 + idx) * 0.18;
      });
      b.model.amritCore.scale.setScalar(1 + Math.sin(this.time * 10) * 0.22);

      const furious = b.headsAlive <= 4;
      b.attackTimer -= dt;
      if (b.attackTimer <= 0) {
        b.attackTimer = furious ? 1.2 : 1.7;
        const origin = b.model.root.position.clone().add(new THREE.Vector3(0, 4.5, 1.5));
        const baseDir = this.hero.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)).sub(origin).normalize();
        const spread = furious ? [-0.24, -0.08, 0.08, 0.24] : [-0.18, 0, 0.18];
        spread.forEach((ang) => {
          const d = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
          this._spawnEnemyProj(origin, d.multiplyScalar(furious ? 25 : 21), 0xff3d00, 18);
        });
      }

      // Ravana summons Rakshasa reinforcements during the boss fight!
      b.minionTimer -= dt;
      if (b.minionTimer <= 0 && this.enemies.length < 3) {
        b.minionTimer = furious ? 6.5 : 8.5;
        this._spawnEnemy(Math.random() < 0.5 ? 'grunt' : 'flyer');
      }
    }

    // Update 3D Player Arrows (Parry, Enemies, Ravana!)
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt;
      a.mesh.position.addScaledVector(a.vel, dt);
      a.vel.y -= 4.5 * dt;
      a.mesh.lookAt(a.mesh.position.clone().add(a.vel));

      if (a.life <= 0 || a.mesh.position.y < -2 || a.mesh.position.z < -60) {
        this.scene.remove(a.mesh);
        this.arrows.splice(i, 1);
        continue;
      }

      // 1. Mid-Air 3D Projectile Parry!
      let consumed = false;
      for (let j = this.enemyProjs.length - 1; j >= 0; j--) {
        const ep = this.enemyProjs[j];
        if (a.mesh.position.distanceTo(ep.mesh.position) < 1.35) {
          this._spawnBurst(ep.mesh.position, 0x80deea, 12, 8);
          this.scene.remove(ep.mesh);
          this.enemyProjs.splice(j, 1);
          this.parries += 1;
          this.score += 90 * this.combo;
          this.diyasLit += 1;
          p.tapas = Math.min(PLAYER_CFG.maxTapas, p.tapas + PLAYER_CFG.parryTapasGain);
          this.sound.playParry();
          if (a.pierceLeft <= 0) { consumed = true; break; }
          a.pierceLeft -= 1;
        }
      }
      if (consumed) {
        this.scene.remove(a.mesh);
        this.arrows.splice(i, 1);
        continue;
      }

      // 2. Hit 3D Enemies
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (a.hitSet.has(e)) continue;
        const center = e.mesh.position.clone().add(new THREE.Vector3(0, e.type === 'flyer' ? 0 : 1.5, 0));
        if (a.mesh.position.distanceTo(center) < e.radius + 0.75) {
          a.hitSet.add(e);
          this._damageEnemy(e, a.damage, a.charged, j);
          if (a.astra.aoe > 0) {
            this.sound.playAgniBlast();
            this._spawnBurst(a.mesh.position, 0xff5722, 24, 11);
            for (let k = this.enemies.length - 1; k >= 0; k--) {
              const other = this.enemies[k];
              if (other !== e && other.mesh.position.distanceTo(a.mesh.position) < a.astra.aoe) {
                this._damageEnemy(other, Math.round(a.damage * 0.65), false, k);
              }
            }
          }
          if (a.pierceLeft <= 0) { consumed = true; break; }
          a.pierceLeft -= 1;
        }
      }
      if (consumed) {
        this.scene.remove(a.mesh);
        this.arrows.splice(i, 1);
        continue;
      }

      // 3. Hit 3D Ravana Boss
      if (this.boss && !a.hitSet.has(this.boss)) {
        const bc = this.boss.model.root.position.clone().add(new THREE.Vector3(0, 4.2, 0));
        if (a.mesh.position.distanceTo(bc) < 4.1) {
          a.hitSet.add(this.boss);
          this._damageBoss(a.damage, a.charged);
          if (a.astra.aoe > 0) this.sound.playAgniBlast();
          this.scene.remove(a.mesh);
          this.arrows.splice(i, 1);
        }
      }
    }

    // Update 3D Enemy Projectiles
    for (let i = this.enemyProjs.length - 1; i >= 0; i--) {
      const ep = this.enemyProjs[i];
      ep.life -= dt;
      ep.mesh.position.addScaledVector(ep.vel, dt);
      if (ep.life <= 0 || ep.mesh.position.z > 22) {
        this.scene.remove(ep.mesh);
        this.enemyProjs.splice(i, 1);
        continue;
      }
      const heroCenter = this.hero.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      if (ep.mesh.position.distanceTo(heroCenter) < 1.25) {
        this.scene.remove(ep.mesh);
        this.enemyProjs.splice(i, 1);
        this._hurtPlayer(ep.damage);
      }
    }

    // Sync HUD
    this.hpText.textContent = `${Math.ceil(p.hp)} / ${PLAYER_CFG.maxHp}`;
    this.hpFill.style.width = `${Math.round((p.hp / PLAYER_CFG.maxHp) * 100)}%`;
    this.tapasText.textContent = `${Math.floor(p.tapas)}%`;
    this.tapasFill.style.width = `${Math.round(p.tapas)}%`;
    this.brahmaSlot.classList.toggle('ready', p.tapas >= 100);
    this.hudScore.textContent = Math.floor(this.score).toString();
    this.hudDiyas.textContent = `${this.diyasLit}`;
    this.hudComboWrap.classList.toggle('hidden', this.combo < 2);
    this.hudCombo.textContent = `×${this.combo}`;
  }

  _spawnEnemyProj(pos, vel, colorHex, damage) {
    const mesh = new THREE.Mesh(this.orbGeo, new THREE.MeshBasicMaterial({ color: colorHex }));
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.enemyProjs.push({ mesh, vel, damage, life: 4.5 });
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this._update(dt);
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame((t) => this._loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new Ayodhya3DGame();
});
