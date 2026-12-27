# AYODHYA RETURNS 3D — The Dhanush of Light (राम विजय • दीपावली)

> **A 3D WebGL Ramayan Action-Archery Game Celebrating Diwali — Powered by Three.js**

Stand upon the blazing 3D stone bridge of **Golden Lanka** under a crimson moon. Wield Lord Ram's divine bow **Kodanda**, master **4 Celestial Astras**, parry incoming 3D fireballs mid-air, survive the **hardcore 3-wave Level 1 Rakshasa Siege**, and vanquish the towering **3D 10-Headed Dashanan Ravana** to illuminate Ayodhya for Diwali!

---

## 1. Project Overview & Objectives

**AYODHYA RETURNS 3D** transforms the Ramayan story behind **Diwali** into a true 3D WebGL third-person action-archery experience built with **Three.js** and procedural **Web Audio API**.

**Objectives:**
- Deliver an authentic, non-cartoonish **3D WebGL** temple battlefield with PBR metallic materials, real-time dynamic shadows, flickering 3D fire braziers, and progressive 3D Diwali diyas.
- Reward real player skill with a **challenging Level 1 Siege** that must be conquered before unlocking the **Level 2: 10-Headed Dashanan Ravana** finale.
- Zero build step (ES Modules + Import Map) — deploys instantly to GitHub Pages.

---

## 2. Festival Theme & 2-Level Progression

- **LEVEL 1 — The Gates of Golden Lanka (Hardcore 3-Wave Siege):**
  - **Wave 1:** Fast Horned 3D **Rakshasa Berserkers** & Winged **Sky Pisachas**.
  - **Wave 2:** Towering Armored **Fire Asuras** firing rapid molten barrages.
  - **Wave 3:** Full Gate Onslaught — clear all 3 waves to unlock Level 2!
- **LEVEL 2 — Dashanan Ravana (10-Headed 3D Boss Finale):**
  - Colossal 6-armed, 10-headed Ravana in his spinning Golden War Chariot.
  - Every 10% of Ravana's HP visibly **extinguishes one of his 10 3D crowned heads** in a fiery burst!
  - Defeating Ravana shifts the 3D temple lighting to **Ayodhya Diwali Night**, ignites all 18 3D bridge diyas, and erupts **3D fireworks** across the sky.

---

## 3. Gameplay Mechanics & Controls

- **3D Raycast Aiming & Bow Charge (`Hold Left-Click`):** Third-person camera subtly zooms as you draw Kodanda; release at full charge for golden critical strikes.
- **3D Movement & Dodge Dash (`W A S D` + `Shift` / `Right-Click`):** Strafe across the bridge and dash with invulnerability frames.
- **Mid-Air 3D Projectile Parry:** Shoot incoming fireballs/orbs mid-air to shatter them and build **Tapas**.
- **4 Celestial Astras:**
  1. **`1` — Surya Baan:** Golden sun arrow (Free).
  2. **`2` — Agni Astra (25 Tapas):** Piercing AoE fire detonation.
  3. **`3` — Vayu Volley (20 Tapas):** 3-arrow wind spread.
  4. **`Q / 4` — Brahmastra (100 Tapas):** Towering 3D celestial pillar of golden light!

---

## 4. Technology Stack & Project Structure

- **3D Engine:** Three.js (`v0.160.0` via ES Module Import Map), WebGL PBR `MeshStandardMaterial`, ACES Filmic tone mapping, soft shadow maps, exponential fog.
- **Audio:** Studio-layered procedural Web Audio API (`DynamicsCompressor`, filtered foley noise, Shankh horn, Astra switch chimes, bow draw/release, Ravana roar, Bhupali Diwali victory fanfare).

```text
ramayan-diwali-3d/
├── index.html              # 3D WebGL shell, Import Map, Boss HUD & Astra bar
├── style.css               # Ornate Diwali gold/crimson UI & 3D aiming reticle
├── LICENSE                 # MIT License
├── README.md               # Comprehensive project documentation
└── src/
    ├── main.js             # Three.js game loop, 3D raycasting, combat & boss AI
    ├── config.js           # Astra stats, hard Level 1 waves & Ravana config
    ├── audio/
    │   └── sound.js        # Studio procedural Web Audio foley & synth engine
    └── scene/
        ├── world3d.js      # 3D Golden Lanka bridge, pillars, palace, braziers & diyas
        └── models3d.js     # Sculpted PBR 3D Lord Ram, Rakshasas & 10-Headed Ravana
```

---

## 5. Running Locally & Deploying to GitHub Pages

```bash
python -m http.server 8000
```

Open `http://localhost:8000`. To deploy publicly, push to a **public** GitHub repo and enable **Settings → Pages → Branch `main` → `/ (root)`**.

---

## License

Licensed under the [MIT License](LICENSE).
