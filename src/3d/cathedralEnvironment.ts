import * as THREE from 'three';

export interface BrazierTorch {
  light: THREE.PointLight;
  flameMesh: THREE.Mesh;
  flameInnerMesh: THREE.Mesh;
  particles: THREE.Points;
  particlePositions: Float32Array;
  particleVelocities: Float32Array;
  baseIntensity: number;
  phase: number;
}

export class CathedralEnvironment {
  public group: THREE.Group = new THREE.Group();
  public braziers: BrazierTorch[] = [];
  public boardTiles: THREE.Mesh[][] = [];
  public tileCoordinates: { row: number; col: number; mesh: THREE.Mesh }[] = [];

  constructor(scene: THREE.Scene, theme: string = 'sanctum') {
    this.buildRoyalCourt(scene, theme);
  }

  private buildRoyalCourt(scene: THREE.Scene, theme: string) {
    // 1. Atmosphere, Background & Fog
    let fogColor = 0x080a12;
    let lightVeinColor = 0xd4af37;
    if (theme === 'blood_moon') {
      fogColor = 0x140608;
      lightVeinColor = 0xd12a2a;
    } else if (theme === 'frozen_cathedral') {
      fogColor = 0x060f18;
      lightVeinColor = 0x64b5f6;
    } else if (theme === 'golden_citadel') {
      fogColor = 0x120f08;
      lightVeinColor = 0xffd700;
    }

    scene.background = new THREE.Color(fogColor);
    scene.fog = new THREE.FogExp2(fogColor, 0.042);

    // 2. Grand Royal Palace Marble Floor with Concentric Medallion
    const floorGeom = new THREE.PlaneGeometry(36, 36);
    floorGeom.rotateX(-Math.PI / 2);

    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 1024;
    floorCanvas.height = 1024;
    const ctx = floorCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, 1024, 1024);

