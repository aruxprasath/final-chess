import * as THREE from 'three';
import { sound } from '../logic/audioSynth';
import { PieceType } from '../types/chess';

export interface StoneShard {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  angularVelocity: THREE.Vector3;
  bounces: number;
  life: number;
  maxLife: number;
}

export interface ShockwaveRing {
  mesh: THREE.Mesh;
  progress: number;
  maxRadius: number;
}

export class CaptureCombatManager {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private shards: StoneShard[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private flashLight: THREE.PointLight | null = null;
  private flashDuration: number = 0;

  // Camera Shake state
  private cameraShakeIntensity: number = 0;
  private cameraShakeDuration: number = 0;
  private cameraShakeElapsed: number = 0;
  private cameraOriginalPos: THREE.Vector3 = new THREE.Vector3();

  // Active combat sequence promise tracker
  public isCombatActive: boolean = false;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.scene = scene;
    this.camera = camera;
    this.setupFlashLight();
  }

  private setupFlashLight() {
    this.flashLight = new THREE.PointLight(0xffeedd, 0, 15, 1.8);
    this.scene.add(this.flashLight);
  }

  public triggerCameraShake(intensity: number = 0.35, duration: number = 0.45) {
    this.cameraShakeIntensity = intensity;
    this.cameraShakeDuration = duration;
    this.cameraShakeElapsed = 0;
    this.cameraOriginalPos.copy(this.camera.position);
  }

  // Choreographed Multi-Phase Cinematic Melee Combat Animation
  public async animateCaptureSequence(
    attackerMesh: THREE.Group,
    defenderMesh: THREE.Group,
    attackerPieceType: PieceType,
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    onImpactCallback: () => void
  ): Promise<void> {
    this.isCombatActive = true;

    // Phase 1: Action Camera Target Position & Stalking Approach
    const combatDir = new THREE.Vector3().subVectors(toPos, fromPos).normalize();
    const approachTarget = new THREE.Vector3().lerpVectors(fromPos, toPos, 0.76);

    // Audio: Heavy stone dragging sound
    sound.playStoneDrag();

    // 1. Approach Phase (420ms): Attacker slides boldly towards defender
    const approachStart = performance.now();
    const approachDuration = 420;

    await new Promise<void>((resolve) => {
      const stepApproach = () => {
        const elapsed = performance.now() - approachStart;
        const progress = Math.min(1.0, elapsed / approachDuration);
        // Smooth aggressive acceleration
        const ease = Math.pow(progress, 1.5);
        attackerMesh.position.lerpVectors(fromPos, approachTarget, ease);

        if (progress < 1.0) {
          requestAnimationFrame(stepApproach);
        } else {
          resolve();
        }
      };
      stepApproach();
    });

    // Phase 2: Dramatic Wind-up & Tailored Strike (320ms)
    const strikeStart = performance.now();
    const strikeDuration = 320;

    await new Promise<void>((resolve) => {
      const stepStrike = () => {
        const elapsed = performance.now() - strikeStart;
        const progress = Math.min(1.0, elapsed / strikeDuration);

        if (progress < 0.4) {
          // Wind-up: tilt back, elevate slightly
          const windProgress = progress / 0.4;
          attackerMesh.position.y = 0.04 + Math.sin(windProgress * Math.PI * 0.5) * 0.32;
          attackerMesh.rotation.x = -combatDir.z * 0.28 * windProgress;
          attackerMesh.rotation.z = combatDir.x * 0.28 * windProgress;
        } else {
          // Lunge & Slam forward directly into defender!
          const lungeProgress = (progress - 0.4) / 0.6;
          const snapEase = Math.pow(lungeProgress, 3);
          attackerMesh.position.lerpVectors(approachTarget, toPos, snapEase);
          // Restore rotation
          attackerMesh.rotation.x = 0;
          attackerMesh.rotation.z = 0;
        }

        if (progress < 1.0) {
          requestAnimationFrame(stepStrike);
        } else {
          resolve();
        }
      };
      stepStrike();
    });

    // Phase 3: THE MILLISECOND OF IMPACT!
    // 1. Audio synthesis: Melee strike + stone explosion boom
    sound.playMeleeImpact(attackerPieceType);
    sound.playStoneShatter();

    // 2. Camera Shake
    this.triggerCameraShake(attackerPieceType === 'r' || attackerPieceType === 'q' ? 0.45 : 0.32, 0.5);

    // 3. Impact Flash Light at confrontation point
    if (this.flashLight) {
      this.flashLight.position.copy(toPos);
      this.flashLight.position.y = 0.8;
      this.flashLight.intensity = 8.0;
      this.flashDuration = 0.22;
    }

    // 4. Expanding Shockwave Ring
    this.spawnShockwave(toPos);

    // 5. Hide defending piece instantly
    defenderMesh.visible = false;
    onImpactCallback();

    // 6. Spawn 35-45 Voronoi / Stone Shatter Debris Shards
    this.spawnStoneShatterDebris(toPos, defenderMesh);

    // Phase 4: Attacker settles onto the conquered square with weight
    const settleStart = performance.now();
    const settleDuration = 280;

    await new Promise<void>((resolve) => {
      const stepSettle = () => {
        const elapsed = performance.now() - settleStart;
        const progress = Math.min(1.0, elapsed / settleDuration);
        const settleY = 0.04 + Math.sin(progress * Math.PI) * 0.08 * (1 - progress);
        attackerMesh.position.set(toPos.x, settleY, toPos.z);

        if (progress < 1.0) {
          requestAnimationFrame(stepSettle);
        } else {
          attackerMesh.position.set(toPos.x, 0.04, toPos.z);
          resolve();
        }
      };
      stepSettle();
    });

    this.isCombatActive = false;
  }

