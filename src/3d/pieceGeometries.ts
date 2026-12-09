import * as THREE from 'three';
import { PieceColor, PieceType } from '../types/chess';

// PBR Materials for White (Warm Ivory/Limestone + Gold) and Black (Obsidian/Basalt + Bronze/Crimson)
export function createPieceMaterials() {
  const whiteStone = new THREE.MeshStandardMaterial({
    color: 0xede6d6,
    roughness: 0.42,
    metalness: 0.08,
  });

  const whiteGoldTrim = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.22,
    metalness: 0.85,
  });

  const blackStone = new THREE.MeshStandardMaterial({
    color: 0x1f242e,
    roughness: 0.36,
    metalness: 0.28,
  });

  const blackCrimsonTrim = new THREE.MeshStandardMaterial({
    color: 0x8b1a1a,
    roughness: 0.28,
    metalness: 0.75,
  });

  return {
    w: { stone: whiteStone, trim: whiteGoldTrim },
    b: { stone: blackStone, trim: blackCrimsonTrim },
  };
}

export class PieceMeshFactory {
  private materials = createPieceMaterials();

  // Create composite 3-12 part procedural 3D model for every piece type
  public createPieceMesh(type: PieceType, color: PieceColor): THREE.Group {
    const group = new THREE.Group();
    const mats = this.materials[color];
    const { stone, trim } = mats;

    switch (type) {
      case 'p': // PAWN (4-part composite)
        {
          // 1. Stepped base
          const baseGeom = new THREE.CylinderGeometry(0.32, 0.36, 0.12, 24);
          const base = new THREE.Mesh(baseGeom, stone);
          base.position.y = 0.06;
          base.castShadow = true;
          base.receiveShadow = true;
          group.add(base);

          // 2. Gold/Crimson Accent Ring
          const ringGeom = new THREE.TorusGeometry(0.31, 0.024, 12, 32);
          ringGeom.rotateX(Math.PI / 2);
          const ring = new THREE.Mesh(ringGeom, trim);
          ring.position.y = 0.13;
          group.add(ring);

          // 3. Fluted Tapered Body
          const bodyGeom = new THREE.CylinderGeometry(0.18, 0.28, 0.44, 20);
          const body = new THREE.Mesh(bodyGeom, stone);
          body.position.y = 0.35;
          body.castShadow = true;
          group.add(body);

          // 4. Collar & Spherical Apex Head
          const collarGeom = new THREE.TorusGeometry(0.2, 0.022, 12, 24);
          collarGeom.rotateX(Math.PI / 2);
          const collar = new THREE.Mesh(collarGeom, trim);
          collar.position.y = 0.58;
          group.add(collar);

          const headGeom = new THREE.SphereGeometry(0.22, 24, 20);
          const head = new THREE.Mesh(headGeom, stone);
          head.position.y = 0.76;
          head.castShadow = true;
          group.add(head);

          const finialGeom = new THREE.ConeGeometry(0.06, 0.12, 12);
          const finial = new THREE.Mesh(finialGeom, trim);
          finial.position.y = 0.98;
          group.add(finial);
        }
        break;

      case 'r': // ROOK / CASTLE (6-part composite)
        {
          // Base
          const baseGeom = new THREE.CylinderGeometry(0.36, 0.4, 0.14, 28);
          const base = new THREE.Mesh(baseGeom, stone);
          base.position.y = 0.07;
          base.castShadow = true;
          group.add(base);

          // Trim Ring
          const ringGeom = new THREE.TorusGeometry(0.35, 0.025, 12, 32);
          ringGeom.rotateX(Math.PI / 2);
          const ring = new THREE.Mesh(ringGeom, trim);
          ring.position.y = 0.15;
          group.add(ring);

          // Turret Shaft
          const bodyGeom = new THREE.CylinderGeometry(0.28, 0.34, 0.6, 24);
          const body = new THREE.Mesh(bodyGeom, stone);
          body.position.y = 0.45;
          body.castShadow = true;
          group.add(body);

          // Capital molding
          const capGeom = new THREE.CylinderGeometry(0.38, 0.28, 0.16, 24);
          const cap = new THREE.Mesh(capGeom, stone);
          cap.position.y = 0.82;
          cap.castShadow = true;
          group.add(cap);

          // Crenellated fortress battlements (4 notched stone teeth)
          const embrasures = 4;
          for (let i = 0; i < embrasures; i++) {
            const angle = (i * Math.PI * 2) / embrasures;
            const toothGeom = new THREE.BoxGeometry(0.12, 0.18, 0.1);
            const tooth = new THREE.Mesh(toothGeom, trim);
            tooth.position.set(Math.cos(angle) * 0.3, 0.98, Math.sin(angle) * 0.3);
            tooth.rotation.y = -angle;
            tooth.castShadow = true;
            group.add(tooth);
          }

          // Inner Turret Core
          const coreGeom = new THREE.CylinderGeometry(0.24, 0.24, 0.1, 16);
          const core = new THREE.Mesh(coreGeom, stone);
          core.position.y = 0.94;
          group.add(core);
        }
        break;

      case 'n': // KNIGHT / WAR HORSE (6-part composite)
        {
          // Base
          const baseGeom = new THREE.CylinderGeometry(0.35, 0.4, 0.14, 28);
          const base = new THREE.Mesh(baseGeom, stone);
          base.position.y = 0.07;
          base.castShadow = true;
          group.add(base);

          const ringGeom = new THREE.TorusGeometry(0.34, 0.024, 12, 32);
          ringGeom.rotateX(Math.PI / 2);
          const ring = new THREE.Mesh(ringGeom, trim);
          ring.position.y = 0.15;
          group.add(ring);

          // Arched Neck
          const neckGeom = new THREE.CylinderGeometry(0.22, 0.3, 0.55, 18);
          const neck = new THREE.Mesh(neckGeom, stone);
          neck.position.set(0, 0.44, -0.06);
          neck.rotation.x = 0.22;
          neck.castShadow = true;
          group.add(neck);

          // Equine Head / Snout
          const snoutGeom = new THREE.BoxGeometry(0.24, 0.26, 0.44);
          const snout = new THREE.Mesh(snoutGeom, stone);
          snout.position.set(0, 0.72, 0.14);
          snout.rotation.x = -0.32;
          snout.castShadow = true;
          group.add(snout);

          // Carved Gothic Mane
          const maneGeom = new THREE.BoxGeometry(0.08, 0.45, 0.2);
          const mane = new THREE.Mesh(maneGeom, trim);
          mane.position.set(0, 0.62, -0.2);
          mane.rotation.x = 0.35;
          mane.castShadow = true;
          group.add(mane);

          // Ears / Bridle horns
          for (const side of [-1, 1]) {
            const earGeom = new THREE.ConeGeometry(0.05, 0.16, 8);
            const ear = new THREE.Mesh(earGeom, trim);
            ear.position.set(side * 0.1, 0.92, -0.04);
            ear.rotation.z = -side * 0.25;
            ear.castShadow = true;
            group.add(ear);
          }
        }
        break;

      case 'b': // BISHOP (5-part composite)
        {
          const baseGeom = new THREE.CylinderGeometry(0.35, 0.4, 0.14, 28);
          const base = new THREE.Mesh(baseGeom, stone);
          base.position.y = 0.07;
          base.castShadow = true;
          group.add(base);

          const ringGeom = new THREE.TorusGeometry(0.33, 0.024, 12, 32);
          ringGeom.rotateX(Math.PI / 2);
          const ring = new THREE.Mesh(ringGeom, trim);
          ring.position.y = 0.15;
          group.add(ring);

          const bodyGeom = new THREE.CylinderGeometry(0.22, 0.32, 0.68, 20);
          const body = new THREE.Mesh(bodyGeom, stone);
          body.position.y = 0.49;
          body.castShadow = true;
          group.add(body);

          // Mitre Head (Oval sphere with angled notch)
          const mitreGeom = new THREE.SphereGeometry(0.24, 24, 20);
          mitreGeom.scale(1.0, 1.35, 1.0);
          const mitre = new THREE.Mesh(mitreGeom, stone);
          mitre.position.y = 0.96;
          mitre.castShadow = true;
          group.add(mitre);

          // Bishop's Cleft Cut (gold accent bar)
          const slashGeom = new THREE.BoxGeometry(0.05, 0.28, 0.32);
          const slash = new THREE.Mesh(slashGeom, trim);
          slash.position.set(0.08, 0.98, 0);
          slash.rotation.z = 0.4;
          group.add(slash);

          // Apex Cross Finial
          const crossGeom = new THREE.SphereGeometry(0.07, 16, 16);
          const cross = new THREE.Mesh(crossGeom, trim);
          cross.position.y = 1.32;
          group.add(cross);
        }
        break;

      case 'q': // QUEEN (7-part composite)
        {
          const baseGeom = new THREE.CylinderGeometry(0.38, 0.44, 0.15, 32);
          const base = new THREE.Mesh(baseGeom, stone);
          base.position.y = 0.075;
          base.castShadow = true;
          group.add(base);

          const ringGeom = new THREE.TorusGeometry(0.36, 0.03, 12, 32);
          ringGeom.rotateX(Math.PI / 2);
          const ring = new THREE.Mesh(ringGeom, trim);
          ring.position.y = 0.16;
          group.add(ring);

          // Fluted gown
          const bodyGeom = new THREE.CylinderGeometry(0.24, 0.34, 0.85, 24);
          const body = new THREE.Mesh(bodyGeom, stone);
          body.position.y = 0.58;
          body.castShadow = true;
          group.add(body);

          const collarGeom = new THREE.TorusGeometry(0.25, 0.035, 12, 32);
          collarGeom.rotateX(Math.PI / 2);
          const collar = new THREE.Mesh(collarGeom, trim);
          collar.position.y = 1.02;
          group.add(collar);

          // Flared Coronet Base
          const crownBaseGeom = new THREE.CylinderGeometry(0.32, 0.24, 0.22, 24);
          const crownBase = new THREE.Mesh(crownBaseGeom, stone);
          crownBase.position.y = 1.15;
          crownBase.castShadow = true;
          group.add(crownBase);

          // 8 Crown Points with Jewels
          for (let i = 0; i < 8; i++) {
            const angle = (i * Math.PI * 2) / 8;
            const ptGeom = new THREE.ConeGeometry(0.04, 0.12, 8);
            const pt = new THREE.Mesh(ptGeom, trim);
            pt.position.set(Math.cos(angle) * 0.3, 1.28, Math.sin(angle) * 0.3);
            pt.rotation.z = -Math.cos(angle) * 0.3;
            pt.rotation.x = Math.sin(angle) * 0.3;
            group.add(pt);
          }

          // Central Queen Jewel Orb
          const orbGeom = new THREE.SphereGeometry(0.12, 20, 20);
          const orb = new THREE.Mesh(orbGeom, trim);
          orb.position.y = 1.34;
          orb.castShadow = true;
          group.add(orb);
        }
        break;

      case 'k': // KING (7-part composite)
        {
          const baseGeom = new THREE.CylinderGeometry(0.4, 0.46, 0.16, 32);
          const base = new THREE.Mesh(baseGeom, stone);
          base.position.y = 0.08;
          base.castShadow = true;
          group.add(base);

          const ringGeom = new THREE.TorusGeometry(0.38, 0.032, 12, 32);
          ringGeom.rotateX(Math.PI / 2);
          const ring = new THREE.Mesh(ringGeom, trim);
          ring.position.y = 0.17;
          group.add(ring);

          // Regal Column
          const bodyGeom = new THREE.CylinderGeometry(0.26, 0.36, 0.95, 24);
          const body = new THREE.Mesh(bodyGeom, stone);
          body.position.y = 0.65;
          body.castShadow = true;
          group.add(body);

          const capitalGeom = new THREE.CylinderGeometry(0.36, 0.26, 0.22, 24);
          const capital = new THREE.Mesh(capitalGeom, stone);
          capital.position.y = 1.18;
          capital.castShadow = true;
          group.add(capital);

          // Imperial Crown Base
          const crownRimGeom = new THREE.TorusGeometry(0.35, 0.035, 12, 32);
          crownRimGeom.rotateX(Math.PI / 2);
          const crownRim = new THREE.Mesh(crownRimGeom, trim);
          crownRim.position.y = 1.3;
          group.add(crownRim);

          // Gothic Fleur/Arches
          const archGeom = new THREE.TorusGeometry(0.26, 0.03, 12, 24, Math.PI);
          const arch1 = new THREE.Mesh(archGeom, stone);
          arch1.position.y = 1.35;
          group.add(arch1);

          const arch2 = new THREE.Mesh(archGeom, stone);
          arch2.position.y = 1.35;
          arch2.rotation.y = Math.PI / 2;
          group.add(arch2);

          // Majestic Cross Pattée Finial
          const crossVGeom = new THREE.BoxGeometry(0.08, 0.28, 0.06);
          const crossV = new THREE.Mesh(crossVGeom, trim);
          crossV.position.y = 1.62;
          group.add(crossV);

          const crossHGeom = new THREE.BoxGeometry(0.22, 0.08, 0.06);
          const crossH = new THREE.Mesh(crossHGeom, trim);
          crossH.position.y = 1.66;
          group.add(crossH);
        }
        break;
    }

    // Orient Black pieces towards White (rotate 180 degrees)
    if (color === 'b') {
      group.rotation.y = Math.PI;
    }

    group.userData = {
      pieceType: type,
      pieceColor: color,
    };

    return group;
  }
}