      // Gold Medallion Ring
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(512, 512, 280, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(512, 512, 360, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(512 + Math.cos(ang) * 290, 512 + Math.sin(ang) * 290);
        ctx.lineTo(512 + Math.cos(ang) * 350, 512 + Math.sin(ang) * 350);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(212, 175, 55, 0.12)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x <= 1024; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 1024);
        ctx.stroke();
      }
      for (let y = 0; y <= 1024; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
        ctx.stroke();
      }
    }

    const floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.colorSpace = THREE.SRGBColorSpace;
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.32,
      metalness: 0.15,
    });
    const floor = new THREE.Mesh(floorGeom, floorMat);
    floor.position.y = -0.55;
    floor.receiveShadow = true;
    this.group.add(floor);

    // 3. Monolithic Marble Altar Pedestal with Golden Bevels
    const altarGeom = new THREE.BoxGeometry(10.8, 0.55, 10.8);
    const altarMat = new THREE.MeshStandardMaterial({
      color: 0x121620,
      roughness: 0.45,
      metalness: 0.20,
    });
    const altar = new THREE.Mesh(altarGeom, altarMat);
    altar.position.y = -0.28;
    altar.receiveShadow = true;
    altar.castShadow = true;
    this.group.add(altar);

    const bevelGeom = new THREE.BoxGeometry(11.0, 0.06, 11.0);
    const bevelMat = new THREE.MeshStandardMaterial({
      color: lightVeinColor,
      roughness: 0.25,
      metalness: 0.85,
    });
    const bevel = new THREE.Mesh(bevelGeom, bevelMat);
    bevel.position.y = -0.01;
    this.group.add(bevel);

    // 4. 8x8 Chessboard Tiles with High-Gloss Carrara Alabaster & Obsidian
    const tileGeom = new THREE.BoxGeometry(0.96, 0.08, 0.96);
    const lightTileMat = new THREE.MeshStandardMaterial({
      color: 0xf5f1e8,
      roughness: 0.28,
      metalness: 0.05,
    });
    const darkTileMat = new THREE.MeshStandardMaterial({
      color: 0x141824,
      roughness: 0.25,
      metalness: 0.22,
    });

    for (let r = 0; r < 8; r++) {
      this.boardTiles[r] = [];
      for (let c = 0; c < 8; c++) {
        const isLight = (r + c) % 2 === 0;
        const tile = new THREE.Mesh(tileGeom, isLight ? lightTileMat : darkTileMat);
        const x = c - 3.5;
        const z = r - 3.5;
        tile.position.set(x, 0.04, z);
        tile.receiveShadow = true;
        tile.userData = { isTile: true, row: r, col: c };

        this.group.add(tile);
        this.boardTiles[r][c] = tile;
        this.tileCoordinates.push({ row: r, col: c, mesh: tile });
      }
    }

    // 5. Board Border Coordinates (A-H, 1-8)
    this.createBoardCoordinates();

    // 6. Dual Imperial Royal Thrones (White Sovereign Throne & Black Imperial Throne)
    this.createDualRoyalThrones(lightVeinColor);

    // 7. Gilded Palace Candelabras
    const candelabraPositions: [number, number][] = [
      [-4.9, -4.9],
      [4.9, -4.9],
      [-4.9, 4.9],
      [4.9, 4.9],
    ];

    candelabraPositions.forEach(([bx, bz], idx) => {
      const bObj = this.createStoneBrazier(bx, bz, idx, theme);
      this.braziers.push(bObj);
    });

    // 8. Fluted Marble Palace Colonnades
    this.createPalaceColonnade();

    scene.add(this.group);
  }

  private createDualRoyalThrones(trimColorHex: number) {
    const trimMat = new THREE.MeshStandardMaterial({
      color: trimColorHex,
      roughness: 0.22,
      metalness: 0.88,
    });
    const whiteStoneMat = new THREE.MeshStandardMaterial({
      color: 0xf2eee3,
      roughness: 0.35,
      metalness: 0.08,
    });
    const blackStoneMat = new THREE.MeshStandardMaterial({
      color: 0x161a22,
      roughness: 0.28,
      metalness: 0.24,
    });

    // Function to build a throne
    const buildThrone = (isWhite: boolean, zPos: number, rotY: number) => {
      const throne = new THREE.Group();
      throne.position.set(0, -0.55, zPos);
      throne.rotation.y = rotY;

      const stoneMat = isWhite ? whiteStoneMat : blackStoneMat;
      const velvetMat = new THREE.MeshStandardMaterial({
        color: isWhite ? 0x8b1a1a : 0x0c1424,
        roughness: 0.75,
        metalness: 0.05,
      });

      // 3-tiered dais
      for (let s = 0; s < 3; s++) {
        const w = 3.6 - s * 0.45;
        const d = 3.2 - s * 0.40;
        const h = 0.18;
        const step = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
        step.position.set(0, s * h + h * 0.5, 0);
        step.receiveShadow = true;
        step.castShadow = true;
        throne.add(step);

        const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.03, d + 0.06), trimMat);
        rim.position.set(0, (s + 1) * h, 0);
        throne.add(rim);
      }

      const daisTopY = 0.54;

      // Throne Base
      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 1.4), stoneMat);
      seatBase.position.set(0, daisTopY + 0.275, 0);
      seatBase.castShadow = true;
      throne.add(seatBase);

      // Velvet Cushion
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 1.2), velvetMat);
      cushion.position.set(0, daisTopY + 0.64, 0);
      throne.add(cushion);

      // Armrests with Golden Lion / Dragon finials
      for (const sx of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 1.25), stoneMat);
        arm.position.set(sx * 0.75, daisTopY + 0.79, 0);
        arm.castShadow = true;
        throne.add(arm);

        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), trimMat);
        orb.position.set(sx * 0.75, daisTopY + 1.06, 0.6);
        throne.add(orb);
      }

      // Tall Throne Backrest (3.2m tall)
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.8, 0.24), stoneMat);
      back.position.set(0, daisTopY + 1.95, -0.62);
      back.castShadow = true;
      throne.add(back);

      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.3, 0.08), velvetMat);
      pad.position.set(0, daisTopY + 1.95, -0.5);
      throne.add(pad);

      // Crown / Sunburst Crest at Throne Apex
      if (isWhite) {
        const sun = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24), trimMat);
        sun.rotateX(Math.PI / 2);
        sun.position.set(0, daisTopY + 3.5, -0.62);
        throne.add(sun);

        for (let ray = 0; ray < 9; ray++) {
          const ang = ((ray - 4) * Math.PI) / 8;
          const rayMesh = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.45, 8), trimMat);
          rayMesh.position.set(Math.sin(ang) * 0.58, daisTopY + 3.55 + Math.cos(ang) * 0.58, -0.62);
          rayMesh.rotation.z = -ang;
          throne.add(rayMesh);
        }
      } else {
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.32, 0.12, 16), trimMat);
        crown.rotateX(Math.PI / 2);
        crown.position.set(0, daisTopY + 3.45, -0.62);
        throne.add(crown);

        for (let sp = 0; sp < 5; sp++) {
          const spMesh = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.52 - Math.abs(sp - 2) * 0.08, 8), trimMat);
          spMesh.position.set((sp - 2) * 0.22, daisTopY + 3.75, -0.62);
          throne.add(spMesh);
        }
      }

      this.group.add(throne);
    };

    // White Sovereign Throne at +Z (facing North)
    buildThrone(true, 7.8, Math.PI);
    // Black Imperial Throne at -Z (facing South)
    buildThrone(false, -7.8, 0);
  }

  private createBoardCoordinates() {
    const files = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#10141d';
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.fillStyle = '#d4af37';
      ctx.font = 'bold 36px Cinzel, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let c = 0; c < 8; c++) {
        const x = 128 + c * 96;
        ctx.fillText(files[c], x, 40);
        ctx.fillText(files[c], x, 984);
      }
      for (let r = 0; r < 8; r++) {
        const y = 128 + r * 96;
        ctx.fillText(ranks[r], 40, y);
        ctx.fillText(ranks[r], 984, y);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const borderMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.45,
      metalness: 0.4,
    });

    const borderGeom = new THREE.PlaneGeometry(9.6, 9.6);
    borderGeom.rotateX(-Math.PI / 2);
    const borderMesh = new THREE.Mesh(borderGeom, borderMat);
    borderMesh.position.y = 0.01;
    this.group.add(borderMesh);
  }

  private createStoneBrazier(x: number, z: number, idx: number, theme: string): BrazierTorch {
    const pedGeom = new THREE.CylinderGeometry(0.35, 0.45, 1.2, 16);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x181c26,
      roughness: 0.65,
      metalness: 0.25,
    });
    const pedestal = new THREE.Mesh(pedGeom, pedMat);
    pedestal.position.set(x, 0.6, z);
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    this.group.add(pedestal);

    const bowlGeom = new THREE.CylinderGeometry(0.55, 0.28, 0.4, 16);
    const bowl = new THREE.Mesh(bowlGeom, pedMat);
    bowl.position.set(x, 1.35, z);
    bowl.castShadow = true;
    this.group.add(bowl);

    let flameColor = 0xff8811;
    let flameInner = 0xffe044;
    let lightColor = 0xffb74d;

    if (theme === 'blood_moon') {
      flameColor = 0xcc1122;
      flameInner = 0xff4455;
      lightColor = 0xff2233;
    } else if (theme === 'frozen_cathedral') {
      flameColor = 0x1188ee;
      flameInner = 0x88ddff;
      lightColor = 0x44aaff;
    }

    const flameGeom = new THREE.ConeGeometry(0.24, 0.7, 12);
    const flameMat = new THREE.MeshBasicMaterial({
      color: flameColor,
      transparent: true,
      opacity: 0.85,
    });
    const flameMesh = new THREE.Mesh(flameGeom, flameMat);
    flameMesh.position.set(x, 1.8, z);
    this.group.add(flameMesh);

    const innerGeom = new THREE.ConeGeometry(0.14, 0.5, 12);
    const innerMat = new THREE.MeshBasicMaterial({
      color: flameInner,
      transparent: true,
      opacity: 0.95,
    });
    const flameInnerMesh = new THREE.Mesh(innerGeom, innerMat);
    flameInnerMesh.position.set(x, 1.74, z);
    this.group.add(flameInnerMesh);

    const light = new THREE.PointLight(lightColor, 2.2, 12, 1.4);
    light.position.set(x, 1.95, z);
    light.castShadow = true;
    light.shadow.bias = -0.001;
    light.shadow.mapSize.width = 512;
    light.shadow.mapSize.height = 512;
    this.group.add(light);

    const particleCount = 28;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleVelocities = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = x + (Math.random() - 0.5) * 0.3;
      particlePositions[i * 3 + 1] = 1.6 + Math.random() * 1.2;
      particlePositions[i * 3 + 2] = z + (Math.random() - 0.5) * 0.3;

      particleVelocities[i * 3] = (Math.random() - 0.5) * 0.4;
      particleVelocities[i * 3 + 1] = 0.8 + Math.random() * 0.9;
      particleVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
    }

    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    const pMat = new THREE.PointsMaterial({
      color: flameInner,
      size: 0.08,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(pGeom, pMat);
    this.group.add(particles);

    return {
      light,
      flameMesh,
      flameInnerMesh,
      particles,
      particlePositions,
      particleVelocities,
      baseIntensity: 2.2,
      phase: idx * 1.57,
    };
  }

  private createPalaceColonnade() {
    const pillarPositions = [
      [-9.5, -8], [-9.5, 0], [-9.5, 8],
      [9.5, -8],  [9.5, 0],  [9.5, 8],
      [-5.5, -11.5], [5.5, -11.5],
      [-5.5, 11.5],  [5.5, 11.5],
    ];

    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xede8dc,
      roughness: 0.40,
      metalness: 0.12,
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.22,
      metalness: 0.88,
    });

    pillarPositions.forEach(([px, pz]) => {
      // Base
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4), pillarMat);
      base.position.set(px, -0.25, pz);
      this.group.add(base);

      // Fluted Shaft
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 12, 24), pillarMat);
      shaft.position.set(px, 5.8, pz);
      shaft.castShadow = true;
      this.group.add(shaft);

      // Corinthian Gilded Capital
      const capital = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.65, 0.9, 16), goldMat);
      capital.position.set(px, 11.8, pz);
      capital.castShadow = true;
      this.group.add(capital);
    });
  }

  public update(time: number, delta: number) {
    for (const b of this.braziers) {
      const flicker = Math.sin(time * 7 + b.phase) * 0.35 + Math.cos(time * 13 + b.phase * 2) * 0.2;
      b.light.intensity = b.baseIntensity + flicker;

      const flameScaleY = 1.0 + Math.sin(time * 9 + b.phase) * 0.18;
      const flameScaleXZ = 1.0 + Math.cos(time * 11 + b.phase) * 0.14;
      b.flameMesh.scale.set(flameScaleXZ, flameScaleY, flameScaleXZ);
      b.flameInnerMesh.scale.set(flameScaleXZ * 0.9, flameScaleY * 0.95, flameScaleXZ * 0.9);

      const count = b.particlePositions.length / 3;
      for (let i = 0; i < count; i++) {
        b.particlePositions[i * 3] += b.particleVelocities[i * 3] * delta;
        b.particlePositions[i * 3 + 1] += b.particleVelocities[i * 3 + 1] * delta;
        b.particlePositions[i * 3 + 2] += b.particleVelocities[i * 3 + 2] * delta;

        if (b.particlePositions[i * 3 + 1] > 3.6) {
          b.particlePositions[i * 3] = b.light.position.x + (Math.random() - 0.5) * 0.25;
          b.particlePositions[i * 3 + 1] = 1.6;
          b.particlePositions[i * 3 + 2] = b.light.position.z + (Math.random() - 0.5) * 0.25;
        }
      }
      b.particles.geometry.attributes.position.needsUpdate = true;
    }
  }
}
