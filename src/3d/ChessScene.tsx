import React, { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BoardCoord, Move, PieceColor } from '../types/chess';
import { ChessEngine } from '../logic/chessEngine';
import { CathedralEnvironment } from './cathedralEnvironment';
import { PieceMeshFactory } from './pieceGeometries';
import { CaptureCombatManager } from './captureCombatManager';
import { sound } from '../logic/audioSynth';

interface ChessSceneProps {
  engine: ChessEngine;
  playerColor: PieceColor;
  theme: 'sanctum' | 'blood_moon' | 'frozen_cathedral' | 'golden_citadel';
  cameraPreset: 'player_w' | 'player_b' | 'overhead' | 'side' | 'cinematic';
  selectedCoord: BoardCoord | null;
  legalMoves: Move[];
  lastMove: Move | null;
  onTileClick: (coord: BoardCoord) => void;
  isCombatActive: boolean;
  setIsCombatActive: (active: boolean) => void;
  onMoveComplete?: () => void;
}

export const ChessScene: React.FC<ChessSceneProps> = ({
  engine,
  playerColor,
  theme,
  cameraPreset,
  selectedCoord,
  legalMoves,
  lastMove,
  onTileClick,
  isCombatActive,
  setIsCombatActive,
  onMoveComplete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const environmentRef = useRef<CathedralEnvironment | null>(null);
  const combatManagerRef = useRef<CaptureCombatManager | null>(null);
  const pieceFactoryRef = useRef<PieceMeshFactory | null>(null);

  // Mesh registries
  // 8x8 array storing currently alive piece meshes
  const pieceMeshes = useRef<(THREE.Group | null)[][]>(
    Array(8).fill(null).map(() => Array(8).fill(null))
  );

  // Visual highlight rings & markers
  const highlightGroup = useRef<THREE.Group>(new THREE.Group());
  const checkMarkerRef = useRef<THREE.Mesh | null>(null);

  // Camera transition targets
  const targetCamPos = useRef<THREE.Vector3>(new THREE.Vector3(0, 7.5, 7.5));
  const targetLookAt = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const isTransitioningCam = useRef<boolean>(false);

  // Board coordinate helper: row (0..7), col (0..7) -> 3D position (x, y, z)
  const getTileWorldPos = useCallback((row: number, col: number): THREE.Vector3 => {
    return new THREE.Vector3(col - 3.5, 0.08, row - 3.5);
  }, []);

  // Update camera preset coordinates
  useEffect(() => {
    switch (cameraPreset) {
      case 'player_w':
        targetCamPos.current.set(0, 7.5, 7.5);
        targetLookAt.current.set(0, 0, 0);
        break;
      case 'player_b':
        targetCamPos.current.set(0, 7.5, -7.5);
        targetLookAt.current.set(0, 0, 0);
        break;
      case 'overhead':
        targetCamPos.current.set(0, 11.2, 0.01);
        targetLookAt.current.set(0, 0, 0);
        break;
      case 'side':
        targetCamPos.current.set(9.5, 5.5, 0);
        targetLookAt.current.set(0, 0, 0);
        break;
      case 'cinematic':
        targetCamPos.current.set(7.5, 4.2, 7.5);
        targetLookAt.current.set(0, 0.3, 0);
        break;
    }
    isTransitioningCam.current = true;
  }, [cameraPreset]);

  // Synchronize 3D piece models with chess board state
  const syncBoardMeshes = useCallback(() => {
    if (!sceneRef.current || !pieceFactoryRef.current) return;
    const scene = sceneRef.current;
    const factory = pieceFactoryRef.current;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = engine.board[r][c];
        const existingMesh = pieceMeshes.current[r][c];

        if (!piece) {
          if (existingMesh) {
            scene.remove(existingMesh);
            pieceMeshes.current[r][c] = null;
          }
        } else {
          // Check if existing mesh matches piece
          const needNewMesh =
            !existingMesh ||
            existingMesh.userData.pieceType !== piece.type ||
            existingMesh.userData.pieceColor !== piece.color;

          if (needNewMesh) {
            if (existingMesh) {
              scene.remove(existingMesh);
            }
            const newMesh = factory.createPieceMesh(piece.type, piece.color);
            const pos = getTileWorldPos(r, c);
            newMesh.position.copy(pos);
            scene.add(newMesh);
            pieceMeshes.current[r][c] = newMesh;
          } else {
            // Ensure visible and positioned correctly
            existingMesh.visible = true;
            const targetPos = getTileWorldPos(r, c);
            existingMesh.position.copy(targetPos);
          }
        }
      }
    }
  }, [engine, getTileWorldPos]);

  // Handle Animated Move Execution (Smooth sliding or Epic Cinematic Combat Capture)
  const executeVisualMove = useCallback(
    async (move: Move) => {
      const { from, to, captured } = move;
      const attackerMesh = pieceMeshes.current[from.row][from.col];
      const defenderMesh = pieceMeshes.current[to.row][to.col];
      const fromPos = getTileWorldPos(from.row, from.col);
      const toPos = getTileWorldPos(to.row, to.col);

      if (!attackerMesh) {
        syncBoardMeshes();
        return;
      }

      // Check if this is a capture or en-passant capture
      let effectiveDefender = defenderMesh;
      if (move.isEnPassant && !effectiveDefender) {
        effectiveDefender = pieceMeshes.current[from.row][to.col];
      }

      if (captured && effectiveDefender && combatManagerRef.current) {
        // --- CINEMATIC MELEE COMBAT SEQUENCE ---
        setIsCombatActive(true);

        // Run full choreographed strike + stone shatter debris physics
        await combatManagerRef.current.animateCaptureSequence(
          attackerMesh,
          effectiveDefender,
          move.piece,
          fromPos,
          toPos,
          () => {
            // On instant of impact: clear defender from tracking
            if (move.isEnPassant) {
              pieceMeshes.current[from.row][to.col] = null;
            } else {
              pieceMeshes.current[to.row][to.col] = null;
            }
          }
        );

        // Update attacker index
        pieceMeshes.current[to.row][to.col] = attackerMesh;
        pieceMeshes.current[from.row][from.col] = null;

        // Check for promotion
        if (move.promotion && pieceFactoryRef.current && sceneRef.current) {
          sceneRef.current.remove(attackerMesh);
          const promotedMesh = pieceFactoryRef.current.createPieceMesh(move.promotion, move.color);
          promotedMesh.position.copy(toPos);
          sceneRef.current.add(promotedMesh);
          pieceMeshes.current[to.row][to.col] = promotedMesh;
        }

        setIsCombatActive(false);
      } else {
        // --- PEACEFUL MOVE: SMOOTH HEAVY GLIDE ---
        sound.playMove();

        const moveStart = performance.now();
        const duration = 260; // 260ms smooth glide

        await new Promise<void>((resolve) => {
          const step = () => {
            const elapsed = performance.now() - moveStart;
            const progress = Math.min(1.0, elapsed / duration);
            const ease = 0.5 - Math.cos(progress * Math.PI) * 0.5;

            // Slight vertical arc while lifting
            const arcY = 0.08 + Math.sin(progress * Math.PI) * 0.22;
            attackerMesh.position.lerpVectors(fromPos, toPos, ease);
            attackerMesh.position.y = arcY;

            if (progress < 1.0) {
              requestAnimationFrame(step);
            } else {
              attackerMesh.position.copy(toPos);
              resolve();
            }
          };
          step();
        });

        // Castling rook glide
        if (move.isCastling) {
          const isKingside = move.isCastling === 'kingside';
          const rRow = from.row;
          const rookFromCol = isKingside ? 7 : 0;
          const rookToCol = isKingside ? 5 : 3;
          const rookMesh = pieceMeshes.current[rRow][rookFromCol];
          if (rookMesh) {
            const rFromPos = getTileWorldPos(rRow, rookFromCol);
            const rToPos = getTileWorldPos(rRow, rookToCol);
            rookMesh.position.copy(rToPos);
            pieceMeshes.current[rRow][rookToCol] = rookMesh;
            pieceMeshes.current[rRow][rookFromCol] = null;
          }
        }

        // Check for promotion
        if (move.promotion && pieceFactoryRef.current && sceneRef.current) {
          sceneRef.current.remove(attackerMesh);
          const promotedMesh = pieceFactoryRef.current.createPieceMesh(move.promotion, move.color);
          promotedMesh.position.copy(toPos);
          sceneRef.current.add(promotedMesh);
          pieceMeshes.current[to.row][to.col] = promotedMesh;
        } else {
          pieceMeshes.current[to.row][to.col] = attackerMesh;
        }
        pieceMeshes.current[from.row][from.col] = null;
      }

      syncBoardMeshes();
      if (onMoveComplete) onMoveComplete();
    },
    [getTileWorldPos, setIsCombatActive, syncBoardMeshes, onMoveComplete]
  );

  // Trigger move animation whenever lastMove changes
  const prevLastMoveRef = useRef<Move | null>(null);
  useEffect(() => {
    if (lastMove && lastMove !== prevLastMoveRef.current) {
      prevLastMoveRef.current = lastMove;
      executeVisualMove(lastMove);
    }
  }, [lastMove, executeVisualMove]);

  // Setup Three.js scene, environment, lights, and render loop
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    const initialCamY = playerColor === 'w' ? 7.5 : 7.5;
    const initialCamZ = playerColor === 'w' ? 7.5 : -7.5;
    camera.position.set(0, initialCamY, initialCamZ);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // 3. Renderer with ACESFilmicToneMapping & PCFSoftShadowMap
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.04; // Don't go underneath floor
    controls.minDistance = 3.8;
    controls.maxDistance = 20.0;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // 5. Build Cathedral Environment
    const env = new CathedralEnvironment(scene, theme);
    environmentRef.current = env;

    // 6. Managers
    const combat = new CaptureCombatManager(scene, camera);
    combatManagerRef.current = combat;
    const factory = new PieceMeshFactory();
    pieceFactoryRef.current = factory;

    // 7. Add Highlight Rings Group
    scene.add(highlightGroup.current);

    // Initial Piece Meshes Setup
    syncBoardMeshes();

    // 8. Animation & Render Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      // Update torch flame meshes, flicker lights, and rising ember particles
      if (environmentRef.current) {
        environmentRef.current.update(time, delta);
      }

      // Update stone shatter debris physics & camera shake
      if (combatManagerRef.current) {
        combatManagerRef.current.update(delta);
      }

      // Smooth camera preset lerp
      if (isTransitioningCam.current && controlsRef.current) {
        camera.position.lerp(targetCamPos.current, 0.08);
        controlsRef.current.target.lerp(targetLookAt.current, 0.08);
        if (camera.position.distanceTo(targetCamPos.current) < 0.05) {
          isTransitioningCam.current = false;
        }
      }

      // Pulse highlights
      highlightGroup.current.children.forEach((child) => {
        if (child.userData.isCaptureRing) {
          const s = 1.0 + Math.sin(time * 8) * 0.08;
          child.scale.set(s, 1, s);
        }
      });

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    // Resize Observer
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      if (combatManagerRef.current) {
        combatManagerRef.current.dispose();
      }
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [theme, syncBoardMeshes, playerColor]);

  // Update Highlight Rings for Selected Tile & Legal Moves
  useEffect(() => {
    const group = highlightGroup.current;
    // Clear previous rings
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
    }

    // 1. Highlight Selected Tile (Warm Amber Glow)
    if (selectedCoord) {
      const selGeom = new THREE.RingGeometry(0.32, 0.46, 32);
      selGeom.rotateX(-Math.PI / 2);
      const selMat = new THREE.MeshBasicMaterial({
        color: 0xdfb76c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const selRing = new THREE.Mesh(selGeom, selMat);
      selRing.position.set(selectedCoord.col - 3.5, 0.085, selectedCoord.row - 3.5);
      group.add(selRing);
    }

    // 2. Highlight Legal Moves
    legalMoves.forEach((move) => {
      const isCapture = !!move.captured || !!move.isEnPassant;
      const x = move.to.col - 3.5;
      const z = move.to.row - 3.5;

      if (isCapture) {
        // Pulsing Crimson Target Ring for Captures
        const capGeom = new THREE.RingGeometry(0.36, 0.47, 32);
        capGeom.rotateX(-Math.PI / 2);
        const capMat = new THREE.MeshBasicMaterial({
          color: 0xff2a42,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
        });
        const capRing = new THREE.Mesh(capGeom, capMat);
        capRing.position.set(x, 0.086, z);
        capRing.userData = { isCaptureRing: true };
        group.add(capRing);
      } else {
        // Cyan Arcane Disc for Peaceful Moves
        const dotGeom = new THREE.CircleGeometry(0.14, 24);
        dotGeom.rotateX(-Math.PI / 2);
        const dotMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75,
        });
        const dot = new THREE.Mesh(dotGeom, dotMat);
        dot.position.set(x, 0.086, z);
        group.add(dot);
      }
    });

    // 3. King in Check Marker (Vivid Red Warning Flare)
    if (engine.gameState === 'check' || engine.gameState === 'checkmate') {
      const kingPos = engine.findKing(engine.turn);
      if (kingPos) {
        const checkGeom = new THREE.RingGeometry(0.42, 0.52, 32);
        checkGeom.rotateX(-Math.PI / 2);
        const checkMat = new THREE.MeshBasicMaterial({
          color: 0xff002b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
        });
        const checkRing = new THREE.Mesh(checkGeom, checkMat);
        checkRing.position.set(kingPos.col - 3.5, 0.087, kingPos.row - 3.5);
        checkRing.userData = { isCaptureRing: true };
        group.add(checkRing);
      }
    }
  }, [selectedCoord, legalMoves, engine, engine.gameState, engine.turn]);

  // Raycasting Click Interaction on 3D Chessboard
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isCombatActive) return;
    if (!containerRef.current || !cameraRef.current || !sceneRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(x, y), cameraRef.current);

    // Raycast against ground plane (y = 0.04)
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.04);
    const targetPoint = new THREE.Vector3();
    const hit = raycaster.ray.intersectPlane(plane, targetPoint);

    if (hit) {
      // Calculate row & col from world coordinate
      const col = Math.round(targetPoint.x + 3.5);
      const row = Math.round(targetPoint.z + 3.5);

      if (row >= 0 && row < 8 && col >= 0 && col < 8) {
        onTileClick({ row, col });
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full cursor-grab active:cursor-grabbing select-none overflow-hidden"
      onPointerDown={handlePointerDown}
    >
      {/* Action Camera Indicator Banner when active */}
      {isCombatActive && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-5 py-2 rounded-full bg-red-950/80 border border-red-500/60 backdrop-blur-md shadow-[0_0_25px_rgba(255,40,40,0.5)] animate-pulse">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_#ff2a42]" />
          <span className="font-['Cinzel'] text-xs font-bold tracking-widest text-red-200 uppercase">
            Combat Cutaway Active
          </span>
        </div>
      )}
    </div>
  );
};