  // Spawn Voronoi / Stone Shatter debris with floor bounce physics
  private spawnStoneShatterDebris(center: THREE.Vector3, defenderMesh: THREE.Group) {
    const isWhite = defenderMesh.userData.pieceColor === 'w';
    const stoneColor = isWhite ? 0xede6d6 : 0x1f242e;
    const trimColor = isWhite ? 0xd4af37 : 0x8b1a1a;

    const shardCount = Math.floor(35 + Math.random() * 12);

    for (let i = 0; i < shardCount; i++) {
      // Varied jagged geometries for broken stone chunks
      const size = 0.06 + Math.random() * 0.12;
      const geom = Math.random() > 0.4
        ? new THREE.DodecahedronGeometry(size, 0)
        : new THREE.BoxGeometry(size * 1.2, size * 0.8, size * 0.9);

      const isTrimShard = Math.random() < 0.28;
      const mat = new THREE.MeshStandardMaterial({
        color: isTrimShard ? trimColor : stoneColor,
        roughness: isTrimShard ? 0.25 : 0.55,
        metalness: isTrimShard ? 0.8 : 0.2,
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(
        center.x + (Math.random() - 0.5) * 0.35,
        0.35 + Math.random() * 0.7,
        center.z + (Math.random() - 0.5) * 0.35
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Radial explosive trajectory + upward impulse
      const angle = Math.random() * Math.PI * 2;
      const horizontalSpeed = 2.4 + Math.random() * 3.8;
      const upwardSpeed = 4.2 + Math.random() * 5.5;

      const velocity = new THREE.Vector3(
        Math.cos(angle) * horizontalSpeed,
        upwardSpeed,
        Math.sin(angle) * horizontalSpeed
      );

      const angularVelocity = new THREE.Vector3(
        (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 18
      );

      this.scene.add(mesh);
      this.shards.push({
        mesh,
        velocity,
        angularVelocity,
        bounces: 0,
        life: 0,
        maxLife: 2.2 + Math.random() * 0.8,
      });
    }
  }

  // Expanding shockwave ring on the tile floor
  private spawnShockwave(pos: THREE.Vector3) {
    const ringGeom = new THREE.RingGeometry(0.1, 0.24, 32);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffdd88,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.position.set(pos.x, 0.05, pos.z);
    this.scene.add(ring);
    this.shockwaves.push({
      mesh: ring,
      progress: 0,
      maxRadius: 2.8,
    });
  }

  // Update physical simulation per frame
  public update(delta: number) {
    // 1. Flash light decay
    if (this.flashDuration > 0 && this.flashLight) {
      this.flashDuration -= delta;
      this.flashLight.intensity = Math.max(0, this.flashDuration / 0.22) * 8.0;
    }

    // 2. Camera Shake Update
    if (this.cameraShakeDuration > 0) {
      this.cameraShakeElapsed += delta;
      const decay = 1.0 - Math.min(1.0, this.cameraShakeElapsed / this.cameraShakeDuration);
      if (decay > 0) {
        const shake = this.cameraShakeIntensity * decay;
        this.camera.position.x = this.cameraOriginalPos.x + (Math.random() - 0.5) * shake;
        this.camera.position.y = this.cameraOriginalPos.y + (Math.random() - 0.5) * shake;
        this.camera.position.z = this.cameraOriginalPos.z + (Math.random() - 0.5) * shake;
      } else {
        this.camera.position.copy(this.cameraOriginalPos);
        this.cameraShakeDuration = 0;
      }
    }

    // 3. Shockwave Rings Expansion
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.progress += delta * 3.2;
      const scale = 1.0 + sw.progress * sw.maxRadius;
      sw.mesh.scale.set(scale, 1, scale);
      const mat = sw.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1.0 - sw.progress);

      if (sw.progress >= 1.0) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        mat.dispose();
        this.shockwaves.splice(i, 1);
      }
    }

    // 4. Stone Shards Physics (Gravity -26 u/s², Floor Bounces with restitution & friction)
    const gravity = -26.0;
    const floorY = 0.04;

    for (let i = this.shards.length - 1; i >= 0; i--) {
      const shard = this.shards[i];
      shard.life += delta;

      // Apply gravity
      shard.velocity.y += gravity * delta;

      // Update position
      shard.mesh.position.x += shard.velocity.x * delta;
      shard.mesh.position.y += shard.velocity.y * delta;
      shard.mesh.position.z += shard.velocity.z * delta;

      // Rotate
      shard.mesh.rotation.x += shard.angularVelocity.x * delta;
      shard.mesh.rotation.y += shard.angularVelocity.y * delta;
      shard.mesh.rotation.z += shard.angularVelocity.z * delta;

      // Floor Bounce Collision
      if (shard.mesh.position.y <= floorY) {
        shard.mesh.position.y = floorY;
        shard.bounces++;
        // Restitution bounce & friction dampening
        shard.velocity.y = -shard.velocity.y * 0.42;
        shard.velocity.x *= 0.68;
        shard.velocity.z *= 0.68;
        shard.angularVelocity.multiplyScalar(0.7);
      }

      // Fade out towards end of life
      if (shard.life > shard.maxLife - 0.6) {
        const mat = shard.mesh.material as THREE.MeshStandardMaterial;
        mat.transparent = true;
        mat.opacity = Math.max(0, (shard.maxLife - shard.life) / 0.6);
      }

      // Cleanup
      if (shard.life >= shard.maxLife) {
        this.scene.remove(shard.mesh);
        shard.mesh.geometry.dispose();
        (shard.mesh.material as THREE.Material).dispose();
        this.shards.splice(i, 1);
      }
    }
  }

  public dispose() {
    this.shards.forEach(s => {
      this.scene.remove(s.mesh);
      s.mesh.geometry.dispose();
      (s.mesh.material as THREE.Material).dispose();
    });
    this.shards = [];
    this.shockwaves.forEach(sw => {
      this.scene.remove(sw.mesh);
      sw.mesh.geometry.dispose();
      (sw.mesh.material as THREE.Material).dispose();
    });
    this.shockwaves = [];
  }
}
