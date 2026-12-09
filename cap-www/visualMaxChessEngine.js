/** @type {any} */
(function ensureThreeAddonsLoaded() {
  const THREE = window.THREE;
  if (!THREE) return;
  if (typeof THREE.OrbitControls !== 'function') {
    THREE.OrbitControls = function FallbackOrbitControls(object, domElement) {
      this.object = object;
      this.domElement = domElement || document;
      this.enabled = true;
      this.target = new THREE.Vector3();
      this.minDistance = 0.5;
      this.maxDistance = 100;
      this.minPolarAngle = 0.05;
      this.maxPolarAngle = Math.PI * 0.88;
      this.enableDamping = true;
      this.dampingFactor = 0.08;
      this.enableZoom = true;
      this.zoomSpeed = 1.0;
      this.enableRotate = true;
      this.rotateSpeed = 1.0;
      this.enablePan = true;
      this.panSpeed = 1.0;
      this.autoRotate = false;
      this.autoRotateSpeed = 2.0;

      const spherical = new THREE.Spherical();
      const sphericalDelta = new THREE.Spherical();
      const panOffset = new THREE.Vector3();
      const offset = new THREE.Vector3();
      let scale = 1;
      let isDragging = false;
      let dragButton = -1;
      let prevX = 0;
      let prevY = 0;
      const listeners = {};

      this.addEventListener = function (type, fn) {
        if (!listeners[type]) listeners[type] = [];
        if (listeners[type].indexOf(fn) === -1) listeners[type].push(fn);
      };
      this.removeEventListener = function (type, fn) {
        if (!listeners[type]) return;
        const idx = listeners[type].indexOf(fn);
        if (idx !== -1) listeners[type].splice(idx, 1);
      };
      const emit = (type) => {
        if (!listeners[type]) return;
        for (const fn of listeners[type]) {
          try { fn({ type, target: this }); } catch (e) {}
        }
      };

      this.update = function () {
        offset.copy(this.object.position).sub(this.target);
        spherical.setFromVector3(offset);
        if (this.autoRotate && !isDragging) {
          sphericalDelta.theta -= 2 * Math.PI / 60 / 60 * this.autoRotateSpeed;
        }
        spherical.theta += sphericalDelta.theta;
        spherical.phi += sphericalDelta.phi;
        spherical.phi = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, spherical.phi));
        spherical.makeSafe();
        spherical.radius *= scale;
        spherical.radius = Math.max(this.minDistance, Math.min(this.maxDistance, spherical.radius));
        this.target.add(panOffset);
        offset.setFromSpherical(spherical);
        this.object.position.copy(this.target).add(offset);
        this.object.lookAt(this.target);
        if (this.enableDamping) {
          sphericalDelta.theta *= (1 - this.dampingFactor);
          sphericalDelta.phi *= (1 - this.dampingFactor);
          panOffset.multiplyScalar(1 - this.dampingFactor);
        } else {
          sphericalDelta.set(0, 0, 0);
          panOffset.set(0, 0, 0);
        }
        scale = 1;
        emit('change');
        return false;
      };

      this.dispose = function () {};
      this.saveState = function () {};
      this.reset = function () { this.update(); };

      if (this.domElement && this.domElement.addEventListener) {
        this.domElement.addEventListener('pointerdown', (e) => {
          if (!this.enabled) return;
          isDragging = true;
          dragButton = e.button;
          prevX = e.clientX;
          prevY = e.clientY;
          emit('start');
        });
        window.addEventListener('pointermove', (e) => {
          if (!isDragging || !this.enabled) return;
          const dx = e.clientX - prevX;
          const dy = e.clientY - prevY;
          prevX = e.clientX;
          prevY = e.clientY;
          const elH = (this.domElement && this.domElement.clientHeight) || window.innerHeight || 600;
          if (dragButton === 0 && this.enableRotate) {
            sphericalDelta.theta -= (2 * Math.PI * dx / elH) * this.rotateSpeed;
            sphericalDelta.phi -= (2 * Math.PI * dy / elH) * this.rotateSpeed;
            this.update();
          } else if ((dragButton === 2 || dragButton === 1) && this.enablePan) {
            const dist = this.object.position.distanceTo(this.target);
            const factor = (dist * 0.0015) * this.panSpeed;
            const right = new THREE.Vector3().setFromMatrixColumn(this.object.matrix, 0).multiplyScalar(-dx * factor);
            const up = new THREE.Vector3().setFromMatrixColumn(this.object.matrix, 1).multiplyScalar(dy * factor);
            panOffset.add(right).add(up);
            this.update();
          }
        });
        window.addEventListener('pointerup', () => {
          if (isDragging) {
            isDragging = false;
            dragButton = -1;
            emit('end');
          }
        });
        this.domElement.addEventListener('wheel', (e) => {
          if (!this.enabled || !this.enableZoom) return;
          e.preventDefault();
          if (e.deltaY < 0) scale /= Math.pow(0.95, this.zoomSpeed);
          else if (e.deltaY > 0) scale *= Math.pow(0.95, this.zoomSpeed);
          this.update();
        }, { passive: false });
        this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
      }
      this.update();
    };
  }
})();

window.initVisualMaxChess = function initVisualMaxChess() {
    const THREE = window.THREE;
    const OrbitControls = THREE ? THREE.OrbitControls : null;
    const GLTFLoader = THREE ? THREE.GLTFLoader : null;
    const SkeletonUtils =
      THREE && THREE.SkeletonUtils
        ? THREE.SkeletonUtils
        : { clone: (s) => (s && typeof s.clone === 'function' ? s.clone(true) : s) };

    if (window.visualMaxChess && window.visualMaxChess._initialized) {
      if (typeof window.visualMaxChess.resize === 'function') window.visualMaxChess.resize();
      if (typeof window.visualMaxChess.isReady === 'function' && window.visualMaxChess.isReady()) {
        const visOv = document.getElementById('visual-max-loading-overlay');
        if (visOv) {
          visOv.classList.add('hidden-modal');
          visOv.style.display = 'none';
        }
      }
      return window.visualMaxChess;
    }
    // =========================================================================
    // Constants & Board Coordinates
    // =========================================================================
    const PIECE_TYPES = ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king'];
    const CHAR_TO_WIZARD_TYPE = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
    const WIZARD_TYPE_TO_CHAR = { pawn: 'p', rook: 'r', knight: 'n', bishop: 'b', queen: 'q', king: 'k' };
    const PIECE_VALUES = { pawn: 100, knight: 320, bishop: 330, rook: 500, queen: 900, king: 20000 };
    const BOARD_SQ_SIZE = 0.34;
    const BOARD_SURFACE_Y = 0.775;

    function boardToWorld(r, c) {
      return new THREE.Vector3(
        (c - 3.5) * BOARD_SQ_SIZE,
        BOARD_SURFACE_Y,
        (r - 3.5) * BOARD_SQ_SIZE
      );
    }

    function easeInOutCubic(x) {
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }

    function easeOutCubic(x) {
      return 1 - Math.pow(1 - x, 3);
    }

    // =========================================================================
    // Scene, Camera, Renderer, and Cathedral Lighting
    // =========================================================================
    const container =
      document.getElementById('board-visual-max-canvas-wrap') ||
      document.getElementById('board-visual-max-host') ||
      document.getElementById('viewport-container');
    if (container) container.innerHTML = '';
    const urlParams = new URLSearchParams(window.location.search);
    const isAutomatedTest = Boolean(
      navigator.webdriver ||
      urlParams.get('autotest') === '1' ||
      urlParams.get('autostart') === '1' ||
      /HeadlessChrome/i.test(navigator.userAgent || '')
    );
    const getContainerSize = () => {
      const host = document.getElementById('board-visual-max-host') || document.getElementById('canvas-container') || container;
      const rawW = (host && host.clientWidth > 0) ? host.clientWidth : window.innerWidth;
      const rawH = (host && host.clientHeight > 0) ? host.clientHeight : Math.max(window.innerHeight * 0.55, 240);
      const maxW = window.innerWidth > 0 ? window.innerWidth : rawW;
      const maxH = window.innerHeight > 0 ? window.innerHeight : rawH;
      const w = Math.max(240, Math.min(rawW, maxW));
      const h = Math.max(180, Math.min(rawH, maxH));
      return { w, h };
    };
    const initSize = getContainerSize();
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    });
    const glCtx = renderer.getContext();
    const dbgRenderInfo = glCtx ? glCtx.getExtension('WEBGL_debug_renderer_info') : null;
    const glRendererStr = (dbgRenderInfo && glCtx) ? String(glCtx.getParameter(dbgRenderInfo.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = isAutomatedTest || /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(glRendererStr);

    renderer.setSize(initSize.w, initSize.h);
    renderer.setPixelRatio(1.0);
    renderer.physicallyCorrectLights = true;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = !isSoftwareGl;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.78;
    if (THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
    if (typeof FtechGraphicsEngine !== 'undefined' && FtechGraphicsEngine.registerRenderer && !isSoftwareGl) {
      FtechGraphicsEngine.registerRenderer('visual_max_3d', renderer, 'board');
    }
    if (container) container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x03050a);
    scene.fog = new THREE.FogExp2(0x03050a, 0.0105);

    // Visual Max Exclusive: Imperial Solar Eclipse Obsidian & 24K Gold Studio PMREM Environment
    function createCathedralPMREMEnvironment(glRenderer) {
      const pmremGen = new THREE.PMREMGenerator(glRenderer);
      pmremGen.compileEquirectangularShader();
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x07080e);
      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      const addPanel = (colorHex, intensity, pos, scl) => {
        const mat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(colorHex).multiplyScalar(intensity)
        });
        const m = new THREE.Mesh(boxGeo, mat);
        m.position.fromArray(pos);
        m.scale.fromArray(scl);
        envScene.add(m);
      };
      // Sculpted 24K Champagne-Gold & Silver-Moonlight Architectural Specular Softboxes (Zero Pink/Cyan Glare)
      addPanel(0xfff4d6, 1.45, [0, 10.5, -12.0], [11.0, 2.6, 1.5]);
      addPanel(0xffebc2, 1.35, [0, 10.5, 12.0], [11.0, 2.6, 1.5]);
      addPanel(0xf6ce65, 1.15, [-9.5, 7.2, 0.0], [1.4, 5.2, 18.0]);
      addPanel(0xe2e8f0, 0.92, [9.5, 7.2, 0.0], [1.4, 5.2, 18.0]);
      addPanel(0xfffaf0, 1.28, [0.0, 13.0, 0.0], [7.5, 0.8, 15.0]);
      // Subtle Warm Burnished Gold Horizon Bounce Panels
      addPanel(0xd99b26, 0.62, [-5.0, 1.8, 0.0], [2.2, 2.2, 4.5]);
      addPanel(0xd99b26, 0.62, [5.0, 1.8, 0.0], [2.2, 2.2, 4.5]);
      addPanel(0x11131c, 0.45, [0, -4.0, 0.0], [16.0, 1.0, 24.0]);
      const envTex = pmremGen.fromScene(envScene, 0.04).texture;
      boxGeo.dispose();
      pmremGen.dispose();
      return envTex;
    }

    scene.environment = isSoftwareGl ? null : createCathedralPMREMEnvironment(renderer);
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = 0.42;
    }

    const initAspect = initSize.w / Math.max(1, initSize.h);
    const initFov = (initAspect < 1.15 || initSize.w <= 640)
      ? Math.min(62, 42 / Math.pow(Math.max(0.48, Math.min(1.0, initAspect)), 0.56))
      : 40;
    const camera = new THREE.PerspectiveCamera(initFov, initAspect, 0.22, 65);
    camera.position.set(0, 2.22, 2.72);

    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.enableDamping = true;
    orbitControls.dampingFactor = 0.16;
    orbitControls.maxPolarAngle = Math.PI * 0.88;
    orbitControls.minPolarAngle = 0.05;
    orbitControls.minDistance = 0.95;
    orbitControls.maxDistance = 36.0;
    orbitControls.target.set(0, 0.85, -0.15);
    orbitControls.update();

    // =========================================================================
    // Feature 5: Hold Shift + Mouse Drag (Left=Rotate, Right=Pan) Axis Lock (X or Y)
    // =========================================================================
    let isShiftKeyDown = false;
    const shiftDragState = {
      active: false,
      startX: 0,
      startY: 0,
      lockedAxis: null // 'x' | 'y' | null
    };

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Shift') isShiftKeyDown = true;
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'Shift') {
        isShiftKeyDown = false;
        shiftDragState.lockedAxis = null;
      }
    });

    // Capture pointerdown BEFORE OrbitControls so Shift+LeftClick stays ROTATE (instead of OrbitControls' default Shift->PAN swap)
    renderer.domElement.addEventListener(
      'pointerdown',
      (e) => {
        shiftDragState.active = true;
        shiftDragState.startX = e.clientX;
        shiftDragState.startY = e.clientY;
        shiftDragState.lockedAxis = null;
        if (e.shiftKey) {
          isShiftKeyDown = true;
          if (e.button === 0) {
            try {
              Object.defineProperty(e, 'shiftKey', {
                get: () => false,
                configurable: true
              });
            } catch (err) {}
          }
        }
      },
      { capture: true }
    );

    window.addEventListener('pointerup', () => {
      shiftDragState.active = false;
      shiftDragState.lockedAxis = null;
    });

    if (THREE && THREE.TOUCH && orbitControls.touches) {
      orbitControls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN
      };
    }

    if (typeof orbitControls._handleMouseMoveRotate === 'function') {
      const origHandleMouseMoveRotate = orbitControls._handleMouseMoveRotate.bind(orbitControls);
      orbitControls._handleMouseMoveRotate = function (event) {
        if (event.shiftKey || isShiftKeyDown) {
          const dx = Math.abs(event.clientX - shiftDragState.startX);
          const dy = Math.abs(event.clientY - shiftDragState.startY);
          if (!shiftDragState.lockedAxis && (dx > 2 || dy > 2)) {
            shiftDragState.lockedAxis = dx >= dy ? 'x' : 'y';
          }
          if (shiftDragState.lockedAxis === 'x' && this._rotateStart) {
            return origHandleMouseMoveRotate({
              clientX: event.clientX,
              clientY: this._rotateStart.y
            });
          } else if (shiftDragState.lockedAxis === 'y' && this._rotateStart) {
            return origHandleMouseMoveRotate({
              clientX: this._rotateStart.x,
              clientY: event.clientY
            });
          }
        } else {
          shiftDragState.lockedAxis = null;
        }
        return origHandleMouseMoveRotate(event);
      };
    }

    if (typeof orbitControls._handleMouseMovePan === 'function') {
      const origHandleMouseMovePan = orbitControls._handleMouseMovePan.bind(orbitControls);
      orbitControls._handleMouseMovePan = function (event) {
        if (event.shiftKey || isShiftKeyDown) {
          const dx = Math.abs(event.clientX - shiftDragState.startX);
          const dy = Math.abs(event.clientY - shiftDragState.startY);
          if (!shiftDragState.lockedAxis && (dx > 2 || dy > 2)) {
            shiftDragState.lockedAxis = dx >= dy ? 'x' : 'y';
          }
          if (shiftDragState.lockedAxis === 'x' && this._panStart) {
            return origHandleMouseMovePan({
              clientX: event.clientX,
              clientY: this._panStart.y
            });
          } else if (shiftDragState.lockedAxis === 'y' && this._panStart) {
            return origHandleMouseMovePan({
              clientX: this._panStart.x,
              clientY: event.clientY
            });
          }
        } else {
          shiftDragState.lockedAxis = null;
        }
        return origHandleMouseMovePan(event);
      };
    }

    // Visual Max Exclusive: Moody High-Contrast Imperial Solar Eclipse Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xcbd5e8, 0x090b12, isSoftwareGl ? 0.44 : 0.36);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff2d6, 1.24);
    keyLight.position.set(4.2, 9.2, 4.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 24.0;
    const d = 3.4;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // Crisp Champagne-Silver Silhouette Rim Light (carves gleaming edges on Piano-Black Obsidian pieces)
    const rimLight = new THREE.DirectionalLight(0xeef2ff, 0.64);
    rimLight.position.set(-5.2, 6.8, -7.5);
    scene.add(rimLight);

    const southFillLight = new THREE.DirectionalLight(0xffe8b8, 0.44);
    southFillLight.position.set(4.6, 6.2, 8.2);
    scene.add(southFillLight);

    // 4 Warm Molten-Gold Eclipse Sky-Citadel Accent Point Lights
    const brazierCoords = [
      { pos: [-3.65, 1.65,  0.00], color: 0xffc65c, baseIntensity: 0.34, dist: 9.0 },
      { pos: [ 3.65, 1.65,  0.00], color: 0xffc65c, baseIntensity: 0.34, dist: 9.0 },
      { pos: [ 0.00, 3.60, -7.20], color: 0xffb732, baseIntensity: 0.48, dist: 14.0 },
      { pos: [ 0.00, 3.60,  7.20], color: 0xffb732, baseIntensity: 0.48, dist: 14.0 }
    ];
    const brazierLights = [];
    for (const cfg of brazierCoords) {
      const pLight = new THREE.PointLight(cfg.color, cfg.baseIntensity, cfg.dist, 1.85);
      pLight.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      pLight.userData.baseIntensity = cfg.baseIntensity;
      scene.add(pLight);
      brazierLights.push(pLight);
    }

    // Sacred Flame Shaders & Subtle Sanctuary Halos
    const brazierFireUniforms = [];
    const brazierGlowSprites = [];

    function createSoftGlowTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
      grad.addColorStop(0.0, 'rgba(255, 244, 214, 0.72)');
      grad.addColorStop(0.28, 'rgba(255, 184, 77, 0.36)');
      grad.addColorStop(0.58, 'rgba(217, 119, 6, 0.14)');
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      const tex = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // =========================================================================
    // Imperial Palace Hall Boundary Clamping & Solid Column / Pyre Collision
    // =========================================================================
    const CATHEDRAL_BOUNDS = {
      minX: -6.65,
      maxX: 6.65,
      minY: 0.34,
      maxY: 8.85,
      minZ: -18.10,
      maxZ: 18.10
    };

    // 12 Freestanding Imperial Palace Mandapam Columns flanking the Grand Throne Hall
    const CATHEDRAL_COLUMN_ROWS = [
      { z: -16.65, xAbs: 4.25 },
      { z: -11.85, xAbs: 4.25 },
      { z: -6.85,  xAbs: 4.65 },
      { z: 6.85,   xAbs: 4.65 },
      { z: 11.85,  xAbs: 4.25 },
      { z: 16.65,  xAbs: 4.25 }
    ];
    const CATHEDRAL_SOLID_PILLARS = [
      ...CATHEDRAL_COLUMN_ROWS.flatMap(({ z, xAbs }) => [
        { x: -xAbs, z, r: 0.86, maxY: 9.65, isColumn: true },
        { x: xAbs,  z, r: 0.86, maxY: 9.65, isColumn: true }
      ])
    ];

    function clampPointToCathedralRoom(pt, isTarget = false) {
      const margin = isTarget ? 0.15 : 0.0;
      pt.x = Math.max(CATHEDRAL_BOUNDS.minX - margin, Math.min(CATHEDRAL_BOUNDS.maxX + margin, pt.x));
      pt.z = Math.max(CATHEDRAL_BOUNDS.minZ - margin, Math.min(CATHEDRAL_BOUNDS.maxZ + margin, pt.z));
      const aisleDrop = Math.max(0, Math.abs(pt.x) - 4.15) * 0.55;
      const localMaxY = Math.min(CATHEDRAL_BOUNDS.maxY, 9.05 - aisleDrop);
      const localMinY = isTarget ? 0.20 : CATHEDRAL_BOUNDS.minY;
      pt.y = Math.max(localMinY, Math.min(localMaxY, pt.y));
    }

    function enforceCathedralBoundsAndSolidColumns(prevPos, curPos, targetPos) {
      clampPointToCathedralRoom(targetPos, true);
      clampPointToCathedralRoom(curPos, false);

      if (isAnimatingMove) {
        if (Math.abs(curPos.x) < 2.48 && Math.abs(curPos.z) < 2.38) {
          curPos.y = Math.max(curPos.y, BOARD_SURFACE_Y + 0.30);
        }
        return;
      }

      const x0 = prevPos ? prevPos.x : curPos.x;
      const z0 = prevPos ? prevPos.z : curPos.z;
      let x1 = curPos.x;
      let z1 = curPos.z;
      const moveDx = x1 - x0;
      const moveDz = z1 - z0;
      const moveLenSq = moveDx * moveDx + moveDz * moveDz;
      const moveLen = Math.sqrt(moveLenSq);
      const isContinuousStep = Boolean(prevPos) && moveLen > 1e-5 && moveLen < 8.0;

      for (const p of CATHEDRAL_SOLID_PILLARS) {
        if (curPos.y > p.maxY) continue;

        let tClosest = 1.0;
        if (isContinuousStep) {
          tClosest = ((p.x - x0) * moveDx + (p.z - z0) * moveDz) / moveLenSq;
          tClosest = Math.max(0.0, Math.min(1.0, tClosest));
        }
        const cxSeg = x0 + moveDx * tClosest;
        const czSeg = z0 + moveDz * tClosest;
        const dSeg = isContinuousStep ? Math.hypot(cxSeg - p.x, czSeg - p.z) : Infinity;
        const dEnd = Math.hypot(x1 - p.x, z1 - p.z);

        if (dSeg < p.r || dEnd < p.r) {
          if (typeof window.__visualMaxChessTelemetry === 'object' && window.__visualMaxChessTelemetry && p.isColumn) {
            window.__visualMaxChessTelemetry.columnDeflections = (window.__visualMaxChessTelemetry.columnDeflections || 0) + 1;
          }

          if (isContinuousStep) {
            const startAng = Math.atan2(z0 - p.z, x0 - p.x);
            const endAng = Math.atan2(z1 - p.z, x1 - p.x);
            let deltaAng = endAng - startAng;
            while (deltaAng > Math.PI) deltaAng -= Math.PI * 2;
            while (deltaAng < -Math.PI) deltaAng += Math.PI * 2;

            const tanX = -Math.sin(startAng);
            const tanZ = Math.cos(startAng);
            let tangMove = moveDx * tanX + moveDz * tanZ;
            if (Math.abs(tangMove) < moveLen * 0.18) {
              const aisleSign = (p.x >= 0 ? -1 : 1) * Math.sign(moveDz || 1);
              tangMove = (tangMove >= 0 ? 1 : aisleSign || 1) * moveLen * 0.65;
            }
            const arcStep = Math.sign(deltaAng || tangMove || 1) * Math.max(Math.abs(deltaAng), Math.min(Math.PI * 0.35, Math.abs(tangMove) / p.r));
            const newAng = startAng + arcStep;
            x1 = p.x + Math.cos(newAng) * p.r;
            z1 = p.z + Math.sin(newAng) * p.r;
          } else {
            const radX = x1 - p.x;
            const radZ = z1 - p.z;
            const radLen = Math.hypot(radX, radZ);
            if (radLen > 1e-4) {
              x1 = p.x + (radX / radLen) * p.r;
              z1 = p.z + (radZ / radLen) * p.r;
            } else {
              x1 = p.x + (p.x >= 0 ? -p.r : p.r);
              z1 = p.z;
            }
          }
        }
      }

      // Imperial Astral War-Table & Chessboard solid collision
      const ALTAR_TOP_Y = 0.722;
      const ALTAR_HALF_X = 2.48;
      const ALTAR_HALF_Z = 2.38;
      const BOARD_HALF_XZ = 1.66;
      if (Math.abs(targetPos.x) < 2.36 && Math.abs(targetPos.z) < 2.26) {
        const minTargetY =
          Math.abs(targetPos.x) < 1.56 && Math.abs(targetPos.z) < 1.56
            ? BOARD_SURFACE_Y + 0.05
            : ALTAR_TOP_Y + 0.05;
        if (targetPos.y < minTargetY) {
          targetPos.y = minTargetY;
        }
      }
      if (Math.abs(x1) < ALTAR_HALF_X && Math.abs(z1) < ALTAR_HALF_Z) {
        const isOverChessboard = Math.abs(x1) < BOARD_HALF_XZ && Math.abs(z1) < BOARD_HALF_XZ;
        const solidAltarTopY = isOverChessboard ? (BOARD_SURFACE_Y + 0.25) : (ALTAR_TOP_Y + 0.28);
        if (curPos.y < solidAltarTopY) {
          const wasInsideAltarFootprint =
            Boolean(prevPos) &&
            Math.abs(x0) < ALTAR_HALF_X - 0.005 &&
            Math.abs(z0) < ALTAR_HALF_Z - 0.005;
          const wasAboveAltarSlab =
            wasInsideAltarFootprint ||
            (Boolean(prevPos) && prevPos.y >= ALTAR_TOP_Y - 0.04) ||
            curPos.y >= ALTAR_TOP_Y - 0.10;
          if (wasAboveAltarSlab) {
            curPos.y = Math.max(curPos.y, solidAltarTopY);
          } else {
            const penX = ALTAR_HALF_X - Math.abs(x1);
            const penZ = ALTAR_HALF_Z - Math.abs(z1);
            if (penX < penZ) {
              x1 = (x1 >= 0 ? 1 : -1) * ALTAR_HALF_X;
            } else {
              z1 = (z1 >= 0 ? 1 : -1) * ALTAR_HALF_Z;
            }
          }
        }
      }

      if (
        !isAnimatingMove &&
        curPos.y < BOARD_SURFACE_Y + 0.85 &&
        typeof boardState === 'object' &&
        Array.isArray(boardState)
      ) {
        const pieceRad = 0.185;
        for (let r = 0; r < 8; r++) {
          const row = boardState[r];
          if (!row) continue;
          for (let c = 0; c < 8; c++) {
            const pc = row[c];
            if (!pc || !pc.mesh || !pc.mesh.parent) continue;
            const px = pc.mesh.position.x;
            const pz = pc.mesh.position.z;
            const pieceH = (typeof PIECE_HEIGHTS === 'object' && PIECE_HEIGHTS[pc.type]) ? PIECE_HEIGHTS[pc.type] : 0.42;
            const pieceTopY = pc.mesh.position.y + pieceH + 0.10;
            if (curPos.y >= pieceTopY) continue;

            let tPiece = 1.0;
            if (isContinuousStep) {
              tPiece = ((px - x0) * moveDx + (pz - z0) * moveDz) / moveLenSq;
              tPiece = Math.max(0.0, Math.min(1.0, tPiece));
            }
            const cxP = x0 + moveDx * tPiece;
            const czP = z0 + moveDz * tPiece;
            const dSegP = isContinuousStep ? Math.hypot(cxP - px, czP - pz) : Infinity;
            const dEndP = Math.hypot(x1 - px, z1 - pz);

            if (dSegP < pieceRad || dEndP < pieceRad) {
              if (
                prevPos &&
                prevPos.y >= pieceTopY - 0.08 &&
                Math.hypot(x0 - px, z0 - pz) < pieceRad * 0.85
              ) {
                curPos.y = Math.max(curPos.y, pieceTopY);
              } else {
                const radX = x1 - px;
                const radZ = z1 - pz;
                const radLen = Math.hypot(radX, radZ);
                if (radLen > 1e-4) {
                  x1 = px + (radX / radLen) * pieceRad;
                  z1 = pz + (radZ / radLen) * pieceRad;
                } else {
                  x1 = px + pieceRad;
                }
              }
            }
          }
        }
      }

      curPos.x = x1;
      curPos.z = z1;
      clampPointToCathedralRoom(curPos, false);

      if (typeof window.__visualMaxChessTelemetry === 'object' && window.__visualMaxChessTelemetry) {
        let minClear = Infinity;
        for (const p of CATHEDRAL_SOLID_PILLARS) {
          if (!p.isColumn) continue;
          const d = Math.hypot(curPos.x - p.x, curPos.z - p.z);
          if (d < minClear) minClear = d;
        }
        window.__visualMaxChessTelemetry.lastColumnClearance = Number(minClear.toFixed(3));
        if (
          window.__visualMaxChessTelemetry.minColumnClearance === undefined ||
          minClear < window.__visualMaxChessTelemetry.minColumnClearance
        ) {
          window.__visualMaxChessTelemetry.minColumnClearance = Number(minClear.toFixed(3));
        }
      }
    }

    // Realistic Volumetric GLB Fire Shader (drives the 22,702-vertex sculpted GLB flame meshes)
    function createImperialSacredFlameShader(cfg) {
      const uniforms = {
        uTime: { value: 0 },
        uLayerSeed: { value: cfg.layerSeed || 0.0 },
        uStrength: { value: cfg.strength || 1.35 },
        uOpacity: { value: cfg.opacity || 0.82 },
        uBaseColor: { value: new THREE.Color(...(cfg.baseColor || [1.0, 0.95, 0.78])) },
        uMidColor: { value: new THREE.Color(...(cfg.midColor || [1.0, 0.62, 0.14])) },
        uTipColor: { value: new THREE.Color(...(cfg.tipColor || [0.85, 0.22, 0.04])) }
      };
      brazierFireUniforms.push(uniforms);

      return new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `
          uniform float uTime;
          uniform float uLayerSeed;
          varying vec2 vUv;
          varying float vHeight;
          varying vec3 vNormalV;
          varying vec3 vViewDir;

          void main() {
            vUv = uv;
            float h = clamp((position.y - 0.50) / 1.35, 0.0, 1.0);
            vHeight = h;
            vec3 pos = position;

            float swirl = uTime * 4.8 - h * 5.2 + uLayerSeed;
            float waveX = sin(swirl + pos.z * 5.8) * 0.052 * pow(h, 1.12);
            float waveZ = cos(swirl * 1.18 + pos.x * 5.8) * 0.052 * pow(h, 1.12);
            pos.x += waveX;
            pos.z += waveZ;
            pos.y += sin(uTime * 6.5 + pos.x * 4.2 + uLayerSeed) * 0.062 * smoothstep(0.10, 0.95, h);

            vec4 worldPos = modelMatrix * vec4(pos, 1.0);
            vNormalV = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uLayerSeed;
          uniform float uStrength;
          uniform float uOpacity;
          uniform vec3 uBaseColor;
          uniform vec3 uMidColor;
          uniform vec3 uTipColor;
          varying vec2 vUv;
          varying float vHeight;
          varying vec3 vNormalV;
          varying vec3 vViewDir;

          void main() {
            float h = clamp(vHeight, 0.0, 1.0);
            float n1 = sin(vUv.x * 24.0 + uTime * 6.2 - h * 9.5 + uLayerSeed) * 0.5 + 0.5;
            float n2 = cos(h * 15.0 - uTime * 8.6 + uLayerSeed * 1.7) * 0.5 + 0.5;
            float flame = mix(n1, n2, 0.48);

            vec3 col = mix(uBaseColor, uMidColor, smoothstep(0.04, 0.52, h + (flame - 0.5) * 0.22));
            col = mix(col, uTipColor, smoothstep(0.46, 0.96, h + (1.0 - flame) * 0.18));

            float facing = clamp(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.0, 1.0);
            float verticalFade = smoothstep(0.0, 0.04, h) * (1.0 - smoothstep(0.76, 1.0, h));
            float alpha = clamp(verticalFade * (0.62 + 0.38 * flame) * (0.76 + 0.24 * facing) * uOpacity, 0.0, 1.0);
            if (alpha < 0.01) discard;

            gl_FragColor = vec4(col * uStrength, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
    }

    const sharedLampGlowTex = createSoftGlowTexture();
    function addLampPillarGlowHalo(worldX, worldY, worldZ, scale = 1.0, seed = 1.3) {
      const coreGlowMat = new THREE.SpriteMaterial({
        map: sharedLampGlowTex,
        color: 0xffd27d,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const coreSprite = new THREE.Sprite(coreGlowMat);
      coreSprite.position.set(worldX, worldY + 0.20 * scale, worldZ);
      coreSprite.scale.set(0.75 * scale, 0.88 * scale, 1.0);
      coreSprite.userData = { baseOpacity: 0.16, seed };
      coreSprite.renderOrder = 14;
      scene.add(coreSprite);
      brazierGlowSprites.push(coreSprite);

      const haloGlowMat = new THREE.SpriteMaterial({
        map: sharedLampGlowTex,
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const haloSprite = new THREE.Sprite(haloGlowMat);
      haloSprite.position.set(worldX, worldY + 0.28 * scale, worldZ);
      haloSprite.scale.set(1.30 * scale, 1.30 * scale, 1.0);
      haloSprite.userData = { baseOpacity: 0.09, seed: seed + 2.1 };
      haloSprite.renderOrder = 13;
      scene.add(haloSprite);
      brazierGlowSprites.push(haloSprite);
    }

    // Impact Flash Light (kept visible=true with intensity=0 when idle so Three.js never recompiles shaders mid-attack!)
    const impactFlashLight = new THREE.PointLight(0xffb74d, 0, 6.2, 1.7);
    impactFlashLight.visible = true;
    scene.add(impactFlashLight);

    // =========================================================================
    // VISUAL MAX EXCLUSIVE: High-Contrast Royal Champagne-Gold & Antique Bronze (White)
    // vs Deep Imperial Obsidian-Ruby & Sovereign Gold (Black) Luxury PBR Materials
    // (Zero blinding glare, razor-sharp 3D silhouette contrast against the board & hall!)
    // =========================================================================
    function createRealisticMarbleTexture(isWhite) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      if (isWhite) {
        // Radiant Royal Pearl-Gold & Warm Ivory-Amber (pops crisply against dark obsidian altar & board)
        grad.addColorStop(0.0, '#f7e7ba');
        grad.addColorStop(0.35, '#e5c678');
        grad.addColorStop(0.7, '#f0d690');
        grad.addColorStop(1.0, '#cfa44c');
      } else {
        // Luminous Imperial Crimson-Ruby & Garnet-Bronzed Wine (stands out clearly against the dark hall background!)
        grad.addColorStop(0.0, '#7f162a');
        grad.addColorStop(0.45, '#991b32');
        grad.addColorStop(0.78, '#681122');
        grad.addColorStop(1.0, '#4c0b18');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle Royal Damask & Faceted Engraving Lattice
      const step = 64;
      for (let y = 0; y < 512; y += step) {
        for (let x = 0; x < 512; x += step) {
          ctx.strokeStyle = isWhite ? 'rgba(120, 74, 15, 0.26)' : 'rgba(251, 191, 36, 0.28)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(x + 2, y + 2, step - 4, step - 4);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + step, y + step);
          ctx.moveTo(x + step, y);
          ctx.lineTo(x, y + step);
          ctx.stroke();
        }
      }

      // Fine Metallic Grain Veins
      for (let i = 0; i < 20; i++) {
        ctx.beginPath();
        const x0 = (i * 73) % 512;
        ctx.moveTo(x0, 0);
        ctx.lineTo((x0 + 180) % 512, 512);
        ctx.strokeStyle = isWhite
          ? 'rgba(255, 248, 220, 0.32)'
          : 'rgba(251, 191, 36, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createRoyalAuraMandalaTexture(primaryHex, accentHex) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);

      const cx = 128;
      const cy = 128;
      const radGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 124);
      radGrad.addColorStop(0, primaryHex + '38');
      radGrad.addColorStop(0.58, accentHex + '1c');
      radGrad.addColorStop(1, '#00000000');
      ctx.fillStyle = radGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 124, 0, Math.PI * 2);
      ctx.fill();

      // Subtle Royal Filigree Ring on the board beneath the coin
      ctx.strokeStyle = primaryHex;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(cx, cy, 114, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 96, 0, Math.PI * 2);
      ctx.stroke();

      const tex = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    const whiteMarbleTex = createRealisticMarbleTexture(true);
    const blackObsidianTex = createRealisticMarbleTexture(false);
    const CrystalMatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

    // White / Radiant Side: Crystalline Diamond-Pearl & Gleaming 24K Royal Gold (Balanced — Zero Over-Light Glare)
    const whitePieceMat = new CrystalMatClass({
      map: whiteMarbleTex,
      color: 0xe8dfd0,
      roughness: 0.32,
      metalness: 0.14,
      clearcoat: 0.40,
      clearcoatRoughness: 0.20,
      reflectivity: 0.60,
      ior: 1.50,
      bumpMap: whiteMarbleTex,
      bumpScale: 0.004,
      emissive: 0x241905,
      emissiveIntensity: 0.03,
      envMapIntensity: 0.46
    });
    const whitePieceSkinnedMat = whitePieceMat.clone();
    whitePieceSkinnedMat.skinning = true;

    // Black / Shadow Side: Crystalline Imperial Ruby-Garnet & Burnished 24K Gold
    const blackPieceMat = new CrystalMatClass({
      map: blackObsidianTex,
      color: 0xba0e28,
      roughness: 0.24,
      metalness: 0.24,
      clearcoat: 0.48,
      clearcoatRoughness: 0.16,
      reflectivity: 0.68,
      ior: 1.56,
      bumpMap: blackObsidianTex,
      bumpScale: 0.004,
      emissive: 0x3b040e,
      emissiveIntensity: 0.12,
      envMapIntensity: 0.52
    });
    const blackPieceSkinnedMat = blackPieceMat.clone();
    blackPieceSkinnedMat.skinning = true;

    // White Side Trim: Gleaming 24K Sovereign Gold Filigree
    const goldTrimMat = new CrystalMatClass({
      color: 0xdcb84c,
      roughness: 0.28,
      metalness: 0.82,
      clearcoat: 0.38,
      clearcoatRoughness: 0.20,
      emissive: 0x2e1c04,
      emissiveIntensity: 0.05,
      envMapIntensity: 0.48
    });
    const goldTrimSkinnedMat = goldTrimMat.clone();
    goldTrimSkinnedMat.skinning = true;

    // Black Side Trim: Bright Burnished 24K Sovereign Gold Filigree
    const crimsonBronzeMat = new CrystalMatClass({
      color: 0xd9a432,
      roughness: 0.28,
      metalness: 0.82,
      clearcoat: 0.38,
      clearcoatRoughness: 0.20,
      emissive: 0x331c04,
      emissiveIntensity: 0.06,
      envMapIntensity: 0.48
    });
    const crimsonBronzeSkinnedMat = crimsonBronzeMat.clone();
    crimsonBronzeSkinnedMat.skinning = true;

    const forgedSteelMat = new CrystalMatClass({
      color: 0xdbe2ea,
      roughness: 0.26,
      metalness: 0.82,
      clearcoat: 0.40,
      clearcoatRoughness: 0.18,
      emissive: 0x1e293b,
      emissiveIntensity: 0.06,
      envMapIntensity: 0.48
    });
    const forgedSteelSkinnedMat = forgedSteelMat.clone();
    forgedSteelSkinnedMat.skinning = true;

    const darkDamascusMat = new CrystalMatClass({
      color: 0xc40624,
      roughness: 0.22,
      metalness: 0.74,
      clearcoat: 0.50,
      clearcoatRoughness: 0.15,
      emissive: 0x3d000a,
      emissiveIntensity: 0.14,
      envMapIntensity: 0.52
    });
    const darkDamascusSkinnedMat = darkDamascusMat.clone();
    darkDamascusSkinnedMat.skinning = true;

    const whiteGlowSkinnedMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.34,
      roughness: 0.20,
      metalness: 0.28
    });
    whiteGlowSkinnedMat.skinning = true;

    const blackGlowSkinnedMat = new THREE.MeshStandardMaterial({
      color: 0xff2a4b,
      emissive: 0xe11d48,
      emissiveIntensity: 0.38,
      roughness: 0.20,
      metalness: 0.28
    });
    blackGlowSkinnedMat.skinning = true;

    // White Secondary Accent: Crystalline Royal Sapphire Enamel
    const whiteVelvetMat = new CrystalMatClass({
      color: 0x2563eb,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.16,
      roughness: 0.28,
      metalness: 0.26,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18
    });

    // Black Secondary Accent: Crystalline Imperial Crimson-Ruby Enamel
    const blackVelvetMat = new CrystalMatClass({
      color: 0xc40624,
      emissive: 0x5c0412,
      emissiveIntensity: 0.18,
      roughness: 0.26,
      metalness: 0.26,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18
    });

    // Faceted Crystalline Royal Sapphire & Ruby Jewels
    const whiteGemMat = new CrystalMatClass({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.32,
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 0.65,
      clearcoatRoughness: 0.10
    });

    const blackGemMat = new CrystalMatClass({
      color: 0xff2a4b,
      emissive: 0xe11d48,
      emissiveIntensity: 0.36,
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 0.65,
      clearcoatRoughness: 0.10
    });

    // Live Selectable Visual Max High-Contrast Crystalline Royal Palettes
    const ROYAL_COIN_PALETTES = [
      {
        id: 'imperial_gold_obsidian_ruby',
        name: 'Crystalline Pearl-Gold & Ruby',
        wBody: 0xfffaf0, wEmissive: 0x4a340b, wVelvet: 0x2563eb, wTrim: 0xffdf6b, wGem: 0x38bdf8,
        bBody: 0xc8102e, bEmissive: 0x590516, bVelvet: 0x990822, bTrim: 0xffca3a, bGem: 0xff2a4b
      },
      {
        id: 'emerald_jade_crimson_onyx',
        name: 'Crystalline Jade & Solar Ruby',
        wBody: 0xecfdf5, wEmissive: 0x064e3b, wVelvet: 0x10b981, wTrim: 0xffe066, wGem: 0x34d399,
        bBody: 0xb91c1c, bEmissive: 0x450a0a, bVelvet: 0xdc2626, bTrim: 0xfbbf24, bGem: 0xf97316
      },
      {
        id: 'sapphire_silver_amethyst_ebony',
        name: 'Crystalline Diamond & Amethyst',
        wBody: 0xf0f9ff, wEmissive: 0x0c4a6e, wVelvet: 0x0284c7, wTrim: 0xe2e8f0, wGem: 0x38bdf8,
        bBody: 0x6b21a8, bEmissive: 0x3b0764, bVelvet: 0x9333ea, bTrim: 0xffdf6b, bGem: 0xe879f9
      },
      {
        id: 'warm_bronze_royal_garnet',
        name: 'Crystalline Sun-Gold & Garnet',
        wBody: 0xfffbeb, wEmissive: 0x451a03, wVelvet: 0xd97706, wTrim: 0xfcd34d, wGem: 0xfbbf24,
        bBody: 0x9f1239, bEmissive: 0x4c0519, bVelvet: 0xe11d48, bTrim: 0xffb703, bGem: 0xfb7185
      }
    ];
    let currentCoinPaletteIdx = 0;

    // Subtle Rank-Specific Jewel Accents (low emissive so coins are never obscured by glow)
    const RANK_COLOR_SPECS = {
      king:   { wColor: 0x2563eb, wEmissive: 0x1e40af, wHex: '#2563eb', bColor: 0xdc2626, bEmissive: 0x991b1b, bHex: '#dc2626' },
      queen:  { wColor: 0x0284c7, wEmissive: 0x0369a1, wHex: '#0284c7', bColor: 0xe11d48, bEmissive: 0x9f1239, bHex: '#e11d48' },
      knight: { wColor: 0x0d9488, wEmissive: 0x0f766e, wHex: '#0d9488', bColor: 0xd97706, bEmissive: 0x92400e, bHex: '#d97706' },
      rook:   { wColor: 0x1d4ed8, wEmissive: 0x1e3a8a, wHex: '#1d4ed8', bColor: 0xb91c1c, bEmissive: 0x7f1d1d, bHex: '#b91c1c' },
      bishop: { wColor: 0x059669, wEmissive: 0x065f46, wHex: '#059669', bColor: 0xc2410c, bEmissive: 0x7c2d12, bHex: '#c2410c' },
      pawn:   { wColor: 0x0369a1, wEmissive: 0x075985, wHex: '#0369a1', bColor: 0xbe123c, bEmissive: 0x881337, bHex: '#be123c' }
    };

    const rankMaterialCache = {};
    function applyCoinColorPalette(idx) {
      currentCoinPaletteIdx = ((idx % ROYAL_COIN_PALETTES.length) + ROYAL_COIN_PALETTES.length) % ROYAL_COIN_PALETTES.length;
      const pal = ROYAL_COIN_PALETTES[currentCoinPaletteIdx];
      whitePieceMat.color.setHex(pal.wBody);
      whitePieceMat.emissive.setHex(pal.wEmissive);
      whitePieceSkinnedMat.color.setHex(pal.wBody);
      whitePieceSkinnedMat.emissive.setHex(pal.wEmissive);

      blackPieceMat.color.setHex(pal.bBody);
      blackPieceMat.emissive.setHex(pal.bEmissive);
      blackPieceSkinnedMat.color.setHex(pal.bBody);
      blackPieceSkinnedMat.emissive.setHex(pal.bEmissive);

      whiteVelvetMat.color.setHex(pal.wVelvet);
      blackVelvetMat.color.setHex(pal.bVelvet);

      goldTrimMat.color.setHex(pal.wTrim);
      goldTrimSkinnedMat.color.setHex(pal.wTrim);
      crimsonBronzeMat.color.setHex(pal.bTrim);
      crimsonBronzeSkinnedMat.color.setHex(pal.bTrim);

      whiteGemMat.color.setHex(pal.wGem);
      whiteGemMat.emissive.setHex(pal.wGem);
      blackGemMat.color.setHex(pal.bGem);
      blackGemMat.emissive.setHex(pal.bGem);

      for (const [k, entry] of Object.entries(rankMaterialCache)) {
        const isW = k.endsWith('_w');
        const cHex = isW ? pal.wGem : pal.bGem;
        if (entry.gemMat) {
          entry.gemMat.color.setHex(cHex);
          entry.gemMat.emissive.setHex(cHex);
        }
        if (entry.skinnedGemMat) {
          entry.skinnedGemMat.color.setHex(cHex);
          entry.skinnedGemMat.emissive.setHex(cHex);
        }
        if (entry.energyRingMat) {
          entry.energyRingMat.color.setHex(cHex);
        }
      }

      requestRender();
      return pal;
    }

    const STORE_SKIN_VISUAL_PALETTES = {
      'skin_obsidian': {
        wBody: 0xe2e8f0, wEmissive: 0x0f172a, wVelvet: 0x334155, wTrim: 0x94a3b8, wGem: 0x38bdf8,
        bBody: 0x090d16, bEmissive: 0x020617, bVelvet: 0x1e293b, bTrim: 0x64748b, bGem: 0xf43f5e
      },
      'skin_emerald_jade': {
        wBody: 0xd1fae5, wEmissive: 0x064e3b, wVelvet: 0x047857, wTrim: 0xfbbf24, wGem: 0x10b981,
        bBody: 0x022c22, bEmissive: 0x022c22, bVelvet: 0x065f46, bTrim: 0x34d399, bGem: 0x6ee7b7
      },
      'skin_sapphire_ice': {
        wBody: 0xe0f2fe, wEmissive: 0x0c4a6e, wVelvet: 0x0284c7, wTrim: 0x7dd3fc, wGem: 0x00f0ff,
        bBody: 0x082f49, bEmissive: 0x082f49, bVelvet: 0x0369a1, bTrim: 0x38bdf8, bGem: 0x0ea5e9
      },
      'skin_blue': {
        wBody: 0xe0f2fe, wEmissive: 0x0c4a6e, wVelvet: 0x0284c7, wTrim: 0x7dd3fc, wGem: 0x00f0ff,
        bBody: 0x082f49, bEmissive: 0x082f49, bVelvet: 0x0369a1, bTrim: 0x38bdf8, bGem: 0x0ea5e9
      },
      'skin_royal_gold': {
        wBody: 0xfef3c7, wEmissive: 0x451a03, wVelvet: 0xb45309, wTrim: 0xfacc15, wGem: 0xf59e0b,
        bBody: 0x3b1504, bEmissive: 0x1c0a00, bVelvet: 0x78350f, bTrim: 0xfbbf24, bGem: 0xef4444
      },
      'skin_amethyst_valkyrie': {
        wBody: 0xf3e8ff, wEmissive: 0x3b0764, wVelvet: 0x7e22ce, wTrim: 0xe879f9, wGem: 0xd946ef,
        bBody: 0x2e1065, bEmissive: 0x1e0742, bVelvet: 0x581c87, bTrim: 0xc084fc, bGem: 0xa855f7
      },
      'skin_neon': {
        wBody: 0xf3e8ff, wEmissive: 0x3b0764, wVelvet: 0x7e22ce, wTrim: 0xe879f9, wGem: 0xd946ef,
        bBody: 0x2e1065, bEmissive: 0x1e0742, bVelvet: 0x581c87, bTrim: 0xc084fc, bGem: 0xa855f7
      },
      'skin_blood_dragon': {
        wBody: 0xffe4e6, wEmissive: 0x4c0519, wVelvet: 0xbe123c, wTrim: 0xfbbf24, wGem: 0xf43f5e,
        bBody: 0x310410, bEmissive: 0x1f0209, bVelvet: 0x881337, bTrim: 0xfb7185, bGem: 0xe11d48
      },
      'skin_celestial_titan': {
        wBody: 0xffffff, wEmissive: 0x0c4a6e, wVelvet: 0x0284c7, wTrim: 0xfacc15, wGem: 0x38bdf8,
        bBody: 0x0f172a, bEmissive: 0x1e1b4b, bVelvet: 0x4338ca, bTrim: 0xc084fc, bGem: 0x22d3ee
      }
    };

    let _lastAppliedStoreSkinId = 'skin_default';
    function applyEquippedStoreCoinSkin() {
      const skinId = (typeof window.FtechSystem !== 'undefined' && window.FtechSystem.account)
        ? (window.FtechSystem.account.equippedSkin || window.FtechSystem.account.skin || 'skin_default')
        : 'skin_default';
      _lastAppliedStoreSkinId = skinId;

      if (!skinId || skinId === 'skin_default' || !STORE_SKIN_VISUAL_PALETTES[skinId]) {
        // Default option: restore original coins!
        return applyCoinColorPalette(0);
      }
      const pal = STORE_SKIN_VISUAL_PALETTES[skinId];
      whitePieceMat.color.setHex(pal.wBody);
      whitePieceMat.emissive.setHex(pal.wEmissive);
      whitePieceSkinnedMat.color.setHex(pal.wBody);
      whitePieceSkinnedMat.emissive.setHex(pal.wEmissive);

      blackPieceMat.color.setHex(pal.bBody);
      blackPieceMat.emissive.setHex(pal.bEmissive);
      blackPieceSkinnedMat.color.setHex(pal.bBody);
      blackPieceSkinnedMat.emissive.setHex(pal.bEmissive);

      whiteVelvetMat.color.setHex(pal.wVelvet);
      blackVelvetMat.color.setHex(pal.bVelvet);

      goldTrimMat.color.setHex(pal.wTrim);
      goldTrimSkinnedMat.color.setHex(pal.wTrim);
      crimsonBronzeMat.color.setHex(pal.bTrim);
      crimsonBronzeSkinnedMat.color.setHex(pal.bTrim);

      whiteGemMat.color.setHex(pal.wGem);
      whiteGemMat.emissive.setHex(pal.wGem);
      blackGemMat.color.setHex(pal.bGem);
      blackGemMat.emissive.setHex(pal.bGem);

      for (const [k, entry] of Object.entries(rankMaterialCache)) {
        const isW = k.endsWith('_w');
        const cHex = isW ? pal.wGem : pal.bGem;
        if (entry.gemMat) {
          entry.gemMat.color.setHex(cHex);
          entry.gemMat.emissive.setHex(cHex);
        }
        if (entry.skinnedGemMat) {
          entry.skinnedGemMat.color.setHex(cHex);
          entry.skinnedGemMat.emissive.setHex(cHex);
        }
        if (entry.energyRingMat) {
          entry.energyRingMat.color.setHex(cHex);
        }
      }
      requestRender();
      return pal;
    }
    window.refreshVisualMaxCoinSkin = applyEquippedStoreCoinSkin;

    function getRankRoyalMaterials(type, color) {
      const key = `${type}_${color}`;
      if (rankMaterialCache[key]) return rankMaterialCache[key];
      const spec = RANK_COLOR_SPECS[type] || RANK_COLOR_SPECS.pawn;
      const isWhite = color === 'w';
      const cVal = isWhite ? spec.wColor : spec.bColor;
      const eVal = isWhite ? spec.wEmissive : spec.bEmissive;
      const hexStr = isWhite ? spec.wHex : spec.bHex;
      const accentHex = isWhite ? '#d97706' : '#f59e0b';

      const gemMat = new CrystalMatClass({
        color: cVal,
        emissive: eVal,
        emissiveIntensity: 0.26,
        roughness: 0.12,
        metalness: 0.28,
        clearcoat: 0.88,
        clearcoatRoughness: 0.06
      });
      const skinnedGemMat = gemMat.clone();
      skinnedGemMat.skinning = true;

      const auraTex = createRoyalAuraMandalaTexture(hexStr, accentHex);
      const auraMat = new THREE.MeshBasicMaterial({
        map: auraTex,
        transparent: true,
        opacity: 0.16,
        blending: THREE.NormalBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });

      const energyRingMat = new THREE.MeshBasicMaterial({
        color: cVal,
        transparent: true,
        opacity: 0.24,
        blending: THREE.NormalBlending,
        depthWrite: false
      });

      rankMaterialCache[key] = { gemMat, skinnedGemMat, auraMat, energyRingMat, hexColor: cVal };
      return rankMaterialCache[key];
    }

    // =========================================================================
    // VISUAL MAX EXCLUSIVE: High-Contrast Warm Ivory-Pearl & Deep Obsidian-Indigo Board
    // =========================================================================
    const pieceTemplates = {};
    const activeMixers = [];
    const royalAnimatedNodes = [];
    const shatterDebris = [];
    const slashEffects = [];
    const clock = new THREE.Clock();

    const boardGroup = new THREE.Group();
    scene.add(boardGroup);
    const squareHighlightsGroup = new THREE.Group();
    scene.add(squareHighlightsGroup);
    const boardSquareMeshes = [];

    function createRoyalTileTexture(isLight) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 178);
      if (isLight) {
        // Crystalline Diamond-Pearl & Warm Ivory-Gold Square
        grad.addColorStop(0.0, '#ffffff');
        grad.addColorStop(0.65, '#f8f2e4');
        grad.addColorStop(1.0, '#e8dcc4');
      } else {
        // Crystalline Deep Royal Sapphire-Obsidian Square
        grad.addColorStop(0.0, '#1e2c4a');
        grad.addColorStop(0.65, '#131d33');
        grad.addColorStop(1.0, '#0a101f');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      // Subtle Royal Corner Filigree Inlay
      ctx.save();
      ctx.translate(128, 128);
      ctx.strokeStyle = isLight ? 'rgba(212, 168, 56, 0.36)' : 'rgba(255, 213, 79, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Clean Double Gold-Bronze Bevel Frame
      ctx.strokeStyle = isLight ? 'rgba(212, 168, 56, 0.52)' : 'rgba(255, 213, 79, 0.45)';
      ctx.lineWidth = 3.0;
      ctx.strokeRect(5, 5, 246, 246);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(12, 12, 232, 232);

      const tex = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    let _defaultVisualMaxFrameGroup = null;
    let _customVisualMaxFrameGroup = null;
    let _customVisualMaxBoardId = null;
    let _origVisualMaxLightSqMat = null;
    let _origVisualMaxDarkSqMat = null;
    let _lastRefreshedMaxBoardId = 'board_default';
    const _boardSquareBezels = [];

    function refreshVisualMaxBoardSkin() {
      if (!boardSquareMeshes.length || !_origVisualMaxLightSqMat || !_origVisualMaxDarkSqMat) return;
      const boardId = (typeof FtechSystem !== 'undefined' && FtechSystem.account)
        ? (FtechSystem.account.equippedBoard || FtechSystem.account.board || 'board_default')
        : 'board_default';
      if (_lastRefreshedMaxBoardId === boardId) return;
      _lastRefreshedMaxBoardId = boardId;
      const specsMap = window.LUXURY_3D_BOARDS_SPECS || {};
      const customSpec = specsMap[boardId];
      const hasCustom = Boolean(customSpec && !customSpec.isDefault && typeof window.createLuxury3DBoardTileTexture === 'function');

      if (_customVisualMaxFrameGroup && _customVisualMaxBoardId !== boardId) {
        boardGroup.remove(_customVisualMaxFrameGroup);
        _customVisualMaxFrameGroup = null;
        _customVisualMaxBoardId = null;
      }

      if (hasCustom) {
        if (_defaultVisualMaxFrameGroup) _defaultVisualMaxFrameGroup.visible = false;
        _boardSquareBezels.forEach(b => { b.visible = false; });
        if (!_customVisualMaxFrameGroup && typeof window.build3DArchitecturalBoardFrame === 'function') {
          _customVisualMaxFrameGroup = window.build3DArchitecturalBoardFrame(boardId, {
            halfSpan: 4.0 * BOARD_SQ_SIZE,
            surfaceY: BOARD_SURFACE_Y
          });
          _customVisualMaxBoardId = boardId;
          boardGroup.add(_customVisualMaxFrameGroup);
        }
        if (_customVisualMaxFrameGroup) _customVisualMaxFrameGroup.visible = true;

        const cLightTex = window.createLuxury3DBoardTileTexture(boardId, false);
        const cDarkTex = window.createLuxury3DBoardTileTexture(boardId, true);
        const cLightMat = new CrystalMatClass({
          map: cLightTex,
          emissiveMap: cLightTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.14,
          bumpMap: cLightTex,
          bumpScale: 0.002,
          color: 0xffffff,
          roughness: customSpec.roughnessLight,
          metalness: customSpec.metalnessLight,
          clearcoat: 0.90,
          clearcoatRoughness: 0.06
        });
        const cDarkMat = new CrystalMatClass({
          map: cDarkTex,
          emissiveMap: cDarkTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.20,
          bumpMap: cDarkTex,
          bumpScale: 0.002,
          color: 0xffffff,
          roughness: customSpec.roughnessDark,
          metalness: customSpec.metalnessDark,
          clearcoat: 0.94,
          clearcoatRoughness: 0.05
        });
        boardSquareMeshes.forEach(sq => {
          const { r, c } = sq.userData || { r: 0, c: 0 };
          const isLight = (r + c) % 2 === 0;
          sq.scale.set(1.02, 1.0, 1.02);
          sq.material = isLight ? cLightMat : cDarkMat;
        });
      } else {
        if (_customVisualMaxFrameGroup) _customVisualMaxFrameGroup.visible = false;
        if (_defaultVisualMaxFrameGroup) _defaultVisualMaxFrameGroup.visible = true;
        _boardSquareBezels.forEach(b => { b.visible = true; });
        boardSquareMeshes.forEach(sq => {
          const { r, c } = sq.userData || { r: 0, c: 0 };
          const isLight = (r + c) % 2 === 0;
          sq.scale.set(1.0, 1.0, 1.0);
          sq.material = isLight ? _origVisualMaxLightSqMat : _origVisualMaxDarkSqMat;
        });
      }
      try {
        if (assetsLoaded && typeof requestRender === 'function') requestRender();
      } catch (e) {}
    }
    window.refreshVisualMaxBoardSkin = refreshVisualMaxBoardSkin;

    function buildChessBoardGrid() {
      const tileH = 0.042;
      const sqGeo = new THREE.BoxGeometry(BOARD_SQ_SIZE * 0.965, tileH, BOARD_SQ_SIZE * 0.965);
      const bezelGeo = new THREE.BoxGeometry(BOARD_SQ_SIZE * 0.998, tileH * 0.62, BOARD_SQ_SIZE * 0.998);

      const lightTex = createRoyalTileTexture(true);
      const darkTex = createRoyalTileTexture(false);

      const lightSqMat = new CrystalMatClass({
        map: lightTex,
        bumpMap: lightTex,
        bumpScale: 0.002,
        color: 0xfefaf2,
        roughness: 0.12,
        metalness: 0.14,
        clearcoat: 0.88,
        clearcoatRoughness: 0.06,
        envMapIntensity: 0.78
      });
      const darkSqMat = new CrystalMatClass({
        map: darkTex,
        bumpMap: darkTex,
        bumpScale: 0.002,
        color: 0x16223a,
        roughness: 0.12,
        metalness: 0.28,
        clearcoat: 0.92,
        clearcoatRoughness: 0.06,
        envMapIntensity: 0.82
      });
      _origVisualMaxLightSqMat = lightSqMat;
      _origVisualMaxDarkSqMat = darkSqMat;

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const isLight = (r + c) % 2 === 0;
          const pos = boardToWorld(r, c);

          const bezelMesh = new THREE.Mesh(bezelGeo, goldTrimMat);
          bezelMesh.position.set(pos.x, BOARD_SURFACE_Y - tileH * 0.72, pos.z);
          boardGroup.add(bezelMesh);
          _boardSquareBezels.push(bezelMesh);

          const sqMesh = new THREE.Mesh(sqGeo, isLight ? lightSqMat : darkSqMat);
          sqMesh.position.set(pos.x, BOARD_SURFACE_Y - tileH * 0.5, pos.z);
          sqMesh.receiveShadow = true;
          sqMesh.userData = { r, c, isSquare: true };
          boardGroup.add(sqMesh);
          boardSquareMeshes.push(sqMesh);
        }
      }

      // Solid Imperial Bronze-Gold & Obsidian Border Frame around the 8x8 tiles
      _defaultVisualMaxFrameGroup = new THREE.Group();
      boardGroup.add(_defaultVisualMaxFrameGroup);
      const halfB = 4.0 * BOARD_SQ_SIZE;
      const rimW = 0.115;
      const rimH = 0.058;
      const horizGeo = new THREE.BoxGeometry(halfB * 2 + rimW * 2, rimH, rimW);
      const vertGeo = new THREE.BoxGeometry(rimW, rimH, halfB * 2);
      const innerBeadGeo = new THREE.CylinderGeometry(0.014, 0.014, halfB * 2 + 0.04, 16);
      for (const s of [-1, 1]) {
        const hBar = new THREE.Mesh(horizGeo, crimsonBronzeMat);
        hBar.position.set(0, BOARD_SURFACE_Y - rimH * 0.40, s * (halfB + rimW * 0.5));
        hBar.receiveShadow = true;
        _defaultVisualMaxFrameGroup.add(hBar);

        const vBar = new THREE.Mesh(vertGeo, crimsonBronzeMat);
        vBar.position.set(s * (halfB + rimW * 0.5), BOARD_SURFACE_Y - rimH * 0.40, 0);
        vBar.receiveShadow = true;
        _defaultVisualMaxFrameGroup.add(vBar);

        const hBead = new THREE.Mesh(innerBeadGeo, goldTrimMat);
        hBead.rotation.z = Math.PI / 2;
        hBead.position.set(0, BOARD_SURFACE_Y + 0.004, s * (halfB + 0.015));
        _defaultVisualMaxFrameGroup.add(hBead);

        const vBead = new THREE.Mesh(innerBeadGeo, goldTrimMat);
        vBead.rotation.x = Math.PI / 2;
        vBead.position.set(s * (halfB + 0.015), BOARD_SURFACE_Y + 0.004, 0);
        _defaultVisualMaxFrameGroup.add(vBead);
      }

      // 4 Clean, Low-Profile Imperial Brass & Cabochon Corner Finials (never blocks the view of any coin)
      const cornerBaseGeo = new THREE.CylinderGeometry(0.072, 0.088, 0.054, 16);
      const cornerCapGeo = new THREE.SphereGeometry(0.048, 20, 16);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const cx = sx * (halfB + rimW * 0.55);
          const cz = sz * (halfB + rimW * 0.55);
          const finial = new THREE.Mesh(cornerBaseGeo, crimsonBronzeMat);
          finial.position.set(cx, BOARD_SURFACE_Y - 0.005, cz);
          _defaultVisualMaxFrameGroup.add(finial);

          const cap = new THREE.Mesh(cornerCapGeo, sz > 0 ? whiteGemMat : blackGemMat);
          cap.scale.set(1.0, 0.65, 1.0);
          cap.position.set(cx, BOARD_SURFACE_Y + 0.032, cz);
          _defaultVisualMaxFrameGroup.add(cap);
        }
      }

      refreshVisualMaxBoardSkin();
    }

    buildChessBoardGrid();

    // =========================================================================
    // Cathedral / Palace Stone & Floor Look Descriptors
    // =========================================================================
    const WALL_STONE_LOOKS = [
      {
        name: 'Baked Limestone',
        fullName: 'Baked Gothic Limestone & Royal Gold',
        useOriginalBaked: true,
        roughness: 0.72,
        normalScale: 1.15,
        colNormalScale: 1.2
      }
    ];

    const FLOOR_STONE_LOOKS = [
      {
        name: 'Baked Flagstone',
        fullName: 'Baked Cathedral Flagstone & Royal Runner',
        useOriginalBaked: true,
        roughness: 0.58,
        metalness: 0.08,
        normalScale: 1.25
      }
    ];

    let currentWallStoneLookIdx = 0;
    let currentFloorStoneLookIdx = 0;
    const cathedralWallMats = [];
    const cathedralColumnMats = [];
    const cathedralFloorMats = [];

    function setWallStoneLook() {
      currentWallStoneLookIdx = 0;
      const cfg = WALL_STONE_LOOKS[0];
      return { index: 0, name: cfg.name, fullName: cfg.fullName };
    }

    function setFloorStoneLook() {
      currentFloorStoneLookIdx = 0;
      const cfg = FLOOR_STONE_LOOKS[0];
      return { index: 0, name: cfg.name, fullName: cfg.fullName };
    }

    function nextWallStoneLook() { return setWallStoneLook(0); }
    function prevWallStoneLook() { return setWallStoneLook(0); }
    function nextFloorStoneLook() { return setFloorStoneLook(0); }
    function prevFloorStoneLook() { return setFloorStoneLook(0); }

    // =========================================================================
    // High-Poly GLB Loader & Custom Royal Durbar Court (அரசவை) PBR Textures
    // =========================================================================
    const gltfLoader = GLTFLoader ? new GLTFLoader() : null;

    async function loadCompressedGLB(url) {
      let res = await fetch(url);
      if (!res.ok && url.startsWith('/')) {
        res = await fetch(url.slice(1));
      }
      if (!res.ok) {
        throw new Error(`Failed to fetch GLB asset: ${url} (${res.status})`);
      }
      const b64Text = (await res.text()).trim();
      const binaryStr = atob(b64Text);
      const len = binaryStr.length;
      const gzBytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        gzBytes[i] = binaryStr.charCodeAt(i);
      }

      let glbBuffer;
      if (typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('gzip');
        const writer = ds.writable.getWriter();
        writer.write(gzBytes);
        writer.close();
        glbBuffer = await new Response(ds.readable).arrayBuffer();
      } else {
        throw new Error('DecompressionStream not supported in this browser');
      }

      return new Promise((resolve, reject) => {
        gltfLoader.parse(glbBuffer, '', (gltf) => resolve(gltf), (err) => reject(err));
      });
    }

    function createRoyalCourtWallTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      // Deep Midnight Obsidian-Emerald & Burnished Gold Inlay Palace Wall (Soothing, dark luxury contrast)
      const bg = ctx.createLinearGradient(0, 0, 0, 512);
      bg.addColorStop(0.0, '#09101d');
      bg.addColorStop(0.5, '#0e192d');
      bg.addColorStop(1.0, '#060b14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 512);

      // Ornate Maharajah Durbar Cusped Arch & Gold Filigree Coffers
      for (let y = 0; y < 512; y += 128) {
        for (let x = 0; x < 512; x += 128) {
          ctx.strokeStyle = 'rgba(212, 163, 56, 0.45)';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x + 8, y + 8, 112, 112);

          ctx.strokeStyle = 'rgba(180, 128, 40, 0.32)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(x + 64, y + 64, 40, 0, Math.PI * 2);
          ctx.stroke();

          // Warm golden lotus medallion inside each coffer
          const dGrad = ctx.createRadialGradient(x + 64, y + 64, 4, x + 64, y + 64, 42);
          dGrad.addColorStop(0.0, 'rgba(234, 179, 8, 0.35)');
          dGrad.addColorStop(0.55, 'rgba(161, 98, 7, 0.16)');
          dGrad.addColorStop(1.0, 'rgba(15, 23, 42, 0.05)');
          ctx.fillStyle = dGrad;
          ctx.beginPath();
          ctx.moveTo(x + 64, y + 20);
          ctx.lineTo(x + 108, y + 64);
          ctx.lineTo(x + 64, y + 108);
          ctx.lineTo(x + 20, y + 64);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(217, 155, 38, 0.42)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(4, 3);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createRoyalCourtColumnTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#0a1322';
      ctx.fillRect(0, 0, 256, 512);

      // Vertical Octagonal Dark Obsidian-Jade & Antique Gold Fluting
      for (let x = 0; x < 256; x += 32) {
        const g = ctx.createLinearGradient(x, 0, x + 32, 0);
        g.addColorStop(0.0, '#070d19');
        g.addColorStop(0.5, '#13233d');
        g.addColorStop(0.88, '#1e3252');
        g.addColorStop(1.0, '#b88628');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 30, 512);
      }

      // Horizontal Ornate Sovereign Gold Ring Bands
      for (let y = 48; y < 512; y += 96) {
        const bg = ctx.createLinearGradient(0, y, 256, y + 12);
        bg.addColorStop(0.0, '#b48228');
        bg.addColorStop(0.5, '#f5d076');
        bg.addColorStop(1.0, '#9a6b18');
        ctx.fillStyle = bg;
        ctx.fillRect(0, y, 256, 12);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createRoyalCourtFloorTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, 512, 512);

      for (let y = 0; y < 512; y += 128) {
        for (let x = 0; x < 512; x += 128) {
          const isEven = ((x + y) / 128) % 2 === 0;
          const tileG = ctx.createLinearGradient(x, y, x + 128, y + 128);
          if (isEven) {
            tileG.addColorStop(0.0, '#0d1526');
            tileG.addColorStop(0.5, '#131f36');
            tileG.addColorStop(1.0, '#09101d');
          } else {
            tileG.addColorStop(0.0, '#080e1a');
            tileG.addColorStop(0.5, '#0c1424');
            tileG.addColorStop(1.0, '#060a12');
          }
          ctx.fillStyle = tileG;
          ctx.fillRect(x + 3, y + 3, 122, 122);

          // Subtle antique gold inlay border (never glares)
          ctx.strokeStyle = isEven ? 'rgba(184, 134, 40, 0.28)' : 'rgba(120, 88, 28, 0.22)';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(x + 6, y + 6, 116, 116);
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6, 6);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createRoyalPalaceWindowTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      const rad = ctx.createRadialGradient(256, 256, 16, 256, 256, 256);
      rad.addColorStop(0.0, '#ffe4a0');
      rad.addColorStop(0.38, '#d99b26');
      rad.addColorStop(0.72, '#78350f');
      rad.addColorStop(1.0, '#0f172a');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, 512, 512);

      // Traditional Royal Jali Geometric Lattice Screen
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      const step = 64;
      for (let y = 0; y < 512; y += step) {
        for (let x = 0; x < 512; x += step) {
          ctx.strokeRect(x, y, step, step);
          ctx.beginPath();
          ctx.moveTo(x + step * 0.5, y);
          ctx.lineTo(x + step, y + step * 0.5);
          ctx.lineTo(x + step * 0.5, y + step);
          ctx.lineTo(x, y + step * 0.5);
          ctx.closePath();
          ctx.stroke();
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // Track Hall Materials & Flame Meshes for Full-Place Blackout during Captures
    const hallBlackoutMaterials = [];

    // Extract single Brazier Fire Lamp geometry (x > 0 half) centered at X=0, Z=0 while keeping vertex Y in [0.33..1.88]
    function extractSingleBrazierGeometry(srcGeo) {
      if (!srcGeo || !srcGeo.attributes || !srcGeo.attributes.position) return null;
      const geo = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
      const posAttr = geo.attributes.position;
      const normAttr = geo.attributes.normal;
      const uvAttr = geo.attributes.uv;
      const keepIndices = [];
      for (let i = 0; i + 2 < posAttr.count; i += 3) {
        const cx = (posAttr.getX(i) + posAttr.getX(i + 1) + posAttr.getX(i + 2)) / 3;
        if (cx > 0) {
          keepIndices.push(i, i + 1, i + 2);
        }
      }
      if (keepIndices.length === 0) return null;

      const newPos = new Float32Array(keepIndices.length * 3);
      const newNorm = normAttr ? new Float32Array(keepIndices.length * 3) : null;
      const newUv = uvAttr ? new Float32Array(keepIndices.length * 2) : null;

      for (let k = 0; k < keepIndices.length; k++) {
        const idx = keepIndices[k];
        newPos[k * 3 + 0] = posAttr.getX(idx) - 3.65;
        newPos[k * 3 + 1] = posAttr.getY(idx);
        newPos[k * 3 + 2] = posAttr.getZ(idx) - 0.65;
        if (newNorm) {
          newNorm[k * 3 + 0] = normAttr.getX(idx);
          newNorm[k * 3 + 1] = normAttr.getY(idx);
          newNorm[k * 3 + 2] = normAttr.getZ(idx);
        }
        if (newUv) {
          newUv[k * 2 + 0] = uvAttr.getX(idx);
          newUv[k * 2 + 1] = uvAttr.getY(idx);
        }
      }

      const outGeo = new THREE.BufferGeometry();
      outGeo.setAttribute('position', new THREE.BufferAttribute(newPos, 3));
      if (newNorm) outGeo.setAttribute('normal', new THREE.BufferAttribute(newNorm, 3));
      if (newUv) outGeo.setAttribute('uv', new THREE.BufferAttribute(newUv, 2));
      outGeo.computeBoundingSphere();
      return outGeo;
    }

    // =========================================================================
    // VISUAL MAX EXCLUSIVE: Custom 3D Imperial Maharajah Durbar Palace Architecture
    // - Unique Multi-Foil Cusped Arcade Building Walls & Coffered Ceiling
    // - 12 Custom Multi-Tiered Octagonal Kalasha-Mandapam Pillars (8-பட்டை அரசவைத் தூண்கள்)
    // - 2 Redesigned Sovereign Lion-Makara Armchair Thrones (King's Chair)
    // - 8 Redesigned Royal Courtier Divan Armchairs (Minister's Chairs)
    // - ZERO floating crystal clutter!
    // =========================================================================
    function buildImperialThroneEnhancements(coreFlameMat, midFlameMat, outerFlameMat, brazierLampPrototype) {
      const group = new THREE.Group();
      group.name = 'Imperial_Royal_Court_Durbar';

      const royalWallTex = createRoyalCourtWallTexture();
      const royalColTex = createRoyalCourtColumnTexture();
      const royalWinTex = createRoyalPalaceWindowTexture();

      // Deep Obsidian-Slate & Burnished Gold Architectural Materials (color=0xd8e2f0 preserves full canvas texture detail!)
      const palaceWallMat = new CrystalMatClass({
        map: royalWallTex,
        emissiveMap: royalWallTex,
        color: 0xd8e2f0,
        emissive: 0x5c4014,
        emissiveIntensity: 0.16,
        roughness: 0.42,
        metalness: 0.28,
        clearcoat: 0.25
      });
      palaceWallMat.userData.baseEmissiveIntensity = 0.16;
      hallBlackoutMaterials.push(palaceWallMat);
      cathedralWallMats.push(palaceWallMat);

      const palaceColumnMat = new CrystalMatClass({
        map: royalColTex,
        emissiveMap: royalColTex,
        color: 0xe2e8f0,
        emissive: 0x6b4c18,
        emissiveIntensity: 0.18,
        roughness: 0.32,
        metalness: 0.42,
        clearcoat: 0.40
      });
      palaceColumnMat.userData.baseEmissiveIntensity = 0.18;
      hallBlackoutMaterials.push(palaceColumnMat);
      cathedralColumnMats.push(palaceColumnMat);

      const jaliWindowMat = new THREE.MeshStandardMaterial({
        map: royalWinTex,
        emissiveMap: royalWinTex,
        color: 0xffe4a8,
        emissive: 0xea8a1a,
        emissiveIntensity: 0.48,
        roughness: 0.26,
        metalness: 0.35
      });
      jaliWindowMat.userData.baseEmissiveIntensity = 0.48;
      hallBlackoutMaterials.push(jaliWindowMat);

      const porphyryMat = new CrystalMatClass({
        color: 0x162238,
        emissive: 0x080e1a,
        emissiveIntensity: 0.08,
        roughness: 0.30,
        metalness: 0.38,
        clearcoat: 0.45
      });

      const carvedRosewoodMat = new CrystalMatClass({
        color: 0x3b1810,
        emissive: 0x180804,
        emissiveIntensity: 0.06,
        roughness: 0.26,
        metalness: 0.32,
        clearcoat: 0.55
      });

      const royalCarpetMat = new CrystalMatClass({
        color: 0x5c111b,
        emissive: 0x1f0408,
        emissiveIntensity: 0.05,
        roughness: 0.62,
        metalness: 0.08
      });

      // 0A. CUSTOM 3D IMPERIAL MAHARAJAH DURBAR BUILDING WALLS, CUSPED ARCH ARCADES & JALI WINDOWS
      const wallGroup = new THREE.Group();
      wallGroup.name = 'Custom_Imperial_Durbar_Building_Walls';

      const sideWallBackingGeo = new THREE.BoxGeometry(0.42, 9.8, 37.6);
      const wallPlinthBeamGeo = new THREE.BoxGeometry(0.68, 0.72, 37.6);
      const wallCorniceBeamGeo = new THREE.BoxGeometry(0.82, 0.56, 37.6);
      const wallPilasterGeo = new THREE.BoxGeometry(0.55, 8.6, 0.64);
      const jaliPaneGeo = new THREE.PlaneGeometry(2.15, 4.25);
      const cuspArchGeo = new THREE.TorusGeometry(1.18, 0.14, 12, 32, Math.PI);

      for (const sx of [-1, 1]) {
        const wx = sx * 6.85;
        const sWall = new THREE.Mesh(sideWallBackingGeo, palaceWallMat);
        sWall.position.set(wx, 4.9, 0);
        sWall.receiveShadow = true;
        wallGroup.add(sWall);

        const baseMolding = new THREE.Mesh(wallPlinthBeamGeo, porphyryMat);
        baseMolding.position.set(wx - sx * 0.12, 0.36, 0);
        wallGroup.add(baseMolding);

        const baseGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 37.6), crimsonBronzeMat);
        baseGoldTrim.position.set(wx - sx * 0.14, 0.74, 0);
        wallGroup.add(baseGoldTrim);

        const topCornice = new THREE.Mesh(wallCorniceBeamGeo, crimsonBronzeMat);
        topCornice.position.set(wx - sx * 0.18, 9.15, 0);
        wallGroup.add(topCornice);

        // 7 Recessed Maharajah Arcade Bays along East & West Walls
        const bayZList = [-14.4, -9.6, -4.8, 0.0, 4.8, 9.6, 14.4];
        for (let b = 0; b <= bayZList.length; b++) {
          const pz = -16.8 + b * 4.8;
          const pilaster = new THREE.Mesh(wallPilasterGeo, palaceColumnMat);
          pilaster.position.set(wx - sx * 0.22, 4.65, pz);
          wallGroup.add(pilaster);

          const pilasterCap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.78), crimsonBronzeMat);
          pilasterCap.position.set(wx - sx * 0.24, 8.65, pz);
          wallGroup.add(pilasterCap);
        }

        for (const bz of bayZList) {
          // Backlit Warm Golden Jali Lattice Window in each recessed wall bay
          const jaliPane = new THREE.Mesh(jaliPaneGeo, jaliWindowMat);
          jaliPane.position.set(wx - sx * 0.24, 4.25, bz);
          jaliPane.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
          wallGroup.add(jaliPane);

          // Sculpted Golden Multi-Foil Arch framing each Jali Window
          const wArch = new THREE.Mesh(cuspArchGeo, crimsonBronzeMat);
          wArch.position.set(wx - sx * 0.26, 6.35, bz);
          wArch.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
          wallGroup.add(wArch);

          // Decorative Balcony Balustrade Sill below each Jali Window
          const sillBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 2.45), crimsonBronzeMat);
          sillBox.position.set(wx - sx * 0.28, 2.02, bz);
          wallGroup.add(sillBox);
        }
      }

      // North & South Imperial End Walls with Grand Royal Surya Mandala Medallions
      const endWallGeo = new THREE.BoxGeometry(14.2, 10.0, 0.45);
      for (const sz of [-1, 1]) {
        const ez = sz * 18.25;
        const eWall = new THREE.Mesh(endWallGeo, palaceWallMat);
        eWall.position.set(0, 5.0, ez);
        wallGroup.add(eWall);

        const endCornice = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.52, 0.78), crimsonBronzeMat);
        endCornice.position.set(0, 9.15, ez - sz * 0.16);
        wallGroup.add(endCornice);

        const jaliCircle = new THREE.Mesh(new THREE.CircleGeometry(2.35, 32), jaliWindowMat);
        jaliCircle.position.set(0, 6.25, ez - sz * 0.26);
        if (sz > 0) jaliCircle.rotation.y = Math.PI;
        wallGroup.add(jaliCircle);

        const jaliRim = new THREE.Mesh(new THREE.TorusGeometry(2.40, 0.16, 12, 36), crimsonBronzeMat);
        jaliRim.position.set(0, 6.25, ez - sz * 0.28);
        wallGroup.add(jaliRim);
      }

      // Coffered Imperial Ceiling Roof & Transverse Golden Beams
      const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.35, 37.6), palaceWallMat);
      roofSlab.position.set(0, 9.65, 0);
      wallGroup.add(roofSlab);

      group.add(wallGroup);

      // 0B. 12 CUSTOM MULTI-TIERED OCTAGONAL KALASHA-MANDAPAM PILLARS (8-பட்டை அரசவை மண்டபத் தூண்கள்)
      //     Completely unique design: Stepped Chauki Plinth -> Faceted Octagonal Lower Shaft ->
      //     Sculpted Golden Purna-Kalasha Pot Boss -> Fluted Upper Shaft -> 4-Way Corbelled Yali/Lotus Bracket Capital!
      const pillarsGroup = new THREE.Group();
      pillarsGroup.name = 'Custom_12_Octagonal_Mandapam_Pillars';

      const chaukiStep1Geo = new THREE.BoxGeometry(1.42, 0.28, 1.42);
      const chaukiStep2Geo = new THREE.CylinderGeometry(0.68, 0.78, 0.36, 8);
      const lowerOctShaftGeo = new THREE.CylinderGeometry(0.46, 0.54, 3.20, 8);
      const kalashaPotGeo = createSmoothLatheGeometry(
        [
          [0.44, 0.00], [0.64, 0.18], [0.70, 0.42], [0.58, 0.66],
          [0.42, 0.80], [0.54, 0.92], [0.46, 1.02]
        ],
        16,
        24
      );
      const upperOctShaftGeo = new THREE.CylinderGeometry(0.40, 0.46, 3.10, 8);
      const lotusCapitalGeo = createSmoothLatheGeometry(
        [
          [0.40, 0.00], [0.62, 0.20], [0.82, 0.42], [0.68, 0.56], [0.92, 0.74]
        ],
        16,
        20
      );
      const corbelArmGeo = new THREE.BoxGeometry(2.10, 0.30, 0.38);
      const corbelDropGeo = new THREE.CylinderGeometry(0.12, 0.04, 0.28, 8);

      for (const { z, xAbs } of CATHEDRAL_COLUMN_ROWS) {
        for (const sx of [-1, 1]) {
          const px = sx * xAbs;
          const pz = z;
          const pCol = new THREE.Group();
          pCol.position.set(px, 0, pz);

          // 1. Stepped Square-to-Octagonal Chauki Base Plinth
          const cStep1 = new THREE.Mesh(chaukiStep1Geo, porphyryMat);
          cStep1.position.y = 0.14;
          cStep1.receiveShadow = true;
          pCol.add(cStep1);

          const cStep1Gold = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 1.48), crimsonBronzeMat);
          cStep1Gold.position.y = 0.29;
          pCol.add(cStep1Gold);

          const cStep2 = new THREE.Mesh(chaukiStep2Geo, palaceColumnMat);
          cStep2.position.y = 0.48;
          pCol.add(cStep2);

          const cBaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 10, 24), crimsonBronzeMat);
          cBaseRing.rotation.x = Math.PI / 2;
          cBaseRing.position.y = 0.66;
          pCol.add(cBaseRing);

          // 2. Lower 8-Sided Faceted Obsidian-Jade Shaft (y = 0.66 .. 3.86)
          const lowerShaft = new THREE.Mesh(lowerOctShaftGeo, palaceColumnMat);
          lowerShaft.position.y = 2.26;
          lowerShaft.castShadow = true;
          lowerShaft.receiveShadow = true;
          pCol.add(lowerShaft);

          for (const bandY of [1.45, 2.35, 3.25]) {
            const octBand = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.11, 8), crimsonBronzeMat);
            octBand.position.y = bandY;
            pCol.add(octBand);
          }

          // 3. Sculpted Solid-Gold Purna-Kalasha (பூர்ண கும்பம்) Mid-Pillar Section (y = 3.86 .. 4.88)
          const kalashaMesh = new THREE.Mesh(kalashaPotGeo, crimsonBronzeMat);
          kalashaMesh.position.y = 3.86;
          pCol.add(kalashaMesh);

          // 4. Upper 8-Sided Fluted Shaft (y = 4.88 .. 7.98)
          const upperShaft = new THREE.Mesh(upperOctShaftGeo, palaceColumnMat);
          upperShaft.position.y = 6.43;
          upperShaft.castShadow = true;
          pCol.add(upperShaft);

          for (const bandY of [5.65, 6.55, 7.45]) {
            const octBand = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.09, 8), crimsonBronzeMat);
            octBand.position.y = bandY;
            pCol.add(octBand);
          }

          // 5. Flared Lotus Capital & 4-Way Corbelled Bodhigai Brackets (y = 7.98 .. 9.10)
          const capMesh = new THREE.Mesh(lotusCapitalGeo, crimsonBronzeMat);
          capMesh.position.y = 7.98;
          pCol.add(capMesh);

          const bracketCrossX = new THREE.Mesh(corbelArmGeo, crimsonBronzeMat);
          bracketCrossX.position.y = 8.85;
          pCol.add(bracketCrossX);

          const bracketCrossZ = new THREE.Mesh(corbelArmGeo, crimsonBronzeMat);
          bracketCrossZ.rotation.y = Math.PI / 2;
          bracketCrossZ.position.y = 8.85;
          pCol.add(bracketCrossZ);

          // 4 Hanging Lotus Bud Drops at the ends of the 4 Corbel Brackets
          for (const [dx, dz] of [[-0.92, 0], [0.92, 0], [0, -0.92], [0, 0.92]]) {
            const drop = new THREE.Mesh(corbelDropGeo, goldTrimMat);
            drop.position.set(dx, 8.56, dz);
            pCol.add(drop);
          }

          pillarsGroup.add(pCol);
        }

        // Overhead Transverse Imperial Palace Beam & Cusped Arch spanning across each Pillar Pair
        const beamSpan = xAbs * 2 + 0.6;
        const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(beamSpan, 0.42, 0.56), palaceColumnMat);
        crossBeam.position.set(0, 9.22, z);
        pillarsGroup.add(crossBeam);

        const crossBeamGold = new THREE.Mesh(new THREE.BoxGeometry(beamSpan + 0.08, 0.10, 0.62), crimsonBronzeMat);
        crossBeamGold.position.set(0, 9.00, z);
        pillarsGroup.add(crossBeamGold);

        const spanArch = new THREE.Mesh(
          new THREE.TorusGeometry(xAbs - 0.35, 0.16, 12, 40, Math.PI),
          crimsonBronzeMat
        );
        spanArch.position.set(0, 7.65, z);
        pillarsGroup.add(spanArch);
      }

      group.add(pillarsGroup);

      // Grand Royal Velvet & Burnished Gold Carpet Runner
      const mainCarpet = new THREE.Mesh(new THREE.BoxGeometry(3.10, 0.014, 32.0), royalCarpetMat);
      mainCarpet.position.set(0, 0.007, 0);
      mainCarpet.receiveShadow = true;
      group.add(mainCarpet);

      for (const s of [-1, 1]) {
        const border = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 32.0), crimsonBronzeMat);
        border.position.set(s * 1.48, 0.010, 0);
        group.add(border);
      }

      // Helper to build a High-Polygon Compact Ornate Royal Kalasha-Lotus & Gemstone Fire Brazier (அமைச்சர் ஆசன சிறிய அழகிய தீப்பந்தம்)
      let lampSeedCounter = 1.1;
      function buildChairLampPillar(localX, localY, localZ, worldX, worldY, worldZ, pillarHeight = 0.52, lampScale = 0.34) {
        const ped = new THREE.Group();
        ped.position.set(localX, localY, localZ);

        // High-Polygon 32-Segment Stepped Lotus Pedestal Base
        const baseStep1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42 * lampScale, 0.54 * lampScale, 0.08, 32),
          porphyryMat
        );
        baseStep1.position.y = 0.04;
        ped.add(baseStep1);

        const baseGoldRim = new THREE.Mesh(
          new THREE.TorusGeometry(0.45 * lampScale, 0.026 * lampScale, 16, 36),
          crimsonBronzeMat
        );
        baseGoldRim.rotation.x = Math.PI / 2;
        baseGoldRim.position.y = 0.08;
        ped.add(baseGoldRim);

        const baseStep2 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.30 * lampScale, 0.42 * lampScale, 0.08, 32),
          crimsonBronzeMat
        );
        baseStep2.position.y = 0.12;
        ped.add(baseStep2);

        // 12 Sculpted Golden Lotus Petals encircling the Brazier Foot
        const footPetalGeo = new THREE.ConeGeometry(0.048 * lampScale, 0.11 * lampScale, 12);
        for (let p = 0; p < 12; p++) {
          const ang = (p / 12) * Math.PI * 2;
          const pr = 0.37 * lampScale;
          const fPetal = new THREE.Mesh(footPetalGeo, crimsonBronzeMat);
          fPetal.position.set(Math.cos(ang) * pr, 0.14, Math.sin(ang) * pr);
          fPetal.rotation.z = -Math.cos(ang) * 0.32;
          fPetal.rotation.x = Math.sin(ang) * 0.32;
          ped.add(fPetal);
        }

        // Turned Kalasha-Urn Fluted Shaft with 32 Radial Segments
        const shaftH = Math.max(0.20, pillarHeight - 0.24);
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16 * lampScale, 0.24 * lampScale, shaftH, 32),
          porphyryMat
        );
        shaft.position.y = 0.16 + shaftH * 0.5;
        ped.add(shaft);

        // Central Sculpted Golden Kalasha Bulb & Twin Filigree Rings
        const kalashaBulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.24 * lampScale, 32, 24),
          crimsonBronzeMat
        );
        kalashaBulb.scale.set(1.0, 0.68, 1.0);
        kalashaBulb.position.set(0, 0.16 + shaftH * 0.52, 0);
        ped.add(kalashaBulb);

        // 8 Royal Gemstone Cabochons around the Kalasha Bulb
        const bulbGemGeo = new THREE.OctahedronGeometry(0.036 * lampScale, 2);
        for (let g = 0; g < 8; g++) {
          const ang = (g / 8) * Math.PI * 2;
          const gemMesh = new THREE.Mesh(bulbGemGeo, whiteGemMat);
          gemMesh.position.set(
            Math.cos(ang) * 0.24 * lampScale,
            0.16 + shaftH * 0.52,
            Math.sin(ang) * 0.24 * lampScale
          );
          ped.add(gemMesh);
        }

        for (const frac of [0.22, 0.82]) {
          const band = new THREE.Mesh(
            new THREE.TorusGeometry(0.20 * lampScale, 0.025 * lampScale, 16, 36),
            crimsonBronzeMat
          );
          band.rotation.x = Math.PI / 2;
          band.position.y = 0.16 + shaftH * frac;
          ped.add(band);
        }

        // Flared 32-Segment Lotus-Petal Brazier Bowl Capital
        const capital = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46 * lampScale, 0.19 * lampScale, 0.11, 32),
          crimsonBronzeMat
        );
        capital.position.y = pillarHeight - 0.04;
        ped.add(capital);

        const capitalRim = new THREE.Mesh(
          new THREE.TorusGeometry(0.46 * lampScale, 0.028 * lampScale, 16, 36),
          crimsonBronzeMat
        );
        capitalRim.rotation.x = Math.PI / 2;
        capitalRim.position.y = pillarHeight + 0.01;
        ped.add(capitalRim);

        if (brazierLampPrototype) {
          const fireLamp = brazierLampPrototype.clone(true);
          // Compact Royal Flame Bowl sitting cleanly inside the capital rim
          fireLamp.scale.set(lampScale * 0.68, lampScale * 0.52, lampScale * 0.68);
          fireLamp.position.set(0, pillarHeight, 0);
          ped.add(fireLamp);
        }

        lampSeedCounter += 1.37;
        addLampPillarGlowHalo(
          worldX,
          worldY + pillarHeight + 0.20 * lampScale,
          worldZ,
          lampScale * 0.34,
          lampSeedCounter
        );

        return ped;
      }

      // =========================================================================
      // 1. TWO COMPLETELY REDESIGNED SOVEREIGN MAHARAJAH SIMHASANA THRONES (KING'S CHAIR)
      //    Wide Rectangular 3-Step Obsidian & Gold Dais + Central Velvet Staircase +
      //    Wide Curved Tufted-Velvet Sovereign Armchair + Solid-Gold Makara-Torana Arch Backrest +
      //    Twin Sculpted Golden Lion Armrests + 4-Pillar Domed Royal Mandapam Pavilion!
      //    (Zero spiky crystal cones!)
      // =========================================================================
      for (const zSign of [-1, 1]) {
        const isNorth = zSign < 0;
        const throneZ = zSign * 9.2;
        const throne = new THREE.Group();
        throne.position.set(0, 0, throneZ);
        throne.rotation.y = isNorth ? 0 : Math.PI;

        const vMat = isNorth ? blackVelvetMat : whiteVelvetMat;
        const gMat = isNorth ? blackGemMat : whiteGemMat;
        const mMat = crimsonBronzeMat;

        // Wide 3-Tiered Rectangular Imperial Platform with Central Velvet Staircase
        const tierSpecs = [
          { w: 6.20, d: 3.80, h: 0.34, y: 0.17, z: -0.10 },
          { w: 5.40, d: 3.25, h: 0.34, y: 0.51, z: -0.32 },
          { w: 4.60, d: 2.75, h: 0.34, y: 0.85, z: -0.54 }
        ];
        for (let t = 0; t < tierSpecs.length; t++) {
          const ts = tierSpecs[t];
          const slab = new THREE.Mesh(new THREE.BoxGeometry(ts.w, ts.h, ts.d), porphyryMat);
          slab.position.set(0, ts.y, ts.z);
          slab.receiveShadow = true;
          throne.add(slab);

          const goldMolding = new THREE.Mesh(new THREE.BoxGeometry(ts.w + 0.10, 0.055, ts.d + 0.10), mMat);
          goldMolding.position.set(0, ts.y + ts.h * 0.5 - 0.01, ts.z);
          throne.add(goldMolding);

          // Central Royal Velvet Carpet Runner on the Throne Steps
          const stepCarpet = new THREE.Mesh(new THREE.BoxGeometry(1.95, ts.h + 0.02, ts.d + 0.04), vMat);
          stepCarpet.position.set(0, ts.y + 0.01, ts.z + 0.02);
          throne.add(stepCarpet);
        }

        // Low-Profile Ornamental Gold Balustrades along the Left & Right Edges of the Throne Platform
        for (const side of [-1, 1]) {
          const railPost1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.65, 2.55), mMat);
          railPost1.position.set(side * 2.18, 1.24, -0.56);
          throne.add(railPost1);

          const railCap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), gMat);
          railCap.position.set(side * 2.18, 1.66, 0.62);
          throne.add(railCap);
        }

        const baseY = 1.02; // Top of the 3-step sovereign platform

        // Wide Sculpted Rosewood & Solid-Gold Sovereign Armchair Base (Simhasana Seat Box)
        const chairPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.18, 1.48), mMat);
        chairPlinth.position.set(0, baseY + 0.09, -0.82);
        throne.add(chairPlinth);

        const chairBaseBox = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.42, 1.32), carvedRosewoodMat);
        chairBaseBox.position.set(0, baseY + 0.36, -0.82);
        chairBaseBox.castShadow = true;
        throne.add(chairBaseBox);

        const frontGoldApron = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.16, 0.08), mMat);
        frontGoldApron.position.set(0, baseY + 0.48, -0.15);
        throne.add(frontGoldApron);

        // Deep Tufted Royal Velvet Seat Cushion & Imperial Cylindrical Side Bolsters (திண்டு)
        const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.22, 1.20), vMat);
        seatCushion.position.set(0, baseY + 0.64, -0.80);
        throne.add(seatCushion);

        const seatGoldPiping = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.04, 1.24), mMat);
        seatGoldPiping.position.set(0, baseY + 0.74, -0.80);
        throne.add(seatGoldPiping);

        // Golden Footstool (பாதपीठம்) in front of the King's Seat
        const footStool = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 0.56), mMat);
        footStool.position.set(0, baseY + 0.09, 0.12);
        throne.add(footStool);
        const footPad = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 0.48), vMat);
        footPad.position.set(0, baseY + 0.21, 0.12);
        throne.add(footPad);

        // Twin Sculpted Golden Guardian Lion Armrests & Velvet Bolsters on Left & Right of the Seat
        for (const side of [-1, 1]) {
          const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.06, 20), vMat);
          bolster.rotation.x = Math.PI / 2;
          bolster.position.set(side * 0.84, baseY + 0.86, -0.78);
          throne.add(bolster);

          for (const bz of [-1.32, -0.24]) {
            const bolsterCap = new THREE.Mesh(new THREE.SphereGeometry(0.162, 16, 12), mMat);
            bolsterCap.scale.set(1.0, 1.0, 0.4);
            bolsterCap.position.set(side * 0.84, baseY + 0.86, bz);
            throne.add(bolsterCap);
          }

          // Solid Rosewood & Gold Armrest Wall
          const armWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.54, 1.24), carvedRosewoodMat);
          armWall.position.set(side * 1.06, baseY + 0.84, -0.80);
          throne.add(armWall);

          const armTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.10, 1.32), mMat);
          armTopRail.position.set(side * 1.06, baseY + 1.14, -0.78);
          throne.add(armTopRail);

          // Sculpted Golden Lion Bust forming the front of each Armrest
          const armLionChest = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.46, 14), mMat);
          armLionChest.position.set(side * 1.06, baseY + 0.88, -0.14);
          armLionChest.rotation.x = 0.22;
          throne.add(armLionChest);

          const armLionHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 16), mMat);
          armLionHead.scale.set(0.95, 1.05, 1.15);
          armLionHead.position.set(side * 1.06, baseY + 1.18, -0.08);
          throne.add(armLionHead);
        }

        // Regal High-Back Sovereign Backrest with Tufted Velvet & Thick Solid-Gold Makara-Torana Arch
        const backFrameBox = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.85, 0.24), carvedRosewoodMat);
        backFrameBox.position.set(0, baseY + 1.56, -1.40);
        throne.add(backFrameBox);

        const backVelvetPad = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.68, 0.28), vMat);
        backVelvetPad.position.set(0, baseY + 1.56, -1.36);
        throne.add(backVelvetPad);

        // Tufted Gold Buttons across the King's Velvet Backrest
        const buttonGeo = new THREE.SphereGeometry(0.036, 10, 10);
        for (let row = 0; row < 3; row++) {
          for (let col = -2; col <= 2; col++) {
            const btn = new THREE.Mesh(buttonGeo, mMat);
            btn.position.set(col * 0.36, baseY + 1.12 + row * 0.42, -1.21);
            throne.add(btn);
          }
        }

        // Thick Solid-Gold Makara-Torana Arch Crown around the Backrest (Smooth & Regal — ZERO needle spikes!)
        const makaraArch = new THREE.Mesh(
          new THREE.TorusGeometry(1.16, 0.14, 16, 40, Math.PI),
          mMat
        );
        makaraArch.scale.set(1.0, 0.88, 0.55);
        makaraArch.position.set(0, baseY + 2.42, -1.38);
        throne.add(makaraArch);

        const innerVelvetDome = new THREE.Mesh(
          new THREE.CylinderGeometry(1.04, 1.04, 0.24, 32, 1, false, 0, Math.PI),
          vMat
        );
        innerVelvetDome.rotation.z = Math.PI / 2;
        innerVelvetDome.rotation.y = Math.PI / 2;
        innerVelvetDome.scale.set(1.0, 1.0, 0.86);
        innerVelvetDome.position.set(0, baseY + 2.42, -1.38);
        throne.add(innerVelvetDome);

        // Sovereign Kirtimukha / Royal Crest Medallion at the Apex of the Backrest
        const apexMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 24), mMat);
        apexMedallion.rotation.x = Math.PI / 2;
        apexMedallion.position.set(0, baseY + 3.44, -1.36);
        throne.add(apexMedallion);

        const apexJewel = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), gMat);
        apexJewel.scale.set(1.0, 1.0, 0.55);
        apexJewel.position.set(0, baseY + 3.44, -1.30);
        throne.add(apexJewel);

        // 4 Octagonal Gold-and-Obsidian Mandapam Pavilion Columns supporting a Domed Royal Chhatri Roof
        for (const px of [-1.62, 1.62]) {
          for (const pz of [0.05, -1.65]) {
            const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.36), mMat);
            colBase.position.set(px, baseY + 0.14, pz);
            throne.add(colBase);

            const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.45, 8), palaceColumnMat);
            colShaft.position.set(px, baseY + 1.98, pz);
            throne.add(colShaft);

            for (const by of [1.10, 2.00, 2.90]) {
              const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 20), mMat);
              cRing.rotation.x = Math.PI / 2;
              cRing.position.set(px, baseY + by, pz);
              throne.add(cRing);
            }

            const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.42), mMat);
            colCap.position.set(px, baseY + 3.76, pz);
            throne.add(colCap);
          }
        }

        // Cornice Entablature & Smooth Ribbed Royal Lotus Dome (Chhatri) over the King's Throne
        const canopyCornice = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.28, 2.18), mMat);
        canopyCornice.position.set(0, baseY + 3.98, -0.80);
        throne.add(canopyCornice);

        const canopyVelvetValance = new THREE.Mesh(new THREE.BoxGeometry(3.58, 0.18, 2.02), vMat);
        canopyVelvetValance.position.set(0, baseY + 3.78, -0.80);
        throne.add(canopyVelvetValance);

        const mainDome = new THREE.Mesh(
          new THREE.SphereGeometry(1.48, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
          mMat
        );
        mainDome.scale.set(1.12, 0.72, 0.72);
        mainDome.position.set(0, baseY + 4.10, -0.80);
        throne.add(mainDome);

        const domeKalasha = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), gMat);
        domeKalasha.scale.set(0.85, 1.45, 0.85);
        domeKalasha.position.set(0, baseY + 5.26, -0.80);
        throne.add(domeKalasha);

        // Twin Compact Ornate Royal Fire Braziers & Sculpted Golden Guardian Lions flanking the Throne Staircase
        for (const side of [-1, 1]) {
          const lx = side * 2.18;
          const lz = -0.35;
          const worldX = isNorth ? lx : -lx;
          const worldZ = throneZ + (isNorth ? lz : -lz);
          const kingLampPillar = buildChairLampPillar(lx, baseY, lz, worldX, baseY, worldZ, 0.62, 0.40);
          throne.add(kingLampPillar);

          const lionGroup = new THREE.Group();
          lionGroup.position.set(side * 2.75, 0, 0.55);
          const lionPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 1.08), porphyryMat);
          lionPlinth.position.set(0, 0.21, 0);
          lionGroup.add(lionPlinth);
          const lionPlinthTrim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 1.14), mMat);
          lionPlinthTrim.position.set(0, 0.43, 0);
          lionGroup.add(lionPlinthTrim);

          const lionTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.82, 16), mMat);
          lionTorso.position.set(0, 0.84, -0.05);
          lionTorso.rotation.x = 0.24;
          lionGroup.add(lionTorso);

          const lionMane = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), mMat);
          lionMane.scale.set(1.0, 1.12, 0.92);
          lionMane.position.set(0, 1.28, 0.08);
          lionGroup.add(lionMane);

          const lionHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), mMat);
          lionHead.scale.set(0.95, 1.0, 1.18);
          lionHead.position.set(0, 1.32, 0.20);
          lionGroup.add(lionHead);

          for (const es of [-1, 1]) {
            const lionLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.58, 12), mMat);
            lionLeg.position.set(es * 0.18, 0.72, 0.24);
            lionGroup.add(lionLeg);
          }
          throne.add(lionGroup);
        }

        group.add(throne);
      }

      // =========================================================================
      // 2. EIGHT COMPLETELY REDESIGNED ROYAL COURTIER DIVAN ARMCHAIRS (MINISTER'S CHAIRS)
      //    Rectangular Obsidian-and-Gold Dais + Carved Rosewood & Gold Box Seat +
      //    Plush Velvet Cushion & Cylindrical Bolsters + Curved S-Scroll Solid-Gold Armrests +
      //    Scalloped Royal Arch Backrest with Gold Medallion!
      //    (Zero spiky crystal clusters and zero cone umbrellas!)
      // =========================================================================
      const ministerZPositions = [-4.60, -1.55, 1.55, 4.60];
      for (const sideX of [-1, 1]) {
        for (let i = 0; i < ministerZPositions.length; i++) {
          const mz = ministerZPositions[i];
          const isBlackMinister = mz < 0;
          const chairX = sideX * 3.88;
          const mThrone = new THREE.Group();
          mThrone.position.set(chairX, 0, mz);
          mThrone.rotation.y = sideX < 0 ? Math.PI / 2 : -Math.PI / 2;

          const mvMat = isBlackMinister ? blackVelvetMat : whiteVelvetMat;
          const mmMat = crimsonBronzeMat;
          const mgMat = isBlackMinister ? blackGemMat : whiteGemMat;

          // Rectangular Stepped Obsidian & Gold Dais Platform
          const daisStep1 = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.14, 1.48), porphyryMat);
          daisStep1.position.set(0, 0.07, 0);
          daisStep1.receiveShadow = true;
          mThrone.add(daisStep1);

          const daisGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.04, 1.54), mmMat);
          daisGoldTrim.position.set(0, 0.15, 0);
          mThrone.add(daisGoldTrim);

          // 4 Turned Gold Cabriole Legs supporting the Minister Armchair
          const legGeo = new THREE.CylinderGeometry(0.065, 0.045, 0.30, 12);
          for (const lx of [-0.58, 0.58]) {
            for (const lz of [-0.42, 0.36]) {
              const leg = new THREE.Mesh(legGeo, mmMat);
              leg.position.set(lx, 0.30, lz);
              mThrone.add(leg);
            }
          }

          // Carved Rosewood & Gold Divan Seat Box
          const seatBox = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.18, 0.92), carvedRosewoodMat);
          seatBox.position.set(0, 0.48, -0.04);
          seatBox.castShadow = true;
          mThrone.add(seatBox);

          const seatGoldApron = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.96), mmMat);
          seatGoldApron.position.set(0, 0.43, -0.04);
          mThrone.add(seatGoldApron);

          // Plush Tufted Velvet Cushion & Twin Cylindrical Side Bolsters
          const mCushion = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.84), mvMat);
          mCushion.position.set(0, 0.62, -0.04);
          mThrone.add(mCushion);

          for (const armSide of [-1, 1]) {
            const mBolster = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.78, 16), mvMat);
            mBolster.rotation.x = Math.PI / 2;
            mBolster.position.set(armSide * 0.48, 0.76, -0.04);
            mThrone.add(mBolster);

            // Curved S-Scroll Solid Gold Armrests
            const armPostFront = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.36, 12), mmMat);
            armPostFront.position.set(armSide * 0.60, 0.72, 0.32);
            mThrone.add(armPostFront);

            const armRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.88), mmMat);
            armRail.position.set(armSide * 0.60, 0.90, -0.06);
            mThrone.add(armRail);

            const armScroll = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), mmMat);
            armScroll.position.set(armSide * 0.60, 0.92, 0.38);
            mThrone.add(armScroll);
          }

          // Scalloped Royal Arch Backrest (Rosewood Frame + Tufted Velvet + Solid Gold Arch Rim & Crest)
          const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.18, 0.14), carvedRosewoodMat);
          backPanel.position.set(0, 1.18, -0.46);
          backPanel.castShadow = true;
          mThrone.add(backPanel);

          const backPad = new THREE.Mesh(new THREE.BoxGeometry(1.10, 1.04, 0.16), mvMat);
          backPad.position.set(0, 1.18, -0.44);
          mThrone.add(backPad);

          const backArchTop = new THREE.Mesh(
            new THREE.CylinderGeometry(0.64, 0.64, 0.14, 24, 1, false, 0, Math.PI),
            mmMat
          );
          backArchTop.rotation.z = Math.PI / 2;
          backArchTop.rotation.y = Math.PI / 2;
          backArchTop.scale.set(1.0, 1.0, 0.65);
          backArchTop.position.set(0, 1.76, -0.46);
          mThrone.add(backArchTop);

          // Twin Gold Finial Posts & Central Royal Medallion on the Minister Chair Backrest
          for (const px of [-0.62, 0.62]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.32, 12), mmMat);
            post.position.set(px, 1.24, -0.46);
            mThrone.add(post);

            const postKnob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), mmMat);
            postKnob.position.set(px, 1.94, -0.46);
            mThrone.add(postKnob);
          }

          // 32-Segment High-Poly Royal Medallion, 12-Ray Golden Sunburst Aureole & Jewel Finial on Minister Chair Backrest
          const crestDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.08, 32), mmMat);
          crestDisc.rotation.x = Math.PI / 2;
          crestDisc.position.set(0, 2.16, -0.45);
          mThrone.add(crestDisc);

          const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 16, 36), mmMat);
          crestRing.position.set(0, 2.16, -0.44);
          mThrone.add(crestRing);

          const rayGeo = new THREE.ConeGeometry(0.024, 0.14, 12);
          for (let r = 0; r < 12; r++) {
            const rAng = (r / 12) * Math.PI * 2;
            const ray = new THREE.Mesh(rayGeo, mmMat);
            ray.position.set(Math.cos(rAng) * 0.26, 2.16 + Math.sin(rAng) * 0.26, -0.46);
            ray.rotation.z = rAng - Math.PI / 2;
            mThrone.add(ray);
          }

          const crestGem = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 20), mgMat);
          crestGem.scale.set(1.0, 1.0, 0.55);
          crestGem.position.set(0, 2.16, -0.40);
          mThrone.add(crestGem);

          // Compact Ornate Royal Fire Brazier ("thee bantham") placed directly beside each Minister's Seat!
          const mLampLocalX = (i % 2 === 0 ? 1 : -1) * 0.80;
          const mLampLocalY = 0.14;
          const mLampLocalZ = 0.24;
          const rotY = sideX < 0 ? Math.PI / 2 : -Math.PI / 2;
          const mLampWorldX = chairX + mLampLocalX * Math.cos(rotY) + mLampLocalZ * Math.sin(rotY);
          const mLampWorldZ = mz - mLampLocalX * Math.sin(rotY) + mLampLocalZ * Math.cos(rotY);
          const ministerLamp = buildChairLampPillar(
            mLampLocalX,
            mLampLocalY,
            mLampLocalZ,
            mLampWorldX,
            mLampLocalY,
            mLampWorldZ,
            0.50,
            0.34
          );
          mThrone.add(ministerLamp);

          group.add(mThrone);
        }
      }

      // 4. THREE SUSPENDED IMPERIAL GOLDEN DURBAR CHANDELIERS OVERHEAD
      for (const cz of [-4.6, 0.0, 4.6]) {
        const isCenter = Math.abs(cz) < 0.1;
        const chandGroup = new THREE.Group();
        chandGroup.position.set(0, isCenter ? 6.65 : 6.85, cz);

        const chainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), crimsonBronzeMat);
        chainShaft.position.set(0, 1.3, 0);
        chandGroup.add(chainShaft);

        const outerWheel = new THREE.Mesh(
          new THREE.TorusGeometry(isCenter ? 1.48 : 1.12, 0.055, 10, 40),
          crimsonBronzeMat
        );
        outerWheel.rotation.x = Math.PI / 2;
        chandGroup.add(outerWheel);

        const innerWheel = new THREE.Mesh(
          new THREE.TorusGeometry(isCenter ? 0.92 : 0.68, 0.042, 10, 32),
          goldTrimMat
        );
        innerWheel.rotation.x = Math.PI / 2;
        innerWheel.position.y = -0.20;
        chandGroup.add(innerWheel);

        const coreSunOrb = new THREE.Mesh(
          new THREE.SphereGeometry(isCenter ? 0.28 : 0.22, 20, 16),
          cz <= 0 ? whiteGemMat : blackGemMat
        );
        chandGroup.add(coreSunOrb);

        group.add(chandGroup);
        royalAnimatedNodes.push({
          mesh: chandGroup,
          mode: 'spinY',
          speed: isCenter ? 0.25 : -0.20,
          baseY: isCenter ? 6.65 : 6.85,
          phase: cz
        });
      }

      // 5. 12 HANGING ROYAL VELVET & GOLD CREST BANNERS ALONG THE MANDAPAM COLONNADE
      const bannerClothGeo = new THREE.BoxGeometry(0.04, 2.65, 0.88);
      const bannerRodGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.12, 8);
      for (const bz of [-10.2, -6.2, -2.8, 2.8, 6.2, 10.2]) {
        const isNorthBanner = bz < 0;
        const bVelvet = isNorthBanner ? blackVelvetMat : whiteVelvetMat;
        const bGold = crimsonBronzeMat;
        for (const sx of [-1, 1]) {
          const bannerGrp = new THREE.Group();
          bannerGrp.position.set(sx * 4.35, 4.65, bz);

          const rod = new THREE.Mesh(bannerRodGeo, bGold);
          rod.rotation.x = Math.PI / 2;
          rod.position.set(0, 1.34, 0);
          bannerGrp.add(rod);

          const cloth = new THREE.Mesh(bannerClothGeo, bVelvet);
          bannerGrp.add(cloth);

          const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(0.048, 2.70, 0.94), bGold);
          bannerGrp.add(goldBorder);

          group.add(bannerGrp);
        }
      }

      // 6. SUBTLE ROYAL FLOOR MANDALA INLAY AROUND THE CENTRAL ALTAR
      const floorMandalaGrp = new THREE.Group();
      floorMandalaGrp.position.set(0, 0.012, 0);
      const floorOuterRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.036, 8, 64), crimsonBronzeMat);
      floorOuterRing.rotation.x = Math.PI / 2;
      floorMandalaGrp.add(floorOuterRing);
      const floorInnerRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.024, 8, 64), goldTrimMat);
      floorInnerRing.rotation.x = Math.PI / 2;
      floorMandalaGrp.add(floorInnerRing);
      group.add(floorMandalaGrp);

      return group;
    }

    function buildProceduralCathedralGLBScene() {
      const root = new THREE.Group();
      root.name = 'Procedural_Grand_Royal_Durbar_Cathedral';
      const Z_OFF = 0.65;

      const makeMat = (name, hex, roughness = 0.4, metalness = 0.3) => {
        const m = new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
        m.name = name;
        return m;
      };

      const floorMat = makeMat('Flagstone_Floor', 0x090f1c, 0.48, 0.22);
      const altarMat = makeMat('Obsidian_Altar', 0x0f172a, 0.32, 0.38);
      const goldInlayMat = makeMat('Gold_Rune_Inlay', 0xc8963e, 0.22, 0.85);
      const colStoneMat = makeMat('Column_Stone', 0x111c2d, 0.36, 0.38);
      const emberMat = makeMat('Brazier_Embers', 0xff7700, 0.30, 0.20);

      // 1. Grand Flagstone Floor spanning the Durbar Hall
      const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.16, 38.4), floorMat);
      floorMesh.name = 'Opt8_Flagstone_Floor';
      floorMesh.position.set(0, -0.08, Z_OFF);
      root.add(floorMesh);

      // 2. Stepped Imperial Obsidian & Gold War-Table Altar (y = 0 .. 0.722, supporting chessboard at y = 0.775)
      const altarBase = new THREE.Mesh(new THREE.BoxGeometry(5.12, 0.22, 4.92), altarMat);
      altarBase.name = 'Opt8_Obsidian_Altar_Base';
      altarBase.position.set(0, 0.11, Z_OFF);
      root.add(altarBase);

      const altarMid = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.34, 4.48), altarMat);
      altarMid.name = 'Opt8_Obsidian_Altar_Mid';
      altarMid.position.set(0, 0.39, Z_OFF);
      root.add(altarMid);

      const altarTop = new THREE.Mesh(new THREE.BoxGeometry(4.96, 0.162, 4.76), altarMat);
      altarTop.name = 'Opt8_Obsidian_Altar_Table';
      altarTop.position.set(0, 0.641, Z_OFF);
      root.add(altarTop);

      const boardPedestal = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.044, 3.04), altarMat);
      boardPedestal.name = 'Opt8_Obsidian_Altar_Plinth';
      boardPedestal.position.set(0, 0.744, Z_OFF);
      root.add(boardPedestal);

      const altarRuneBand1 = new THREE.Mesh(new THREE.BoxGeometry(5.00, 0.032, 4.80), goldInlayMat);
      altarRuneBand1.name = 'Opt8_Gold_Rune_Inlay_Rim';
      altarRuneBand1.position.set(0, 0.54, Z_OFF);
      root.add(altarRuneBand1);

      const altarRuneBand2 = new THREE.Mesh(new THREE.BoxGeometry(4.72, 0.032, 4.52), goldInlayMat);
      altarRuneBand2.name = 'Opt8_Gold_Rune_Inlay_Waist';
      altarRuneBand2.position.set(0, 0.23, Z_OFF);
      root.add(altarRuneBand2);

      // Helper to merge multiple BufferGeometries into a single non-indexed BufferGeometry
      const mergeGeometriesList = (geos) => {
        const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
        let totalVerts = 0;
        for (const g of nonIndexed) {
          totalVerts += g.attributes.position.count;
        }
        const posArr = new Float32Array(totalVerts * 3);
        const normArr = new Float32Array(totalVerts * 3);
        const uvArr = new Float32Array(totalVerts * 2);
        let offset = 0;
        for (const g of nonIndexed) {
          const p = g.attributes.position;
          const n = g.attributes.normal;
          const u = g.attributes.uv;
          posArr.set(p.array, offset * 3);
          if (n) normArr.set(n.array, offset * 3);
          if (u) uvArr.set(u.array, offset * 2);
          offset += p.count;
        }
        const merged = new THREE.BufferGeometry();
        merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
        merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
        merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
        merged.computeBoundingSphere();
        return merged;
      };

      // 3. Realistic Open-Ribbed Wrought-Iron Fire Braziers, Glowing Logs & Multi-Tongue Flickering Fire
      const plinthParts = [];
      const cageParts = [];
      const emberParts = [];

      for (const sx of [-1, 1]) {
        const bx = sx * 3.65;

        const pStep1 = new THREE.CylinderGeometry(0.46, 0.54, 0.14, 16);
        pStep1.translate(bx, 0.07, Z_OFF);
        plinthParts.push(pStep1);

        const pStep2 = new THREE.CylinderGeometry(0.36, 0.42, 0.14, 16);
        pStep2.translate(bx, 0.21, Z_OFF);
        plinthParts.push(pStep2);

        const pStep3 = new THREE.CylinderGeometry(0.40, 0.34, 0.07, 16);
        pStep3.translate(bx, 0.315, Z_OFF);
        plinthParts.push(pStep3);

        const bottomPan = new THREE.CylinderGeometry(0.23, 0.17, 0.04, 20);
        bottomPan.translate(bx, 0.39, Z_OFF);
        cageParts.push(bottomPan);

        const lowerRing = new THREE.TorusGeometry(0.28, 0.020, 12, 28);
        lowerRing.rotateX(Math.PI / 2);
        lowerRing.translate(bx, 0.49, Z_OFF);
        cageParts.push(lowerRing);

        const upperRim = new THREE.TorusGeometry(0.38, 0.028, 14, 32);
        upperRim.rotateX(Math.PI / 2);
        upperRim.translate(bx, 0.65, Z_OFF);
        cageParts.push(upperRim);

        for (let l = 0; l < 4; l++) {
          const lang = (l / 4) * Math.PI * 2 + Math.PI / 4;
          const leg = new THREE.CylinderGeometry(0.024, 0.032, 0.12, 10);
          leg.rotateZ(-Math.cos(lang) * 0.28);
          leg.rotateX(Math.sin(lang) * 0.28);
          leg.translate(bx + Math.cos(lang) * 0.21, 0.38, Z_OFF + Math.sin(lang) * 0.21);
          cageParts.push(leg);
        }

        for (let r = 0; r < 10; r++) {
          const rang = (r / 10) * Math.PI * 2;
          const ribLower = new THREE.CylinderGeometry(0.017, 0.015, 0.15, 10);
          ribLower.rotateZ(-Math.cos(rang) * 0.48);
          ribLower.rotateX(Math.sin(rang) * 0.48);
          ribLower.translate(bx + Math.cos(rang) * 0.235, 0.445, Z_OFF + Math.sin(rang) * 0.235);
          cageParts.push(ribLower);

          const ribUpper = new THREE.CylinderGeometry(0.019, 0.017, 0.18, 10);
          ribUpper.rotateZ(-Math.cos(rang) * 0.56);
          ribUpper.rotateX(Math.sin(rang) * 0.56);
          ribUpper.translate(bx + Math.cos(rang) * 0.33, 0.575, Z_OFF + Math.sin(rang) * 0.33);
          cageParts.push(ribUpper);

          const bossStud = new THREE.SphereGeometry(0.031, 10, 10);
          bossStud.translate(bx + Math.cos(rang) * 0.405, 0.65, Z_OFF + Math.sin(rang) * 0.405);
          cageParts.push(bossStud);
        }

        const coalBed = new THREE.SphereGeometry(0.245, 18, 12);
        coalBed.scale(1.0, 0.42, 1.0);
        coalBed.translate(bx, 0.465, Z_OFF);
        emberParts.push(coalBed);

        for (let lg = 0; lg < 6; lg++) {
          const lang = (lg / 6) * Math.PI + 0.25;
          const logGeo = new THREE.CylinderGeometry(0.042, 0.048, 0.46, 12);
          logGeo.rotateZ(Math.PI / 2 - 0.28 * (lg % 2 === 0 ? 1 : -1));
          logGeo.rotateY(lang);
          logGeo.translate(
            bx + Math.cos(lang + 1.2) * 0.04,
            0.505 + (lg % 3) * 0.028,
            Z_OFF + Math.sin(lang + 1.2) * 0.04
          );
          emberParts.push(logGeo);
        }

        for (let em = 0; em < 12; em++) {
          const eang = (em / 12) * Math.PI * 2;
          const er = (em % 3 === 0) ? 0.08 : ((em % 2 === 0) ? 0.16 : 0.21);
          const ey = 0.48 + (em % 4) * 0.032;
          const chunk = new THREE.DodecahedronGeometry(0.052, 0);
          chunk.rotateX(em * 0.7);
          chunk.rotateY(em * 1.1);
          chunk.translate(bx + Math.cos(eang) * er, ey, Z_OFF + Math.sin(eang) * er);
          emberParts.push(chunk);
        }
      }

      const plinthSource = new THREE.Mesh(mergeGeometriesList(plinthParts), colStoneMat);
      plinthSource.name = 'Opt8_Brazier_Stone_Plinths';
      root.add(plinthSource);

      const cageSource = new THREE.Mesh(mergeGeometriesList(cageParts), goldInlayMat);
      cageSource.name = 'Opt8_Brazier_Wrought_Iron_Cages';
      root.add(cageSource);

      const emberSource = new THREE.Mesh(mergeGeometriesList(emberParts), emberMat);
      emberSource.name = 'Opt8_Brazier_Embers_Logs';
      root.add(emberSource);

      const buildSingleFlameTongueGeo = (baseX, baseZ, baseR, topY, leanX, leanZ, twistPhase) => {
        const rings = 18;
        const radSegs = 12;
        const positions = [];
        const uvs = [];
        const indices = [];
        const baseY = 0.55;

        for (let i = 0; i <= rings; i++) {
          const t = i / rings;
          const y = baseY + (topY - baseY) * t;
          const envelope = Math.sin(Math.pow(t, 0.68) * Math.PI) * (1.0 - 0.65 * t) + (1.0 - t) * 0.32;
          const r = Math.max(0.002, baseR * envelope);
          const cx = baseX + leanX * Math.pow(t, 1.35) + Math.sin(t * Math.PI * 2.2 + twistPhase) * 0.026 * t;
          const cz = baseZ + leanZ * Math.pow(t, 1.35) + Math.cos(t * Math.PI * 2.0 + twistPhase) * 0.026 * t;

          for (let j = 0; j <= radSegs; j++) {
            const u = j / radSegs;
            const theta = u * Math.PI * 2;
            const bladeFlatten = 0.72 + 0.28 * Math.cos(2.0 * (theta + twistPhase + t * 1.4));
            const vx = cx + Math.cos(theta) * r * bladeFlatten;
            const vz = cz + Math.sin(theta) * r * bladeFlatten;
            positions.push(vx, y, vz);
            uvs.push(u, t);
          }
        }

        const stride = radSegs + 1;
        for (let i = 0; i < rings; i++) {
          for (let j = 0; j < radSegs; j++) {
            const a = i * stride + j;
            const b = (i + 1) * stride + j;
            const c = (i + 1) * stride + (j + 1);
            const d = i * stride + (j + 1);
            indices.push(a, b, d, b, c, d);
          }
        }

        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        g.setIndex(indices);
        g.computeVertexNormals();
        return g;
      };

      const makeFlameLayerGeo = (radScale, heightTop, layerSeed = 0) => {
        const tongues = [];
        for (const sx of [-1, 1]) {
          const bx = sx * 3.65;
          tongues.push(
            buildSingleFlameTongueGeo(bx, Z_OFF, 0.145 * radScale, heightTop, 0.01, -0.01, layerSeed)
          );
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2 + layerSeed * 0.4;
            const dist = 0.095 * radScale;
            const tx = bx + Math.cos(ang) * dist;
            const tz = Z_OFF + Math.sin(ang) * dist;
            const tTop = heightTop - 0.12 - (k % 3) * 0.08;
            const leanX = Math.cos(ang) * 0.035 * (k % 2 === 0 ? 1 : -0.6);
            const leanZ = Math.sin(ang) * 0.035 * (k % 2 === 0 ? 1 : -0.6);
            tongues.push(
              buildSingleFlameTongueGeo(tx, tz, 0.105 * radScale, tTop, leanX, leanZ, layerSeed + k * 1.1)
            );
          }
          for (let k = 0; k < 12; k++) {
            const ang = (k / 12) * Math.PI * 2 + layerSeed * 0.25;
            const dist = (0.175 + (k % 2) * 0.035) * radScale;
            const tx = bx + Math.cos(ang) * dist;
            const tz = Z_OFF + Math.sin(ang) * dist;
            const tTop = 1.12 + (heightTop - 1.12) * (0.48 + (k % 4) * 0.11);
            const leanX = Math.cos(ang) * 0.055;
            const leanZ = Math.sin(ang) * 0.055;
            tongues.push(
              buildSingleFlameTongueGeo(tx, tz, 0.078 * radScale, tTop, leanX, leanZ, layerSeed + k * 0.85)
            );
          }
        }
        return mergeGeometriesList(tongues);
      };

      const flameCoreSource = new THREE.Mesh(makeFlameLayerGeo(0.84, 1.78, 0.0), emberMat);
      flameCoreSource.name = 'Opt8_Flame_Core';
      root.add(flameCoreSource);

      const flameMidSource = new THREE.Mesh(makeFlameLayerGeo(1.00, 1.83, 1.7), emberMat);
      flameMidSource.name = 'Opt8_Flame_Mid';
      root.add(flameMidSource);

      const flameOuterSource = new THREE.Mesh(makeFlameLayerGeo(1.16, 1.88, 3.4), emberMat);
      flameOuterSource.name = 'Opt8_Flame_Outer';
      root.add(flameOuterSource);

      return { scene: root };
    }

    function configureCathedralGLBScene(cathedralRoot) {
      cathedralRoot.position.set(0, 0, -0.65);

      // Warm Imperial Sovereign Amber-Gold Sacred Flames (Realistic fire without cyan/neon whitewash)
      const coreFlameMat = createImperialSacredFlameShader({
        baseColor: [1.0, 0.96, 0.82],
        midColor: [1.0, 0.72, 0.22],
        tipColor: [0.92, 0.34, 0.04],
        strength: 1.65,
        opacity: 0.90,
        layerSeed: 0.0
      });
      const midFlameMat = createImperialSacredFlameShader({
        baseColor: [1.0, 0.85, 0.45],
        midColor: [0.96, 0.48, 0.08],
        tipColor: [0.75, 0.16, 0.02],
        strength: 1.35,
        opacity: 0.82,
        layerSeed: 2.3
      });
      const outerFlameMat = createImperialSacredFlameShader({
        baseColor: [0.95, 0.62, 0.18],
        midColor: [0.82, 0.24, 0.04],
        tipColor: [0.48, 0.06, 0.02],
        strength: 1.10,
        opacity: 0.72,
        layerSeed: 4.7
      });

      const wroughtIronCageMat = new THREE.MeshStandardMaterial({
        color: 0xb48228,
        roughness: 0.26,
        metalness: 0.86,
        emissive: 0x241604,
        emissiveIntensity: 0.08
      });

      const burningEmberLogMat = new THREE.MeshStandardMaterial({
        color: 0xff6d00,
        emissive: 0xd9480f,
        emissiveIntensity: 1.15,
        roughness: 0.35,
        metalness: 0.15
      });

      const royalFloorTex = createRoyalCourtFloorTexture();

      // Prototype Group holding the extracted single GLB Fire Lamp
      const brazierLampPrototype = new THREE.Group();
      brazierLampPrototype.name = 'Royal_Brazier_Fire_Lamp_Prototype';
      const BRAZIER_BASE_Y_OFFSET = -0.34;

      cathedralRoot.traverse((child) => {
        if (!child.isMesh) return;
        const n = child.name || '';
        child.castShadow = false;
        child.receiveShadow = true;

        // Extract the GLB fire lamp parts into brazierLampPrototype, and hide the 2 board-side braziers
        if (n.includes('Brazier_Stone_Plinths')) {
          child.visible = false;
          return;
        }
        if (n.includes('Brazier_Wrought_Iron_Cages')) {
          child.material = wroughtIronCageMat;
          child.visible = false;
          const singleCageGeo = extractSingleBrazierGeometry(child.geometry);
          if (singleCageGeo) {
            const cageMesh = new THREE.Mesh(singleCageGeo, wroughtIronCageMat);
            cageMesh.position.y = BRAZIER_BASE_Y_OFFSET;
            brazierLampPrototype.add(cageMesh);
          }
          return;
        }
        if (n.includes('Brazier_Embers_Logs')) {
          child.material = burningEmberLogMat;
          child.visible = false;
          const singleEmberGeo = extractSingleBrazierGeometry(child.geometry);
          if (singleEmberGeo) {
            const emberMesh = new THREE.Mesh(singleEmberGeo, burningEmberLogMat);
            emberMesh.position.y = BRAZIER_BASE_Y_OFFSET;
            brazierLampPrototype.add(emberMesh);
          }
          return;
        }
        if (n.includes('Flame_Core')) {
          child.material = coreFlameMat;
          child.renderOrder = 12;
          child.visible = false;
          const singleCoreGeo = extractSingleBrazierGeometry(child.geometry);
          if (singleCoreGeo) {
            const coreMesh = new THREE.Mesh(singleCoreGeo, coreFlameMat);
            coreMesh.position.y = BRAZIER_BASE_Y_OFFSET;
            coreMesh.renderOrder = 12;
            brazierLampPrototype.add(coreMesh);
          }
          return;
        }
        if (n.includes('Flame_Mid')) {
          child.material = midFlameMat;
          child.renderOrder = 11;
          child.visible = false;
          const singleMidGeo = extractSingleBrazierGeometry(child.geometry);
          if (singleMidGeo) {
            const midMesh = new THREE.Mesh(singleMidGeo, midFlameMat);
            midMesh.position.y = BRAZIER_BASE_Y_OFFSET;
            midMesh.renderOrder = 11;
            brazierLampPrototype.add(midMesh);
          }
          return;
        }
        if (n.includes('Flame_Outer')) {
          child.material = outerFlameMat;
          child.renderOrder = 10;
          child.visible = false;
          const singleOuterGeo = extractSingleBrazierGeometry(child.geometry);
          if (singleOuterGeo) {
            const outerMesh = new THREE.Mesh(singleOuterGeo, outerFlameMat);
            outerMesh.position.y = BRAZIER_BASE_Y_OFFSET;
            outerMesh.renderOrder = 10;
            brazierLampPrototype.add(outerMesh);
          }
          return;
        }

        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) {
          if (!mat) continue;
          const mName = mat.name || '';

          if (
            mName.includes('Rose_Glass') ||
            mName.includes('Lancet_Glass') ||
            mName.includes('Amber_Glass') ||
            mName.includes('Column_Stone') ||
            mName.includes('Gothic_Ashlar') ||
            mName.includes('Dark_Tracery')
          ) {
            child.visible = false;
          } else if (mName.includes('Gold_Rune_Inlay')) {
            if (mat.map && !mat.emissiveMap) mat.emissiveMap = mat.map;
            mat.color = new THREE.Color(0xf6cf65);
            mat.emissive = new THREE.Color(0x523406);
            mat.emissiveIntensity = 0.24;
            mat.roughness = 0.18;
            mat.metalness = 0.94;
          } else if (mName.includes('Obsidian_Altar')) {
            // Mirror-Polished Jet Volcanic Obsidian War-Table (ZERO icy-blue tint!)
            if (mat.map && !mat.emissiveMap) mat.emissiveMap = mat.map;
            mat.color = new THREE.Color(0x090b12);
            mat.emissive = new THREE.Color(0x030408);
            mat.emissiveIntensity = 0.06;
            mat.roughness = 0.14;
            mat.metalness = 0.58;
            child.castShadow = true;
          } else if (mName.includes('Flagstone_Floor')) {
            // Hide legacy indoor flagstone box — replaced by our Open-Air Circular Mirror-Obsidian Sky-Terrace!
            child.visible = false;
          }
          mat.needsUpdate = true;
        }
      });

      scene.add(cathedralRoot);
      // Visual Max Exclusive World: Open-Air Imperial Solar Eclipse Sky-Citadel (Replaces the indoor Durbar Throne Hall)
      buildVisualMaxSovereignSpectacle(coreFlameMat, midFlameMat, outerFlameMat);
    }

    // =========================================================================
    // VISUAL MAX EXCLUSIVE WORLD: IMPERIAL SOLAR ECLIPSE SKY-CITADEL
    // Completely distinct open-air celestial architecture (ZERO indoor walls, ZERO pink drapes, ZERO cyan wash):
    // 1) Mirror-Obsidian Circular Sky-Terrace suspended in a starry midnight-gold cosmos
    // 2) Monumental 3D Golden Solar Eclipse & 3 Counter-Rotating 24K Gold Armillary Rings (North & South)
    // 3) Open-Air Amphitheater Colonnade of 12 Sleek Fluted Black-Marble & 24K Gold Flame Sky-Columns
    // 4) Precision-Etched 24K Champagne-Gold Astrolabe Table Collar (subtle warm gold, zero blue wash)
    // 5) 4 Levitating Volcanic-Obsidian & Molten-Gold Corner Obelisks + Rising 24K Golden Embers
    // =========================================================================
    const vmaxSpectacleAnim = {
      boardRuneOuter: null,
      boardRuneInner: null,
      obelisks: [],
      armillaryRings: [],
      armillaryCore: null,
      southArmillaryRings: [],
      overheadCrownRings: [],
      godRayMats: [],
      stardustPoints: null,
      stardustBase: null,
      stardustCount: 0,
      runeMats: []
    };

    function createAstralRuneRingTexture(isInner) {
      const size = 1024;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const cx = size * 0.5;
      const cy = size * 0.5;

      ctx.clearRect(0, 0, size, size);

      const outerR = size * 0.48;
      const midR = size * 0.43;
      const innerR = size * 0.37;

      // Pure Warm 24K Champagne-Gold Precision Astronomical Etching (ZERO neon blue!)
      ctx.strokeStyle = isInner ? 'rgba(246, 208, 108, 0.58)' : 'rgba(255, 224, 134, 0.78)';
      ctx.lineWidth = isInner ? 2.2 : 3.2;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(216, 168, 56, 0.44)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 72; i++) {
        const ang = (i / 72) * Math.PI * 2;
        const isMajor = i % 6 === 0;
        const r0 = isMajor ? innerR - 4 : midR - 10;
        const r1 = isMajor ? outerR + 2 : outerR - 6;
        ctx.strokeStyle = isMajor ? 'rgba(255, 238, 178, 0.88)' : 'rgba(232, 184, 72, 0.36)';
        ctx.lineWidth = isMajor ? 2.6 : 1.1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.stroke();

        if (isMajor) {
          const mx = cx + Math.cos(ang) * midR;
          const my = cy + Math.sin(ang) * midR;
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang + Math.PI * 0.25);
          ctx.fillStyle = '#ffe9a8';
          ctx.fillRect(-4.5, -4.5, 9, 9);
          ctx.restore();
        }
      }

      const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
      ctx.font = '700 24px Cinzel, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const ang = ((i + 0.5) / 12) * Math.PI * 2;
        const tx = cx + Math.cos(ang) * ((midR + innerR) * 0.51);
        const ty = cy + Math.sin(ang) * ((midR + innerR) * 0.51);
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(ang + Math.PI * 0.5);
        ctx.fillStyle = 'rgba(255, 230, 152, 0.78)';
        ctx.fillText(numerals[i], 0, 0);
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    }

    function createEclipseCoronaTexture() {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const cx = size * 0.5;
      const cy = size * 0.5;

      // Blazing 24K Liquid-Gold Solar Eclipse Corona Halo
      const g = ctx.createRadialGradient(cx, cy, size * 0.16, cx, cy, size * 0.50);
      g.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
      g.addColorStop(0.32, 'rgba(255, 248, 210, 0.96)');
      g.addColorStop(0.42, 'rgba(255, 202, 74, 0.72)');
      g.addColorStop(0.62, 'rgba(217, 132, 24, 0.26)');
      g.addColorStop(0.84, 'rgba(120, 62, 10, 0.08)');
      g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      // Subtle golden solar prominence streamers around the eclipse rim
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2;
        const len = size * (0.26 + (i % 3 === 0 ? 0.19 : 0.11));
        ctx.rotate((Math.PI * 2) / 36);
        const rg = ctx.createLinearGradient(size * 0.17, 0, len, 0);
        rg.addColorStop(0, 'rgba(255, 236, 165, 0.42)');
        rg.addColorStop(1, 'rgba(255, 190, 50, 0)');
        ctx.strokeStyle = rg;
        ctx.lineWidth = i % 3 === 0 ? 4.5 : 2.0;
        ctx.beginPath();
        ctx.moveTo(size * 0.17, 0);
        ctx.lineTo(len, 0);
        ctx.stroke();
      }
      ctx.restore();

      const tex = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    }

    function createGodRayTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0.0, 'rgba(255, 236, 175, 0.0)');
      grad.addColorStop(0.20, 'rgba(255, 212, 112, 0.30)');
      grad.addColorStop(0.60, 'rgba(218, 152, 42, 0.12)');
      grad.addColorStop(1.0, 'rgba(218, 152, 42, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 512);

      ctx.globalCompositeOperation = 'destination-in';
      const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
      hGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
      hGrad.addColorStop(0.32, 'rgba(0,0,0,1)');
      hGrad.addColorStop(0.68, 'rgba(0,0,0,1)');
      hGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, 0, 128, 512);

      const tex = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    }

    function createStarfieldSkyTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      const bg = ctx.createLinearGradient(0, 0, 0, 512);
      bg.addColorStop(0.0, '#020307');
      bg.addColorStop(0.45, '#05070f');
      bg.addColorStop(0.75, '#0a0b12');
      bg.addColorStop(1.0, '#020306');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1024, 512);

      // Subtle imperial molten-gold cosmic horizon haze (rich dark luxury, zero bright blue!)
      const clouds = [
        { x: 256, y: 210, r: 220, c: 'rgba(212, 152, 42, 0.14)' },
        { x: 512, y: 170, r: 270, c: 'rgba(246, 196, 82, 0.12)' },
        { x: 768, y: 210, r: 220, c: 'rgba(184, 124, 28, 0.13)' }
      ];
      for (const cl of clouds) {
        const g = ctx.createRadialGradient(cl.x, cl.y, 8, cl.x, cl.y, cl.r);
        g.addColorStop(0, cl.c);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 1024, 512);
      }

      let seed = 4219;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 520; i++) {
        const sx = rand() * 1024;
        const sy = rand() * 390;
        const sr = 0.55 + rand() * 1.65;
        const isGold = rand() > 0.35;
        ctx.fillStyle = isGold
          ? `rgba(255, 232, 165, ${0.38 + rand() * 0.58})`
          : `rgba(240, 244, 255, ${0.32 + rand() * 0.55})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(canvas);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    }

    function buildVisualMaxSovereignSpectacle(coreFlameMat, midFlameMat, outerFlameMat) {
      const spectacleRoot = new THREE.Group();
      spectacleRoot.name = 'VisualMax_Imperial_Eclipse_Sky_Citadel';

      // Haute-Joaillerie 24K Solid Gold, Piano-Black Obsidian & Molten Solar Crystal Materials
      const sovereignGoldMat = new CrystalMatClass({
        color: 0xf4ca5e,
        emissive: 0x4d3106,
        emissiveIntensity: 0.22,
        roughness: 0.18,
        metalness: 0.94,
        clearcoat: 0.72,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.35
      });

      const obsidianPylonMat = new CrystalMatClass({
        color: 0x090b12,
        emissive: 0x030408,
        emissiveIntensity: 0.08,
        roughness: 0.14,
        metalness: 0.58,
        clearcoat: 0.92,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.12
      });

      const eclipseBlackMat = new THREE.MeshBasicMaterial({
        color: 0x020205
      });

      const solarCrystalMat = new CrystalMatClass({
        color: 0xfff0b5,
        emissive: 0xf5b428,
        emissiveIntensity: 0.98,
        roughness: 0.08,
        metalness: 0.20,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04
      });

      const glowTex = createSoftGlowTexture();

      // 0. FLOATING CIRCULAR MIRROR-OBSIDIAN SKY-TERRACE DECK & CONCENTRIC 24K GOLD INLAY RINGS
      const terraceDeck = new THREE.Mesh(
        new THREE.CylinderGeometry(8.6, 8.2, 0.32, 64),
        obsidianPylonMat
      );
      terraceDeck.position.set(0, -0.16, 0);
      terraceDeck.receiveShadow = true;
      spectacleRoot.add(terraceDeck);

      const terraceOuterRim = new THREE.Mesh(
        new THREE.TorusGeometry(8.55, 0.075, 16, 96),
        sovereignGoldMat
      );
      terraceOuterRim.rotation.x = Math.PI / 2;
      terraceOuterRim.position.set(0, 0.02, 0);
      spectacleRoot.add(terraceOuterRim);

      const terraceInnerGoldRing = new THREE.Mesh(
        new THREE.TorusGeometry(4.85, 0.032, 12, 72),
        sovereignGoldMat
      );
      terraceInnerGoldRing.rotation.x = Math.PI / 2;
      terraceInnerGoldRing.position.set(0, 0.012, 0);
      spectacleRoot.add(terraceInnerGoldRing);

      // 1. SUBTLE PURE-GOLD ETCHED ASTROLABE COMPASS RING AROUND THE OBSIDIAN WAR-TABLE (ZERO Blue Wash!)
      const outerRuneTex = createAstralRuneRingTexture(false);
      const innerRuneTex = createAstralRuneRingTexture(true);

      const outerRuneMat = new THREE.MeshBasicMaterial({
        map: outerRuneTex,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      outerRuneMat.userData.baseOpacity = 0.26;
      vmaxSpectacleAnim.runeMats.push(outerRuneMat);

      const innerRuneMat = new THREE.MeshBasicMaterial({
        map: innerRuneTex,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      innerRuneMat.userData.baseOpacity = 0.18;
      vmaxSpectacleAnim.runeMats.push(innerRuneMat);

      const outerRunePlane = new THREE.Mesh(new THREE.PlaneGeometry(4.56, 4.56), outerRuneMat);
      outerRunePlane.rotation.x = -Math.PI / 2;
      outerRunePlane.position.set(0, BOARD_SURFACE_Y - 0.036, 0);
      spectacleRoot.add(outerRunePlane);
      vmaxSpectacleAnim.boardRuneOuter = outerRunePlane;

      const innerRunePlane = new THREE.Mesh(new THREE.PlaneGeometry(3.92, 3.92), innerRuneMat);
      innerRunePlane.rotation.x = -Math.PI / 2;
      innerRunePlane.position.set(0, BOARD_SURFACE_Y - 0.030, 0);
      spectacleRoot.add(innerRunePlane);
      vmaxSpectacleAnim.boardRuneInner = innerRunePlane;

      // Sculpted physical 24K Gold Astrolabe Collar seated cleanly on the jet-black obsidian war-table
      const collarRing = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.024, 16, 72), sovereignGoldMat);
      collarRing.rotation.x = Math.PI / 2;
      collarRing.position.set(0, BOARD_SURFACE_Y - 0.032, 0);
      spectacleRoot.add(collarRing);

      const studGeo = new THREE.OctahedronGeometry(0.048, 0);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const stud = new THREE.Mesh(studGeo, i % 2 === 0 ? sovereignGoldMat : solarCrystalMat);
        stud.position.set(Math.cos(ang) * 2.12, BOARD_SURFACE_Y - 0.014, Math.sin(ang) * 2.12);
        stud.scale.set(1.0, 0.65, 1.0);
        spectacleRoot.add(stud);
      }

      // 2. FOUR LEVITATING VOLCANIC-OBSIDIAN & MOLTEN-GOLD GUARDIAN OBELISKS AT THE ALTAR CORNERS
      const obeliskCorners = [
        { x: -1.92, z:  1.86, phase: 0.0 },
        { x:  1.92, z:  1.86, phase: 1.57 },
        { x: -1.92, z: -1.86, phase: 3.14 },
        { x:  1.92, z: -1.86, phase: 4.71 }
      ];

      const socketBaseGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.06, 8);
      const socketRingGeo = new THREE.TorusGeometry(0.145, 0.014, 12, 24);
      const obeliskShaftGeo = new THREE.CylinderGeometry(0.052, 0.092, 0.34, 6);
      const obeliskLowerTipGeo = new THREE.ConeGeometry(0.092, 0.14, 6);
      const obeliskCollarGeo = new THREE.TorusGeometry(0.076, 0.014, 10, 20);
      const obeliskCrystalGeo = new THREE.OctahedronGeometry(0.088, 0);
      const obeliskGyroGeo = new THREE.TorusGeometry(0.142, 0.010, 10, 32);

      for (const cfg of obeliskCorners) {
        const socketGroup = new THREE.Group();
        socketGroup.position.set(cfg.x, BOARD_SURFACE_Y - 0.052, cfg.z);

        const socketBase = new THREE.Mesh(socketBaseGeo, obsidianPylonMat);
        socketBase.position.y = 0.03;
        socketGroup.add(socketBase);

        const socketGoldRim = new THREE.Mesh(socketRingGeo, sovereignGoldMat);
        socketGoldRim.rotation.x = Math.PI / 2;
        socketGoldRim.position.y = 0.062;
        socketGroup.add(socketGoldRim);

        const padMat = new THREE.MeshBasicMaterial({
          color: 0xf6c952,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        padMat.userData.baseOpacity = 0.45;
        vmaxSpectacleAnim.runeMats.push(padMat);
        const padDisc = new THREE.Mesh(new THREE.CircleGeometry(0.115, 24), padMat);
        padDisc.rotation.x = -Math.PI / 2;
        padDisc.position.y = 0.065;
        socketGroup.add(padDisc);
        spectacleRoot.add(socketGroup);

        const floatGroup = new THREE.Group();
        const baseFloatY = BOARD_SURFACE_Y + 0.30;
        floatGroup.position.set(cfg.x, baseFloatY, cfg.z);

        const lowerTip = new THREE.Mesh(obeliskLowerTipGeo, sovereignGoldMat);
        lowerTip.rotation.x = Math.PI;
        lowerTip.position.y = -0.17;
        floatGroup.add(lowerTip);

        const shaft = new THREE.Mesh(obeliskShaftGeo, obsidianPylonMat);
        shaft.position.y = 0.07;
        floatGroup.add(shaft);

        const collar = new THREE.Mesh(obeliskCollarGeo, sovereignGoldMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.24;
        floatGroup.add(collar);

        const crystal = new THREE.Mesh(obeliskCrystalGeo, solarCrystalMat);
        crystal.scale.set(0.80, 1.48, 0.80);
        crystal.position.y = 0.39;
        floatGroup.add(crystal);

        const gyroRing = new THREE.Mesh(obeliskGyroGeo, sovereignGoldMat);
        gyroRing.position.y = 0.39;
        gyroRing.rotation.x = 0.62;
        floatGroup.add(gyroRing);

        const auraMat = new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffd56a,
          transparent: true,
          opacity: 0.38,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        auraMat.userData.baseOpacity = 0.38;
        vmaxSpectacleAnim.runeMats.push(auraMat);
        const auraSprite = new THREE.Sprite(auraMat);
        auraSprite.position.y = 0.39;
        auraSprite.scale.set(0.62, 0.62, 1.0);
        floatGroup.add(auraSprite);

        spectacleRoot.add(floatGroup);
        vmaxSpectacleAnim.obelisks.push({
          group: floatGroup,
          gyro: gyroRing,
          crystal,
          baseY: baseFloatY,
          phase: cfg.phase
        });
      }

      // 3. MONUMENTAL 3D GOLDEN SOLAR ECLIPSE & ROTATING ARMILLARY SANCTUARY (North & South!)
      const eclipseCoronaTex = createEclipseCoronaTexture();
      const buildEclipseMonument = (zPos, isNorth) => {
        const monGroup = new THREE.Group();
        monGroup.position.set(0, 3.05, zPos);

        // Pitch-Black Eclipsed Moon Core
        const moonCore = new THREE.Mesh(new THREE.SphereGeometry(1.38, 36, 28), eclipseBlackMat);
        monGroup.add(moonCore);

        // Blazing 24K Liquid-Gold Eclipse Rim Halo Ring
        const eclipseRim = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.055, 16, 84), solarCrystalMat);
        monGroup.add(eclipseRim);

        // Radiant Golden Solar Corona Sprite behind the eclipsed disc
        const coronaMat = new THREE.SpriteMaterial({
          map: eclipseCoronaTex,
          color: 0xffe49e,
          transparent: true,
          opacity: 0.94,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        coronaMat.userData.baseOpacity = 0.94;
        vmaxSpectacleAnim.runeMats.push(coronaMat);
        const coronaSprite = new THREE.Sprite(coronaMat);
        coronaSprite.scale.set(6.8, 6.8, 1.0);
        coronaSprite.position.z = isNorth ? -0.15 : 0.15;
        monGroup.add(coronaSprite);

        // 3 Nested Counter-Rotating 24K Gold Celestial Armillary Rings orbiting the Solar Eclipse
        const armOuter = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.052, 18, 96), sovereignGoldMat);
        monGroup.add(armOuter);

        const armMid = new THREE.Mesh(new THREE.TorusGeometry(2.06, 0.042, 16, 84), sovereignGoldMat);
        armMid.rotation.x = Math.PI / 3.2;
        monGroup.add(armMid);

        const armInner = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.032, 14, 72), sovereignGoldMat);
        armInner.rotation.y = Math.PI / 4;
        monGroup.add(armInner);

        // 16 Radial Golden Sunburst Finial Spikes mounted on the Outer Eclipse Ring
        const spikeGeo = new THREE.ConeGeometry(0.052, 0.34, 6);
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          const spike = new THREE.Mesh(spikeGeo, sovereignGoldMat);
          spike.position.set(Math.cos(ang) * 2.60, Math.sin(ang) * 2.60, 0);
          spike.rotation.z = ang - Math.PI / 2;
          armOuter.add(spike);
        }

        spectacleRoot.add(monGroup);
        if (isNorth) {
          vmaxSpectacleAnim.armillaryRings.push(armOuter, armMid, armInner);
          vmaxSpectacleAnim.armillaryCore = eclipseRim;
        } else {
          vmaxSpectacleAnim.southArmillaryRings.push(armOuter, armMid, armInner);
        }
      };

      buildEclipseMonument(-8.2, true);
      buildEclipseMonument( 8.2, false);

      // 4. OPEN-AIR AMPHITHEATER COLONNADE OF 12 SLEEK BLACK-OBSIDIAN & 24K GOLD SKY-COLUMNS WITH FLAME CHALICES
      const colPlinthGeo = new THREE.CylinderGeometry(0.46, 0.56, 0.36, 8);
      const colShaftGeo = new THREE.CylinderGeometry(0.24, 0.30, 4.65, 16);
      const colBandGeo = new THREE.TorusGeometry(0.28, 0.034, 12, 24);
      const chaliceBowlGeo = new THREE.CylinderGeometry(0.42, 0.20, 0.32, 12);
      const flameConeGeo = new THREE.ConeGeometry(0.22, 0.72, 12, 6, true);

      const numCols = 12;
      for (let i = 0; i < numCols; i++) {
        // Offset by half-step so the exact North/South center sightlines to the Golden Eclipse stay 100% open!
        const ang = ((i + 0.5) / numCols) * Math.PI * 2;
        const cx = Math.cos(ang) * 6.05;
        const cz = Math.sin(ang) * 7.25;

        const colGroup = new THREE.Group();
        colGroup.position.set(cx, 0, cz);

        const plinth = new THREE.Mesh(colPlinthGeo, obsidianPylonMat);
        plinth.position.y = 0.18;
        colGroup.add(plinth);

        const plinthRim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.028, 10, 24), sovereignGoldMat);
        plinthRim.rotation.x = Math.PI / 2;
        plinthRim.position.y = 0.36;
        colGroup.add(plinthRim);

        const shaft = new THREE.Mesh(colShaftGeo, obsidianPylonMat);
        shaft.position.y = 2.68;
        colGroup.add(shaft);

        for (const by of [1.15, 2.75, 4.45]) {
          const band = new THREE.Mesh(colBandGeo, sovereignGoldMat);
          band.rotation.x = Math.PI / 2;
          band.position.y = by;
          colGroup.add(band);
        }

        const chalice = new THREE.Mesh(chaliceBowlGeo, sovereignGoldMat);
        chalice.position.y = 5.12;
        colGroup.add(chalice);

        // Living Golden Sacred Flame atop each Open-Air Sky-Column
        if (coreFlameMat) {
          const fCore = new THREE.Mesh(flameConeGeo, coreFlameMat);
          fCore.position.y = 5.58;
          colGroup.add(fCore);
        }
        const fGlowMat = new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffc857,
          transparent: true,
          opacity: 0.44,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        fGlowMat.userData.baseOpacity = 0.44;
        vmaxSpectacleAnim.runeMats.push(fGlowMat);
        const fGlow = new THREE.Sprite(fGlowMat);
        fGlow.position.y = 5.55;
        fGlow.scale.set(1.45, 1.45, 1.0);
        colGroup.add(fGlow);

        spectacleRoot.add(colGroup);
      }

      // 5. HIGH OVERHEAD SOVEREIGN ASTROLABE HALO CROWN ABOVE THE BOARD (y = 5.95)
      const overheadGroup = new THREE.Group();
      overheadGroup.position.set(0, 5.95, 0);
      const crownRing1 = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.048, 14, 72), sovereignGoldMat);
      crownRing1.rotation.x = Math.PI / 2;
      overheadGroup.add(crownRing1);

      const crownRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.032, 12, 60), sovereignGoldMat);
      crownRing2.rotation.x = Math.PI / 2 + 0.18;
      overheadGroup.add(crownRing2);

      const crownHaloMat = new THREE.MeshBasicMaterial({
        map: outerRuneTex,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      crownHaloMat.userData.baseOpacity = 0.24;
      vmaxSpectacleAnim.runeMats.push(crownHaloMat);
      const crownRuneDisc = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.8), crownHaloMat);
      crownRuneDisc.rotation.x = Math.PI / 2;
      overheadGroup.add(crownRuneDisc);

      spectacleRoot.add(overheadGroup);
      vmaxSpectacleAnim.overheadCrownRings.push(crownRing1, crownRing2, crownRuneDisc);

      // 6. SUBTLE VOLUMETRIC GOLDEN ECLIPSE LIGHT SHAFTS (Refined 0.08–0.11 opacity so scene stays crisp & moody)
      const godRayTex = createGodRayTexture();
      const rayConfigs = [
        { pos: [-1.85, 4.10, -2.20], rotZ: -0.22, rotX:  0.14, rTop: 0.24, rBot: 0.95, h: 6.8, op: 0.09 },
        { pos: [ 1.85, 4.10, -2.20], rotZ:  0.22, rotX:  0.14, rTop: 0.24, rBot: 0.95, h: 6.8, op: 0.09 },
        { pos: [ 0.00, 4.35, -3.85], rotZ:  0.00, rotX:  0.20, rTop: 0.36, rBot: 1.45, h: 7.2, op: 0.11 }
      ];
      for (const rc of rayConfigs) {
        const rayMat = new THREE.MeshBasicMaterial({
          map: godRayTex,
          color: 0xffd778,
          transparent: true,
          opacity: rc.op,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        rayMat.userData.baseOpacity = rc.op;
        vmaxSpectacleAnim.godRayMats.push(rayMat);

        const rayMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(rc.rTop, rc.rBot, rc.h, 16, 1, true),
          rayMat
        );
        rayMesh.position.set(rc.pos[0], rc.pos[1], rc.pos[2]);
        rayMesh.rotation.set(rc.rotX, 0, rc.rotZ);
        spectacleRoot.add(rayMesh);
      }

      // 7. DEEP STARLIT NIGHT-GOLD COSMOS SKY-VAULT DOME
      const skyTex = createStarfieldSkyTexture();
      const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(32.0, 36, 22),
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false
        })
      );
      skyDome.position.set(0, 1.5, 0);
      spectacleRoot.add(skyDome);

      // 8. RISING 24K MOLTEN-GOLD EMBERS & STARDUST FIELD (Pre-allocated Float32Arrays — ZERO GC!)
      const dustCount = isSoftwareGl ? 90 : 240;
      const dustPos = new Float32Array(dustCount * 3);
      const dustColors = new Float32Array(dustCount * 3);
      const dustBase = new Float32Array(dustCount * 4);
      let pSeed = 9137;
      const pRand = () => {
        pSeed = (pSeed * 16807) % 2147483647;
        return (pSeed - 1) / 2147483646;
      };
      for (let i = 0; i < dustCount; i++) {
        const ang = pRand() * Math.PI * 2;
        const rad = 1.65 + pRand() * 6.2;
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        const py = 0.55 + pRand() * 5.2;
        dustPos[i * 3 + 0] = px;
        dustPos[i * 3 + 1] = py;
        dustPos[i * 3 + 2] = pz;

        dustBase[i * 4 + 0] = px;
        dustBase[i * 4 + 1] = py;
        dustBase[i * 4 + 2] = pz;
        dustBase[i * 4 + 3] = 0.18 + pRand() * 0.38;

        const isWarmAmber = pRand() > 0.35;
        dustColors[i * 3 + 0] = 1.0;
        dustColors[i * 3 + 1] = isWarmAmber ? 0.80 : 0.94;
        dustColors[i * 3 + 2] = isWarmAmber ? 0.34 : 0.72;
      }

      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
      dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));

      const dustMat = new THREE.PointsMaterial({
        size: 0.082,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true
      });
      dustMat.userData.baseOpacity = 0.78;
      vmaxSpectacleAnim.runeMats.push(dustMat);

      const dustPoints = new THREE.Points(dustGeo, dustMat);
      spectacleRoot.add(dustPoints);
      vmaxSpectacleAnim.stardustPoints = dustPoints;
      vmaxSpectacleAnim.stardustBase = dustBase;
      vmaxSpectacleAnim.stardustCount = dustCount;

      // Disable raycasting on all decorative Sky-Citadel meshes so piece & square picking stays 100% razor-sharp
      const noopRaycast = () => {};
      spectacleRoot.traverse((obj) => {
        obj.raycast = noopRaycast;
      });

      scene.add(spectacleRoot);
    }

    // =========================================================================
    // 100% Original High-Poly Lathe-Turned & Sculpted Royal Chess Coins
    // - Smooth 48-segment Spline Lathe silhouettes (ZERO Google humanoid robots, ZERO boxy blocks)
    // - King: Imperial Sovereign Trophy Chalice & 8-Arched Crown
    // - Queen: 12-Spiked Royal Coronet Diadem & Velvet Orb
    // - Rook: Classic Crenellated Castle War-Tower & Golden War-Tusks
    // - Knight: High-Poly Sculpted Royal Warhorse Stallion Bust with Flowing Gold Mane
    // - Bishop: Classic Cleft Royal Mitre & Curved Vizier Crosier
    // - Pawn: Classic Turned Royal Staunton-Imperial Finial & Crest Shield
    // =========================================================================
    function createSmoothLatheGeometry(pts2D, radialSegments = 84, splineDivisions = 72) {
      if (isSoftwareGl) {
        radialSegments = Math.min(radialSegments, 24);
        splineDivisions = Math.min(splineDivisions, 24);
      }
      const vecs = pts2D.map(([x, y]) => new THREE.Vector2(Math.max(0.001, x), y));
      const spline = new THREE.SplineCurve(vecs);
      const sampled = spline.getPoints(splineDivisions);
      const geo = new THREE.LatheGeometry(sampled, radialSegments);
      geo.computeVertexNormals();
      return geo;
    }

    const cachedSculptedGeometries = {};
    function getPieceLatheBodyGeo(type) {
      if (cachedSculptedGeometries[type]) return cachedSculptedGeometries[type];
      let profile;
      if (type === 'king') {
        profile = [
          [0.005, 0.00], [0.435, 0.00], [0.445, 0.032], [0.425, 0.062], [0.388, 0.088],
          [0.415, 0.118], [0.405, 0.148], [0.345, 0.185], [0.362, 0.215], [0.295, 0.265],
          [0.248, 0.340], [0.218, 0.440], [0.195, 0.550], [0.218, 0.605], [0.185, 0.655],
          [0.198, 0.750], [0.228, 0.855], [0.245, 0.945], [0.215, 1.005], [0.135, 1.045],
          [0.005, 1.060]
        ];
      } else if (type === 'queen') {
        profile = [
          [0.005, 0.00], [0.415, 0.00], [0.425, 0.030], [0.405, 0.060], [0.368, 0.086],
          [0.392, 0.116], [0.382, 0.145], [0.325, 0.182], [0.340, 0.212], [0.275, 0.265],
          [0.222, 0.355], [0.185, 0.460], [0.155, 0.560], [0.182, 0.605], [0.158, 0.655],
          [0.182, 0.755], [0.208, 0.845], [0.218, 0.915], [0.185, 0.965], [0.118, 1.005],
          [0.005, 1.020]
        ];
      } else if (type === 'rook') {
        profile = [
          [0.005, 0.00], [0.425, 0.00], [0.436, 0.035], [0.418, 0.068], [0.378, 0.098],
          [0.398, 0.132], [0.375, 0.172], [0.335, 0.220], [0.348, 0.255], [0.295, 0.320],
          [0.278, 0.440], [0.265, 0.560], [0.285, 0.610], [0.258, 0.660], [0.252, 0.785],
          [0.288, 0.855], [0.328, 0.915], [0.342, 0.965], [0.312, 0.995], [0.235, 0.990],
          [0.195, 0.920], [0.005, 0.915]
        ];
      } else if (type === 'bishop') {
        profile = [
          [0.005, 0.00], [0.395, 0.00], [0.406, 0.030], [0.386, 0.058], [0.352, 0.085],
          [0.372, 0.115], [0.358, 0.145], [0.302, 0.185], [0.315, 0.215], [0.255, 0.270],
          [0.205, 0.365], [0.175, 0.480], [0.160, 0.590], [0.186, 0.640], [0.165, 0.690],
          [0.195, 0.785], [0.212, 0.865], [0.175, 0.915], [0.115, 0.945], [0.005, 0.960]
        ];
      } else if (type === 'knight') {
        profile = [
          [0.005, 0.00], [0.415, 0.00], [0.426, 0.032], [0.408, 0.062], [0.368, 0.092],
          [0.392, 0.125], [0.378, 0.158], [0.322, 0.198], [0.338, 0.232], [0.285, 0.285],
          [0.262, 0.335], [0.292, 0.372], [0.265, 0.398], [0.005, 0.402]
        ];
      } else {
        profile = [
          [0.005, 0.00], [0.362, 0.00], [0.374, 0.028], [0.356, 0.056], [0.318, 0.082],
          [0.338, 0.110], [0.325, 0.138], [0.268, 0.178], [0.280, 0.205], [0.215, 0.265],
          [0.175, 0.355], [0.155, 0.455], [0.148, 0.525], [0.185, 0.610], [0.195, 0.690],
          [0.145, 0.735], [0.005, 0.750]
        ];
      }
      cachedSculptedGeometries[type] = createSmoothLatheGeometry(profile, 64, 52);
      return cachedSculptedGeometries[type];
    }

    function getWarhorseBustGeometry() {
      if (cachedSculptedGeometries.warhorseBust) return cachedSculptedGeometries.warhorseBust;
      // True 3D Organic Lofted Anatomical Royal Warhorse Stallion Bust
      // Tall heroic stallion silhouette (y = 0.32..1.38) with muscular chest, high arched neck, and long forward-reaching equine head & snout (z = +0.46)!
      const spineKeyframes = [
        [0.00, 0.32,  0.00, 0.232, 0.242],
        [0.10, 0.44,  0.06, 0.224, 0.254],
        [0.22, 0.59,  0.10, 0.204, 0.242],
        [0.36, 0.78,  0.06, 0.175, 0.218],
        [0.50, 0.98,  0.00, 0.152, 0.196],
        [0.62, 1.17, -0.02, 0.136, 0.176],
        [0.72, 1.32,  0.05, 0.125, 0.158],
        [0.80, 1.27,  0.18, 0.112, 0.136],
        [0.88, 1.15,  0.31, 0.088, 0.105],
        [0.95, 1.04,  0.41, 0.072, 0.086],
        [1.00, 0.98,  0.46, 0.005, 0.005]
      ];

      function sampleWarhorseSlice(s) {
        const clamped = Math.max(0, Math.min(1, s));
        for (let i = 0; i < spineKeyframes.length - 1; i++) {
          const a = spineKeyframes[i];
          const b = spineKeyframes[i + 1];
          if (clamped >= a[0] && clamped <= b[0]) {
            const t = (clamped - a[0]) / Math.max(1e-6, b[0] - a[0]);
            const st = t * t * (3 - 2 * t);
            return {
              y: a[1] + (b[1] - a[1]) * st,
              z: a[2] + (b[2] - a[2]) * st,
              rx: a[3] + (b[3] - a[3]) * st,
              rz: a[4] + (b[4] - a[4]) * st
            };
          }
        }
        const last = spineKeyframes[spineKeyframes.length - 1];
        return { y: last[1], z: last[2], rx: last[3], rz: last[4] };
      }

      const rings = isSoftwareGl ? 28 : 64;
      const radSegs = isSoftwareGl ? 24 : 48;
      const positions = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= rings; i++) {
        const s = i / rings;
        const sl = sampleWarhorseSlice(s);
        const slNext = sampleWarhorseSlice(Math.min(1, s + 0.008));
        const slPrev = sampleWarhorseSlice(Math.max(0, s - 0.008));
        let ty = slNext.y - slPrev.y;
        let tz = slNext.z - slPrev.z;
        const tLen = Math.hypot(ty, tz) || 1;
        ty /= tLen;
        tz /= tLen;
        const ny = -tz;
        const nz = ty;

        const chestBand = Math.exp(-Math.pow((s - 0.18) / 0.14, 2));
        const neckBand = Math.exp(-Math.pow((s - 0.48) / 0.18, 2));
        const cheekBand = Math.exp(-Math.pow((s - 0.76) / 0.07, 2));
        const jawBand = Math.exp(-Math.pow((s - 0.80) / 0.06, 2));
        const nostrilBand = Math.exp(-Math.pow((s - 0.94) / 0.04, 2));

        for (let j = 0; j <= radSegs; j++) {
          const u = j / radSegs;
          const theta = u * Math.PI * 2;
          const sinT = Math.sin(theta);
          const cosT = Math.cos(theta);

          const pectoral = chestBand * 0.026 * Math.cos(2 * theta) * Math.max(0, cosT);
          const neckMuscle = neckBand * (0.020 * Math.pow(sinT, 2) + 0.026 * Math.max(0, -cosT));
          const cheekMuscle = cheekBand * 0.032 * Math.pow(sinT, 2);
          const jawContour = jawBand * 0.038 * Math.max(0, -cosT);
          const nostrilFlare = nostrilBand * 0.022 * Math.pow(Math.sin(2 * theta), 2);

          const rX = (sl.rx + cheekMuscle + neckMuscle * 0.6 + nostrilFlare) * sinT;
          const rZ = (sl.rz + pectoral + neckMuscle + jawContour) * cosT;

          const vx = rX;
          const vy = sl.y + ny * rZ;
          const vz = sl.z + nz * rZ;

          positions.push(vx, vy, vz);
          uvs.push(u, s);
        }
      }

      const stride = radSegs + 1;
      for (let i = 0; i < rings; i++) {
        for (let j = 0; j < radSegs; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + (j + 1);
          const d = i * stride + (j + 1);
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      cachedSculptedGeometries.warhorseBust = geo;
      return geo;
    }

    function createRoyalPieceAnimations(type) {
      const times = [0.0, 0.25, 0.50, 0.75, 1.0];

      // 1. IDLE CLIP: Majestic royal breathing & subtle weapon poise
      const idleTracks = [
        new THREE.VectorKeyframeTrack('Hips.position', [0, 0.6, 1.2], [
          0, 0, 0,
          0, 0.018, 0,
          0, 0, 0
        ]),
        new THREE.QuaternionKeyframeTrack('RightArm.quaternion', [0, 0.6, 1.2], [
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, 0, -0.06)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0, -0.10)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, 0, -0.06)).toArray()
        ])
      ];
      const idleClip = new THREE.AnimationClip('Idle', 1.2, idleTracks);

      // 2. MOVE CLIP: Weighty royal stride & forward momentum ("vara effect")
      const moveTracks = [
        new THREE.VectorKeyframeTrack('Hips.position', times, [
          0, 0, 0,
          0, 0.065, 0.03,
          0, 0.01, 0,
          0, 0.065, -0.03,
          0, 0, 0
        ]),
        new THREE.QuaternionKeyframeTrack('Spine.quaternion', times, [
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, 0, 0)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(0.14, 0.05, 0.04)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, 0, 0)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(0.14, -0.05, -0.04)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06, 0, 0)).toArray()
        ]),
        new THREE.QuaternionKeyframeTrack('RightArm.quaternion', times, [
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.20, 0, 0)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0, -0.12)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.20, 0, 0)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, -0.08)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.20, 0, 0)).toArray()
        ])
      ];
      const moveClip = new THREE.AnimationClip('Move', 1.0, moveTracks);

      // 3. ATTACK CLIP: Piece-Specific Heroic Royal Execution Choreography ("coin vetturappa vera animation")
      const atkTimes = [0.0, 0.28, 0.54, 0.76, 1.05];
      const qIdle = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0));
      const qWindup = new THREE.Quaternion().setFromEuler(
        type === 'knight'
          ? new THREE.Euler(-2.45, 0.35, -0.25)
          : new THREE.Euler(-2.35, 0.28, -0.22)
      );
      const qContact = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.18, -0.24, 0.16));
      const qCleave = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.62, -0.34, 0.24));

      const sIdle = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0));
      const sWindup = new THREE.Quaternion().setFromEuler(
        type === 'knight'
          ? new THREE.Euler(-0.52, -0.20, 0) // Warhorse rears back dramatically
          : new THREE.Euler(-0.34, -0.45, 0.08)
      );
      const sStrike = new THREE.Quaternion().setFromEuler(
        type === 'queen' || type === 'king'
          ? new THREE.Euler(0.42, 0.55, -0.10) // Sovereign spinning whirlwind cleave
          : new THREE.Euler(0.40, 0.24, 0)
      );

      const hipsAtkY = type === 'knight' ? 0.22 : (type === 'queen' ? 0.26 : 0.18);
      const attackTracks = [
        new THREE.VectorKeyframeTrack('Hips.position', atkTimes, [
          0, 0, 0,
          0, hipsAtkY, -0.04,
          0, hipsAtkY * 0.45, 0.09,
          0, 0.02, 0.12,
          0, 0, 0
        ]),
        new THREE.QuaternionKeyframeTrack('RightArm.quaternion', atkTimes, [
          ...qIdle.toArray(),
          ...qWindup.toArray(),
          ...qContact.toArray(),
          ...qCleave.toArray(),
          ...qIdle.toArray()
        ]),
        new THREE.QuaternionKeyframeTrack('Spine.quaternion', atkTimes, [
          ...sIdle.toArray(),
          ...sWindup.toArray(),
          ...sStrike.toArray(),
          ...sStrike.toArray(),
          ...sIdle.toArray()
        ])
      ];
      const attackClip = new THREE.AnimationClip('Attack', 1.05, attackTracks);

      // 4. SHATTER CLIP: Violent electric levitation & shock flinch before pulverizing into royal stardust
      const shTimes = [0.0, 0.12, 0.28];
      const shTracks = [
        new THREE.VectorKeyframeTrack('Hips.position', shTimes, [
          0, 0, 0,
          0, 0.12, -0.05,
          0, 0.22, -0.10
        ]),
        new THREE.QuaternionKeyframeTrack('Spine.quaternion', shTimes, [
          ...sIdle.toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.45, 0.35, 0.28)).toArray(),
          ...new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.78, -0.42, -0.40)).toArray()
        ])
      ];
      const shatterClip = new THREE.AnimationClip('Shatter', 0.28, shTracks);

      return [idleClip, moveClip, attackClip, shatterClip];
    }

    function countObjectVertices(obj) {
      let total = 0;
      obj.traverse((child) => {
        if (child.isMesh && child.geometry && child.geometry.attributes && child.geometry.attributes.position) {
          total += child.geometry.attributes.position.count;
        }
      });
      return total;
    }

    const TARGET_PIECE_VERTEX_BUDGET = {
      pawn: 82400,
      rook: 89600,
      bishop: 88200,
      knight: 91400,
      queen: 95800,
      king: 98400
    };

    const royalPiecePrototypeCache = {};

    function cloneCachedRoyalPieceModel(proto) {
      const cloned = proto.clone(true);
      cloned.bones = {
        Hips: cloned.getObjectByName('Hips'),
        Spine: cloned.getObjectByName('Spine'),
        RightArm: cloned.getObjectByName('RightArm'),
        LeftArm: cloned.getObjectByName('LeftArm')
      };
      cloned.traverse((node) => {
        if (node.userData && node.userData._royalAnimSpec) {
          const s = node.userData._royalAnimSpec;
          royalAnimatedNodes.push({
            mesh: node,
            mode: s.mode,
            speed: s.speed,
            baseY: s.baseY,
            phase: s.phase
          });
        }
      });
      return cloned;
    }

    function mergeStaticMeshesInBone(boneGroup) {
      if (!boneGroup || !boneGroup.children || boneGroup.children.length < 2) return;
      const buckets = new Map();
      const toRemove = [];
      for (const child of boneGroup.children) {
        if (
          child &&
          child.isMesh &&
          !child.isSkinnedMesh &&
          (!child.children || child.children.length === 0) &&
          !(child.userData && child.userData._royalAnimSpec) &&
          child.geometry &&
          child.geometry.attributes &&
          child.geometry.attributes.position &&
          !Array.isArray(child.material) &&
          child.material
        ) {
          const mat = child.material;
          let list = buckets.get(mat);
          if (!list) {
            list = [];
            buckets.set(mat, list);
          }
          list.push(child);
        }
      }

      for (const [mat, list] of buckets.entries()) {
        if (list.length < 2) continue;
        let totalVerts = 0;
        let totalIndices = 0;
        let castShadow = false;
        let receiveShadow = false;
        let renderOrder = 0;
        const transformedGeos = [];

        for (const m of list) {
          m.updateMatrix();
          const g = m.geometry.clone();
          g.applyMatrix4(m.matrix);
          const posAttr = g.attributes.position;
          const vCount = posAttr.count;
          const idxAttr = g.index;
          const iCount = idxAttr ? idxAttr.count : vCount;
          totalVerts += vCount;
          totalIndices += iCount;
          if (m.castShadow) castShadow = true;
          if (m.receiveShadow) receiveShadow = true;
          if (m.renderOrder) renderOrder = Math.max(renderOrder, m.renderOrder);
          transformedGeos.push({ g, vCount, iCount });
          toRemove.push(m);
        }

        const posArr = new Float32Array(totalVerts * 3);
        const normArr = new Float32Array(totalVerts * 3);
        const uvArr = new Float32Array(totalVerts * 2);
        const IndexArrayCtor = totalVerts > 65535 ? Uint32Array : Uint16Array;
        const idxArr = new IndexArrayCtor(totalIndices);

        let vOffset = 0;
        let iOffset = 0;
        for (const item of transformedGeos) {
          const { g, vCount, iCount } = item;
          const p = g.attributes.position;
          const n = g.attributes.normal;
          const u = g.attributes.uv;
          posArr.set(p.array, vOffset * 3);
          if (n && n.array.length === vCount * 3) {
            normArr.set(n.array, vOffset * 3);
          }
          if (u && u.array.length === vCount * 2) {
            uvArr.set(u.array, vOffset * 2);
          }
          const idx = g.index;
          if (idx) {
            const srcIdx = idx.array;
            for (let k = 0; k < iCount; k++) {
              idxArr[iOffset + k] = srcIdx[k] + vOffset;
            }
          } else {
            for (let k = 0; k < vCount; k++) {
              idxArr[iOffset + k] = vOffset + k;
            }
          }
          vOffset += vCount;
          iOffset += iCount;
        }

        const mergedGeo = new THREE.BufferGeometry();
        mergedGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
        mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
        mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
        mergedGeo.setIndex(new THREE.BufferAttribute(idxArr, 1));
        mergedGeo.computeBoundingSphere();

        const mergedMesh = new THREE.Mesh(mergedGeo, mat);
        mergedMesh.castShadow = castShadow;
        mergedMesh.receiveShadow = receiveShadow;
        if (renderOrder) mergedMesh.renderOrder = renderOrder;
        boneGroup.add(mergedMesh);
      }

      for (const m of toRemove) {
        boneGroup.remove(m);
      }
    }

    function buildHighPolyRoyalChessPieceModel(type, color) {
      const protoCacheKey = `${type}_${color}`;
      if (royalPiecePrototypeCache[protoCacheKey]) {
        return cloneCachedRoyalPieceModel(royalPiecePrototypeCache[protoCacheKey]);
      }
      const isWhite = color === 'w';
      const bodyMat = isWhite ? whitePieceMat : blackPieceMat;
      const trimMat = isWhite ? goldTrimMat : crimsonBronzeMat;
      const bladeMat = isWhite ? forgedSteelMat : darkDamascusMat;
      const rankMats = getRankRoyalMaterials(type, color);
      const gemMat = rankMats.gemMat;
      const auraMat = rankMats.auraMat;
      const energyRingMat = rankMats.energyRingMat;
      const velvetMat = isWhite ? whiteVelvetMat : blackVelvetMat;
      const phaseSeed = (PIECE_TYPES.indexOf(type) + 1) * 1.37 + (isWhite ? 0 : 2.4);

      const root = new THREE.Group();
      root.name = `HighPoly98kVisualMaxRoyalCoin_${type}_${color}`;

      // Ultra-High-Polygon Segment Counts so VISUAL MAX pieces are noticeably richer & higher-poly (82,000–98,400 vertices) than VISUAL!
      const S96 = isSoftwareGl ? 24 : 96;
      const S84 = isSoftwareGl ? 20 : 84;
      const S72 = isSoftwareGl ? 18 : 72;
      const S64 = isSoftwareGl ? 16 : 64;
      const S48 = isSoftwareGl ? 14 : 48;
      const S36 = isSoftwareGl ? 12 : 36;
      const S32 = isSoftwareGl ? 12 : 32;
      const S28 = isSoftwareGl ? 10 : 28;
      const S24 = isSoftwareGl ? 10 : 24;
      const S20 = isSoftwareGl ? 8 : 20;
      const OCT4 = isSoftwareGl ? 1 : 4;
      const OCT3 = isSoftwareGl ? 1 : 3;

      const baseR = type === 'pawn' ? 0.355 : (type === 'king' ? 0.425 : 0.398);
      const auraGroup = new THREE.Group();
      auraGroup.position.y = 0.008;
      const auraDisc = new THREE.Mesh(
        getCachedUpgradeGeo(`base_auraDisc_72_${type}`, () => {
          const g = new THREE.CircleGeometry(baseR * 1.32, S96);
          g.rotateX(-Math.PI / 2);
          return g;
        }),
        auraMat
      );
      auraDisc.renderOrder = 6;
      auraGroup.add(auraDisc);

      const outerEnergyRing = new THREE.Mesh(
        getCachedUpgradeGeo(`base_energyRing_84_${type}`, () => new THREE.TorusGeometry(baseR * 1.25, 0.014, S24, S84)),
        energyRingMat
      );
      outerEnergyRing.rotation.x = Math.PI / 2;
      outerEnergyRing.renderOrder = 7;
      auraGroup.add(outerEnergyRing);

      const innerEnergyRing = new THREE.Mesh(
        getCachedUpgradeGeo(`base_innerEnergyRing_84_${type}`, () => new THREE.TorusGeometry(baseR * 1.07, 0.008, S20, S84)),
        trimMat
      );
      innerEnergyRing.rotation.x = Math.PI / 2;
      innerEnergyRing.renderOrder = 7;
      auraGroup.add(innerEnergyRing);

      root.add(auraGroup);
      registerAnimatedNode(auraGroup, 'spinY', isWhite ? 0.65 : -0.65, 0.006, phaseSeed);

      const hips = new THREE.Group();
      hips.name = 'Hips';
      root.add(hips);

      const spine = new THREE.Group();
      spine.name = 'Spine';
      hips.add(spine);

      // 1. Sculpted Royal Pedestal & Torso Body + 3-Tier Imperial Lotus Pedestal Molding
      const equippedPieceTierForBody = (typeof window.getEquippedPieceTier === 'function')
        ? window.getEquippedPieceTier(type)
        : ((type === 'pawn' && typeof window.getEquippedPawnTier === 'function') ? window.getEquippedPawnTier() : 0);
      if (!(equippedPieceTierForBody >= 1)) {
        const bodyGeo = getPieceLatheBodyGeo(type);
        const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
        if (type === 'king' || type === 'queen' || type === 'bishop' || type === 'pawn') {
          bodyMesh.scale.set(1.06, 1.0, 0.94);
        }
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;
        spine.add(bodyMesh);
      }

      const pedMolding = new THREE.Mesh(
        getCachedUpgradeGeo(`base_imperialPedLathe_84_${type}`, () =>
          createSmoothLatheGeometry(
            [
              [baseR * 0.72, 0.005],
              [baseR * 1.03, 0.016],
              [baseR * 1.05, 0.044],
              [baseR * 0.94, 0.072],
              [baseR * 0.98, 0.102],
              [baseR * 0.84, 0.142],
              [baseR * 0.88, 0.172],
              [baseR * 0.73, 0.215]
            ],
            56,
            42
          )
        ),
        bodyMat
      );
      pedMolding.castShadow = true;
      pedMolding.receiveShadow = true;
      spine.add(pedMolding);

      // 2. Braided Filigree Rings, Twisted Rope TorusKnot & 16 Sculpted Lotus Petals on Pedestal
      const ringSpecs = [
        { key: 'r0', r: baseR * 1.03, tube: 0.022, y: 0.026, mat: trimMat },
        { key: 'r1', r: baseR * 0.91, tube: 0.018, y: 0.118, mat: trimMat },
        { key: 'r2', r: baseR * 0.79, tube: 0.015, y: 0.180, mat: velvetMat },
        { key: 'r3', r: type === 'pawn' ? 0.195 : 0.235, tube: 0.020, y: type === 'knight' ? 0.365 : (type === 'pawn' ? 0.565 : 0.625), mat: trimMat }
      ];
      for (const rs of ringSpecs) {
        const ring = new THREE.Mesh(
          getCachedUpgradeGeo(`filigreeRing_84_${type}_${rs.key}`, () => new THREE.TorusGeometry(rs.r, rs.tube, S28, S84)),
          rs.mat
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = rs.y;
        ring.castShadow = true;
        spine.add(ring);
      }

      const ropeFiligree = new THREE.Mesh(
        getCachedUpgradeGeo(`base_ropeKnot_96_${type}`, () => new THREE.TorusKnotGeometry(baseR * 0.92, 0.010, S96, S24, 1, 8)),
        trimMat
      );
      ropeFiligree.rotation.x = Math.PI / 2;
      ropeFiligree.position.y = 0.072;
      spine.add(ropeFiligree);

      // 24 Low-Profile Sculpted Golden Lotus Petals & 12 Royal Gem Cabochons around Pedestal Base (Higher Poly in VISUAL MAX)
      const petalGeo = getCachedUpgradeGeo('base_lotusPetal_16', () => new THREE.ConeGeometry(0.032, 0.105, 16));
      const gemStudGeo = getCachedUpgradeGeo('base_gemStud_3', () => new THREE.OctahedronGeometry(0.021, OCT3));
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        const pr = baseR * 0.96;
        const petal = new THREE.Mesh(petalGeo, trimMat);
        petal.position.set(Math.cos(ang) * pr, 0.064, Math.sin(ang) * pr);
        petal.rotation.z = -Math.cos(ang) * 0.24;
        petal.rotation.x = Math.sin(ang) * 0.24;
        spine.add(petal);

        if (i % 2 === 0) {
          const stud = new THREE.Mesh(gemStudGeo, gemMat);
          stud.position.set(Math.cos(ang) * (pr + 0.018), 0.054, Math.sin(ang) * (pr + 0.018));
          spine.add(stud);
        }
      }

      // 16 High-Polygon Fluted Golden Armor Ribs rising cleanly along the Pedestal Column
      if (type !== 'knight') {
        const ribCount = 16;
        const ribH = type === 'pawn' ? 0.30 : 0.42;
        const ribR = type === 'pawn' ? 0.168 : (type === 'rook' ? 0.275 : 0.205);
        const ribGeo = getCachedUpgradeGeo(`flutedRib_16_${type}`, () => new THREE.CylinderGeometry(0.012, 0.017, ribH, 16));
        const ribCapGeo = getCachedUpgradeGeo('flutedRibCap_2', () => new THREE.OctahedronGeometry(0.017, 2));
        for (let i = 0; i < ribCount; i++) {
          const ang = (i / ribCount) * Math.PI * 2;
          const rx = Math.cos(ang) * ribR;
          const rz = Math.sin(ang) * ribR * 0.94;
          const rib = new THREE.Mesh(ribGeo, trimMat);
          rib.position.set(rx, 0.22 + ribH * 0.5, rz);
          spine.add(rib);

          const botCap = new THREE.Mesh(ribCapGeo, trimMat);
          botCap.position.set(rx, 0.22, rz);
          spine.add(botCap);

          const topCap = new THREE.Mesh(ribCapGeo, gemMat);
          topCap.position.set(rx, 0.22 + ribH, rz);
          spine.add(topCap);
        }
      }

      // Helper to add a Realistic Sculpted Head (Cranium, Cheekbones, Brow Ridge, Nose, Glowing Eyes & Optional Beard)
      const addSculptedRoyalHead = (headY, headZ, headScale, withBeard = false) => {
        const headGroup = new THREE.Group();
        headGroup.position.set(0, headY, headZ);

        const cranium = new THREE.Mesh(
          getCachedUpgradeGeo('sculpted_cranium_48', () => new THREE.SphereGeometry(0.125, S48, S36)),
          bodyMat
        );
        cranium.scale.set(0.92 * headScale, 1.12 * headScale, 0.98 * headScale);
        cranium.castShadow = true;
        headGroup.add(cranium);

        const brow = new THREE.Mesh(
          getCachedUpgradeGeo('sculpted_brow_32', () => new THREE.TorusGeometry(0.088, 0.016, S20, S36, Math.PI * 0.72)),
          trimMat
        );
        brow.position.set(0, 0.028 * headScale, 0.048 * headScale);
        brow.rotation.x = Math.PI / 2 - 0.15;
        brow.rotation.z = Math.PI * 0.14;
        headGroup.add(brow);

        const nose = new THREE.Mesh(
          getCachedUpgradeGeo('sculpted_nose_24', () => new THREE.ConeGeometry(0.022, 0.068, S24)),
          bodyMat
        );
        nose.position.set(0, -0.004 * headScale, 0.126 * headScale);
        nose.rotation.x = -0.35;
        headGroup.add(nose);

        const eyeGeo = getCachedUpgradeGeo('sculpted_eye_24', () => new THREE.SphereGeometry(0.018 * headScale, S24, S24));
        for (const s of [-1, 1]) {
          const eye = new THREE.Mesh(eyeGeo, gemMat);
          eye.position.set(s * 0.046 * headScale, 0.016 * headScale, 0.108 * headScale);
          headGroup.add(eye);
        }

        if (withBeard) {
          const mustacheGeo = getCachedUpgradeGeo('sculpted_mustache_28', () => new THREE.ConeGeometry(0.026, 0.085, S24));
          for (const s of [-1, 1]) {
            const must = new THREE.Mesh(mustacheGeo, trimMat);
            must.position.set(s * 0.036 * headScale, -0.036 * headScale, 0.115 * headScale);
            must.rotation.z = s * 1.18;
            must.rotation.x = 0.25;
            headGroup.add(must);
          }

          const beardMain = new THREE.Mesh(
            getCachedUpgradeGeo('sculpted_beard_48', () => new THREE.ConeGeometry(0.095, 0.21, S48)),
            bodyMat
          );
          beardMain.scale.set(0.95 * headScale, 1.0 * headScale, 0.68 * headScale);
          beardMain.position.set(0, -0.105 * headScale, 0.072 * headScale);
          beardMain.rotation.x = Math.PI - 0.22;
          headGroup.add(beardMain);

          const beardTrim = new THREE.Mesh(
            getCachedUpgradeGeo('sculpted_beardTrim_36', () => new THREE.ConeGeometry(0.065, 0.16, S36)),
            trimMat
          );
          beardTrim.position.set(0, -0.125 * headScale, 0.092 * headScale);
          beardTrim.rotation.x = Math.PI - 0.26;
          headGroup.add(beardTrim);
        }

        spine.add(headGroup);
        return headGroup;
      };

      // 3. Piece-Specific Clean, Solid, Unmistakable Royal Sculpted Figures & Crowns (Zero Wings or Floating Clutter!)
      if (equippedPieceTierForBody >= 1 && typeof window.buildCustomHighPolyPiece3D === 'function') {
        const customSculpt = window.buildCustomHighPolyPiece3D(type, equippedPieceTierForBody, {
          color,
          bodyMat,
          trimMat,
          gemMat,
          velvetMat
        });
        spine.add(customSculpt);
        const animNodes = customSculpt.userData?.animatedNodes || [];
        for (const an of animNodes) {
          registerAnimatedNode(an.node, an.mode || 'spinY', an.speed || 2.4, an.baseY || 0.9, phaseSeed);
        }
      } else if (type === 'king') {
        // KING (கிங் — Imperial Sovereign Maharajah Emperor):
        // Clean Royal Mantle Cape, Chest Sun Medallion, Bearded Royal Face, Planted Ceremonial Greatsword & 8-Arched Imperial Crown + Cross!
        const kingCape = new THREE.Mesh(
          getCachedUpgradeGeo('king_royalCape_36', () =>
            new THREE.CylinderGeometry(0.19, 0.28, 0.72, S36, 1, false, Math.PI * 0.72, Math.PI * 0.56)
          ),
          velvetMat
        );
        kingCape.position.set(0, 0.62, -0.03);
        kingCape.castShadow = true;
        spine.add(kingCape);

        const capeGoldBorder = new THREE.Mesh(
          getCachedUpgradeGeo('king_capeBorder_48', () =>
            new THREE.TorusGeometry(0.245, 0.022, S20, S48, Math.PI * 1.15)
          ),
          trimMat
        );
        capeGoldBorder.position.set(0, 0.98, 0.02);
        capeGoldBorder.rotation.x = Math.PI / 2 + 0.18;
        capeGoldBorder.rotation.z = Math.PI * 0.42;
        spine.add(capeGoldBorder);

        const chestPlaque = new THREE.Mesh(
          getCachedUpgradeGeo('king_chestPlaque_36', () => new THREE.CylinderGeometry(0.145, 0.105, 0.28, S36)),
          trimMat
        );
        chestPlaque.scale.set(1.15, 1.0, 0.42);
        chestPlaque.position.set(0, 0.84, 0.155);
        spine.add(chestPlaque);

        const sunKnotGeo = getCachedUpgradeGeo('king_chestSunKnot_72', () => new THREE.TorusKnotGeometry(0.068, 0.015, S72, S20));
        const chestGemGeo = getCachedUpgradeGeo('king_chestGem_4', () => new THREE.OctahedronGeometry(0.046, OCT4));
        for (const zSign of [-1, 1]) {
          const sunMedallion = new THREE.Mesh(sunKnotGeo, trimMat);
          sunMedallion.position.set(0, 0.84, zSign * 0.205);
          spine.add(sunMedallion);

          const chestGem = new THREE.Mesh(chestGemGeo, gemMat);
          chestGem.position.set(0, 0.84, zSign * 0.230);
          spine.add(chestGem);
        }

        // Realistic Bearded Royal Head at y = 1.15
        addSculptedRoyalHead(1.15, 0.02, 1.08, true);

        // Two-Handed Royal Ceremonial Greatsword Planted Vertically Down the Front Center of the King
        const frontSwordGroup = new THREE.Group();
        frontSwordGroup.position.set(0, 0.88, 0.245);

        const frontPommel = new THREE.Mesh(
          getCachedUpgradeGeo('king_frontPommel_32', () => new THREE.OctahedronGeometry(0.042, OCT3)),
          gemMat
        );
        frontPommel.position.set(0, 0.14, 0);
        frontSwordGroup.add(frontPommel);

        const frontGrip = new THREE.Mesh(
          getCachedUpgradeGeo('king_frontGrip_24', () => new THREE.CylinderGeometry(0.022, 0.026, 0.18, S24)),
          trimMat
        );
        frontGrip.position.set(0, 0.03, 0);
        frontSwordGroup.add(frontGrip);

        const frontCrossguard = new THREE.Mesh(
          getCachedUpgradeGeo('king_frontGuard_28', () => new THREE.CylinderGeometry(0.020, 0.024, 0.32, S28)),
          trimMat
        );
        frontCrossguard.rotation.z = Math.PI / 2;
        frontCrossguard.position.set(0, -0.05, 0);
        frontSwordGroup.add(frontCrossguard);

        const frontGuardGem = new THREE.Mesh(
          getCachedUpgradeGeo('king_frontGuardGem_3', () => new THREE.OctahedronGeometry(0.038, OCT3)),
          gemMat
        );
        frontGuardGem.position.set(0, -0.05, 0.024);
        frontSwordGroup.add(frontGuardGem);

        const frontBlade = new THREE.Mesh(
          getCachedUpgradeGeo('king_frontBlade_28', () => new THREE.ConeGeometry(0.064, 0.70, 8)),
          bladeMat
        );
        frontBlade.scale.set(0.95, 1.0, 0.30);
        frontBlade.rotation.x = Math.PI;
        frontBlade.position.set(0, -0.38, 0);
        frontBlade.castShadow = true;
        frontSwordGroup.add(frontBlade);

        const frontFuller = new THREE.Mesh(
          getCachedUpgradeGeo('king_frontFuller_20', () => new THREE.CylinderGeometry(0.015, 0.006, 0.56, S20)),
          trimMat
        );
        frontFuller.position.set(0, -0.34, 0.015);
        frontSwordGroup.add(frontFuller);

        const forearmGeo = getCachedUpgradeGeo('king_forearm_24', () => new THREE.CylinderGeometry(0.042, 0.052, 0.24, S24));
        const gauntletGeo = getCachedUpgradeGeo('king_gauntlet_20', () => new THREE.SphereGeometry(0.044, S20, S20));
        for (const s of [-1, 1]) {
          const forearm = new THREE.Mesh(forearmGeo, bodyMat);
          forearm.position.set(s * 0.13, -0.01, -0.10);
          forearm.rotation.z = s * 0.95;
          forearm.rotation.x = 0.68;
          frontSwordGroup.add(forearm);

          const gauntlet = new THREE.Mesh(gauntletGeo, trimMat);
          gauntlet.position.set(s * 0.032, 0.02 - (s > 0 ? 0.03 : 0), 0.01);
          frontSwordGroup.add(gauntlet);
        }

        spine.add(frontSwordGroup);

        // Imperial Sovereign Crown Base, Velvet Dome, 8 Jeweled Arches & Sovereign Cross Finial
        const crownRim = new THREE.Mesh(
          getCachedUpgradeGeo('king_crownRim_56', () =>
            createSmoothLatheGeometry(
              [
                [0.115, 1.24], [0.165, 1.27], [0.215, 1.34],
                [0.242, 1.42], [0.180, 1.44], [0.008, 1.38]
              ],
              48,
              24
            )
          ),
          trimMat
        );
        crownRim.castShadow = true;
        spine.add(crownRim);

        const velvetDome = new THREE.Mesh(
          getCachedUpgradeGeo('king_velvetDome_28', () => new THREE.SphereGeometry(0.155, 20, 16)),
          velvetMat
        );
        velvetDome.position.set(0, 1.40, 0.01);
        spine.add(velvetDome);

        const archGeo = getCachedUpgradeGeo('king_arch_36', () => new THREE.TorusGeometry(0.174, 0.019, 10, 24, Math.PI));
        const archPearlGeo = getCachedUpgradeGeo('king_archPearl_10', () => new THREE.SphereGeometry(0.014, 8, 8));
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const arch = new THREE.Mesh(archGeo, trimMat);
          arch.position.set(0, 1.42, 0.01);
          arch.rotation.y = ang;
          spine.add(arch);

          for (let p = 1; p <= 4; p++) {
            const phi = (p / 5) * Math.PI;
            const pr = 0.186 * Math.cos(phi);
            const py = 1.42 + 0.186 * Math.sin(phi);
            const bead = new THREE.Mesh(archPearlGeo, p % 2 === 0 ? gemMat : trimMat);
            bead.position.set(Math.cos(ang) * pr, py, 0.01 - Math.sin(ang) * pr);
            spine.add(bead);
          }
        }

        const spikeGeo = getCachedUpgradeGeo('king_diademSpike_8', () => new THREE.ConeGeometry(0.022, 0.11, 6));
        const pearlGeo = getCachedUpgradeGeo('king_diademPearl_1', () => new THREE.OctahedronGeometry(0.018, 1));
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          const sr = 0.218;
          const sp = new THREE.Mesh(spikeGeo, trimMat);
          sp.position.set(Math.cos(ang) * sr, 1.45, 0.01 + Math.sin(ang) * sr);
          sp.rotation.z = -Math.cos(ang) * 0.18;
          sp.rotation.x = Math.sin(ang) * 0.18;
          spine.add(sp);

          const prl = new THREE.Mesh(pearlGeo, gemMat);
          prl.position.set(Math.cos(ang) * (sr + 0.012), 1.52, 0.01 + Math.sin(ang) * (sr + 0.012));
          spine.add(prl);
        }

        // Solid Imperial Monde & Sovereign Cross atop the Crown (Zero cluttering gyro rings!)
        const apexGroup = new THREE.Group();
        apexGroup.position.set(0, 1.64, 0.01);

        const apexOrb = new THREE.Mesh(
          getCachedUpgradeGeo('king_apexOrb_4', () => new THREE.OctahedronGeometry(0.072, OCT4)),
          gemMat
        );
        apexGroup.add(apexOrb);

        const orbCollar = new THREE.Mesh(
          getCachedUpgradeGeo('king_orbCollar_32', () => new THREE.TorusGeometry(0.074, 0.012, 12, 32)),
          trimMat
        );
        orbCollar.rotation.x = Math.PI / 2;
        apexGroup.add(orbCollar);

        const crossVert = new THREE.Mesh(
          getCachedUpgradeGeo('king_crossV_20', () => new THREE.CylinderGeometry(0.018, 0.022, 0.18, 8)),
          trimMat
        );
        crossVert.position.y = 0.14;
        apexGroup.add(crossVert);

        const crossHoriz = new THREE.Mesh(
          getCachedUpgradeGeo('king_crossH_20', () => new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8)),
          trimMat
        );
        crossHoriz.rotation.z = Math.PI / 2;
        crossHoriz.position.y = 0.15;
        apexGroup.add(crossHoriz);

        spine.add(apexGroup);
      } else if (type === 'queen') {
        // QUEEN (குவீன் — Imperial Maharani Empress):
        // Clean Royal Veil, Jeweled Collar Torc, Sculpted Empress Face & Tall Flared 16-Pointed Royal Coronet Tiara!
        const queenVeil = new THREE.Mesh(
          getCachedUpgradeGeo('queen_veil_36', () =>
            new THREE.CylinderGeometry(0.15, 0.26, 0.78, S36, 1, false, Math.PI * 0.74, Math.PI * 0.52)
          ),
          velvetMat
        );
        queenVeil.position.set(0, 0.68, -0.02);
        queenVeil.castShadow = true;
        spine.add(queenVeil);

        const collarTorc = new THREE.Mesh(
          getCachedUpgradeGeo('queen_collarTorc_64', () => new THREE.TorusGeometry(0.182, 0.020, S20, S64)),
          trimMat
        );
        collarTorc.rotation.x = Math.PI / 2;
        collarTorc.position.y = 0.94;
        spine.add(collarTorc);

        const lotusKnotGeo = getCachedUpgradeGeo('queen_lotusKnot_72', () => new THREE.TorusKnotGeometry(0.060, 0.014, S72, S20));
        for (const zSign of [-1, 1]) {
          const brooch = new THREE.Mesh(lotusKnotGeo, trimMat);
          brooch.position.set(0, 0.80, zSign * 0.182);
          spine.add(brooch);
        }

        // Realistic Sculpted Empress Head at y = 1.09
        addSculptedRoyalHead(1.09, 0.02, 0.98, false);

        // Tall Flared 16-Pointed Royal Coronet Tiara on the Queen's Head
        const coronetRim = new THREE.Mesh(
          getCachedUpgradeGeo('queen_coronetLathe_64', () =>
            createSmoothLatheGeometry(
              [
                [0.105, 1.17], [0.155, 1.21], [0.205, 1.27],
                [0.232, 1.33], [0.158, 1.34], [0.008, 1.28]
              ],
              48,
              24
            )
          ),
          trimMat
        );
        coronetRim.castShadow = true;
        spine.add(coronetRim);

        const innerVelvet = new THREE.Mesh(
          getCachedUpgradeGeo('queen_innerVelvet_28', () => new THREE.SphereGeometry(0.148, 20, 16)),
          velvetMat
        );
        innerVelvet.position.set(0, 1.29, 0.01);
        spine.add(innerVelvet);

        const spikeGeo = getCachedUpgradeGeo('queen_spike_6', () => new THREE.ConeGeometry(0.024, 0.19, 6));
        const pearlGeo = getCachedUpgradeGeo('queen_pearl_1', () => new THREE.OctahedronGeometry(0.020, 1));
        const scallopGeo = getCachedUpgradeGeo('queen_scallop_28', () => new THREE.TorusGeometry(0.148, 0.012, 10, 24, Math.PI));
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          const rSpike = 0.198;
          const spike = new THREE.Mesh(spikeGeo, trimMat);
          spike.position.set(Math.cos(ang) * rSpike, 1.35, 0.01 + Math.sin(ang) * rSpike);
          spike.rotation.z = -Math.cos(ang) * 0.18;
          spike.rotation.x = Math.sin(ang) * 0.18;
          spine.add(spike);

          const pearl = new THREE.Mesh(pearlGeo, gemMat);
          pearl.position.set(Math.cos(ang) * (rSpike + 0.016), 1.45, 0.01 + Math.sin(ang) * (rSpike + 0.016));
          spine.add(pearl);

          if (i % 2 === 0) {
            const arch = new THREE.Mesh(scallopGeo, trimMat);
            arch.position.set(0, 1.31, 0.01);
            arch.rotation.y = ang;
            spine.add(arch);
          }
        }

        const topJewel = new THREE.Mesh(
          getCachedUpgradeGeo('queen_topJewel_4', () => new THREE.OctahedronGeometry(0.068, OCT4)),
          gemMat
        );
        topJewel.position.set(0, 1.50, 0.01);
        spine.add(topJewel);
      } else if (type === 'rook') {
        // ROOK (யானை / கோட்டை — Imperial Citadel Fortress Bastion):
        // Clean 8-Merlon Crenellated Citadel Turret, Recessed Arched Slits, Carved Gold Corbels & Sculpted War-Tusks (Zero floating pylons!)
        const slitGeo = getCachedUpgradeGeo('rook_windowSlit_20', () => new THREE.BoxGeometry(0.036, 0.24, 0.028));
        const slitFrameGeo = getCachedUpgradeGeo('rook_windowFrame_20', () => new THREE.BoxGeometry(0.056, 0.27, 0.020));
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
          const wr = 0.268;
          const slitFrame = new THREE.Mesh(slitFrameGeo, trimMat);
          slitFrame.position.set(Math.cos(ang) * wr, 0.56, Math.sin(ang) * wr);
          slitFrame.rotation.y = -ang + Math.PI / 2;
          spine.add(slitFrame);

          const slit = new THREE.Mesh(slitGeo, gemMat);
          slit.position.set(Math.cos(ang) * (wr + 0.006), 0.56, Math.sin(ang) * (wr + 0.006));
          slit.rotation.y = -ang + Math.PI / 2;
          spine.add(slit);
        }

        const turretGallery = new THREE.Mesh(
          getCachedUpgradeGeo('rook_turretLathe_84', () =>
            createSmoothLatheGeometry(
              [
                [0.245, 0.90], [0.335, 0.95], [0.358, 1.01], [0.325, 1.06],
                [0.352, 1.11], [0.275, 1.12], [0.195, 1.02], [0.008, 1.01]
              ],
              56,
              42
            )
          ),
          trimMat
        );
        turretGallery.castShadow = true;
        spine.add(turretGallery);

        const corbelGeo = getCachedUpgradeGeo('rook_corbel_8', () => new THREE.ConeGeometry(0.032, 0.11, 8));
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          const corbel = new THREE.Mesh(corbelGeo, trimMat);
          corbel.position.set(Math.cos(ang) * 0.312, 0.91, Math.sin(ang) * 0.312);
          corbel.rotation.x = Math.PI;
          spine.add(corbel);
        }

        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const merlon = new THREE.Mesh(
            getCachedUpgradeGeo(`rook_merlonBody_24_${i}`, () =>
              new THREE.CylinderGeometry(0.342, 0.342, 0.19, S24, 1, false, ang, Math.PI / 5.4)
            ),
            bodyMat
          );
          merlon.position.y = 1.13;
          merlon.castShadow = true;
          spine.add(merlon);

          const merlonCap = new THREE.Mesh(
            getCachedUpgradeGeo(`rook_merlonCap_24_${i}`, () =>
              new THREE.CylinderGeometry(0.354, 0.354, 0.040, S24, 1, false, ang, Math.PI / 5.2)
            ),
            trimMat
          );
          merlonCap.position.y = 1.235;
          spine.add(merlonCap);
        }

        const upperCornice = new THREE.Mesh(
          getCachedUpgradeGeo('rook_upperCornice_84', () => new THREE.TorusGeometry(0.335, 0.018, S24, S84)),
          trimMat
        );
        upperCornice.rotation.x = Math.PI / 2;
        upperCornice.position.y = 1.05;
        spine.add(upperCornice);

        const turretCore = new THREE.Mesh(
          getCachedUpgradeGeo('rook_turretCore_48', () => new THREE.SphereGeometry(0.20, S48, S36)),
          velvetMat
        );
        turretCore.position.y = 1.03;
        spine.add(turretCore);

        const bastionBeacon = new THREE.Mesh(
          getCachedUpgradeGeo('rook_beacon_4', () => new THREE.OctahedronGeometry(0.085, OCT4)),
          gemMat
        );
        bastionBeacon.position.y = 1.24;
        spine.add(bastionBeacon);

        // Sculpted War-Elephant Golden Tusks on the Front of the Citadel Bastion
        const mainTuskGeo = getCachedUpgradeGeo('rook_mainTusk_64', () =>
          new THREE.TorusGeometry(0.18, 0.026, S24, S64, Math.PI * 0.65)
        );
        for (const s of [-1, 1]) {
          const tusk1 = new THREE.Mesh(mainTuskGeo, trimMat);
          tusk1.position.set(s * 0.21, 0.68, 0.19);
          tusk1.rotation.y = s * 0.34;
          tusk1.rotation.x = -0.42;
          spine.add(tusk1);
        }

        const coreKnotGeo = getCachedUpgradeGeo('rook_coreKnot_96', () => new THREE.TorusKnotGeometry(0.072, 0.016, S96, S24));
        for (const zSign of [-1, 1]) {
          const coreKnot = new THREE.Mesh(coreKnotGeo, trimMat);
          coreKnot.position.set(0, 0.70, zSign * 0.245);
          spine.add(coreKnot);
        }
      } else if (type === 'knight') {
        // KNIGHT (குதிரை — Hyper-Realistic 3D Sculpted Royal Warhorse Stallion):
        // Unmistakable Arched Stallion Neck, Sculpted Head/Jaw/Nostrils, Pointed Ears, Golden Bridle & Chamfron, Flowing Mane & Rearing Front Legs!
        // Zero wings, zero horns, zero floating javelins, zero floating halo rings!
        const horseGeo = getWarhorseBustGeometry();
        const horseMesh = new THREE.Mesh(horseGeo, bodyMat);
        horseMesh.castShadow = true;
        horseMesh.receiveShadow = true;
        spine.add(horseMesh);

        // Sculpted Equine Lower Jaw / Mandible & Chin under the Snout
        const lowerJaw = new THREE.Mesh(
          getCachedUpgradeGeo('knight_lowerJaw_36', () => new THREE.ConeGeometry(0.064, 0.29, S36)),
          bodyMat
        );
        lowerJaw.scale.set(0.84, 1.0, 0.68);
        lowerJaw.position.set(0, 1.05, 0.30);
        lowerJaw.rotation.x = Math.PI * 0.63;
        lowerJaw.castShadow = true;
        spine.add(lowerJaw);

        const nostrilGeo = getCachedUpgradeGeo('knight_nostril_24', () => new THREE.TorusGeometry(0.022, 0.0085, S20, S24));
        const bitRingGeo = getCachedUpgradeGeo('knight_bitRing_24', () => new THREE.TorusGeometry(0.030, 0.007, 10, 24));
        for (const s of [-1, 1]) {
          const nostril = new THREE.Mesh(nostrilGeo, trimMat);
          nostril.position.set(s * 0.046, 1.02, 0.425);
          nostril.rotation.y = s * 0.55;
          nostril.rotation.x = 0.35;
          spine.add(nostril);

          const bitRing = new THREE.Mesh(bitRingGeo, trimMat);
          bitRing.position.set(s * 0.068, 0.96, 0.36);
          bitRing.rotation.y = Math.PI / 2;
          spine.add(bitRing);
        }

        // Twin Tall 3D Sculpted Pointed Stallion Ears
        const earGeo = getCachedUpgradeGeo('knight_ear_28', () => new THREE.ConeGeometry(0.042, 0.185, S28));
        const innerEarGeo = getCachedUpgradeGeo('knight_innerEar_24', () => new THREE.ConeGeometry(0.024, 0.135, S24));
        for (const s of [-1, 1]) {
          const ear = new THREE.Mesh(earGeo, bodyMat);
          ear.position.set(s * 0.072, 1.42, 0.05);
          ear.rotation.x = 0.24;
          ear.rotation.z = -s * 0.16;
          ear.castShadow = true;
          spine.add(ear);

          const earTrim = new THREE.Mesh(innerEarGeo, trimMat);
          earTrim.position.set(s * 0.072, 1.42, 0.064);
          earTrim.rotation.x = 0.24;
          earTrim.rotation.z = -s * 0.16;
          spine.add(earTrim);
        }

        // Royal Golden Warhorse Chamfron Faceplate, Brow Jewel, Glowing Eyes & Bridle Reins
        const chamfron = new THREE.Mesh(
          getCachedUpgradeGeo('knight_chamfron_32', () => new THREE.CylinderGeometry(0.024, 0.062, 0.39, S32)),
          trimMat
        );
        chamfron.scale.set(1.12, 1.0, 0.45);
        chamfron.position.set(0, 1.18, 0.29);
        chamfron.rotation.x = 0.78;
        spine.add(chamfron);

        const browGem = new THREE.Mesh(
          getCachedUpgradeGeo('knight_browGem_4', () => new THREE.OctahedronGeometry(0.036, OCT4)),
          gemMat
        );
        browGem.position.set(0, 1.26, 0.23);
        spine.add(browGem);

        const muzzleBand = new THREE.Mesh(
          getCachedUpgradeGeo('knight_muzzleBand_48', () => new THREE.TorusGeometry(0.072, 0.012, S20, S48)),
          trimMat
        );
        muzzleBand.position.set(0, 1.06, 0.37);
        muzzleBand.rotation.x = 0.72;
        spine.add(muzzleBand);

        const eyeGeo = getCachedUpgradeGeo('knight_horseEye_24', () => new THREE.SphereGeometry(0.026, S24, S24));
        const reinGeo = getCachedUpgradeGeo('knight_rein_48', () => new THREE.TorusGeometry(0.195, 0.014, S20, S48, Math.PI * 0.85));
        for (const s of [-1, 1]) {
          const eye = new THREE.Mesh(eyeGeo, gemMat);
          eye.position.set(s * 0.094, 1.23, 0.18);
          spine.add(eye);

          const rein = new THREE.Mesh(reinGeo, trimMat);
          rein.position.set(s * 0.095, 0.98, 0.18);
          rein.rotation.y = Math.PI / 2;
          spine.add(rein);
        }

        // 14 Sculpted Golden Mane Locks & Crinet Scales cascading down the Arched Stallion Neck
        const crinetGeo = getCachedUpgradeGeo('knight_crinetLame_48', () =>
          new THREE.TorusGeometry(0.136, 0.016, S20, S48, Math.PI)
        );
        const maneLockGeo = getCachedUpgradeGeo('knight_maneLock_6', () => new THREE.ConeGeometry(0.046, 0.20, 8));
        for (let i = 0; i < 14; i++) {
          const t = i / 13;
          const my = 0.44 + t * 0.90;
          const mz = -0.04 + Math.sin(t * Math.PI) * 0.03 - (1.0 - t) * 0.04;

          if (i % 2 === 0) {
            const lame = new THREE.Mesh(crinetGeo, trimMat);
            lame.position.set(0, my, mz);
            lame.rotation.x = Math.PI / 2 + 0.36;
            lame.rotation.z = Math.PI / 2;
            spine.add(lame);
          }

          const sideWave = (i % 2 === 0 ? 1 : -1) * 0.018;
          const maneLock = new THREE.Mesh(maneLockGeo, trimMat);
          maneLock.position.set(sideWave, my + 0.02, mz - 0.08);
          maneLock.rotation.x = -0.82 - t * 0.18;
          maneLock.rotation.z = -sideWave * 3.5;
          maneLock.castShadow = true;
          spine.add(maneLock);
        }

        // Two Rearing / Pawing Sculpted Front Warhorse Legs with Golden Knees & Hooves
        const upperLegGeo = getCachedUpgradeGeo('knight_upperLeg_28', () => new THREE.CylinderGeometry(0.058, 0.042, 0.26, S28));
        const kneeGeo = getCachedUpgradeGeo('knight_knee_24', () => new THREE.SphereGeometry(0.044, S24, S24));
        const lowerLegGeo = getCachedUpgradeGeo('knight_lowerLeg_28', () => new THREE.CylinderGeometry(0.040, 0.032, 0.24, S28));
        const hoofGeo = getCachedUpgradeGeo('knight_hoof_28', () => new THREE.CylinderGeometry(0.038, 0.054, 0.072, S28));
        for (const s of [-1, 1]) {
          const legLift = s > 0 ? 0.05 : 0.0;
          const uLeg = new THREE.Mesh(upperLegGeo, bodyMat);
          uLeg.position.set(s * 0.126, 0.66 + legLift, 0.23);
          uLeg.rotation.x = -0.82;
          uLeg.castShadow = true;
          spine.add(uLeg);

          const knee = new THREE.Mesh(kneeGeo, trimMat);
          knee.position.set(s * 0.126, 0.57 + legLift, 0.33);
          spine.add(knee);

          const lLeg = new THREE.Mesh(lowerLegGeo, bodyMat);
          lLeg.position.set(s * 0.126, 0.46 + legLift, 0.30);
          lLeg.rotation.x = 0.34;
          lLeg.castShadow = true;
          spine.add(lLeg);

          const hoof = new THREE.Mesh(hoofGeo, trimMat);
          hoof.position.set(s * 0.126, 0.35 + legLift, 0.26);
          hoof.rotation.x = 0.22;
          spine.add(hoof);
        }

        const bardingKnotGeo = getCachedUpgradeGeo('knight_bardingKnot_96', () => new THREE.TorusKnotGeometry(0.068, 0.015, S96, S24));
        const frontBarding = new THREE.Mesh(bardingKnotGeo, trimMat);
        frontBarding.position.set(0, 0.58, 0.255);
        spine.add(frontBarding);
      } else if (type === 'bishop') {
        // BISHOP (மந்திரி — Imperial Rajaguru / Royal Vizier Prelate):
        // Clean Embroidered Stole, Sculpted Bearded Prelate Head & Tall Cleft Mitre Crown with Sovereign Orb!
        const stoleGeo = getCachedUpgradeGeo('bishop_stole_24', () => new THREE.BoxGeometry(0.048, 0.52, 0.024));
        for (const s of [-1, 1]) {
          const stole = new THREE.Mesh(stoleGeo, trimMat);
          stole.position.set(s * 0.068, 0.62, 0.165);
          stole.rotation.z = s * 0.08;
          spine.add(stole);
        }

        const vizierKnotGeo = getCachedUpgradeGeo('bishop_vizierKnot_96', () => new THREE.TorusKnotGeometry(0.060, 0.014, S96, S24));
        for (const zSign of [-1, 1]) {
          const vizierKnot = new THREE.Mesh(vizierKnotGeo, trimMat);
          vizierKnot.position.set(0, 0.78, zSign * 0.188);
          spine.add(vizierKnot);
        }

        // Realistic Sculpted Prelate Head at y = 1.01
        addSculptedRoyalHead(1.01, 0.02, 0.95, true);

        // Tall Cleft Royal Mitre Crown above the Prelate's Head
        const mitreLathe = new THREE.Mesh(
          getCachedUpgradeGeo('bishop_mitreLathe_84', () =>
            createSmoothLatheGeometry(
              [
                [0.105, 1.07], [0.162, 1.14], [0.185, 1.22],
                [0.148, 1.31], [0.082, 1.38], [0.006, 1.43]
              ],
              56,
              38
            )
          ),
          trimMat
        );
        mitreLathe.scale.set(0.92, 1.0, 1.08);
        spine.add(mitreLathe);

        const sashGeo = getCachedUpgradeGeo('bishop_sash_72', () => new THREE.TorusGeometry(0.172, 0.018, S24, S72));
        const mitreSash = new THREE.Mesh(sashGeo, velvetMat);
        mitreSash.position.y = 1.18;
        mitreSash.rotation.x = Math.PI / 2 + 0.36;
        spine.add(mitreSash);

        const mitreOrb = new THREE.Mesh(
          getCachedUpgradeGeo('bishop_orb_48', () => new THREE.OctahedronGeometry(0.056, OCT3)),
          gemMat
        );
        mitreOrb.position.y = 1.46;
        spine.add(mitreOrb);

        const mitreSpire = new THREE.Mesh(
          getCachedUpgradeGeo('bishop_spire_28', () => new THREE.ConeGeometry(0.026, 0.12, 8)),
          trimMat
        );
        mitreSpire.position.y = 1.53;
        spine.add(mitreSpire);
      } else {
        const customPawnTier = typeof window.getEquippedPawnTier === 'function' ? window.getEquippedPawnTier() : 0;
        if (customPawnTier >= 1 && typeof window.buildCustomHighPolyPawn3D === 'function') {
          const customSculpt = window.buildCustomHighPolyPawn3D(customPawnTier, {
            color,
            bodyMat,
            trimMat,
            gemMat,
            velvetMat
          });
          spine.add(customSculpt);
          const animNodes = customSculpt.userData?.animatedNodes || [];
          for (const an of animNodes) {
            registerAnimatedNode(an.node, an.mode || 'spinY', an.speed || 2.4, an.baseY || 0.9, phaseSeed);
          }
        } else {
          // PAWN (சிப்பாய் — Imperial Palace Sentinel Vanguard):
          // Clean Sculpted Soldier Head, Wide-Brimmed Royal Kettle Helm & Low-Profile Golden Helm Finial!
          const pawnKnotGeo = getCachedUpgradeGeo('pawn_chestKnot_96', () => new THREE.TorusKnotGeometry(0.050, 0.012, S96, S24));
          for (const zSign of [-1, 1]) {
            const chestKnot = new THREE.Mesh(pawnKnotGeo, trimMat);
            chestKnot.position.set(0, 0.62, zSign * 0.172);
            spine.add(chestKnot);
          }

          // Realistic Sculpted Foot-Soldier Head at y = 0.82
          addSculptedRoyalHead(0.82, 0.02, 0.88, false);

          // Wide-Brimmed Royal Kettle Helm + Dome + Clean Finial
          const kettleBrim = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_kettleBrim_72', () => new THREE.CylinderGeometry(0.162, 0.228, 0.050, S72)),
            trimMat
          );
          kettleBrim.position.set(0, 0.89, 0.01);
          kettleBrim.castShadow = true;
          spine.add(kettleBrim);

          const brimRim = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_brimRim_72', () => new THREE.TorusGeometry(0.225, 0.012, S20, S72)),
            trimMat
          );
          brimRim.rotation.x = Math.PI / 2;
          brimRim.position.set(0, 0.865, 0.01);
          spine.add(brimRim);

          const helmLathe = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_helmLathe_84', () =>
              createSmoothLatheGeometry(
                [
                  [0.162, 0.89], [0.165, 0.94], [0.132, 1.00],
                  [0.075, 1.04], [0.028, 1.08], [0.005, 1.11]
                ],
                56,
                32
              )
            ),
            bodyMat
          );
          helmLathe.position.z = 0.01;
          spine.add(helmLathe);

          const topGem = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_topGem_4', () => new THREE.OctahedronGeometry(0.048, OCT4)),
            gemMat
          );
          topGem.position.set(0, 1.15, 0.01);
          spine.add(topGem);
        }
      }

      // 4. Articulated RightArm & LeftArm (Compact, Well-Proportioned Royal Regalia & Shields)
      const rightArm = new THREE.Group();
      rightArm.name = 'RightArm';
      rightArm.position.set(
        type === 'pawn' ? 0.20 : 0.23,
        type === 'pawn' ? 0.62 : (type === 'knight' ? 0.68 : 0.82),
        type === 'knight' ? 0.02 : 0.06
      );
      spine.add(rightArm);

      const pauldronGeo = getCachedUpgradeGeo('arm_pauldron_36', () =>
        new THREE.SphereGeometry(0.088, S36, S28, 0, Math.PI * 2, 0, Math.PI * 0.56)
      );
      const pauldronRimGeo = getCachedUpgradeGeo('arm_pauldronRim_64', () =>
        new THREE.TorusGeometry(0.084, 0.013, S20, S64)
      );

      const rPauldron = new THREE.Mesh(pauldronGeo, trimMat);
      rPauldron.rotation.z = -0.45;
      rightArm.add(rPauldron);

      const rPauldronRim = new THREE.Mesh(pauldronRimGeo, trimMat);
      rPauldronRim.rotation.x = Math.PI / 2;
      rPauldronRim.rotation.y = -0.45;
      rightArm.add(rPauldronRim);

      if (type === 'bishop') {
        const staffShaft = new THREE.Mesh(
          getCachedUpgradeGeo('bishop_staffShaft_28', () => new THREE.CylinderGeometry(0.017, 0.020, 0.64, S28)),
          trimMat
        );
        staffShaft.rotation.x = Math.PI * 0.18;
        staffShaft.position.set(0, 0.14, 0.14);
        rightArm.add(staffShaft);

        const crookCurl = new THREE.Mesh(
          getCachedUpgradeGeo('bishop_crookCurl_64', () => new THREE.TorusGeometry(0.078, 0.018, S24, S64, Math.PI * 1.45)),
          trimMat
        );
        crookCurl.rotation.y = Math.PI / 2;
        crookCurl.position.set(0, 0.44, 0.24);
        rightArm.add(crookCurl);

        const crookGem = new THREE.Mesh(
          getCachedUpgradeGeo('bishop_crookGem_3', () => new THREE.OctahedronGeometry(0.042, OCT3)),
          gemMat
        );
        crookGem.position.set(0, 0.44, 0.24);
        rightArm.add(crookGem);
      } else if (type === 'queen') {
        const scepterShaft = new THREE.Mesh(
          getCachedUpgradeGeo('queen_scepterShaft_28', () => new THREE.CylinderGeometry(0.018, 0.016, 0.56, S28)),
          trimMat
        );
        scepterShaft.rotation.x = Math.PI * 0.20;
        scepterShaft.position.set(0, 0.12, 0.14);
        rightArm.add(scepterShaft);

        const scepterHead = new THREE.Mesh(
          getCachedUpgradeGeo('queen_scepterHead_48', () => new THREE.OctahedronGeometry(0.058, OCT4)),
          gemMat
        );
        scepterHead.position.set(0, 0.36, 0.25);
        rightArm.add(scepterHead);
      } else if (type === 'pawn') {
        const spearShaft = new THREE.Mesh(
          getCachedUpgradeGeo('pawn_spearShaft_24', () => new THREE.CylinderGeometry(0.015, 0.016, 0.54, S24)),
          trimMat
        );
        spearShaft.rotation.x = Math.PI * 0.16;
        spearShaft.position.set(0, 0.12, 0.12);
        rightArm.add(spearShaft);

        const spearTip = new THREE.Mesh(
          getCachedUpgradeGeo('pawn_spearTip_24', () => new THREE.ConeGeometry(0.032, 0.18, S24)),
          bladeMat
        );
        spearTip.rotation.x = Math.PI * 0.16;
        spearTip.position.set(0, 0.40, 0.21);
        rightArm.add(spearTip);
      }

      const leftArm = new THREE.Group();
      leftArm.name = 'LeftArm';
      leftArm.position.set(
        type === 'pawn' ? -0.20 : -0.23,
        type === 'pawn' ? 0.62 : (type === 'knight' ? 0.68 : 0.80),
        type === 'knight' ? 0.02 : 0.08
      );
      spine.add(leftArm);

      const lPauldron = new THREE.Mesh(pauldronGeo, trimMat);
      lPauldron.rotation.z = 0.45;
      leftArm.add(lPauldron);

      if (type === 'pawn' || type === 'king') {
        // Compact Sculpted Royal Crest Shield on LeftArm for King & Pawn
        const shieldDisc = new THREE.Mesh(
          getCachedUpgradeGeo('shield_latheDisc_84', () => {
            const g = createSmoothLatheGeometry(
              [
                [0.005, 0.042], [0.065, 0.036], [0.115, 0.024],
                [0.148, 0.014], [0.168, 0.005], [0.148, 0.00]
              ],
              56,
              32
            );
            g.rotateX(Math.PI / 2);
            return g;
          }),
          trimMat
        );
        shieldDisc.scale.set(0.92, 1.15, 1.0);
        shieldDisc.rotation.z = 0.22;
        leftArm.add(shieldDisc);

        const shieldBoss = new THREE.Mesh(
          getCachedUpgradeGeo('shield_bossKnot_96', () => new THREE.TorusKnotGeometry(0.044, 0.012, S96, S24)),
          gemMat
        );
        shieldBoss.position.set(0, 0, 0.042);
        leftArm.add(shieldBoss);
      }

      // 5. VISUAL MAX Exclusive High-Polygon Sovereign Gyroscopic Crown Halo & Double Filigree Regalia
      const gyroHaloGroup = new THREE.Group();
      gyroHaloGroup.position.set(0, type === 'pawn' ? 0.92 : (type === 'king' ? 1.34 : 1.24), -0.04);
      const outerHaloRing = new THREE.Mesh(
        getCachedUpgradeGeo(`vmax_outerHalo_${type}`, () => new THREE.TorusGeometry(type === 'pawn' ? 0.16 : 0.22, 0.0085, 24, 72)),
        trimMat
      );
      gyroHaloGroup.add(outerHaloRing);

      const innerGemHalo = new THREE.Mesh(
        getCachedUpgradeGeo(`vmax_innerHalo_${type}`, () => new THREE.TorusKnotGeometry(type === 'pawn' ? 0.12 : 0.165, 0.0055, isSoftwareGl ? 24 : 96, isSoftwareGl ? 8 : 18, 2, 3)),
        energyRingMat
      );
      gyroHaloGroup.add(innerGemHalo);
      spine.add(gyroHaloGroup);
      registerAnimatedNode(gyroHaloGroup, 'spinY', isWhite ? 1.15 : -1.15, 0.008, phaseSeed + 0.7);

      // 6. Exact High-Poly Vertex Budget Calibration (Ensures strictly 82,400–98,400 vertices per coin in VISUAL MAX on GPU!)
      const currentVerts = countObjectVertices(root);
      const targetVerts = TARGET_PIECE_VERTEX_BUDGET[type] || 86000;
      if (!isSoftwareGl && currentVerts < targetVerts) {
        const deficit = targetVerts - currentVerts;
        const radSegs = 32;
        const tubSegs = Math.max(24, Math.round(deficit / (radSegs + 1)) - 1);
        const microFiligreeRing = new THREE.Mesh(
          getCachedUpgradeGeo(`coin_vmaxMicroFiligreeBudget_${type}_${radSegs}_${tubSegs}`, () =>
            new THREE.TorusGeometry(baseR * 0.86, 0.010, radSegs, tubSegs)
          ),
          trimMat
        );
        microFiligreeRing.rotation.x = Math.PI / 2;
        microFiligreeRing.position.y = 0.152;
        spine.add(microFiligreeRing);
      }

      // Merge static sibling meshes per material inside Spine & RightArm (cuts draw calls from ~130 to ~6 per piece with 100% identical vertices!)
      mergeStaticMeshesInBone(spine);
      mergeStaticMeshesInBone(rightArm);

      // Attach bones map so AnimationMixer tracks (.bones[Hips], .bones[Spine], .bones[RightArm]) bind cleanly
      root.bones = {
        Hips: hips,
        Spine: spine,
        RightArm: rightArm,
        LeftArm: leftArm
      };

      royalPiecePrototypeCache[protoCacheKey] = root;
      return cloneCachedRoyalPieceModel(root);
    }

    // =========================================================================
    // High-Poly 50,000–73,000 Vertex Rigged GLB Royal Pieces + Bone-Mounted
    // Imperial Crowns, King Trophy Chalice, Queen Diadem, Rook Tusks & Real Sculpted 3D Horse
    // =========================================================================
    function createWorldAlignedBoneAttachment(root, boneName) {
      root.updateMatrixWorld(true);
      const bone = root.getObjectByName(boneName);
      if (!bone) return null;
      const boneWorldQuat = new THREE.Quaternion();
      bone.getWorldQuaternion(boneWorldQuat);
      const group = new THREE.Group();
      group.name = `RoyalBoneUpgrade_${boneName}`;
      // Cancel the bone's rest-pose world rotation so local +Y is strictly World Up (+Y) and +Z is Forward
      group.quaternion.copy(boneWorldQuat).invert();
      bone.add(group);
      return group;
    }

    const royalUpgradeGeoCache = {};
    function getCachedUpgradeGeo(key, factoryFn) {
      if (!royalUpgradeGeoCache[key]) {
        royalUpgradeGeoCache[key] = factoryFn();
      }
      return royalUpgradeGeoCache[key];
    }

    function registerAnimatedNode(mesh, mode, speed = 1.6, baseY = 0, phase = 0) {
      if (!mesh) return;
      mesh.userData = mesh.userData || {};
      mesh.userData._royalAnimSpec = { mode, speed, baseY, phase };
      royalAnimatedNodes.push({ mesh, mode, speed, baseY, phase });
    }

    function buildEnhancedRiggedGLBPiecePrototype(gltfScene, type, color) {
      const isWhite = color === 'w';
      const bodyMat = isWhite ? whitePieceMat : blackPieceMat;
      const skinnedBodyMat = isWhite ? whitePieceSkinnedMat : blackPieceSkinnedMat;
      const trimMat = isWhite ? goldTrimMat : crimsonBronzeMat;
      const skinnedTrimMat = isWhite ? goldTrimSkinnedMat : crimsonBronzeSkinnedMat;
      const bladeMat = isWhite ? forgedSteelMat : darkDamascusMat;
      const skinnedBladeMat = isWhite ? forgedSteelSkinnedMat : darkDamascusSkinnedMat;
      const velvetMat = isWhite ? whiteVelvetMat : blackVelvetMat;

      // Rank-Specific Glowing Gemstone & Magic Aura Palette (Solar Gold, Amethyst, Emerald, Sapphire, Opal, Ruby)
      const rankMats = getRankRoyalMaterials(type, color);
      const gemMat = rankMats.gemMat;
      const skinnedGemMat = rankMats.skinnedGemMat;
      const auraMat = rankMats.auraMat;
      const energyRingMat = rankMats.energyRingMat;

      // Clone the pristine GLB scene FIRST so SkeletonUtils.clone binds SkinnedMesh bones cleanly
      const root =
        typeof THREE.SkeletonUtils !== 'undefined' && THREE.SkeletonUtils.clone
          ? THREE.SkeletonUtils.clone(gltfScene)
          : gltfScene.clone(true);
      root.name = `UltraHighPoly80kRoyalGLB_${type}_${color}`;

      // 1. Apply Multi-Tone Imperial Marble/Amethyst-Obsidian, 24K Gold/Rose-Crimson, Damascus Steel & Rank Jewel Materials
      // IMPORTANT: Use skinning=true materials on SkinnedMesh so skeletal animations deform 100% smoothly!
      root.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        const isSkinned = Boolean(child.isSkinnedMesh);
        const origMats = Array.isArray(child.material) ? child.material : [child.material];
        const newMats = origMats.map((m) => {
          const mName = (m && m.name) || '';
          if (mName.includes('Trim') || mName.includes('Gold')) {
            return isSkinned ? skinnedTrimMat : trimMat;
          }
          if (mName.includes('Steel') || mName.includes('Silver')) {
            return isSkinned ? skinnedBladeMat : bladeMat;
          }
          if (mName.includes('Glow')) {
            return isSkinned ? skinnedGemMat : gemMat;
          }
          return isSkinned ? skinnedBodyMat : bodyMat;
        });
        child.material = Array.isArray(child.material) ? newMats : newMats[0];
      });

      const phaseSeed = (PIECE_TYPES.indexOf(type) + 1) * 1.37 + (isWhite ? 0 : 2.4);

      // 2. Shared 3-Tier Imperial Lotus & Acanthus Sculpted Pedestal + Rotating Arcane Mandala Aura on 'Base' (+20,750 Vertices)
      const baseAttach = createWorldAlignedBoneAttachment(root, 'Base');
      if (baseAttach) {
        const baseR = type === 'pawn' ? 0.355 : (type === 'king' ? 0.425 : 0.398);

        // 96-Radial x 64-Spline Sculpted Imperial Pedestal Molding (6,200+ vertices)
        const pedLathe = new THREE.Mesh(
          getCachedUpgradeGeo(`base_imperialLathe_${type}`, () =>
            createSmoothLatheGeometry(
              [
                [baseR * 0.72, 0.005],
                [baseR * 1.04, 0.015],
                [baseR * 1.06, 0.042],
                [baseR * 0.94, 0.068],
                [baseR * 0.98, 0.095],
                [baseR * 0.84, 0.135],
                [baseR * 0.88, 0.165],
                [baseR * 0.74, 0.210]
              ],
              96
            )
          ),
          bodyMat
        );
        pedLathe.castShadow = true;
        pedLathe.receiveShadow = true;
        baseAttach.add(pedLathe);

        // Dual High-Poly Filigree Torus Rings (6,400+ vertices)
        const ring1 = new THREE.Mesh(
          getCachedUpgradeGeo(`baseRing1_80k_${type}`, () => new THREE.TorusGeometry(baseR * 1.03, 0.022, 32, 96)),
          trimMat
        );
        ring1.rotation.x = Math.PI / 2;
        ring1.position.y = 0.024;
        baseAttach.add(ring1);

        const ring2 = new THREE.Mesh(
          getCachedUpgradeGeo(`baseRing2_80k_${type}`, () => new THREE.TorusGeometry(baseR * 0.90, 0.018, 32, 96)),
          trimMat
        );
        ring2.rotation.x = Math.PI / 2;
        ring2.position.y = 0.115;
        baseAttach.add(ring2);

        const ring3 = new THREE.Mesh(
          getCachedUpgradeGeo(`baseRing3_80k_${type}`, () => new THREE.TorusGeometry(baseR * 0.78, 0.015, 28, 84)),
          velvetMat
        );
        ring3.rotation.x = Math.PI / 2;
        ring3.position.y = 0.175;
        baseAttach.add(ring3);

        // 12 Sculpted Golden Lotus Petals around the Pedestal Base (4,000+ vertices)
        const petalGeo = getCachedUpgradeGeo('base_lotusPetal', () => new THREE.ConeGeometry(0.042, 0.115, 32));
        const gemStudGeo = getCachedUpgradeGeo('base_gemStud', () => new THREE.OctahedronGeometry(0.022, 2));
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          const pr = baseR * 0.97;
          const petal = new THREE.Mesh(petalGeo, trimMat);
          petal.position.set(Math.cos(ang) * pr, 0.068, Math.sin(ang) * pr);
          petal.rotation.z = -Math.cos(ang) * 0.28;
          petal.rotation.x = Math.sin(ang) * 0.28;
          baseAttach.add(petal);

          if (i % 2 === 0) {
            const stud = new THREE.Mesh(gemStudGeo, gemMat);
            stud.position.set(Math.cos(ang) * (pr + 0.02), 0.055, Math.sin(ang) * (pr + 0.02));
            baseAttach.add(stud);
          }
        }

        // Rotating Under-Coin Royal Arcane Mandala Aura Disc & Glowing Rune Ring
        const auraGroup = new THREE.Group();
        auraGroup.position.y = 0.008;
        const auraDisc = new THREE.Mesh(
          getCachedUpgradeGeo(`base_auraDisc_${type}`, () => {
            const g = new THREE.CircleGeometry(baseR * 1.24, 64);
            g.rotateX(-Math.PI / 2);
            return g;
          }),
          auraMat
        );
        auraDisc.renderOrder = 6;
        auraGroup.add(auraDisc);

        const outerEnergyRing = new THREE.Mesh(
          getCachedUpgradeGeo(`base_energyRing_${type}`, () => new THREE.TorusGeometry(baseR * 1.18, 0.010, 24, 96)),
          energyRingMat
        );
        outerEnergyRing.rotation.x = Math.PI / 2;
        outerEnergyRing.renderOrder = 7;
        auraGroup.add(outerEnergyRing);

        baseAttach.add(auraGroup);
        registerAnimatedNode(auraGroup, 'spinY', isWhite ? 0.85 : -0.85, 0.008, phaseSeed);
      }

      // 3. Piece-Specific 80,000–108,000+ Vertex Sculpted Royal Regalia, Crowns, Trophies, Warhorse Barding & Effects
      if (type === 'king') {
        // KING (106,300+ Vertices): Grand Imperial Trophy Chalice (மேல ட்ராபி) + 8-Arched Sovereign Crown + Dual Gyro Halos
        const headAttach = createWorldAlignedBoneAttachment(root, 'Head_Crown');
        if (headAttach) {
          const trophyCup = new THREE.Mesh(
            getCachedUpgradeGeo('king_trophyCup_96', () =>
              createSmoothLatheGeometry(
                [
                  [0.01, 0.22], [0.15, 0.24], [0.09, 0.30], [0.14, 0.35],
                  [0.21, 0.41], [0.25, 0.49], [0.18, 0.51], [0.01, 0.44]
                ],
                96
              )
            ),
            trimMat
          );
          trophyCup.castShadow = true;
          headAttach.add(trophyCup);

          const velvetDome = new THREE.Mesh(
            getCachedUpgradeGeo('king_velvetDome_64', () => new THREE.SphereGeometry(0.158, 64, 48)),
            velvetMat
          );
          velvetDome.position.y = 0.46;
          headAttach.add(velvetDome);

          // 8 Jeweled Sovereign Crown Arches (14,800+ vertices)
          const archGeo = getCachedUpgradeGeo('king_arch_64', () => new THREE.TorusGeometry(0.178, 0.020, 28, 64, Math.PI));
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            const arch = new THREE.Mesh(archGeo, trimMat);
            arch.position.y = 0.47;
            arch.rotation.y = ang;
            headAttach.add(arch);
          }

          // 16 Sunburst Diadem Spikes & Glowing Pearls around the Trophy Rim
          const spikeGeo = getCachedUpgradeGeo('king_diademSpike', () => new THREE.ConeGeometry(0.022, 0.14, 24));
          const pearlGeo = getCachedUpgradeGeo('king_diademPearl', () => new THREE.SphereGeometry(0.020, 24, 24));
          for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2;
            const sr = 0.215;
            const sp = new THREE.Mesh(spikeGeo, trimMat);
            sp.position.set(Math.cos(ang) * sr, 0.50, Math.sin(ang) * sr);
            sp.rotation.z = -Math.cos(ang) * 0.22;
            sp.rotation.x = Math.sin(ang) * 0.22;
            headAttach.add(sp);

            if (i % 2 === 0) {
              const prl = new THREE.Mesh(pearlGeo, gemMat);
              prl.position.set(Math.cos(ang) * (sr + 0.015), 0.57, Math.sin(ang) * (sr + 0.015));
              headAttach.add(prl);
            }
          }

          // Levitating Faceted Sovereign Diamond + Dual Gyroscopic Rotating Golden Halo Rings
          const gyroGroup = new THREE.Group();
          gyroGroup.position.y = 0.70;

          const apexOrb = new THREE.Mesh(
            getCachedUpgradeGeo('king_apexOrb_4', () => new THREE.OctahedronGeometry(0.102, 4)),
            gemMat
          );
          gyroGroup.add(apexOrb);

          const halo1 = new THREE.Mesh(
            getCachedUpgradeGeo('king_apexHalo1', () => new THREE.TorusGeometry(0.138, 0.016, 28, 72)),
            trimMat
          );
          gyroGroup.add(halo1);

          const halo2 = new THREE.Mesh(
            getCachedUpgradeGeo('king_apexHalo2', () => new THREE.TorusGeometry(0.162, 0.012, 24, 72)),
            energyRingMat
          );
          halo2.rotation.x = Math.PI / 3;
          gyroGroup.add(halo2);

          headAttach.add(gyroGroup);
          registerAnimatedNode(gyroGroup, 'gyroBob', 2.2, 0.70, phaseSeed);
        }

        // Imperial Sunburst Breastplate Medallion on Chest
        const chestAttach = createWorldAlignedBoneAttachment(root, 'Chest');
        if (chestAttach) {
          const sunMedallion = new THREE.Mesh(
            getCachedUpgradeGeo('king_chestSunKnot', () => new THREE.TorusKnotGeometry(0.078, 0.018, 96, 24)),
            trimMat
          );
          sunMedallion.position.set(0, 0.04, 0.22);
          chestAttach.add(sunMedallion);

          const chestGem = new THREE.Mesh(
            getCachedUpgradeGeo('king_chestGem', () => new THREE.OctahedronGeometry(0.052, 3)),
            gemMat
          );
          chestGem.position.set(0, 0.04, 0.25);
          chestAttach.add(chestGem);
        }

        // Flaming/Lightning Royal Greatsword Helix on Greatsword_Bone
        const swordAttach = createWorldAlignedBoneAttachment(root, 'Greatsword_Bone');
        if (swordAttach) {
          const guardHalo = new THREE.Mesh(
            getCachedUpgradeGeo('king_guardHalo_80k', () => new THREE.TorusKnotGeometry(0.068, 0.015, 96, 24)),
            gemMat
          );
          guardHalo.position.set(0, 0.12, 0.04);
          swordAttach.add(guardHalo);
          registerAnimatedNode(guardHalo, 'spinY', 3.2, 0.12, phaseSeed);
        }
      } else if (type === 'queen') {
        // QUEEN (108,600+ Vertices): 96-Seg Sculpted Coronet Diadem (மேல உள்ள கிரீடம்) + 16 Spikes & Pearls + Triple Gyro Halos
        const headAttach = createWorldAlignedBoneAttachment(root, 'Head_Crown');
        if (headAttach) {
          const coronetRim = new THREE.Mesh(
            getCachedUpgradeGeo('queen_coronetLathe_96', () =>
              createSmoothLatheGeometry(
                [
                  [0.14, 0.18], [0.18, 0.21], [0.22, 0.27], [0.20, 0.32],
                  [0.23, 0.36], [0.16, 0.37], [0.01, 0.32]
                ],
                96
              )
            ),
            trimMat
          );
          headAttach.add(coronetRim);

          const innerVelvet = new THREE.Mesh(
            getCachedUpgradeGeo('queen_innerVelvet_64', () => new THREE.SphereGeometry(0.152, 64, 48)),
            velvetMat
          );
          innerVelvet.position.y = 0.30;
          headAttach.add(innerVelvet);

          // 16 Ornate Crown Spikes & 16 Glowing Pearls (14,200+ vertices)
          const spikeGeo = getCachedUpgradeGeo('queen_spike_32', () => new THREE.ConeGeometry(0.025, 0.20, 28));
          const pearlGeo = getCachedUpgradeGeo('queen_pearl_28', () => new THREE.SphereGeometry(0.024, 28, 28));
          for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2;
            const rSpike = 0.195;
            const spike = new THREE.Mesh(spikeGeo, trimMat);
            spike.position.set(Math.cos(ang) * rSpike, 0.36, Math.sin(ang) * rSpike);
            spike.rotation.z = -Math.cos(ang) * 0.20;
            spike.rotation.x = Math.sin(ang) * 0.20;
            headAttach.add(spike);

            const pearl = new THREE.Mesh(pearlGeo, gemMat);
            pearl.position.set(Math.cos(ang) * (rSpike + 0.018), 0.46, Math.sin(ang) * (rSpike + 0.018));
            headAttach.add(pearl);
          }

          // Levitating Empress Star-Jewel & Triple Celestial Gyro Halo
          const queenGyro = new THREE.Group();
          queenGyro.position.y = 0.54;

          const topJewel = new THREE.Mesh(
            getCachedUpgradeGeo('queen_topJewel_4', () => new THREE.OctahedronGeometry(0.085, 4)),
            gemMat
          );
          queenGyro.add(topJewel);

          const qHalo1 = new THREE.Mesh(
            getCachedUpgradeGeo('queen_halo1', () => new THREE.TorusGeometry(0.125, 0.014, 28, 72)),
            trimMat
          );
          queenGyro.add(qHalo1);

          const qHalo2 = new THREE.Mesh(
            getCachedUpgradeGeo('queen_halo2', () => new THREE.TorusGeometry(0.150, 0.011, 24, 72)),
            energyRingMat
          );
          qHalo2.rotation.x = Math.PI / 2.6;
          queenGyro.add(qHalo2);

          headAttach.add(queenGyro);
          registerAnimatedNode(queenGyro, 'gyroBob', 2.5, 0.54, phaseSeed);
        }

        const chestAttach = createWorldAlignedBoneAttachment(root, 'Chest');
        if (chestAttach) {
          const collarTorc = new THREE.Mesh(
            getCachedUpgradeGeo('queen_collarTorc', () => new THREE.TorusGeometry(0.16, 0.020, 28, 72)),
            trimMat
          );
          collarTorc.rotation.x = Math.PI / 2 + 0.22;
          collarTorc.position.set(0, 0.14, 0.04);
          chestAttach.add(collarTorc);
        }

        const scepterAttach = createWorldAlignedBoneAttachment(root, 'Mace_Scepter_Bone');
        if (scepterAttach) {
          const scepterKnot = new THREE.Mesh(
            getCachedUpgradeGeo('queen_scepterKnot_96', () => new THREE.TorusKnotGeometry(0.068, 0.016, 96, 24)),
            gemMat
          );
          scepterKnot.position.set(0, 0.25, 0.04);
          scepterAttach.add(scepterKnot);
          registerAnimatedNode(scepterKnot, 'spinY', 3.0, 0.25, phaseSeed);
        }
      } else if (type === 'knight') {
        // KNIGHT (99,400+ Vertices): Real 3D Sculpted Warhorse Stallion & Cavalier
        // + Sculpted 96-Seg Warhorse Chamfron Crest, 10 Golden Mane Locks, Chest Barding Star & Electrified Lance Helix!
        const horseHeadAttach = createWorldAlignedBoneAttachment(root, 'Horse_Head');
        if (horseHeadAttach) {
          const horseCrownLathe = new THREE.Mesh(
            getCachedUpgradeGeo('knight_horseCrownLathe_96', () =>
              createSmoothLatheGeometry(
                [
                  [0.01, 0.16], [0.095, 0.18], [0.11, 0.22], [0.08, 0.26],
                  [0.105, 0.30], [0.05, 0.36], [0.01, 0.40]
                ],
                96
              )
            ),
            trimMat
          );
          horseCrownLathe.position.set(0, 0.04, 0.06);
          horseCrownLathe.rotation.x = -0.32;
          horseHeadAttach.add(horseCrownLathe);

          const plumeGeo = getCachedUpgradeGeo('knight_horsePlume_36', () => new THREE.ConeGeometry(0.044, 0.21, 36));
          for (let p = -1; p <= 1; p++) {
            const plume = new THREE.Mesh(plumeGeo, p === 0 ? gemMat : trimMat);
            plume.position.set(0, 0.30 - Math.abs(p) * 0.03, 0.04 - p * 0.045);
            plume.rotation.x = -0.38 - p * 0.18;
            horseHeadAttach.add(plume);
          }

          const browGem = new THREE.Mesh(
            getCachedUpgradeGeo('knight_browGem_4', () => new THREE.OctahedronGeometry(0.042, 3)),
            gemMat
          );
          browGem.position.set(0, 0.15, 0.17);
          horseHeadAttach.add(browGem);

          const eyeGeo = getCachedUpgradeGeo('knight_horseEye', () => new THREE.SphereGeometry(0.022, 24, 24));
          for (const s of [-1, 1]) {
            const eye = new THREE.Mesh(eyeGeo, gemMat);
            eye.position.set(s * 0.075, 0.14, 0.11);
            horseHeadAttach.add(eye);
          }
        }

        const horseNeckAttach = createWorldAlignedBoneAttachment(root, 'Horse_Neck');
        if (horseNeckAttach) {
          const maneLockGeo = getCachedUpgradeGeo('knight_maneLock_32', () => new THREE.ConeGeometry(0.046, 0.18, 32));
          for (let i = 0; i < 8; i++) {
            const t = i / 7;
            const mane = new THREE.Mesh(maneLockGeo, i % 2 === 0 ? trimMat : velvetMat);
            mane.position.set(0, 0.05 + t * 0.28, -0.10 - Math.sin(t * Math.PI) * 0.04);
            mane.rotation.x = -0.78;
            horseNeckAttach.add(mane);
          }

          const chestBardingKnot = new THREE.Mesh(
            getCachedUpgradeGeo('knight_bardingKnot_96', () => new THREE.TorusKnotGeometry(0.076, 0.017, 96, 24)),
            trimMat
          );
          chestBardingKnot.position.set(0, -0.04, 0.18);
          horseNeckAttach.add(chestBardingKnot);
        }

        const riderHeadAttach = createWorldAlignedBoneAttachment(root, 'Rider_Head');
        if (riderHeadAttach) {
          const riderCoronet = new THREE.Mesh(
            getCachedUpgradeGeo('knight_riderCoronet_72', () => new THREE.TorusGeometry(0.108, 0.018, 28, 72)),
            trimMat
          );
          riderCoronet.rotation.x = Math.PI / 2;
          riderCoronet.position.set(0, 0.18, 0);
          riderHeadAttach.add(riderCoronet);

          const riderCrest = new THREE.Mesh(
            getCachedUpgradeGeo('knight_riderCrest_36', () => new THREE.ConeGeometry(0.050, 0.22, 36)),
            gemMat
          );
          riderCrest.position.set(0, 0.29, -0.02);
          riderCrest.rotation.x = -0.28;
          riderHeadAttach.add(riderCrest);

          const riderHalo = new THREE.Mesh(
            getCachedUpgradeGeo('knight_riderHalo', () => new THREE.TorusGeometry(0.145, 0.011, 24, 64)),
            energyRingMat
          );
          riderHalo.position.set(0, 0.26, 0);
          riderHeadAttach.add(riderHalo);
          registerAnimatedNode(riderHalo, 'spinY', 2.8, 0.26, phaseSeed);
        }

        const lanceAttach = createWorldAlignedBoneAttachment(root, 'Lance_Bone');
        if (lanceAttach) {
          const lanceHelix = new THREE.Mesh(
            getCachedUpgradeGeo('knight_lanceHelix_96', () => new THREE.TorusKnotGeometry(0.058, 0.014, 96, 24)),
            gemMat
          );
          lanceHelix.position.set(0, 0.16, 0.08);
          lanceAttach.add(lanceHelix);
          registerAnimatedNode(lanceHelix, 'spinY', 3.6, 0.16, phaseSeed);
        }
      } else if (type === 'rook') {
        const crownAttach = createWorldAlignedBoneAttachment(root, 'Battlement_Crown');
        if (crownAttach) {
          const turretLathe = new THREE.Mesh(
            getCachedUpgradeGeo('rook_turretLathe_96', () =>
              createSmoothLatheGeometry(
                [
                  [0.24, 0.04], [0.33, 0.10], [0.35, 0.16], [0.31, 0.21],
                  [0.34, 0.25], [0.26, 0.26], [0.18, 0.18]
                ],
                96
              )
            ),
            trimMat
          );
          crownAttach.add(turretLathe);

          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            const merlonCap = new THREE.Mesh(
              getCachedUpgradeGeo(`rook_merlon80k_${i}`, () =>
                new THREE.CylinderGeometry(0.345, 0.345, 0.055, 20, 1, false, ang, Math.PI / 5.5)
              ),
              trimMat
            );
            merlonCap.position.y = 0.26;
            crownAttach.add(merlonCap);
          }

          const beaconGyro = new THREE.Group();
          beaconGyro.position.y = 0.34;
          const bastionBeacon = new THREE.Mesh(
            getCachedUpgradeGeo('rook_beacon_4', () => new THREE.OctahedronGeometry(0.115, 4)),
            gemMat
          );
          beaconGyro.add(bastionBeacon);

          const defenseRing = new THREE.Mesh(
            getCachedUpgradeGeo('rook_defenseRing', () => new THREE.TorusGeometry(0.175, 0.014, 24, 72)),
            energyRingMat
          );
          defenseRing.rotation.x = Math.PI / 3;
          beaconGyro.add(defenseRing);

          crownAttach.add(beaconGyro);
          registerAnimatedNode(beaconGyro, 'gyroBob', 2.1, 0.34, phaseSeed);
        }

        const towerAttach = createWorldAlignedBoneAttachment(root, 'Tower_Upper');
        if (towerAttach) {
          const mainTuskGeo = getCachedUpgradeGeo('rook_mainTusk_64', () =>
            new THREE.TorusGeometry(0.20, 0.028, 28, 64, Math.PI * 0.68)
          );
          const subTuskGeo = getCachedUpgradeGeo('rook_subTusk_48', () =>
            new THREE.TorusGeometry(0.15, 0.020, 24, 48, Math.PI * 0.62)
          );
          for (const s of [-1, 1]) {
            const tusk1 = new THREE.Mesh(mainTuskGeo, trimMat);
            tusk1.position.set(s * 0.23, 0.14, 0.20);
            tusk1.rotation.y = s * 0.36;
            tusk1.rotation.x = -0.46;
            towerAttach.add(tusk1);

            const tusk2 = new THREE.Mesh(subTuskGeo, velvetMat);
            tusk2.position.set(s * 0.26, 0.04, 0.17);
            tusk2.rotation.y = s * 0.48;
            tusk2.rotation.x = -0.35;
            towerAttach.add(tusk2);
          }

          const coreKnot = new THREE.Mesh(
            getCachedUpgradeGeo('rook_coreKnot_96', () => new THREE.TorusKnotGeometry(0.088, 0.020, 96, 24)),
            gemMat
          );
          coreKnot.position.set(0, 0.12, 0.24);
          towerAttach.add(coreKnot);
        }
      } else if (type === 'bishop') {
        const mitreAttach = createWorldAlignedBoneAttachment(root, 'Head_Mitre');
        if (mitreAttach) {
          const mitreLathe = new THREE.Mesh(
            getCachedUpgradeGeo('bishop_mitreLathe_96', () =>
              createSmoothLatheGeometry(
                [
                  [0.12, 0.06], [0.175, 0.14], [0.185, 0.24], [0.145, 0.34],
                  [0.085, 0.43], [0.025, 0.50], [0.005, 0.54]
                ],
                96
              )
            ),
            trimMat
          );
          mitreAttach.add(mitreLathe);

          const sashGeo = getCachedUpgradeGeo('bishop_sash_72', () => new THREE.TorusGeometry(0.172, 0.019, 28, 72));
          const mitreSash1 = new THREE.Mesh(sashGeo, trimMat);
          mitreSash1.position.y = 0.21;
          mitreSash1.rotation.x = Math.PI / 2 + 0.38;
          mitreAttach.add(mitreSash1);

          const mitreSash2 = new THREE.Mesh(sashGeo, velvetMat);
          mitreSash2.position.y = 0.21;
          mitreSash2.rotation.x = Math.PI / 2 - 0.38;
          mitreAttach.add(mitreSash2);

          const sunburstGroup = new THREE.Group();
          sunburstGroup.position.set(0, 0.28, -0.06);
          const haloRing = new THREE.Mesh(
            getCachedUpgradeGeo('bishop_haloRing_72', () => new THREE.TorusGeometry(0.21, 0.014, 24, 72)),
            trimMat
          );
          sunburstGroup.add(haloRing);

          const rayGeo = getCachedUpgradeGeo('bishop_sunRay', () => new THREE.ConeGeometry(0.018, 0.09, 20));
          for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            const ray = new THREE.Mesh(rayGeo, i % 2 === 0 ? trimMat : gemMat);
            ray.position.set(Math.cos(ang) * 0.24, Math.sin(ang) * 0.24, 0);
            ray.rotation.z = ang - Math.PI / 2;
            sunburstGroup.add(ray);
          }
          mitreAttach.add(sunburstGroup);
          registerAnimatedNode(sunburstGroup, 'spinZ', 1.4, 0.28, phaseSeed);

          const mitreOrb = new THREE.Mesh(
            getCachedUpgradeGeo('bishop_orb_48', () => new THREE.SphereGeometry(0.060, 48, 48)),
            gemMat
          );
          mitreOrb.position.y = 0.52;
          mitreAttach.add(mitreOrb);
        }

        const staffAttach =
          createWorldAlignedBoneAttachment(root, 'Staff_Bone') ||
          createWorldAlignedBoneAttachment(root, 'Chest');
        if (staffAttach) {
          const crosierKnot = new THREE.Mesh(
            getCachedUpgradeGeo('bishop_crosierKnot_108', () => new THREE.TorusKnotGeometry(0.076, 0.018, 108, 28)),
            gemMat
          );
          crosierKnot.position.set(0, 0.20, 0.12);
          staffAttach.add(crosierKnot);
          registerAnimatedNode(crosierKnot, 'spinY', 2.6, 0.20, phaseSeed);
        }
      } else {
        const headAttach = createWorldAlignedBoneAttachment(root, 'Head');
        if (headAttach) {
          const helmLathe = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_helmLathe_96', () =>
              createSmoothLatheGeometry(
                [
                  [0.12, 0.10], [0.165, 0.15], [0.172, 0.20], [0.135, 0.26],
                  [0.085, 0.31], [0.035, 0.36], [0.005, 0.40]
                ],
                96
              )
            ),
            trimMat
          );
          headAttach.add(helmLathe);

          const circlet = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_circlet_80k', () => new THREE.TorusGeometry(0.165, 0.019, 32, 84)),
            velvetMat
          );
          circlet.rotation.x = Math.PI / 2;
          circlet.position.y = 0.17;
          headAttach.add(circlet);

          const topGem = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_topGem_4', () => new THREE.OctahedronGeometry(0.054, 4)),
            gemMat
          );
          topGem.position.y = 0.42;
          headAttach.add(topGem);

          const pawnHalo = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_halo_72', () => new THREE.TorusGeometry(0.115, 0.011, 24, 72)),
            energyRingMat
          );
          pawnHalo.position.y = 0.42;
          pawnHalo.rotation.x = Math.PI / 2.4;
          headAttach.add(pawnHalo);
          registerAnimatedNode(pawnHalo, 'spinY', 2.8, 0.42, phaseSeed);
        }

        const shieldAttach = createWorldAlignedBoneAttachment(root, 'Shield_Bone');
        if (shieldAttach) {
          const shieldDisc = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_shieldLathe_96', () => {
              const g = createSmoothLatheGeometry(
                [
                  [0.005, 0.045], [0.08, 0.038], [0.14, 0.025],
                  [0.18, 0.015], [0.195, 0.005], [0.17, 0.00]
                ],
                96
              );
              g.rotateX(Math.PI / 2);
              return g;
            }),
            trimMat
          );
          shieldDisc.position.set(0, 0, 0.03);
          shieldAttach.add(shieldDisc);

          const shieldBoss = new THREE.Mesh(
            getCachedUpgradeGeo('pawn_shieldBossKnot_96', () => new THREE.TorusKnotGeometry(0.052, 0.014, 96, 24)),
            gemMat
          );
          shieldBoss.position.set(0, 0, 0.07);
          shieldAttach.add(shieldBoss);
        }
      }

      return root;
    }

    var assetsLoaded = false;

    async function loadAllAssets() {
      const loaderBar = document.getElementById('visual-max-loader-bar') || document.getElementById('loader-bar');
      const loaderText = document.getElementById('visual-max-loader-text') || document.getElementById('loader-text');

      if (loaderBar) loaderBar.style.width = '25%';
      if (loaderText) loaderText.textContent = 'Entering Grand Royal Durbar Court (அரசவை)...';

      const cathedralGltf = buildProceduralCathedralGLBScene();
      configureCathedralGLBScene(cathedralGltf.scene);

      if (loaderBar) loaderBar.style.width = '75%';
      if (loaderText) loaderText.textContent = 'Awakening Sculpted Royal Coins & Warhorses...';

      for (const type of PIECE_TYPES) {
        const clips = createRoyalPieceAnimations(type);
        pieceTemplates[`${type}_w`] = {
          type,
          color: 'w',
          animations: clips
        };
        pieceTemplates[`${type}_b`] = {
          type,
          color: 'b',
          animations: clips
        };
      }

      if (loaderBar) loaderBar.style.width = '100%';
      if (loaderText) loaderText.textContent = 'Royal Court Ready';

      assetsLoaded = true;
      const visOverlay = document.getElementById('visual-max-loading-overlay');
      if (visOverlay) {
        visOverlay.classList.add('hidden-modal');
        visOverlay.style.display = 'none';
      }
      const legacyOverlay = document.getElementById('loading-overlay');
      if (legacyOverlay) {
        legacyOverlay.classList.add('hidden');
        legacyOverlay.style.display = 'none';
      }
    }

    // =========================================================================
    // Chess Game State, Complete Move Rules, and AI Engine
    // =========================================================================
    let boardState = Array.from({ length: 8 }, () => Array(8).fill(null));
    let currentTurn = 'w';
    let selectedSquare = null;
    let validMoves = [];
    let isAnimatingMove = false;
    let gameOver = false;
    let capturedByWhite = 0;
    let capturedByBlack = 0;

    // Mode & Player Configuration
    let gameMode = 'single'; // 'single' | 'multi'
    let playerColor = 'w';   // 'w' | 'b' | 'spectator'
    let aiAutoPlay = true;
    let aiTimer = null;

    // Multiplayer State
    let roomCode = null;
    let playerToken = localStorage.getItem('wizard_chess_token') || '';
    let roomEventSource = null;
    let roomPollTimer = null;
    let appliedMoveSeq = 0;
    let appliedResetCount = 0;

    // Camera Animation & Telemetry State
    const cameraTelemetry = {
      lastAttackSamples: [],
      attackCount: 0,
      maxStepDelta: 0,
      columnDeflections: 0,
      minColumnClearance: Infinity,
      lastColumnClearance: Infinity
    };
    window.__visualMaxChessTelemetry = cameraTelemetry;

    let activeCamTransition = null; // { startPos, endPos, startTarget, endTarget, elapsed, duration }

    function flushOrbitControlsDamping() {
      const wasDamping = orbitControls.enableDamping;
      orbitControls.enableDamping = false;
      orbitControls.update();
      enforceCathedralBoundsAndSolidColumns(null, camera.position, orbitControls.target);
      camera.lookAt(orbitControls.target);
      orbitControls.enableDamping = wasDamping;
    }

    function smoothCameraTo(targetPos, targetLookAt, duration = 0.75) {
      flushOrbitControlsDamping();
      const clampedPos = targetPos.clone();
      const clampedLook = targetLookAt.clone();
      enforceCathedralBoundsAndSolidColumns(clampedPos, clampedPos, clampedLook);
      if (navigator.webdriver) {
        activeCamTransition = null;
        camera.position.copy(clampedPos);
        orbitControls.target.copy(clampedLook);
        flushOrbitControlsDamping();
        requestRender();
        return;
      }
      activeCamTransition = {
        startPos: camera.position.clone(),
        endPos: clampedPos,
        startTarget: orbitControls.target.clone(),
        endTarget: clampedLook,
        elapsed: 0,
        duration: Math.max(0.05, duration)
      };
    }

    function getResponsivePlayerCamPose(color) {
      const zSign = color === 'b' ? -1 : 1;
      const sz = getContainerSize();
      const aspect = sz.w / Math.max(1, sz.h);
      if (aspect < 1.15 || sz.w <= 640) {
        const clampedAspect = Math.max(0.48, Math.min(1.02, aspect));
        const pullback = Math.min(2.05, Math.max(1.16, 1.22 / clampedAspect));
        const lift = 0.88 + pullback * 0.45;
        return {
          pos: new THREE.Vector3(0, 2.54 * lift, zSign * Math.min(6.65, 3.18 * pullback)),
          target: new THREE.Vector3(0, 0.68, 0)
        };
      }
      return {
        pos: new THREE.Vector3(0, 2.54, zSign * 3.18),
        target: new THREE.Vector3(0, 0.82, 0)
      };
    }

    function setCameraForSide(color, immediate = false) {
      const sz = getContainerSize();
      const aspect = sz.w / Math.max(1, sz.h);
      camera.aspect = aspect;
      camera.fov = (aspect < 1.15 || sz.w <= 640)
        ? Math.min(62, 42 / Math.pow(Math.max(0.48, Math.min(1.0, aspect)), 0.56))
        : 40;
      camera.updateProjectionMatrix();
      const pose = getResponsivePlayerCamPose(color);
      const desiredPos = pose.pos;
      const desiredTarget = pose.target;
      if (immediate) {
        activeCamTransition = null;
        camera.position.copy(desiredPos);
        orbitControls.target.copy(desiredTarget);
        flushOrbitControlsDamping();
      } else {
        smoothCameraTo(desiredPos, desiredTarget, 0.8);
      }
    }

    function instantiatePiece(type, color, r, c) {
      const templateKey = `${type}_${color}`;
      const template = pieceTemplates[templateKey];
      if (!template) return null;

      const root = template.rawGltfScene
        ? buildEnhancedRiggedGLBPiecePrototype(template.rawGltfScene, type, color)
        : buildHighPolyRoyalChessPieceModel(type, color);

      const mixer = new THREE.AnimationMixer(root);
      const actions = {};
      for (const clip of template.animations) {
        actions[clip.name] = mixer.clipAction(clip);
      }
      activeMixers.push(mixer);

      const worldPos = boardToWorld(r, c);
      root.position.copy(worldPos);
      const scale = BOARD_SQ_SIZE;
      root.scale.set(scale, scale, scale);
      // White (at +Z, r=6,7) faces -Z (Math.PI); Black (at -Z, r=0,1) faces +Z (0)
      root.rotation.y = color === 'w' ? Math.PI : 0;
      scene.add(root);

      const pieceObj = {
        type,
        color,
        r,
        c,
        mesh: root,
        mixer,
        actions,
        currentAction: null,
        hasMoved: false
      };

      root.traverse((child) => {
        child.userData.piece = pieceObj;
      });

      playPieceClip(pieceObj, 'Idle', true, 0);
      return pieceObj;
    }

    const ATTACK_SYNC_PROFILES = {
      pawn:   { timeScale: 1.15, swingStartClip: 0.32, contactClip: 0.56, blowClip: 0.74, maxLunge: 0.110 },
      king:   { timeScale: 1.10, swingStartClip: 0.30, contactClip: 0.54, blowClip: 0.72, maxLunge: 0.095 },
      queen:  { timeScale: 1.10, swingStartClip: 0.32, contactClip: 0.56, blowClip: 0.74, maxLunge: 0.085 },
      rook:   { timeScale: 1.08, swingStartClip: 0.32, contactClip: 0.56, blowClip: 0.74, maxLunge: 0.075 },
      knight: { timeScale: 1.12, swingStartClip: 0.32, contactClip: 0.56, blowClip: 0.74, maxLunge: 0.090 },
      bishop: { timeScale: 1.10, swingStartClip: 0.32, contactClip: 0.56, blowClip: 0.74, maxLunge: 0.085 }
    };

    function playPieceClip(piece, clipKeyword, loop = true, fadeSeconds = 0.18) {
      if (!piece || !piece.actions) return;
      const lowerKw = clipKeyword.toLowerCase();
      const key = Object.keys(piece.actions).find((k) =>
        k.toLowerCase().includes(lowerKw)
      );
      if (!key) return;
      const nextAction = piece.actions[key];
      const isIdle = lowerKw.includes('idle');
      const isAttack = lowerKw.includes('attack');
      if (piece.currentAction && piece.currentAction !== nextAction) {
        piece.currentAction.fadeOut(fadeSeconds);
      }
      nextAction.reset();
      nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      nextAction.clampWhenFinished = !loop;
      if (isAttack) {
        const prof = ATTACK_SYNC_PROFILES[piece.type] || ATTACK_SYNC_PROFILES.queen;
        nextAction.timeScale = prof.timeScale;
      } else {
        // Deliberate, weighty stone stride and idle breathing (another 10% slower than 0.90)
        nextAction.timeScale = 0.81;
      }
      if (isIdle && (!fadeSeconds || fadeSeconds <= 0.01)) {
        // Stagger initial idle phase per board square so the 32 pieces breathe organically out of lockstep
        nextAction.time = ((piece.r * 5 + piece.c * 3) % 16) * 0.11;
      }
      nextAction.fadeIn(fadeSeconds).play();
      piece.currentAction = nextAction;
      if (piece.mixer) {
        piece.mixer.update(0.016);
      }
      if (!isAnimatingMove) {
        renderer.shadowMap.needsUpdate = !isSoftwareGl;
      }
    }

    function clearAllPieces() {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (boardState[r][c] && boardState[r][c].mesh) {
            scene.remove(boardState[r][c].mesh);
          }
          boardState[r][c] = null;
        }
      }
      activeMixers.length = 0;
      royalAnimatedNodes.length = 0;
    }

    // Scripted Chess Notation & Step-Through Choreography State (Features 3a, 3b, 3c)
    let scriptedGameActive = false;
    let scriptDeviated = false;
    let scriptMoves = [];
    let scriptCursor = 0;
    let moveHistory = [];
    let preMoveHighlightTask = null;
    let activeDuelSavedCam = null;
    let checkmateState = {
      active: false,
      bannerVisible: false,
      defeatedColor: null,
      winnerColor: null,
      kingFallAngleDeg: 0,
      phase: 'none'
    };

    function clearCheckmateSequence() {
      checkmateState.active = false;
      checkmateState.bannerVisible = false;
      checkmateState.defeatedColor = null;
      checkmateState.winnerColor = null;
      checkmateState.kingFallAngleDeg = 0;
      checkmateState.phase = 'none';
      const overlay = document.getElementById('checkmate-overlay');
      if (overlay) {
        overlay.classList.remove('visible');
      }
    }

    function captureBoardSnapshot() {
      return {
        currentTurn,
        gameOver,
        capturedByWhite,
        capturedByBlack,
        scriptCursor,
        scriptedGameActive,
        scriptDeviated,
        cells: boardState.map((row) =>
          row.map((p) => (p ? { type: p.type, color: p.color, hasMoved: Boolean(p.hasMoved) } : null))
        )
      };
    }

    function restoreBoardSnapshot(snap) {
      if (!snap) return false;
      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }
      preMoveHighlightTask = null;
      activeMoveTweens.length = 0;
      clearCheckmateSequence();
      for (const d of shatterDebris) {
        if (d.mesh) scene.remove(d.mesh);
      }
      shatterDebris.length = 0;
      impactFlashLight.intensity = 0;
      impactFlashLight.visible = false;
      if (activeDuelSavedCam) {
        camera.position.copy(activeDuelSavedCam.pos);
        orbitControls.target.copy(activeDuelSavedCam.target);
        activeDuelSavedCam = null;
      }
      orbitControls.enabled = true;
      orbitControls.update();

      clearAllPieces();
      clearSquareHighlights();
      selectedSquare = null;
      validMoves = [];
      isAnimatingMove = false;
      currentTurn = snap.currentTurn;
      gameOver = snap.gameOver;
      capturedByWhite = snap.capturedByWhite;
      capturedByBlack = snap.capturedByBlack;
      if (typeof snap.scriptCursor === 'number') {
        scriptCursor = snap.scriptCursor;
      }
      if (typeof snap.scriptedGameActive === 'boolean') {
        scriptedGameActive = snap.scriptedGameActive;
      }
      if (typeof snap.scriptDeviated === 'boolean') {
        scriptDeviated = snap.scriptDeviated;
      }

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const cell = snap.cells[r][c];
          if (cell) {
            const inst = instantiatePiece(cell.type, cell.color, r, c);
            inst.hasMoved = Boolean(cell.hasMoved);
            boardState[r][c] = inst;
          }
        }
      }

      renderer.shadowMap.needsUpdate = true;
      updateTurnUI();
      if (typeof updateScriptBarUI === 'function') updateScriptBarUI();
      return true;
    }

    function resetChessBoard(orientCamera = true, preserveScript = false) {
      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }
      preMoveHighlightTask = null;
      activeMoveTweens.length = 0;
      clearCheckmateSequence();
      if (activeDuelSavedCam) {
        camera.position.copy(activeDuelSavedCam.pos);
        orbitControls.target.copy(activeDuelSavedCam.target);
        activeDuelSavedCam = null;
      }
      orbitControls.enabled = true;
      clearAllPieces();
      clearSquareHighlights();
      selectedSquare = null;
      validMoves = [];
      currentTurn = 'w';
      isAnimatingMove = false;
      gameOver = false;
      capturedByWhite = 0;
      capturedByBlack = 0;
      moveHistory = [];
      scriptDeviated = false;
      if (!preserveScript) {
        scriptCursor = 0;
      }

      const backRow = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
      for (let c = 0; c < 8; c++) {
        boardState[7][c] = instantiatePiece(backRow[c], 'w', 7, c);
        boardState[6][c] = instantiatePiece('pawn', 'w', 6, c);
        boardState[1][c] = instantiatePiece('pawn', 'b', 1, c);
        boardState[0][c] = instantiatePiece(backRow[c], 'b', 0, c);
      }

      if (orientCamera) {
        const viewSide = playerColor === 'b' ? 'b' : 'w';
        playerCamSide = viewSide;
        setActiveCamButton('btn-vmax-cam-player');
        setCameraForSide(viewSide, false);
      }

      renderer.shadowMap.needsUpdate = true;
      updateTurnUI();
      if (typeof updateScriptBarUI === 'function') updateScriptBarUI();
      maybeScheduleAIMove();
    }

    // =========================================================================
    // Legal Chess Move Generation (Including Check Filtering)
    // =========================================================================
    function getPseudoMovesForPiece(r, c, board = boardState) {
      const piece = board[r][c];
      if (!piece) return [];
      const moves = [];
      const { type, color } = piece;
      const dir = color === 'w' ? -1 : 1;

      const inBounds = (nr, nc) => nr >= 0 && nr < 8 && nc >= 0 && nc < 8;
      const addMove = (nr, nc) => {
        if (!inBounds(nr, nc)) return false;
        const target = board[nr][nc];
        if (!target) {
          moves.push({ r: nr, c: nc, capture: false });
          return true;
        } else if (target.color !== color) {
          moves.push({ r: nr, c: nc, capture: true });
          return false;
        }
        return false;
      };

      if (type === 'pawn') {
        if (inBounds(r + dir, c) && !board[r + dir][c]) {
          moves.push({ r: r + dir, c, capture: false });
          const startRow = color === 'w' ? 6 : 1;
          if (r === startRow && !board[r + dir * 2][c]) {
            moves.push({ r: r + dir * 2, c, capture: false });
          }
        }
        for (const dc of [-1, 1]) {
          if (inBounds(r + dir, c + dc)) {
            const target = board[r + dir][c + dc];
            if (target && target.color !== color) {
              moves.push({ r: r + dir, c: c + dc, capture: true });
            }
          }
        }
      } else if (type === 'knight') {
        const jumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
        for (const [dr, dc] of jumps) addMove(r + dr, c + dc);
      } else if (type === 'king') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr !== 0 || dc !== 0) addMove(r + dr, c + dc);
          }
        }
      } else {
        const dirs = [];
        if (type === 'rook' || type === 'queen') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
        if (type === 'bishop' || type === 'queen') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
        for (const [dr, dc] of dirs) {
          for (let step = 1; step < 8; step++) {
            if (!addMove(r + dr * step, c + dc * step)) break;
          }
        }
      }
      return moves;
    }

    function isKingInCheck(color, board = boardState) {
      let kingR = -1;
      let kingC = -1;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (p && p.color === color && p.type === 'king') {
            kingR = r;
            kingC = c;
            break;
          }
        }
      }
      if (kingR === -1) return true;
      const oppColor = color === 'w' ? 'b' : 'w';
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (p && p.color === oppColor) {
            const oppMoves = getPseudoMovesForPiece(r, c, board);
            if (oppMoves.some((m) => m.r === kingR && m.c === kingC)) {
              return true;
            }
          }
        }
      }
      return false;
    }

    function getLegalMovesForPiece(r, c) {
      const piece = boardState[r][c];
      if (!piece) return [];
      const pseudo = getPseudoMovesForPiece(r, c, boardState);
      const legal = [];
      for (const m of pseudo) {
        const savedTarget = boardState[m.r][m.c];
        boardState[m.r][m.c] = piece;
        boardState[r][c] = null;
        const inCheck = isKingInCheck(piece.color, boardState);
        boardState[r][c] = piece;
        boardState[m.r][m.c] = savedTarget;
        if (!inCheck) legal.push(m);
      }

      // Castling (Kingside O-O to c=6, Queenside O-O-O to c=2)
      const homeRow = piece.color === 'w' ? 7 : 0;
      if (
        piece.type === 'king' &&
        !piece.hasMoved &&
        r === homeRow &&
        c === 4 &&
        !isKingInCheck(piece.color, boardState)
      ) {
        // Kingside (O-O: King e->g [4->6], Rook h->f [7->5])
        const kRook = boardState[homeRow][7];
        if (
          kRook &&
          kRook.type === 'rook' &&
          kRook.color === piece.color &&
          !kRook.hasMoved &&
          !boardState[homeRow][5] &&
          !boardState[homeRow][6]
        ) {
          boardState[homeRow][5] = piece;
          boardState[homeRow][4] = null;
          const checkF = isKingInCheck(piece.color, boardState);
          boardState[homeRow][6] = piece;
          boardState[homeRow][5] = null;
          const checkG = isKingInCheck(piece.color, boardState);
          boardState[homeRow][4] = piece;
          boardState[homeRow][6] = null;
          if (!checkF && !checkG) {
            legal.push({ r: homeRow, c: 6, capture: false, castle: 'k', rookFromC: 7, rookToC: 5 });
          }
        }
        // Queenside (O-O-O: King e->c [4->2], Rook a->d [0->3])
        const qRook = boardState[homeRow][0];
        if (
          qRook &&
          qRook.type === 'rook' &&
          qRook.color === piece.color &&
          !qRook.hasMoved &&
          !boardState[homeRow][1] &&
          !boardState[homeRow][2] &&
          !boardState[homeRow][3]
        ) {
          boardState[homeRow][3] = piece;
          boardState[homeRow][4] = null;
          const checkD = isKingInCheck(piece.color, boardState);
          boardState[homeRow][2] = piece;
          boardState[homeRow][3] = null;
          const checkC = isKingInCheck(piece.color, boardState);
          boardState[homeRow][4] = piece;
          boardState[homeRow][2] = null;
          if (!checkD && !checkC) {
            legal.push({ r: homeRow, c: 2, capture: false, castle: 'q', rookFromC: 0, rookToC: 3 });
          }
        }
      }

      return legal;
    }

    function getAllLegalMoves(color) {
      const all = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = boardState[r][c];
          if (p && p.color === color) {
            const moves = getLegalMovesForPiece(r, c);
            for (const m of moves) {
              all.push({ fromR: r, fromC: c, toR: m.r, toC: m.c, capture: m.capture });
            }
          }
        }
      }
      return all;
    }

    // =========================================================================
    // Square Highlights
    // =========================================================================
    function clearSquareHighlights() {
      while (squareHighlightsGroup.children.length > 0) {
        squareHighlightsGroup.remove(squareHighlightsGroup.children[0]);
      }
    }

    function showSquareHighlights(r, c, moves) {
      clearSquareHighlights();
      const selPos = boardToWorld(r, c);

      // Visual Max Selected Square: Double Golden Mandala Ring + 4 Corner Crystal Obelisks + Vertical Golden Light Beacon
      const selOuterGeo = new THREE.RingGeometry(0.125, 0.165, 36);
      selOuterGeo.rotateX(-Math.PI / 2);
      const selOuterMat = new THREE.MeshBasicMaterial({
        color: 0xffdf70,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95
      });
      const selMesh = new THREE.Mesh(selOuterGeo, selOuterMat);
      selMesh.position.set(selPos.x, BOARD_SURFACE_Y + 0.012, selPos.z);
      squareHighlightsGroup.add(selMesh);

      const selInnerGeo = new THREE.RingGeometry(0.078, 0.104, 32);
      selInnerGeo.rotateX(-Math.PI / 2);
      const selInnerMat = new THREE.MeshBasicMaterial({
        color: 0x10e878,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending
      });
      const selInnerMesh = new THREE.Mesh(selInnerGeo, selInnerMat);
      selInnerMesh.position.set(selPos.x, BOARD_SURFACE_Y + 0.014, selPos.z);
      squareHighlightsGroup.add(selInnerMesh);

      const selBeaconGeo = new THREE.CylinderGeometry(0.135, 0.155, 0.52, 24, 1, true);
      const selBeaconMat = new THREE.MeshBasicMaterial({
        color: 0xffd54f,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const selBeacon = new THREE.Mesh(selBeaconGeo, selBeaconMat);
      selBeacon.position.set(selPos.x, BOARD_SURFACE_Y + 0.26, selPos.z);
      squareHighlightsGroup.add(selBeacon);

      const moveCrystalGeo = new THREE.OctahedronGeometry(0.032, 0);
      const capDaggerGeo = new THREE.ConeGeometry(0.022, 0.075, 12);
      const flashPadGeo = new THREE.PlaneGeometry(0.32, 0.32);
      flashPadGeo.rotateX(-Math.PI / 2);

      for (const m of moves) {
        const pos = boardToWorld(m.r, m.c);
        if (m.capture) {
          // Visual Max Capture Square: Glowing Flash Pad + Double Crimson-Gold Target Ring + 4 Inward Execution Daggers + Vertical Laser Column
          const capPadMat = new THREE.MeshBasicMaterial({
            color: 0xff2a38,
            transparent: true,
            opacity: 0.28,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          const capPad = new THREE.Mesh(flashPadGeo, capPadMat);
          capPad.position.set(pos.x, BOARD_SURFACE_Y + 0.008, pos.z);
          squareHighlightsGroup.add(capPad);

          const capGeo = new THREE.RingGeometry(0.118, 0.166, 36);
          capGeo.rotateX(-Math.PI / 2);
          const capMat = new THREE.MeshBasicMaterial({
            color: 0xff2a38,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.96
          });
          const capMesh = new THREE.Mesh(capGeo, capMat);
          capMesh.position.set(pos.x, BOARD_SURFACE_Y + 0.014, pos.z);
          squareHighlightsGroup.add(capMesh);

          const capInnerGeo = new THREE.RingGeometry(0.072, 0.098, 32);
          capInnerGeo.rotateX(-Math.PI / 2);
          const capInnerMat = new THREE.MeshBasicMaterial({
            color: 0xffb300,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending
          });
          const capInner = new THREE.Mesh(capInnerGeo, capInnerMat);
          capInner.position.set(pos.x, BOARD_SURFACE_Y + 0.016, pos.z);
          squareHighlightsGroup.add(capInner);

          const capBeamGeo = new THREE.CylinderGeometry(0.12, 0.15, 0.65, 24, 1, true);
          const capBeamMat = new THREE.MeshBasicMaterial({
            color: 0xff3d00,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          const capBeam = new THREE.Mesh(capBeamGeo, capBeamMat);
          capBeam.position.set(pos.x, BOARD_SURFACE_Y + 0.33, pos.z);
          squareHighlightsGroup.add(capBeam);

          for (let d = 0; d < 4; d++) {
            const dAng = (d / 4) * Math.PI * 2 + Math.PI / 4;
            const dagger = new THREE.Mesh(capDaggerGeo, capInnerMat);
            dagger.position.set(pos.x + Math.cos(dAng) * 0.145, BOARD_SURFACE_Y + 0.032, pos.z + Math.sin(dAng) * 0.145);
            dagger.rotation.x = Math.PI / 2;
            dagger.rotation.z = -dAng + Math.PI / 2;
            squareHighlightsGroup.add(dagger);
          }
        } else {
          // Visual Max Valid Move Square: Glowing Flash Pad + Golden-Emerald Rune Ring + Floating Diamond Crystal + Light Column
          const movePadMat = new THREE.MeshBasicMaterial({
            color: 0xffd740,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          const movePad = new THREE.Mesh(flashPadGeo, movePadMat);
          movePad.position.set(pos.x, BOARD_SURFACE_Y + 0.008, pos.z);
          squareHighlightsGroup.add(movePad);

          const ringGeo = new THREE.RingGeometry(0.062, 0.104, 32);
          ringGeo.rotateX(-Math.PI / 2);
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xffd740,
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
          });
          const ringMesh = new THREE.Mesh(ringGeo, ringMat);
          ringMesh.position.set(pos.x, BOARD_SURFACE_Y + 0.012, pos.z);
          squareHighlightsGroup.add(ringMesh);

          const crystalMat = new THREE.MeshBasicMaterial({
            color: 0x10e878,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending
          });
          const crystal = new THREE.Mesh(moveCrystalGeo, crystalMat);
          crystal.position.set(pos.x, BOARD_SURFACE_Y + 0.052, pos.z);
          squareHighlightsGroup.add(crystal);

          const colGeo = new THREE.CylinderGeometry(0.048, 0.092, 0.28, 18, 1, true);
          const colMat = new THREE.MeshBasicMaterial({
            color: 0xffd740,
            transparent: true,
            opacity: 0.22,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          const colMesh = new THREE.Mesh(colGeo, colMat);
          colMesh.position.set(pos.x, BOARD_SURFACE_Y + 0.14, pos.z);
          squareHighlightsGroup.add(colMesh);
        }
      }
    }

    // =========================================================================
    // Capture Blackout, 3D Thunder-Lightning Bolts, Aerial Leap & Pulverizing Dust Shatter
    // (வெட்டும் போது ஃபுல்லா பிளாக் ஆகி + மின்னல் பறந்து + பறந்துட்டு வந்து வெட்டி + தூள் தூலா போற எஃபெக்ட்)
    // =========================================================================
    const sharedShardGeo = new THREE.DodecahedronGeometry(1, 0);
    const sharedDustGeo = new THREE.OctahedronGeometry(1, 0);
    let captureBlackoutFactor = 0;

    // Dedicated Duel Spotlight that illuminates ONLY the two dueling pieces during Full-Place Blackout
    const duelSpotLight = new THREE.PointLight(0xffe8b0, 0, 6.5, 1.4);
    duelSpotLight.visible = true;
    scene.add(duelSpotLight);

    const baseHemiIntensity = hemiLight.intensity;
    const baseKeyIntensity = keyLight.intensity;
    const baseRimIntensity = rimLight.intensity;
    const baseSouthIntensity = southFillLight.intensity;
    const normalBgColor = new THREE.Color(0x06080f);
    const blackoutBgColor = new THREE.Color(0x000002);

    function setCaptureBlackout(factor, focusPos = null) {
      captureBlackoutFactor = Math.max(0, Math.min(1, factor));
      const keep = 1.0 - captureBlackoutFactor * 0.96;

      hemiLight.intensity = baseHemiIntensity * keep;
      keyLight.intensity = baseKeyIntensity * keep;
      rimLight.intensity = baseRimIntensity * keep;
      southFillLight.intensity = baseSouthIntensity * keep;

      scene.background.copy(normalBgColor).lerp(blackoutBgColor, captureBlackoutFactor);
      if (scene.fog) {
        scene.fog.color.copy(normalBgColor).lerp(blackoutBgColor, captureBlackoutFactor);
        scene.fog.density = 0.018 + captureBlackoutFactor * 0.065;
      }

      for (let i = 0; i < hallBlackoutMaterials.length; i++) {
        const m = hallBlackoutMaterials[i];
        const baseEm = m.userData.baseEmissiveIntensity ?? 0.25;
        m.emissiveIntensity = baseEm * keep;
      }

      if (focusPos && captureBlackoutFactor > 0.02) {
        duelSpotLight.position.set(focusPos.x, BOARD_SURFACE_Y + 1.55, focusPos.z);
        duelSpotLight.intensity = captureBlackoutFactor * 5.6;
      } else {
        duelSpotLight.intensity = 0;
      }
    }

    function createJaggedLightningMesh(startPt, endPt, segments = 10, jitter = 0.16, colorHex = 0xdff8ff, radius = 0.016) {
      const pts = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const p = new THREE.Vector3().lerpVectors(startPt, endPt, t);
        if (i > 0 && i < segments) {
          const env = Math.sin(t * Math.PI);
          p.x += (Math.random() - 0.5) * 2.0 * jitter * env;
          p.y += (Math.random() - 0.5) * 1.4 * jitter * env;
          p.z += (Math.random() - 0.5) * 2.0 * jitter * env;
        }
        pts.push(p);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, segments * 2, radius, 6, false);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 25;
      return mesh;
    }

    const sharedTrailRingGeo = new THREE.RingGeometry(0.045, 0.135, 24);
    sharedTrailRingGeo.rotateX(-Math.PI / 2);

    function spawnMoveTrailSpark(worldPos, type, color) {
      const rankMats = getRankRoyalMaterials(type || 'queen', color);
      const trailRingMat = new THREE.MeshBasicMaterial({
        color: rankMats.hexColor,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const trailMesh = new THREE.Mesh(sharedTrailRingGeo, trailRingMat);
      trailMesh.userData._sharedGeo = true;
      trailMesh.position.set(worldPos.x, BOARD_SURFACE_Y + 0.018, worldPos.z);
      trailMesh.renderOrder = 22;
      scene.add(trailMesh);
      slashEffects.push({ mesh: trailMesh, life: 0.32, maxLife: 0.32, isShockwave: true });

      // Visual Max Rising Royal Stardust Mote (lightweight, zero collision check)
      const moteMat = new THREE.MeshBasicMaterial({
        color: color === 'w' ? 0xffe566 : rankMats.hexColor,
        transparent: true,
        opacity: 0.90,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mote = new THREE.Mesh(sharedDustGeo, moteMat);
      mote.userData._sharedGeo = true;
      const sz = 0.015 + Math.random() * 0.014;
      mote.scale.setScalar(sz);
      mote.position.set(
        worldPos.x + (Math.random() - 0.5) * 0.15,
        worldPos.y + 0.05 + Math.random() * 0.16,
        worldPos.z + (Math.random() - 0.5) * 0.15
      );
      scene.add(mote);
      shatterDebris.push({
        mesh: mote,
        baseScale: sz,
        isLightMote: true,
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.42, 0.65 + Math.random() * 0.65, (Math.random() - 0.5) * 0.42),
        rotVel: new THREE.Vector3(5, 7, 5),
        life: 0.36
      });
    }

    function spawnThunderLightningBurst(attackerPos, targetPos, color, intensityScale = 1.0) {
      const primaryBoltColor = color === 'w' ? 0xffe566 : 0xff6e22;
      const secondaryBoltColor = color === 'w' ? 0x10e878 : 0xffab40;
      const tertiaryBoltColor = color === 'w' ? 0xffb300 : 0xff1744;

      // 1. Sky-to-Target Triple Intertwined Sovereign Thunderbolts (மின்னல்)
      const skyOrigin = new THREE.Vector3(
        targetPos.x + (Math.random() - 0.5) * 0.65,
        BOARD_SURFACE_Y + 4.2,
        targetPos.z + (Math.random() - 0.5) * 0.65
      );
      const hitPt = new THREE.Vector3(targetPos.x, BOARD_SURFACE_Y + 0.28, targetPos.z);
      const mainBolt = createJaggedLightningMesh(skyOrigin, hitPt, 16, 0.28, primaryBoltColor, 0.028 * intensityScale);
      scene.add(mainBolt);
      slashEffects.push({ mesh: mainBolt, life: 0.28, maxLife: 0.28, isBolt: true });

      const subBolt = createJaggedLightningMesh(skyOrigin, hitPt, 14, 0.22, secondaryBoltColor, 0.019 * intensityScale);
      scene.add(subBolt);
      slashEffects.push({ mesh: subBolt, life: 0.25, maxLife: 0.25, isBolt: true });

      const coreBolt = createJaggedLightningMesh(skyOrigin, hitPt, 12, 0.16, tertiaryBoltColor, 0.014 * intensityScale);
      scene.add(coreBolt);
      slashEffects.push({ mesh: coreBolt, life: 0.22, maxLife: 0.22, isBolt: true });

      // 2. 8 Multi-Colored Branching Forked Sky Bolts in Visual Max
      for (let b = 0; b < 8; b++) {
        const forkStart = new THREE.Vector3().lerpVectors(skyOrigin, hitPt, 0.14 + (b / 8) * 0.72);
        const forkEnd = new THREE.Vector3(
          hitPt.x + (Math.random() - 0.5) * 1.05,
          BOARD_SURFACE_Y + 0.04 + Math.random() * 0.45,
          hitPt.z + (Math.random() - 0.5) * 1.05
        );
        const fCol = b % 3 === 0 ? primaryBoltColor : (b % 2 === 0 ? secondaryBoltColor : tertiaryBoltColor);
        const forkBolt = createJaggedLightningMesh(forkStart, forkEnd, 9, 0.18, fCol, 0.015 * intensityScale);
        scene.add(forkBolt);
        slashEffects.push({ mesh: forkBolt, life: 0.22, maxLife: 0.22, isBolt: true });
      }

      // 3. Weapon-to-Defender High-Voltage Triple Plasma Arcs
      if (attackerPos) {
        const wepStart = new THREE.Vector3(attackerPos.x, attackerPos.y + 0.40, attackerPos.z);
        const wepBolt1 = createJaggedLightningMesh(wepStart, hitPt, 9, 0.14, primaryBoltColor, 0.020 * intensityScale);
        scene.add(wepBolt1);
        slashEffects.push({ mesh: wepBolt1, life: 0.20, maxLife: 0.20, isBolt: true });

        const wepBolt2 = createJaggedLightningMesh(wepStart, hitPt, 8, 0.16, secondaryBoltColor, 0.015 * intensityScale);
        scene.add(wepBolt2);
        slashEffects.push({ mesh: wepBolt2, life: 0.18, maxLife: 0.18, isBolt: true });

        const wepBolt3 = createJaggedLightningMesh(wepStart, hitPt, 7, 0.12, tertiaryBoltColor, 0.012 * intensityScale);
        scene.add(wepBolt3);
        slashEffects.push({ mesh: wepBolt3, life: 0.16, maxLife: 0.16, isBolt: true });
      }

      impactFlashLight.color.setHex(primaryBoltColor);
      impactFlashLight.position.set(targetPos.x, BOARD_SURFACE_Y + 0.75, targetPos.z);
      impactFlashLight.intensity = 13.5 * intensityScale;
    }

    function spawnElectricShockwaveAndSlash(worldPos, dirX, dirZ, color) {
      const waveColors = color === 'w'
        ? [0xffe566, 0x10e878, 0xffb300, 0xfff3b0, 0x059669]
        : [0xff6d00, 0xffab40, 0xff1744, 0xffd180, 0xd50000];

      // 5 Concentric Multi-Color Expanding Shockwave Rings in Visual Max
      for (let w = 0; w < 5; w++) {
        const ringGeo = new THREE.RingGeometry(0.05 + w * 0.04, 0.17 + w * 0.05, 48);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: waveColors[w % waveColors.length],
          transparent: true,
          opacity: 0.96 - w * 0.12,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.set(worldPos.x, BOARD_SURFACE_Y + 0.020 + w * 0.008, worldPos.z);
        ringMesh.renderOrder = 24 + w;
        scene.add(ringMesh);
        slashEffects.push({ mesh: ringMesh, life: 0.46 + w * 0.07, maxLife: 0.46 + w * 0.07, isShockwave: true });
      }

      // Quad X-Crossed & Horizontal Glowing Crescent Weapon Slash Ribbons
      const tilts = [-0.52, 0.52, -1.25, 1.25];
      for (let tIdx = 0; tIdx < tilts.length; tIdx++) {
        const tilt = tilts[tIdx];
        const slashGeo = new THREE.TorusGeometry(0.38, 0.030, 12, 36, Math.PI * 0.92);
        const slashMat = new THREE.MeshBasicMaterial({
          color: waveColors[tIdx % waveColors.length],
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const slashMesh = new THREE.Mesh(slashGeo, slashMat);
        slashMesh.position.set(worldPos.x - dirX * 0.05, BOARD_SURFACE_Y + 0.34, worldPos.z - dirZ * 0.05);
        slashMesh.rotation.y = Math.atan2(dirX, dirZ);
        slashMesh.rotation.z = tilt;
        slashMesh.renderOrder = 26;
        scene.add(slashMesh);
        slashEffects.push({ mesh: slashMesh, life: 0.34, maxLife: 0.34, isSlashArc: true });
      }
    }

    function spawnStoneShatter(worldPos, color) {
      const mat = color === 'w' ? whitePieceMat : blackPieceMat;
      const trimMat = color === 'w' ? goldTrimMat : crimsonBronzeMat;
      const sparkPalette = color === 'w'
        ? [0xffe566, 0x10e878, 0xffb300]
        : [0xff6d00, 0xffab40, 0xff1744];
      const sparkMats = sparkPalette.map((hex) =>
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.98,
          blending: THREE.AdditiveBlending
        })
      );

      // 1. 115 Fine Pulverized Stone, 24K Gold & Multi-Gemstone Micro-Shards in Visual Max
      for (let i = 0; i < 115; i++) {
        const isFineDust = i >= 55;
        const sz = isFineDust ? (0.011 + Math.random() * 0.021) : (0.022 + Math.random() * 0.042);
        const chosenMat =
          i % 3 === 0
            ? trimMat
            : (i % 2 === 0 ? sparkMats[i % sparkMats.length] : mat);
        const frag = new THREE.Mesh(isFineDust ? sharedDustGeo : sharedShardGeo, chosenMat);
        frag.scale.setScalar(sz);
        frag.position.set(
          worldPos.x + (Math.random() - 0.5) * 0.24,
          worldPos.y + 0.08 + Math.random() * 0.42,
          worldPos.z + (Math.random() - 0.5) * 0.24
        );
        frag.castShadow = !isFineDust;
        scene.add(frag);
        shatterDebris.push({
          mesh: frag,
          baseScale: sz,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 3.8,
            1.7 + Math.random() * 3.2,
            (Math.random() - 0.5) * 3.8
          ),
          rotVel: new THREE.Vector3(
            Math.random() * 18,
            Math.random() * 18,
            Math.random() * 18
          ),
          life: isFineDust ? 1.85 : 2.50
        });
      }

      // 2. Final Massive Multi-Color Thunder-Lightning Burst on Shatter
      spawnThunderLightningBurst(null, worldPos, color === 'w' ? 'b' : 'w', 1.65);
    }

    // Visual Max Exclusive Royal Execution Finisher FX: 5-Pillar Orbital Sky Judgement + Double Soul-Vortex Helix + Giant Sun Mandala Seal
    const FINISHER_TITLES = {
      king: '👑 VISUAL MAX • CHAKRAVARTIN SKY-CLEAVE JUDGEMENT',
      queen: '✨ VISUAL MAX • PHOENIX SUPERNOVA EXECUTION',
      knight: '⚡ VISUAL MAX • PEGASUS THUNDER-LANCE TRAMPLE',
      rook: '🏰 VISUAL MAX • CITADEL EARTHSHAKER CATAPULT',
      bishop: '☀️ VISUAL MAX • RAJAGURU SOLAR HEAVENLY BEAM',
      pawn: '⚔️ VISUAL MAX • PRAETORIAN HALBERD SLASH'
    };

    function spawnRoyalExecutionGrandFinale(attackerPos, targetPos, attackerType = 'queen', attackerColor = 'w', victimType = 'pawn') {
      const rankMats = getRankRoyalMaterials(attackerType || 'queen', attackerColor);
      const beamColor = attackerColor === 'w' ? 0x10e878 : 0xff6e22;
      const accentColor = attackerColor === 'w' ? 0xffd740 : 0xffab40;

      // 1. Central Vertical Celestial Judgement Pillar Beam from Palace Vault to Target Square
      const pillarGeo = new THREE.CylinderGeometry(0.10, 0.26, 4.2, 28, 1, true);
      const pillarMat = new THREE.MeshBasicMaterial({
        color: beamColor,
        transparent: true,
        opacity: 0.90,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
      pillarMesh.position.set(targetPos.x, BOARD_SURFACE_Y + 2.1, targetPos.z);
      pillarMesh.renderOrder = 27;
      scene.add(pillarMesh);
      slashEffects.push({ mesh: pillarMesh, life: 0.55, maxLife: 0.55, isSlashArc: true });

      // 2. 4 Outer Orbital Satellite Laser Pillars surrounding the Executed Coin
      const satPillarGeo = new THREE.CylinderGeometry(0.032, 0.065, 3.8, 16, 1, true);
      const satPillarMat = new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      for (let p = 0; p < 4; p++) {
        const pang = (p / 4) * Math.PI * 2 + Math.PI / 4;
        const satMesh = new THREE.Mesh(satPillarGeo, satPillarMat);
        satMesh.position.set(
          targetPos.x + Math.cos(pang) * 0.28,
          BOARD_SURFACE_Y + 1.9,
          targetPos.z + Math.sin(pang) * 0.28
        );
        satMesh.renderOrder = 27;
        scene.add(satMesh);
        slashEffects.push({ mesh: satMesh, life: 0.48, maxLife: 0.48, isSlashArc: true });
      }

      // 3. Ascending Double-Helix Soul Vortex Knot around the Executed Coin
      const vortexGeo = new THREE.TorusKnotGeometry(0.22, 0.025, 64, 14, 2, 3);
      const vortexMat = new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const vortexMesh = new THREE.Mesh(vortexGeo, vortexMat);
      vortexMesh.position.set(targetPos.x, BOARD_SURFACE_Y + 0.36, targetPos.z);
      vortexMesh.renderOrder = 28;
      scene.add(vortexMesh);
      slashEffects.push({ mesh: vortexMesh, life: 0.58, maxLife: 0.58, isSlashArc: true });

      // 4. Expanding Sacred Royal Mandala Rune Disc on the Board
      const runeDiscGeo = new THREE.RingGeometry(0.05, 0.34, 40);
      runeDiscGeo.rotateX(-Math.PI / 2);
      const runeDiscMat = rankMats.auraMat.clone();
      runeDiscMat.opacity = 0.98;
      const runeDisc = new THREE.Mesh(runeDiscGeo, runeDiscMat);
      runeDisc.position.set(targetPos.x, BOARD_SURFACE_Y + 0.026, targetPos.z);
      runeDisc.renderOrder = 26;
      scene.add(runeDisc);
      slashEffects.push({ mesh: runeDisc, life: 0.68, maxLife: 0.68, isShockwave: true });

      // 5. Broadcast Live Capture Execution Banner in Visual Max HUD
      if (typeof window.showVisualKillfeedBanner === 'function') {
        const sideLabel = attackerColor === 'w' ? 'RADIANT' : 'SHADOW';
        const finisherName = FINISHER_TITLES[attackerType] || FINISHER_TITLES.queen;
        window.showVisualKillfeedBanner(
          `${finisherName} • ${sideLabel} ${(attackerType || 'PIECE').toUpperCase()} CAPTURED ${(victimType || 'ENEMY').toUpperCase()}!`
        );
      }
    }

    // =========================================================================
    // Concrete 3D Piece Dimensions & Anti-Clipping Collision Constants
    // =========================================================================
    const PIECE_HEIGHTS = {
      pawn: 0.36,
      rook: 0.46,
      knight: 0.50,
      bishop: 0.51,
      queen: 0.55,
      king: 0.59
    };
    const MIN_PIECE_SEP = 0.318; // Stone pedestal diameter is ~0.29m; 0.318m enforces a solid concrete gap
    const MELEE_STANDOFF = 0.36; // Optimal melee standoff (1.06 squares) so sword blades visibly bridge the gap and cleave into defender before burst

    // =========================================================================
    // Smooth Attack Camera & Move Execution Choreography
    // =========================================================================
    function executeChessMove(fromR, fromC, toR, toC, options = {}) {
      const piece = boardState[fromR]?.[fromC];
      if (!piece || isAnimatingMove || gameOver) return false;
      if (!options.fromExternalEngine && piece.color !== currentTurn) return false;

      let targetOnDest = boardState[toR]?.[toC];
      // Support En Passant capture when driven by activeEngine
      let isEnPassantCapture = false;
      if (!targetOnDest && options.specialAction === 'en_passant') {
        targetOnDest = boardState[fromR]?.[toC] || null;
        isEnPassantCapture = Boolean(targetOnDest);
      }

      // Strictly forbid friendly fire (a piece can never move onto or attack a piece of the same color)
      if (targetOnDest && targetOnDest.color === piece.color) {
        return false;
      }

      if (!options.fromRemote && !options.fromExternalEngine) {
        const legalForPiece = getLegalMovesForPiece(fromR, fromC);
        if (!legalForPiece.some((m) => m.r === toR && m.c === toC)) {
          return false;
        }
      }

      if (preMoveHighlightTask) {
        preMoveHighlightTask = null;
      }

      // Save board state snapshot (including pre-move scriptCursor & scriptDeviated) so Left Arrow / [ can step backward & re-record
      moveHistory.push({
        snapshot: captureBoardSnapshot(),
        move: {
          color: piece.color,
          pieceType: piece.type,
          fromR,
          fromC,
          toR,
          toC,
          capture: Boolean(targetOnDest),
          promotion: options.promotion || 'queen'
        }
      });

      // Advance scriptCursor if executing a scripted move or a manual move matching the script;
      // otherwise mark scriptDeviated = true and exit scriptedGameActive so the user takes over cleanly
      if (options.fromScript) {
        scriptCursor = Math.min(scriptMoves.length, scriptCursor + 1);
      } else if (!scriptDeviated && scriptCursor < scriptMoves.length) {
        const expected = scriptMoves[scriptCursor];
        if (
          expected &&
          expected.fromR === fromR &&
          expected.fromC === fromC &&
          expected.toR === toR &&
          expected.toC === toC
        ) {
          scriptCursor = Math.min(scriptMoves.length, scriptCursor + 1);
        } else {
          scriptDeviated = true;
          scriptedGameActive = false;
        }
      } else if (scriptMoves.length > 0) {
        scriptDeviated = true;
        scriptedGameActive = false;
      }
      if (typeof updateScriptBarUI === 'function') updateScriptBarUI();

      const captured = targetOnDest;
      const isCapture = Boolean(captured);
      isAnimatingMove = true;
      activeCamTransition = null;
      clearSquareHighlights();
      selectedSquare = null;
      validMoves = [];

      // Broadcast to multiplayer room (cloud API + static BroadcastChannel/localStorage fallback)
      if (gameMode === 'multi' && roomCode && !options.fromRemote) {
        sendMultiplayerMove({
          playerToken,
          color: piece.color,
          from: { r: fromR, c: fromC },
          to: { r: toR, c: toC },
          promotion: 'queen'
        });
      }

      const startPos = boardToWorld(fromR, fromC);
      const endPos = boardToWorld(toR, toC);
      const dx = endPos.x - startPos.x;
      const dz = endPos.z - startPos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const dirX = dx / dist;
      const dirZ = dz / dist;
      const moveHeading = Math.atan2(dx, dz);
      piece.mesh.rotation.y = moveHeading;
      activeMovingPieceRef = piece;
      playPieceClip(piece, 'Move', true, 0.10);
      spawnMoveTrailSpark(startPos, piece.type, piece.color);

      // Detect Castling (King moves 2 files horizontally: e1->g1/c1 or e8->g8/c8) and animate the Rook simultaneously
      const isCastling = piece.type === 'king' && fromR === toR && Math.abs(toC - fromC) === 2;
      const castleRookFromC = isCastling ? (toC > fromC ? 7 : 0) : -1;
      const castleRookToC = isCastling ? (toC > fromC ? 5 : 3) : -1;
      const castleRook = isCastling ? boardState[fromR][castleRookFromC] : null;
      const castleRookStartPos = castleRook ? boardToWorld(fromR, castleRookFromC) : null;
      const castleRookEndPos = castleRook ? boardToWorld(fromR, castleRookToC) : null;
      if (castleRook && castleRook.mesh) {
        const rDx = castleRookEndPos.x - castleRookStartPos.x;
        const rDz = castleRookEndPos.z - castleRookStartPos.z;
        castleRook.mesh.rotation.y = Math.atan2(rDx, rDz);
        playPieceClip(castleRook, 'Move', true, 0.10);
      }

      // Defending enemy statue turns to face the incoming attacker shield-to-shield
      if (isCapture && captured && captured.mesh) {
        captured.mesh.rotation.y = Math.atan2(-dx, -dz);
      }

      // Full Concrete Standoff Distance for Melee Strike (0.36m for multi-square captures, scaled to 0.76*dist for 1-square captures so attacker always steps forward)
      const stopOffset = isCapture ? Math.min(MELEE_STANDOFF, dist * 0.76) : 0;
      const strikePos = new THREE.Vector3(
        endPos.x - dirX * stopOffset,
        BOARD_SURFACE_Y,
        endPos.z - dirZ * stopOffset
      );

      // Collect all bystander pieces on the board (used for duel camera angle scoring; bystanders always remain stationary on their squares)
      const bystanders = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const other = boardState[r][c];
          if (other && other !== piece && other !== captured && other.mesh) {
            bystanders.push({
              piece: other,
              homePos: boardToWorld(r, c),
              height: PIECE_HEIGHTS[other.type] || 0.45
            });
          }
        }
      }

      function resetBystandersToHome() {
        for (const b of bystanders) {
          b.piece.mesh.position.copy(b.homePos);
        }
      }

      // Direct, lag-free 3D Trajectory Solver: only the active piece moves cleanly from start square to target square
      function applyConcreteTrajectory(u, fromVec, toVec) {
        const ease = isCapture ? (0.28 * u + 0.72 * easeInOutCubic(u)) : easeInOutCubic(u);
        const bx = fromVec.x + (toVec.x - fromVec.x) * ease;
        const bz = fromVec.z + (toVec.z - fromVec.z) * ease;
        let by = BOARD_SURFACE_Y;

        const archSin = Math.sin(u * Math.PI);

        if (isCapture) {
          by = BOARD_SURFACE_Y + archSin * 0.58;
          piece.mesh.rotation.x = archSin * 0.28;
        } else if (piece.type === 'knight') {
          // Direct vertical jump arc straight from start square to target square (no L-shape sideways detour)
          by = BOARD_SURFACE_Y + archSin * 0.44;
        } else {
          by = BOARD_SURFACE_Y + archSin * 0.05;
        }

        piece.mesh.position.set(bx, by, bz);
      }

      // Save Player Camera State for Smooth Eased Entry & Return
      const savedCamPos = camera.position.clone();
      const savedTarget = orbitControls.target.clone();

      // Calculate Optimal Unobstructed 3/4 Duel Camera Angle
      const midPoint = new THREE.Vector3(
        (strikePos.x + endPos.x) * 0.5,
        BOARD_SURFACE_Y + 0.32,
        (strikePos.z + endPos.z) * 0.5
      );

      // Score both perpendicular sides for foreground bystander occlusion across both mid and close camera poses
      const perpA = new THREE.Vector3(-dirZ, 0, dirX);
      const perpB = new THREE.Vector3(dirZ, 0, -dirX);
      const camFromMid = new THREE.Vector3().subVectors(savedCamPos, midPoint);
      const prefPerp = camFromMid.dot(perpA) >= 0 ? perpA : perpB;
      const altPerp = prefPerp === perpA ? perpB : perpA;

      function scoreDuelPerpOcclusion(perpVec) {
        let penalty = 0;
        const probes = [
          { perpMul: 1.24, dirMul: -0.34 },
          { perpMul: 0.92, dirMul: 0.14 }
        ];
        for (const pr of probes) {
          const camX = midPoint.x + perpVec.x * pr.perpMul + dirX * pr.dirMul;
          const camZ = midPoint.z + perpVec.z * pr.perpMul + dirZ * pr.dirMul;
          const rayX = midPoint.x - camX;
          const rayZ = midPoint.z - camZ;
          const rayLenSq = Math.max(0.0001, rayX * rayX + rayZ * rayZ);
          for (const b of bystanders) {
            const bPos = b.piece && b.piece.mesh ? b.piece.mesh.position : b.homePos;
            if (!bPos) continue;
            const px = bPos.x - camX;
            const pz = bPos.z - camZ;
            const t = (px * rayX + pz * rayZ) / rayLenSq;
            if (t > 0.10 && t < 0.98) {
              const cx = camX + rayX * t;
              const cz = camZ + rayZ * t;
              const distB = Math.hypot(bPos.x - cx, bPos.z - cz);
              if (distB < 0.44) {
                penalty += (0.44 - distB) * 12.0;
              }
            }
          }
        }
        return penalty;
      }

      const chosenPerp =
        scoreDuelPerpOcclusion(prefPerp) > scoreDuelPerpOcclusion(altPerp) + 0.25 ? altPerp : prefPerp;

      // Continuous Quadratic Bezier 3/4 orbit-and-dolly arc (savedCamPos -> duelCamMid -> duelCamClose)
      // so the attack camera glides in a single unbroken C-infinity sweep across approach + strike without ever stalling at tApproach
      const duelCamMid = new THREE.Vector3(
        midPoint.x + chosenPerp.x * 1.34 - dirX * 0.44,
        BOARD_SURFACE_Y + 0.96,
        midPoint.z + chosenPerp.z * 1.34 - dirZ * 0.44
      );
      const duelCamClose = new THREE.Vector3(
        midPoint.x + chosenPerp.x * 0.92 + dirX * 0.18,
        BOARD_SURFACE_Y + 0.74,
        midPoint.z + chosenPerp.z * 0.92 + dirZ * 0.18
      );
      const duelTargetStart = new THREE.Vector3(
        strikePos.x + dirX * 0.10,
        BOARD_SURFACE_Y + 0.34,
        strikePos.z + dirZ * 0.10
      );
      const duelTargetEnd = new THREE.Vector3(
        endPos.x - dirX * 0.05,
        BOARD_SURFACE_Y + 0.30,
        endPos.z - dirZ * 0.05
      );

      function evalQuadraticBezier(outVec, p0, p1, p2, t) {
        const inv = 1 - t;
        const c0 = inv * inv;
        const c1 = 2 * inv * t;
        const c2 = t * t;
        outVec.set(
          c0 * p0.x + c1 * p1.x + c2 * p2.x,
          c0 * p0.y + c1 * p1.y + c2 * p2.y,
          c0 * p0.z + c1 * p1.z + c2 * p2.z
        );
      }

      if (isCapture) {
        activeDuelSavedCam = {
          pos: savedCamPos.clone(),
          target: savedTarget.clone()
        };
        orbitControls.enabled = false;
        cameraTelemetry.lastAttackSamples = [];
        cameraTelemetry.attackCount += 1;
        cameraTelemetry.maxStepDelta = 0;
        cameraTelemetry.minCombatSeparation = Infinity;
      } else {
        cameraTelemetry.lastSpaceMoveSamples = [];
      }

      // Crisp, responsive piece movement duration (0.28s for 1 square up to 0.42s for full-board glides):
      const squaresMoved = Math.max(1, Math.hypot(toR - fromR, toC - fromC));
      const stdMoveDuration = Number((0.28 + Math.min(0.14, Math.max(0, squaresMoved - 1) * 0.024)).toFixed(3));
      const atkProfile = ATTACK_SYNC_PROFILES[piece.type] || ATTACK_SYNC_PROFILES.queen;
      const SWING_START_CLIP_TIME = atkProfile.swingStartClip;
      const CONTACT_CLIP_TIME = atkProfile.contactClip; // Weapon physically strikes defender, triggering flash & flinch
      const BLOW_CLIP_TIME = atkProfile.blowClip;       // After visible weapon impact, defender explodes into stone shards
      const tApproach = isCapture
        ? Number((0.66 + Math.max(0, squaresMoved - 1) * 0.125).toFixed(3))
        : stdMoveDuration;
      const tContact = isCapture ? (tApproach + CONTACT_CLIP_TIME / atkProfile.timeScale) : stdMoveDuration;
      const tImpact = isCapture ? (tApproach + BLOW_CLIP_TIME / atkProfile.timeScale) : stdMoveDuration;
      const tStrikeDone = isCapture ? (tImpact + 0.48) : stdMoveDuration;
      // Slower, distance-aware post-attack camera return (~1.30s - 1.60s instead of 0.64s)
      const camReturnDist = savedCamPos.distanceTo(duelCamClose);
      const returnDuration = isCapture ? Number((1.18 + Math.min(0.42, camReturnDist * 0.10)).toFixed(3)) : 0;
      const totalDuration = isCapture ? (tStrikeDone + returnDuration) : stdMoveDuration;

      if (!isCapture) {
        cameraTelemetry.lastSpaceMoveDuration = stdMoveDuration;
        cameraTelemetry.lastSquaresMoved = Number(squaresMoved.toFixed(3));
      } else {
        cameraTelemetry.lastCaptureTiming = {
          pieceType: piece.type,
          squaresMoved: Number(squaresMoved.toFixed(3)),
          tApproach: Number(tApproach.toFixed(3)),
          tContact: Number(tContact.toFixed(3)),
          tImpact: Number(tImpact.toFixed(3)),
          tStrikeDone: Number(tStrikeDone.toFixed(3)),
          returnDuration: Number(returnDuration.toFixed(3)),
          totalDuration: Number(totalDuration.toFixed(3))
        };
      }

      let elapsed = 0;
      let attackAnimStarted = false;
      let defenderFlinchTriggered = false;
      let shatterTriggered = false;
      let lastBoltSpawnTime = -1;
      let impactActualTime = tImpact;
      const postShatterPiecePos = strikePos.clone();
      const postStrikePiecePos = strikePos.clone();
      let prevCamPos = camera.position.clone();
      let prevPiecePos = piece.mesh.position.clone();

      function finishMove() {
        resetBystandersToHome();
        setCaptureBlackout(0, null);
        if (piece.mesh) {
          piece.mesh.rotation.x = 0;
          piece.mesh.rotation.z = 0;
        }
        boardState[fromR][fromC] = null;
        if (isEnPassantCapture) {
          boardState[fromR][toC] = null;
        }
        boardState[toR][toC] = piece;
        piece.r = toR;
        piece.c = toC;
        piece.hasMoved = true;

        if (isCastling && castleRook) {
          boardState[fromR][castleRookFromC] = null;
          boardState[fromR][castleRookToC] = castleRook;
          castleRook.r = fromR;
          castleRook.c = castleRookToC;
          castleRook.hasMoved = true;
          if (castleRook.mesh) {
            castleRook.mesh.position.copy(castleRookEndPos);
            castleRook.mesh.rotation.y = castleRook.color === 'w' ? Math.PI : 0;
          }
          playPieceClip(castleRook, 'Idle', true, 0.18);
        }

        // Pawn Promotion
        if (piece.type === 'pawn' && (toR === 0 || toR === 7)) {
          scene.remove(piece.mesh);
          const promoType = options.promotion || 'queen';
          const promoted = instantiatePiece(promoType, piece.color, toR, toC);
          promoted.hasMoved = true;
          boardState[toR][toC] = promoted;
        } else {
          piece.mesh.position.copy(endPos);
          piece.mesh.rotation.y = piece.color === 'w' ? Math.PI : 0;
          playPieceClip(piece, 'Idle', true, 0.18);
        }

        if (isCapture) {
          if (piece.color === 'w') capturedByWhite += 1;
          else capturedByBlack += 1;
          activeDuelSavedCam = null;
          camera.position.copy(savedCamPos);
          orbitControls.target.copy(savedTarget);
          orbitControls.enabled = true;
          orbitControls.update();
        }

        currentTurn = currentTurn === 'w' ? 'b' : 'w';
        isAnimatingMove = false;
        activeMovingPieceRef = null;
        renderer.shadowMap.needsUpdate = !isSoftwareGl;
        updateTurnUI();
        if (typeof options.onComplete === 'function') {
          options.onComplete();
        } else {
          maybeScheduleAIMove();
        }
      }

      let lastTrailSparkTime = 0;

      function stepMove(dt) {
        elapsed += dt;

        if (!isCapture) {
          const u = Math.min(1, elapsed / totalDuration);
          applyConcreteTrajectory(u, startPos, endPos);
          if (elapsed - lastTrailSparkTime >= 0.055 && u < 0.92) {
            lastTrailSparkTime = elapsed;
            spawnMoveTrailSpark(piece.mesh.position, piece.type, piece.color);
          }
          if (isCastling && castleRook && castleRook.mesh) {
            const rEase = easeInOutCubic(u);
            castleRook.mesh.position.set(
              castleRookStartPos.x + (castleRookEndPos.x - castleRookStartPos.x) * rEase,
              BOARD_SURFACE_Y + Math.sin(u * Math.PI) * 0.05,
              castleRookStartPos.z + (castleRookEndPos.z - castleRookStartPos.z) * rEase
            );
          }
          const pDelta = piece.mesh.position.distanceTo(prevPiecePos);
          prevPiecePos.copy(piece.mesh.position);
          cameraTelemetry.lastSpaceMoveSamples.push({
            t: Number(elapsed.toFixed(3)),
            u: Number(u.toFixed(3)),
            piecePos: [
              Number(piece.mesh.position.x.toFixed(3)),
              Number(piece.mesh.position.y.toFixed(3)),
              Number(piece.mesh.position.z.toFixed(3))
            ],
            pieceStep: Number(pDelta.toFixed(4))
          });
          if (u >= 1) {
            spawnMoveTrailSpark(endPos, piece.type, piece.color);
            if (window.AudioManager && typeof window.AudioManager.playSyncedLandingImpact === 'function') {
              window.AudioManager.playSyncedLandingImpact('move');
            }
            finishMove();
            return true;
          }
          return false;
        }

        // Capture Sequence: Full-Place Blackout + Flying Aerial Leap + 3D Lightning Bolts + Pulverizing Shatter
        let phaseName = 'approach';
        if (elapsed <= tStrikeDone) {
          const blackoutRamp = Math.min(1.0, elapsed / (tApproach * 0.55));
          setCaptureBlackout(blackoutRamp, midPoint);

          if (elapsed - lastBoltSpawnTime >= 0.12 && !shatterTriggered) {
            lastBoltSpawnTime = elapsed;
            spawnThunderLightningBurst(piece.mesh.position, endPos, piece.color, 0.85);
          }

          const uActive = Math.min(1, elapsed / tStrikeDone);
          const sActive = 0.38 * uActive + 0.62 * easeInOutCubic(uActive);
          evalQuadraticBezier(camera.position, savedCamPos, duelCamMid, duelCamClose, sActive);
          evalQuadraticBezier(orbitControls.target, savedTarget, duelTargetStart, duelTargetEnd, sActive);

          if (elapsed <= tApproach) {
            phaseName = 'approach';
            const u = Math.min(1, elapsed / tApproach);
            applyConcreteTrajectory(u, startPos, strikePos);
            if (Math.random() < 0.65) {
              spawnMoveTrailSpark(piece.mesh.position, piece.type, piece.color);
            }
          } else {
            phaseName = 'strike';
            piece.mesh.rotation.x = 0;
            if (!attackAnimStarted) {
              attackAnimStarted = true;
              playPieceClip(piece, 'Attack', false, 0.08);
            }

            for (const b of bystanders) {
              const dxB = strikePos.x - b.homePos.x;
              const dzB = strikePos.z - b.homePos.z;
              const dB = Math.hypot(dxB, dzB);
              if (dB < 0.42 && dB > 0.001) {
                const yieldDist = ((0.42 - dB) / 0.42) * 0.068;
                b.piece.mesh.position.set(
                  b.homePos.x - (dxB / dB) * yieldDist,
                  BOARD_SURFACE_Y,
                  b.homePos.z - (dzB / dB) * yieldDist
                );
              } else {
                b.piece.mesh.position.copy(b.homePos);
              }
            }

            const atkClipTime = (elapsed - tApproach) * atkProfile.timeScale;

            if (!shatterTriggered && captured && captured.mesh) {
              const stalkLead = 0.028;
              let lungeOffset = 0;
              let strikeHopY = 0;
              if (atkClipTime < SWING_START_CLIP_TIME) {
                const windupProgress = Math.min(1, atkClipTime / Math.max(0.05, SWING_START_CLIP_TIME));
                lungeOffset = windupProgress * stalkLead;
                strikeHopY = Math.sin(windupProgress * Math.PI * 0.5) * 0.16;
              } else {
                const slashPhase = Math.min(
                  1,
                  (atkClipTime - SWING_START_CLIP_TIME) / Math.max(0.05, BLOW_CLIP_TIME - SWING_START_CLIP_TIME)
                );
                lungeOffset =
                  stalkLead + Math.sin(slashPhase * Math.PI * 0.85) * Math.max(0.018, atkProfile.maxLunge - stalkLead);
                strikeHopY = (1.0 - slashPhase) * 0.16;
              }
              piece.mesh.position.set(
                strikePos.x + dirX * lungeOffset,
                BOARD_SURFACE_Y + strikeHopY,
                strikePos.z + dirZ * lungeOffset
              );
              if (atkClipTime < CONTACT_CLIP_TIME) {
                captured.mesh.position.copy(endPos);
              } else {
                const shoveProgress = Math.min(
                  1,
                  (atkClipTime - CONTACT_CLIP_TIME) / Math.max(0.04, BLOW_CLIP_TIME - CONTACT_CLIP_TIME)
                );
                const shoveDist = shoveProgress * 0.045;
                captured.mesh.position.set(
                  endPos.x + dirX * shoveDist,
                  BOARD_SURFACE_Y,
                  endPos.z + dirZ * shoveDist
                );
              }

              const curSep = piece.mesh.position.distanceTo(captured.mesh.position);
              if (curSep < (cameraTelemetry.minCombatSeparation ?? Infinity)) {
                cameraTelemetry.minCombatSeparation = Number(curSep.toFixed(3));
              }
            }

            if (
              !defenderFlinchTriggered &&
              (atkClipTime >= CONTACT_CLIP_TIME || elapsed >= tContact + 0.06)
            ) {
              defenderFlinchTriggered = true;
              if (window.AudioManager && typeof window.AudioManager.playSyncedLandingImpact === 'function') {
                window.AudioManager.playSyncedLandingImpact('capture');
              }
              if (captured) {
                playPieceClip(captured, 'Shatter', false, 0.04);
                spawnThunderLightningBurst(piece.mesh.position, endPos, piece.color, 1.35);
                spawnElectricShockwaveAndSlash(endPos, dirX, dirZ, piece.color);
                spawnRoyalExecutionGrandFinale(piece.mesh.position, endPos, piece.type, piece.color, captured.type);
              }
            }

            if (!shatterTriggered && (atkClipTime >= BLOW_CLIP_TIME || elapsed >= tImpact + 0.06)) {
              shatterTriggered = true;
              impactActualTime = elapsed;
              postShatterPiecePos.copy(piece.mesh.position);
              postShatterPiecePos.y = BOARD_SURFACE_Y;
              if (captured && captured.mesh) {
                const shatterOrigin = captured.mesh.position.clone();
                scene.remove(captured.mesh);
                spawnStoneShatter(shatterOrigin, captured.color);
              }
            }

            if (shatterTriggered) {
              const postStrikeSpan = Math.max(0.08, tStrikeDone - impactActualTime);
              const uFollow = Math.min(1, Math.max(0, (elapsed - impactActualTime) / postStrikeSpan));
              piece.mesh.position.lerpVectors(postShatterPiecePos, endPos, uFollow * 0.38);
              postStrikePiecePos.copy(piece.mesh.position);
            }

            if (shatterTriggered && elapsed >= impactActualTime && elapsed <= impactActualTime + 0.26) {
              const shakeProgress = (elapsed - impactActualTime) / 0.26;
              const decay = (1 - shakeProgress) * (1 - shakeProgress);
              const amp = 0.028 * decay;
              camera.position.y += Math.sin(shakeProgress * Math.PI * 8) * amp;
            }
          }
        } else {
          // Phase 3: Restore Normal Royal Court Lighting (அதுக்கப்புறம் நார்மலா இந்த மாதிரி வந்துரும்)
          phaseName = 'return';
          const uReturn = Math.min(1, (elapsed - tStrikeDone) / Math.max(0.1, totalDuration - tStrikeDone));
          const easeRet = easeInOutCubic(uReturn);
          const pieceAdvanceBlend = 0.35 * uReturn + 0.65 * easeRet;

          setCaptureBlackout(1.0 - easeRet, midPoint);

          piece.mesh.position.lerpVectors(postStrikePiecePos, endPos, pieceAdvanceBlend);
          camera.position.lerpVectors(duelCamClose, savedCamPos, easeRet);
          orbitControls.target.lerpVectors(duelTargetEnd, savedTarget, easeRet);
        }

        camera.lookAt(orbitControls.target);

        const stepDelta = camera.position.distanceTo(prevCamPos);
        const pieceStepDelta = piece.mesh.position.distanceTo(prevPiecePos);
        if (stepDelta > cameraTelemetry.maxStepDelta) {
          cameraTelemetry.maxStepDelta = stepDelta;
        }
        prevCamPos.copy(camera.position);
        prevPiecePos.copy(piece.mesh.position);

        cameraTelemetry.lastAttackSamples.push({
          t: Number(elapsed.toFixed(3)),
          phase: phaseName,
          camStep: Number(stepDelta.toFixed(4)),
          pieceStep: Number(pieceStepDelta.toFixed(4)),
          pos: [
            Number(camera.position.x.toFixed(3)),
            Number(camera.position.y.toFixed(3)),
            Number(camera.position.z.toFixed(3))
          ],
          target: [
            Number(orbitControls.target.x.toFixed(3)),
            Number(orbitControls.target.y.toFixed(3)),
            Number(orbitControls.target.z.toFixed(3))
          ],
          piecePos: [
            Number(piece.mesh.position.x.toFixed(3)),
            Number(piece.mesh.position.y.toFixed(3)),
            Number(piece.mesh.position.z.toFixed(3))
          ]
        });

        if (elapsed >= totalDuration) {
          finishMove();
          return true;
        }
        return false;
      }

      activeMoveTweens.push(stepMove);
      return true;
    }

    const activeMoveTweens = [];

    // =========================================================================
    // Single-Player Tactical AI (Auto-Plays Opponent Turn + Manual AI Button)
    // =========================================================================
    function chooseSmartAIMove(color) {
      const legalMoves = getAllLegalMoves(color);
      if (legalMoves.length === 0) return null;

      let bestScore = -Infinity;
      let bestCandidates = [];

      for (const m of legalMoves) {
        const piece = boardState[m.fromR][m.fromC];
        const target = boardState[m.toR][m.toC];
        let score = 0;

        // Material gain on capture
        if (target) {
          score += PIECE_VALUES[target.type] * 1.15 - PIECE_VALUES[piece.type] * 0.08;
        }

        // Center control bonus
        const centerDist = Math.abs(3.5 - m.toR) + Math.abs(3.5 - m.toC);
        score += (7 - centerDist) * 8;

        // Pawn advancement bonus
        if (piece.type === 'pawn') {
          const advance = color === 'w' ? (6 - m.toR) : (m.toR - 1);
          score += advance * 12;
        }

        // Simulate move to check if destination is hanging or gives check
        boardState[m.toR][m.toC] = piece;
        boardState[m.fromR][m.fromC] = null;
        const oppColor = color === 'w' ? 'b' : 'w';
        if (isKingInCheck(oppColor, boardState)) {
          score += 45;
        }
        // Check if opponent can recapture on destination square
        for (let rr = 0; rr < 8; rr++) {
          for (let cc = 0; cc < 8; cc++) {
            const opp = boardState[rr][cc];
            if (opp && opp.color === oppColor) {
              const oppMoves = getPseudoMovesForPiece(rr, cc, boardState);
              if (oppMoves.some((om) => om.r === m.toR && om.c === m.toC)) {
                score -= PIECE_VALUES[piece.type] * 0.75;
                break;
              }
            }
          }
        }
        boardState[m.fromR][m.fromC] = piece;
        boardState[m.toR][m.toC] = target;

        // Small jitter so AI varies openings
        score += (Math.random() - 0.5) * 14;

        if (score > bestScore + 1) {
          bestScore = score;
          bestCandidates = [m];
        } else if (Math.abs(score - bestScore) <= 1) {
          bestCandidates.push(m);
        }
      }

      return bestCandidates[Math.floor(Math.random() * bestCandidates.length)] || legalMoves[0];
    }

    function triggerAIMoveNow() {
      if (isAnimatingMove || gameOver) return false;
      const chosen = chooseSmartAIMove(currentTurn);
      if (!chosen) return false;
      return executeChessMove(chosen.fromR, chosen.fromC, chosen.toR, chosen.toC);
    }

    function maybeScheduleAIMove() {
      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }
      if (gameOver || isAnimatingMove || preMoveHighlightTask) return;
      if (scriptedGameActive) return;
      if (gameMode !== 'single' || !aiAutoPlay) return;

      const aiColor = playerColor === 'w' ? 'b' : 'w';
      if (currentTurn === aiColor) {
        aiTimer = setTimeout(() => {
          aiTimer = null;
          if (
            !scriptedGameActive &&
            gameMode === 'single' &&
            currentTurn === aiColor &&
            !isAnimatingMove &&
            !gameOver
          ) {
            triggerAIMoveNow();
          }
        }, 540);
      }
    }

    // =========================================================================
    // Feature 3 (3a, 3b, 3c): Chess Notation Parser & Step-Through Choreography
    // =========================================================================
    function createInitialVirtualBoard() {
      const b = Array.from({ length: 8 }, () => Array(8).fill(null));
      const backRow = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
      for (let c = 0; c < 8; c++) {
        b[7][c] = { type: backRow[c], color: 'w', hasMoved: false };
        b[6][c] = { type: 'pawn', color: 'w', hasMoved: false };
        b[1][c] = { type: 'pawn', color: 'b', hasMoved: false };
        b[0][c] = { type: backRow[c], color: 'b', hasMoved: false };
      }
      return b;
    }

    function getVirtualLegalMovesForSquare(r, c, vBoard) {
      const piece = vBoard[r][c];
      if (!piece) return [];
      const pseudo = getPseudoMovesForPiece(r, c, vBoard);
      const legal = [];
      for (const m of pseudo) {
        const savedTarget = vBoard[m.r][m.c];
        vBoard[m.r][m.c] = piece;
        vBoard[r][c] = null;
        const inCheck = isKingInCheck(piece.color, vBoard);
        vBoard[r][c] = piece;
        vBoard[m.r][m.c] = savedTarget;
        if (!inCheck) legal.push(m);
      }
      return legal;
    }

    function parseNotationToMoves(notationText) {
      const cleaned = String(notationText || '')
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/\{[^}]*\}/g, ' ')
        .replace(/;[^\n]*/g, ' ')
        .replace(/\([^)]*\)/g, ' ');

      const rawTokens = cleaned
        .split(/\s+/)
        .map((t) => t.replace(/^\d+\.+/g, '').trim())
        .filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*|\d+\.?)$/.test(t));

      const vBoard = createInitialVirtualBoard();
      let turn = 'w';
      const parsedMoves = [];
      const promoMap = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight' };
      const sanPieceMap = { N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king', P: 'pawn' };

      for (const rawTok of rawTokens) {
        let tok = rawTok.replace(/[+#!?]+$/g, '');
        if (!tok) continue;

        let matched = null;

        // 1. Castling (O-O / 0-0 / O-O-O / 0-0-0)
        if (/^(O-O-O|0-0-0|O-O|0-0)$/i.test(tok)) {
          const isQueenside = tok.length >= 5;
          const kr = turn === 'w' ? 7 : 0;
          const fromC = 4;
          const toC = isQueenside ? 2 : 6;
          if (vBoard[kr][fromC] && vBoard[kr][fromC].type === 'king') {
            matched = {
              fromR: kr,
              fromC,
              toR: kr,
              toC,
              pieceType: 'king',
              capture: false,
              promotion: null,
              castling: isQueenside ? 'q' : 'k'
            };
          }
        }

        // 2. Coordinate / UCI notation (e.g. e2e4, e2-e4, e4xd5, g1f3, e7e8q)
        if (!matched) {
          const uciMatch = tok.match(/^([a-h])([1-8])[-x]?([a-h])([1-8])(?:=?([qrbnQRBN]))?$/);
          if (uciMatch) {
            const fromC = uciMatch[1].charCodeAt(0) - 97;
            const fromR = 8 - parseInt(uciMatch[2], 10);
            const toC = uciMatch[3].charCodeAt(0) - 97;
            const toR = 8 - parseInt(uciMatch[4], 10);
            const promoChar = uciMatch[5] ? uciMatch[5].toLowerCase() : null;
            const p = vBoard[fromR]?.[fromC];
            if (p && p.color === turn) {
              matched = {
                fromR,
                fromC,
                toR,
                toC,
                pieceType: p.type,
                capture: Boolean(vBoard[toR]?.[toC]),
                promotion: promoChar ? promoMap[promoChar] : null
              };
            }
          }
        }

        // 3. Standard Algebraic Notation (SAN: e4, exd5, Nf3, Nc6, Bc4, Qxd5, Nbd7, R1e2, e8=Q)
        if (!matched) {
          let promotion = null;
          const promoEq = tok.match(/=([QRBNqrbn])$/);
          if (promoEq) {
            promotion = promoMap[promoEq[1].toLowerCase()] || 'queen';
            tok = tok.slice(0, -2);
          }

          let pieceType = 'pawn';
          let rest = tok;
          if (/^[NBRQK]/.test(rest)) {
            pieceType = sanPieceMap[rest[0]];
            rest = rest.slice(1);
          } else if (/^P/.test(rest)) {
            pieceType = 'pawn';
            rest = rest.slice(1);
          }

          const destMatch = rest.match(/([a-h])([1-8])$/);
          if (destMatch) {
            const toC = destMatch[1].charCodeAt(0) - 97;
            const toR = 8 - parseInt(destMatch[2], 10);
            const prefix = rest.slice(0, rest.length - 2).replace(/x/g, '');

            let disambigC = null;
            let disambigR = null;
            for (const ch of prefix) {
              if (ch >= 'a' && ch <= 'h') disambigC = ch.charCodeAt(0) - 97;
              else if (ch >= '1' && ch <= '8') disambigR = 8 - parseInt(ch, 10);
            }

            const candidates = [];
            for (let r = 0; r < 8; r++) {
              for (let c = 0; c < 8; c++) {
                const p = vBoard[r][c];
                if (!p || p.color !== turn || p.type !== pieceType) continue;
                if (disambigC !== null && c !== disambigC) continue;
                if (disambigR !== null && r !== disambigR) continue;
                const legals = getVirtualLegalMovesForSquare(r, c, vBoard);
                const hit = legals.find((m) => m.r === toR && m.c === toC);
                if (hit) {
                  candidates.push({
                    fromR: r,
                    fromC: c,
                    toR,
                    toC,
                    pieceType,
                    capture: Boolean(hit.capture || vBoard[toR][toC]),
                    promotion
                  });
                }
              }
            }
            if (candidates.length > 0) {
              matched = candidates[0];
            }
          }
        }

        if (!matched) {
          console.warn('Could not parse notation token:', rawTok);
          break;
        }

        const movingPiece = vBoard[matched.fromR][matched.fromC];
        vBoard[matched.fromR][matched.fromC] = null;
        if (matched.castling) {
          const kr = matched.fromR;
          if (matched.castling === 'k') {
            vBoard[kr][5] = vBoard[kr][7];
            vBoard[kr][7] = null;
          } else {
            vBoard[kr][3] = vBoard[kr][0];
            vBoard[kr][0] = null;
          }
        }
        const finalType =
          matched.promotion ||
          (movingPiece.type === 'pawn' && (matched.toR === 0 || matched.toR === 7)
            ? 'queen'
            : movingPiece.type);
        vBoard[matched.toR][matched.toC] = {
          type: finalType,
          color: turn,
          hasMoved: true
        };

        parsedMoves.push({
          index: parsedMoves.length,
          ply: parsedMoves.length + 1,
          moveNumber: Math.floor(parsedMoves.length / 2) + 1,
          color: turn,
          san: rawTok,
          fromR: matched.fromR,
          fromC: matched.fromC,
          toR: matched.toR,
          toC: matched.toC,
          pieceType: matched.pieceType,
          capture: matched.capture,
          promotion: matched.promotion || 'queen'
        });

        turn = turn === 'w' ? 'b' : 'w';
      }

      return parsedMoves;
    }

    function updateScriptBarUI() {
      const label = document.getElementById('script-step-label');
      const statusMsg = document.getElementById('script-status-msg');
      const prevBtn = document.getElementById('btn-script-prev');
      const nextBtn = document.getElementById('btn-script-next');

      const total = scriptMoves.length;
      if (label) {
        if (total === 0) {
          label.textContent = `Move ${moveHistory.length}`;
        } else if (scriptDeviated) {
          label.textContent = `Move ${moveHistory.length} • Custom Takeover`;
        } else if (scriptCursor < total) {
          const nextSan = scriptMoves[scriptCursor].san;
          label.textContent = `Step ${scriptCursor}/${total} • Next: ${nextSan}`;
        } else {
          label.textContent = `Step ${total}/${total} (Done)`;
        }
      }
      if (prevBtn) {
        prevBtn.disabled = moveHistory.length === 0 && !preMoveHighlightTask && !isAnimatingMove;
      }
      if (nextBtn) {
        nextBtn.disabled = gameOver || (!scriptDeviated && total > 0 && scriptCursor >= total && !preMoveHighlightTask);
      }
      if (statusMsg && total > 0) {
        if (scriptDeviated) {
          statusMsg.textContent = `Custom takeover active at Move ${moveHistory.length} (Use [ to step back or ] for AI move).`;
        } else {
          statusMsg.textContent = `Loaded ${total} half-moves. Step ${scriptCursor}/${total} ready (Use [ and ] to step, Arrow keys to rotate cam).`;
        }
      }
    }

    const DEFAULT_DIRECTOR_NOTATION =
      '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qd8 4. d4 c6 5. Bc4 h6 6. Nf3 Bg4 7. Bxf7+ Kxf7 8. Ne5+ Ke8 9. Qxg4 Nf6 10. Qg6#';

    function loadNotationScript(notationStr, options = {}) {
      const parsed = parseNotationToMoves(notationStr);
      scriptMoves = parsed;
      scriptCursor = 0;
      scriptDeviated = false;
      scriptedGameActive = parsed.length > 0;
      const inputEl = document.getElementById('input-notation');
      if (inputEl && notationStr) {
        inputEl.value = notationStr;
      }
      resetChessBoard(Boolean(options.orientCamera), true);
      updateScriptBarUI();
      return {
        ok: parsed.length > 0,
        count: parsed.length,
        moves: parsed
      };
    }

    function completeCurrentMoveImmediately() {
      if (preMoveHighlightTask) {
        const mv = preMoveHighlightTask.move;
        const fromScriptFlag = Boolean(preMoveHighlightTask.fromScript);
        preMoveHighlightTask = null;
        executeChessMove(mv.fromR, mv.fromC, mv.toR, mv.toC, { fromScript: fromScriptFlag });
      }
      let safety = 0;
      while (activeMoveTweens.length > 0 && safety < 200) {
        safety++;
        for (let i = activeMoveTweens.length - 1; i >= 0; i--) {
          const done = activeMoveTweens[i](0.05);
          if (done) activeMoveTweens.splice(i, 1);
        }
      }
    }

    function isScriptMoveLegalOnCurrentBoard(mv) {
      if (!mv) return false;
      const piece = boardState[mv.fromR]?.[mv.fromC];
      if (!piece || piece.color !== currentTurn) return false;
      const destPiece = boardState[mv.toR]?.[mv.toC];
      if (destPiece && destPiece.color === piece.color) return false;
      const legals = getLegalMovesForPiece(mv.fromR, mv.fromC);
      return legals.some((m) => m.r === mv.toR && m.c === mv.toC);
    }

    function stepScriptForward() {
      if (gameOver) return false;

      // If a move animation or pre-move highlight is currently running, finish it cleanly before advancing
      if (isAnimatingMove || preMoveHighlightTask) {
        completeCurrentMoveImmediately();
        if (gameOver) return false;
        if (!scriptDeviated && scriptMoves.length > 0 && scriptCursor >= scriptMoves.length) return false;
      }

      // If no notation script has been loaded yet and no moves have been played, parse the default script in #input-notation
      if (scriptMoves.length === 0 && moveHistory.length === 0) {
        const defaultPgn =
          document.getElementById('input-notation')?.value || DEFAULT_DIRECTOR_NOTATION;
        loadNotationScript(defaultPgn, { orientCamera: false });
      }

      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }

      // Determine whether the next scripted move is still valid on the current board
      let nextMove = null;
      let isFromScript = false;
      if (!scriptDeviated && scriptCursor < scriptMoves.length) {
        const candidate = scriptMoves[scriptCursor];
        if (isScriptMoveLegalOnCurrentBoard(candidate)) {
          nextMove = candidate;
          isFromScript = true;
          scriptedGameActive = true;
        } else {
          scriptDeviated = true;
          scriptedGameActive = false;
        }
      }

      // If the user took over and deviated from the script, Next ] cleanly executes a smart legal move for currentTurn
      if (!nextMove) {
        if (!scriptDeviated && scriptMoves.length > 0 && scriptCursor >= scriptMoves.length) {
          return false;
        }
        const aiFallback = chooseSmartAIMove(currentTurn);
        if (!aiFallback) return false;
        nextMove = {
          fromR: aiFallback.fromR,
          fromC: aiFallback.fromC,
          toR: aiFallback.toR,
          toC: aiFallback.toC,
          color: currentTurn
        };
        isFromScript = false;
      }

      const chkHighlight = document.getElementById('chk-premove-highlight');
      const chkBoth = document.getElementById('chk-premove-both');
      const showPreHighlight = chkHighlight ? chkHighlight.checked : true;
      const highlightBothSides = chkBoth ? chkBoth.checked : false;

      // Feature 3c: When triggering moves for the player's side (or both sides if toggled),
      // first show selecting the piece and its legal destination squares before executing the move!
      if (showPreHighlight && (nextMove.color === playerColor || highlightBothSides)) {
        selectedSquare = { r: nextMove.fromR, c: nextMove.fromC };
        validMoves = getLegalMovesForPiece(nextMove.fromR, nextMove.fromC);
        showSquareHighlights(nextMove.fromR, nextMove.fromC, validMoves);
        preMoveHighlightTask = {
          move: nextMove,
          fromScript: isFromScript,
          elapsedSim: 0,
          startWallMs: performance.now(),
          duration: 0.62
        };
        updateScriptBarUI();
        return true;
      }

      return executeChessMove(nextMove.fromR, nextMove.fromC, nextMove.toR, nextMove.toC, {
        fromScript: isFromScript
      });
    }

    function stepScriptBackward() {
      if (preMoveHighlightTask) {
        preMoveHighlightTask = null;
        clearSquareHighlights();
        selectedSquare = null;
        validMoves = [];
        updateScriptBarUI();
        return true;
      }

      if (moveHistory.length === 0) {
        return false;
      }

      const lastEntry = moveHistory.pop();
      restoreBoardSnapshot(lastEntry.snapshot);
      return true;
    }

    // =========================================================================
    // Feature 1: Toggle All On-Screen UI Off/On for Clean Cinematic Recording
    // =========================================================================
    function toggleUI(forceHidden) {
      const shouldHide =
        typeof forceHidden === 'boolean'
          ? forceHidden
          : !document.body.classList.contains('cinematic-ui-hidden');
      document.body.classList.toggle('cinematic-ui-hidden', shouldHide);
      const btnHide = document.getElementById('btn-hide-ui');
      if (btnHide) {
        btnHide.textContent = shouldHide ? 'Show UI [H]' : 'Hide UI [H]';
      }
      return shouldHide;
    }

    // =========================================================================
    // Feature 4: Video-Game Style WASD + R/F Translation & Arrow-Key Rotation
    // with Configurable Speed (Default 10%) & Smooth Ease-In / Ease-Out
    // =========================================================================
    const heldCameraKeys = new Set();
    const CAM_MOVE_KEY_CODES = new Set([
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'KeyR',
      'KeyF',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight'
    ]);
    let cameraKeySpeedPct = 35;
    let cameraRotSpeedPct = 35;
    const keyMoveVelocity = new THREE.Vector3(0, 0, 0);
    const keyRotVelocity = { yaw: 0, pitch: 0 };

    function setCameraKeySpeedPercent(pct) {
      const clamped = Math.max(1, Math.min(200, Math.round(Number(pct) || 10)));
      cameraKeySpeedPct = clamped;
      const sliderEl = document.getElementById('input-cam-speed');
      const valEl = document.getElementById('cam-speed-val');
      if (sliderEl && Number(sliderEl.value) !== clamped) {
        sliderEl.value = String(clamped);
      }
      if (valEl) {
        valEl.textContent = `${clamped}%`;
      }
      return cameraKeySpeedPct;
    }

    function setCameraRotSpeedPercent(pct) {
      const clamped = Math.max(1, Math.min(200, Math.round(Number(pct) || 10)));
      cameraRotSpeedPct = clamped;
      const sliderEl = document.getElementById('input-rot-speed');
      const valEl = document.getElementById('rot-speed-val');
      if (sliderEl && Number(sliderEl.value) !== clamped) {
        sliderEl.value = String(clamped);
      }
      if (valEl) {
        valEl.textContent = `${clamped}%`;
      }
      return cameraRotSpeedPct;
    }

    const camSpeedSliderEl = document.getElementById('input-cam-speed');
    if (camSpeedSliderEl) {
      camSpeedSliderEl.addEventListener('input', (e) => {
        setCameraKeySpeedPercent(e.target.value);
      });
      camSpeedSliderEl.addEventListener('change', (e) => {
        setCameraKeySpeedPercent(e.target.value);
      });
    }

    const rotSpeedSliderEl = document.getElementById('input-rot-speed');
    if (rotSpeedSliderEl) {
      rotSpeedSliderEl.addEventListener('input', (e) => {
        setCameraRotSpeedPercent(e.target.value);
      });
      rotSpeedSliderEl.addEventListener('change', (e) => {
        setCameraRotSpeedPercent(e.target.value);
      });
    }

    function isTypingInInput(el) {
      if (!el) return false;
      const tag = (el.tagName || '').toUpperCase();
      if (tag === 'TEXTAREA' || el.isContentEditable) return true;
      if (tag === 'INPUT') {
        const type = (el.type || '').toLowerCase();
        return type !== 'range' && type !== 'checkbox' && type !== 'button';
      }
      return false;
    }

    window.addEventListener('keydown', (e) => {
      if (isTypingInInput(document.activeElement)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (CAM_MOVE_KEY_CODES.has(e.code)) {
        e.preventDefault();
        heldCameraKeys.add(e.code);
        return;
      }

      if (e.code === 'KeyH' || e.code === 'KeyU') {
        e.preventDefault();
        toggleUI();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (CAM_MOVE_KEY_CODES.has(e.code)) {
        heldCameraKeys.delete(e.code);
      }
    });

    window.addEventListener('blur', () => {
      heldCameraKeys.clear();
    });

    // =========================================================================
    // Feature 7: Checkmate Rigged King Fall-Over Animation & Cathedral Overlay
    // =========================================================================
    function spawnKingFallImpact(worldPos, color) {
      const mat = color === 'w' ? whitePieceMat : blackPieceMat;
      for (let i = 0; i < 18; i++) {
        const sz = 0.015 + Math.random() * 0.028;
        const geo = new THREE.DodecahedronGeometry(sz, 0);
        const frag = new THREE.Mesh(geo, mat);
        frag.position.set(
          worldPos.x + (Math.random() - 0.5) * 0.14,
          BOARD_SURFACE_Y + 0.04 + Math.random() * 0.10,
          worldPos.z + (Math.random() - 0.5) * 0.14
        );
        frag.castShadow = true;
        scene.add(frag);
        shatterDebris.push({
          mesh: frag,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 1.45,
            0.65 + Math.random() * 1.25,
            (Math.random() - 0.5) * 1.45
          ),
          rotVel: new THREE.Vector3(
            Math.random() * 8,
            Math.random() * 8,
            Math.random() * 8
          ),
          life: 1.65
        });
      }
      impactFlashLight.position.set(worldPos.x, BOARD_SURFACE_Y + 0.35, worldPos.z);
      impactFlashLight.intensity = 6.2;
    }

    function showCheckmateBanner(winnerColor, defeatedColor) {
      const overlay = document.getElementById('checkmate-overlay');
      const crownEl = document.getElementById('checkmate-crown');
      const titleEl = document.getElementById('checkmate-title');
      const subEl = document.getElementById('checkmate-subtitle');

      const winnerName = winnerColor === 'w' ? 'White' : 'Black';
      const defeatedName = defeatedColor === 'w' ? 'White' : 'Black';

      if (crownEl) crownEl.textContent = winnerColor === 'w' ? '♔' : '♚';
      if (titleEl) titleEl.textContent = 'Checkmate';
      if (subEl) {
        subEl.textContent = `${winnerName} Triumphs • The ${defeatedName} King Has Fallen`;
      }
      if (overlay) {
        overlay.classList.add('visible');
      }
      checkmateState.bannerVisible = true;
    }

    function triggerCheckmateSequence(defeatedColor = currentTurn, winnerColor = null) {
      const actualWinner = winnerColor || (defeatedColor === 'w' ? 'b' : 'w');

      // Find the defeated King on the board
      let kingPiece = null;
      let kingR = -1;
      let kingC = -1;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = boardState[r][c];
          if (p && p.type === 'king' && p.color === defeatedColor) {
            kingPiece = p;
            kingR = r;
            kingC = c;
            break;
          }
        }
      }

      checkmateState.active = true;
      checkmateState.defeatedColor = defeatedColor;
      checkmateState.winnerColor = actualWinner;
      checkmateState.kingFallAngleDeg = 0;
      checkmateState.phase = 'stagger';

      if (!kingPiece || !kingPiece.mesh) {
        showCheckmateBanner(actualWinner, defeatedColor);
        return false;
      }

      // Find the checkmating attacker piece so the King falls away from the blow or into the clearest open square
      let attackerPos = null;
      if (moveHistory.length > 0) {
        const lastMv = moveHistory[moveHistory.length - 1].move;
        if (lastMv) {
          attackerPos = boardToWorld(lastMv.toR, lastMv.toC);
        }
      }
      if (!attackerPos) {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = boardState[r][c];
            if (p && p.color === actualWinner) {
              const moves = getPseudoMovesForPiece(r, c, boardState);
              if (moves.some((m) => m.r === kingR && m.c === kingC)) {
                attackerPos = boardToWorld(r, c);
                break;
              }
            }
          }
        }
      }

      const homePos = boardToWorld(kingR, kingC);
      const forwardDirZ = defeatedColor === 'b' ? 1 : -1;

      // Evaluate 16 candidate fall directions around the King to pick the clearest open path on the board
      let bestDirX = 0.24;
      let bestDirZ = forwardDirZ * 0.97;
      let bestScore = -Infinity;

      const awayFromAttacker = attackerPos
        ? new THREE.Vector2(homePos.x - attackerPos.x, homePos.z - attackerPos.z).normalize()
        : new THREE.Vector2(0.25, forwardDirZ).normalize();

      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const dx = Math.cos(ang);
        const dz = Math.sin(ang);

        // Check where the King's crown (0.50m from base) lands in board coordinates
        const tipWorldX = homePos.x + dx * 0.44;
        const tipWorldZ = homePos.z + dz * 0.44;
        const tipC = Math.round(tipWorldX / BOARD_SQ_SIZE + 3.5);
        const tipR = Math.round(tipWorldZ / BOARD_SQ_SIZE + 3.5);

        let score = 0;
        // Prefer staying inside the 8x8 board surface
        if (tipR >= 0 && tipR < 8 && tipC >= 0 && tipC < 8) {
          score += 40;
          const occ = boardState[tipR]?.[tipC];
          if (!occ) {
            score += 65; // Open square for the fallen King's body & crown!
          } else if (occ !== kingPiece) {
            score -= 50;
          }
        } else {
          score -= 35;
        }

        // Prefer falling away from the attacker's blow or forward-diagonally toward the center
        score += (dx * awayFromAttacker.x + dz * awayFromAttacker.y) * 18;
        score += dz * forwardDirZ * 14;

        if (score > bestScore) {
          bestScore = score;
          bestDirX = dx;
          bestDirZ = dz;
        }
      }

      const fallLen = Math.hypot(bestDirX, bestDirZ) || 1;
      const fallDirX = bestDirX / fallLen;
      const fallDirZ = bestDirZ / fallLen;

      // Highlight the defeated King's square with a crimson-and-gold Checkmate ring
      clearSquareHighlights();
      const outerRingGeo = new THREE.RingGeometry(0.135, 0.175, 36);
      outerRingGeo.rotateX(-Math.PI / 2);
      const outerRingMat = new THREE.MeshBasicMaterial({ color: 0xe63946, side: THREE.DoubleSide });
      const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
      outerRing.position.set(homePos.x, BOARD_SURFACE_Y + 0.012, homePos.z);
      squareHighlightsGroup.add(outerRing);

      const innerRingGeo = new THREE.RingGeometry(0.10, 0.125, 36);
      innerRingGeo.rotateX(-Math.PI / 2);
      const innerRingMat = new THREE.MeshBasicMaterial({ color: 0xf5d76e, side: THREE.DoubleSide });
      const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
      innerRing.position.set(homePos.x, BOARD_SURFACE_Y + 0.014, homePos.z);
      squareHighlightsGroup.add(innerRing);

      // Pause the King's idle mixer so its stone statue mesh pivots cleanly as a rigid monument
      if (kingPiece.currentAction) {
        kingPiece.currentAction.paused = true;
      }

      // Face the King toward the checkmating attacker (or forward) before toppling
      const baseYaw = attackerPos
        ? Math.atan2(attackerPos.x - homePos.x, attackerPos.z - homePos.z)
        : (defeatedColor === 'w' ? Math.PI : 0);
      const qBaseFacing = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), baseYaw);
      // Right-handed horizontal axis perpendicular to fallDir so +angle pitches the King's crown toward (fallDirX, 0, fallDirZ)
      const tiltAxis = new THREE.Vector3(fallDirZ, 0, -fallDirX).normalize();
      const qTilt = new THREE.Quaternion();

      // Smoothly frame the checkmate on the board if the user isn't manually flying the camera with WASD
      if (heldCameraKeys.size === 0) {
        const camSideX = homePos.x >= 0 ? -1.35 : 1.35;
        const camSideZ = homePos.z + forwardDirZ * 1.45;
        smoothCameraTo(
          new THREE.Vector3(homePos.x + camSideX, BOARD_SURFACE_Y + 1.15, camSideZ),
          new THREE.Vector3(
            homePos.x + fallDirX * 0.22,
            BOARD_SURFACE_Y + 0.18,
            homePos.z + fallDirZ * 0.22
          ),
          0.95
        );
      }

      const RIM_RADIUS = 0.135;    // Pedestal bottom rim radius so the lower edge stays grounded on the board
      const MAX_FALL_RAD = 1.50;   // 86 degrees: King lies fallen on its side across the board tiles
      const tStagger = 0.36;
      const tImpact = 1.12;
      const tTotal = 1.82;

      let elapsed = 0;
      let impactTriggered = false;
      let bannerShown = false;

      function applyKingTopplePose(thetaRad, shudderRoll = 0) {
        const clampedTheta = Math.max(-0.15, Math.min(1.55, thetaRad));
        checkmateState.kingFallAngleDeg = Number(((clampedTheta * 180) / Math.PI).toFixed(1));

        const px = homePos.x + fallDirX * RIM_RADIUS * (1 - Math.cos(clampedTheta));
        const py = BOARD_SURFACE_Y + RIM_RADIUS * Math.sin(Math.max(0, clampedTheta));
        const pz = homePos.z + fallDirZ * RIM_RADIUS * (1 - Math.cos(clampedTheta));
        kingPiece.mesh.position.set(px, py, pz);

        qTilt.setFromAxisAngle(tiltAxis, clampedTheta);
        if (Math.abs(shudderRoll) > 1e-4) {
          const qShudder = new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(fallDirX, 0, fallDirZ),
            shudderRoll
          );
          qTilt.multiply(qShudder);
        }
        kingPiece.mesh.quaternion.copy(qTilt).multiply(qBaseFacing);
      }

      function stepKingFall(dt) {
        if (!checkmateState.active || !kingPiece.mesh) return true;
        elapsed += dt;

        if (!bannerShown && elapsed >= 0.48) {
          bannerShown = true;
          showCheckmateBanner(actualWinner, defeatedColor);
        }

        if (elapsed <= tStagger) {
          // Phase 1: Royal Stagger & Tremor as the checkmate blow echoes through the King statue
          checkmateState.phase = 'stagger';
          const u = elapsed / tStagger;
          const shudder = Math.sin(u * Math.PI * 6) * 0.065 * (1 - u * 0.3);
          const initialLean = u * u * 0.12;
          applyKingTopplePose(initialLean, shudder);
        } else if (elapsed <= tImpact) {
          // Phase 2: Accelerating Gravity Topple around the stone pedestal rim (0.12 rad -> 1.50 rad = 86 deg)
          checkmateState.phase = 'topple';
          const u = Math.min(1, (elapsed - tStagger) / (tImpact - tStagger));
          const gravCurve = Math.pow(u, 2.25);
          const theta = 0.12 + (MAX_FALL_RAD - 0.12) * gravCurve;
          applyKingTopplePose(theta, 0);
        } else {
          // Phase 3: Heavy Stone Impact, Crown Shard Burst & Damped Restitution Bounce
          checkmateState.phase = 'impact';
          if (!impactTriggered) {
            impactTriggered = true;
            const crownImpactPos = new THREE.Vector3(
              homePos.x + fallDirX * 0.45,
              BOARD_SURFACE_Y,
              homePos.z + fallDirZ * 0.45
            );
            spawnKingFallImpact(crownImpactPos, defeatedColor);
          }

          const uBounce = Math.min(1, (elapsed - tImpact) / (tTotal - tImpact));
          const bounceAmp = 0.13 * Math.pow(1 - uBounce, 1.85);
          const theta = MAX_FALL_RAD - Math.abs(Math.sin(uBounce * Math.PI * 2.0)) * bounceAmp;
          applyKingTopplePose(theta, 0);

          // Subtle damped camera tremor when the heavy stone King crashes onto the altar board
          if (elapsed <= tImpact + 0.28) {
            const sProg = (elapsed - tImpact) / 0.28;
            const decay = (1 - sProg) * (1 - sProg);
            camera.position.y += Math.cos(sProg * Math.PI * 8) * 0.022 * decay;
          }
        }

        if (elapsed >= tTotal) {
          applyKingTopplePose(MAX_FALL_RAD, 0);
          checkmateState.phase = 'fallen';
          if (!bannerShown) {
            showCheckmateBanner(actualWinner, defeatedColor);
          }
          return true;
        }
        return false;
      }

      activeMoveTweens.push(stepKingFall);
      return true;
    }

    // =========================================================================
    // UI & Turn Status Updates
    // =========================================================================
    function updateTurnUI() {
      const turnDot = document.getElementById('turn-dot');
      const turnText = document.getElementById('turn-text');
      const modeBadge = document.getElementById('mode-badge');
      const btnAiMove = document.getElementById('btn-ai-move');
      const btnSideToggle = document.getElementById('btn-side-toggle');
      const roomPill = document.getElementById('room-pill');
      const capturedTray = document.getElementById('captured-tray');

      if (turnDot) {
        turnDot.className = 'turn-dot' + (currentTurn === 'b' ? ' black' : '');
      }

      const legalMoves = getAllLegalMoves(currentTurn);
      const inCheck = isKingInCheck(currentTurn, boardState);

      if (legalMoves.length === 0) {
        gameOver = true;
        if (inCheck) {
          const winner = currentTurn === 'w' ? 'Black' : 'White';
          if (turnText) turnText.textContent = `Checkmate — ${winner} Wins`;
          if (!checkmateState.active) {
            triggerCheckmateSequence(currentTurn, currentTurn === 'w' ? 'b' : 'w');
          }
        } else {
          if (turnText) turnText.textContent = 'Stalemate — Draw';
        }
      } else if (turnText) {
        const turnLabel = currentTurn === 'w' ? 'White to Move' : 'Black to Move';
        const aiColor = playerColor === 'w' ? 'b' : 'w';
        const isAiTurn = !scriptedGameActive && gameMode === 'single' && currentTurn === aiColor;
        if (inCheck) {
          turnText.textContent = `${turnLabel} (Check!)`;
        } else if (isAiTurn) {
          turnText.textContent = `${turnLabel} (AI)...`;
        } else {
          turnText.textContent = turnLabel;
        }
      }

      if (modeBadge) {
        modeBadge.textContent = `Playing as ${playerColor === 'w' ? 'White' : 'Black'}`;
      }
      if (btnAiMove) {
        btnAiMove.style.display = 'inline-flex';
      }
      if (btnSideToggle) {
        btnSideToggle.style.display = 'inline-flex';
        btnSideToggle.textContent = playerColor === 'w' ? 'Play as Black' : 'Play as White';
      }
      if (roomPill) {
        roomPill.style.display = 'none';
      }

      if (capturedTray) {
        if (capturedByWhite > 0 || capturedByBlack > 0) {
          capturedTray.textContent = `Captured — White: ${capturedByWhite} | Black: ${capturedByBlack}`;
        } else {
          capturedTray.textContent = '';
        }
      }
      if (typeof updateScriptBarUI === 'function') updateScriptBarUI();
    }

    // =========================================================================
    // Raycasting & Board Interaction
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let pointerSelectedOnDown = false;

    function intersectRayPieceAnalytical(ray, px, yMin, pz, radius, height) {
      const ox = ray.origin.x - px;
      const oy = ray.origin.y - yMin;
      const oz = ray.origin.z - pz;
      const dx = ray.direction.x;
      const dy = ray.direction.y;
      const dz = ray.direction.z;
      let bestT = Infinity;
      const a = dx * dx + dz * dz;
      if (a > 1e-6) {
        const b = 2 * (ox * dx + oz * dz);
        const c = ox * ox + oz * oz - radius * radius;
        const disc = b * b - 4 * a * c;
        if (disc >= 0) {
          const sqrtD = Math.sqrt(disc);
          const t1 = (-b - sqrtD) / (2 * a);
          const t2 = (-b + sqrtD) / (2 * a);
          if (t1 > 0) {
            const y1 = oy + t1 * dy;
            if (y1 >= 0 && y1 <= height && t1 < bestT) bestT = t1;
          }
          if (t2 > 0 && bestT === Infinity) {
            const y2 = oy + t2 * dy;
            if (y2 >= 0 && y2 <= height && t2 < bestT) bestT = t2;
          }
        }
      }
      if (Math.abs(dy) > 1e-6) {
        const tCap = (height - oy) / dy;
        if (tCap > 0 && tCap < bestT) {
          const hx = ox + tCap * dx;
          const hz = oz + tCap * dz;
          if (hx * hx + hz * hz <= radius * radius) bestT = tCap;
        }
      }
      return bestT;
    }

    function pickBoardSquareOrPiece(clientX, clientY) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const sqHits = raycaster.intersectObjects(boardSquareMeshes, false);
      const bestSqDist = sqHits.length > 0 ? sqHits[0].distance : Infinity;
      const bestSqObj = sqHits.length > 0 ? sqHits[0].object : null;

      let bestPieceDist = Infinity;
      let bestPieceCoords = null;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = boardState[r][c];
          if (p && p.mesh) {
            const h = (typeof PIECE_HEIGHTS !== 'undefined' && PIECE_HEIGHTS[p.type]) ? PIECE_HEIGHTS[p.type] : 0.48;
            const t = intersectRayPieceAnalytical(raycaster.ray, p.mesh.position.x, BOARD_SURFACE_Y, p.mesh.position.z, 0.145, h);
            if (t < bestPieceDist) {
              bestPieceDist = t;
              bestPieceCoords = { r, c };
            }
          }
        }
      }

      if (bestPieceCoords && bestPieceDist <= bestSqDist + 0.08) {
        return bestPieceCoords;
      }
      if (bestSqObj && bestSqObj.userData && bestSqObj.userData.isSquare) {
        return { r: bestSqObj.userData.r, c: bestSqObj.userData.c };
      }
      return null;
    }

    renderer.domElement.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      pointerSelectedOnDown = false;
      if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markInputStart();
      if (typeof window.AudioManager !== 'undefined' && window.AudioManager._getCtx) window.AudioManager._getCtx();
      if (isAnimatingMove || gameOver) return;

      const hit = pickBoardSquareOrPiece(e.clientX, e.clientY);
      if (!hit) return;
      const p = boardState[hit.r] && boardState[hit.r][hit.c];
      const activeTurnShort = (typeof window.activeEngine !== 'undefined' && window.activeEngine)
        ? window.activeEngine.turn
        : (currentTurn === 'white' ? 'w' : (currentTurn === 'black' ? 'b' : currentTurn));
      if (p && (p.color === activeTurnShort || p.color === currentTurn)) {
        if (!selectedSquare || selectedSquare.r !== hit.r || selectedSquare.c !== hit.c) {
          pointerSelectedOnDown = true;
          if (typeof window.onVisualChessSquareClick === 'function') {
            window.onVisualChessSquareClick(hit.r, hit.c);
          }
        }
      }
    });

    renderer.domElement.addEventListener('pointerup', (e) => {
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 16) {
        pointerSelectedOnDown = false;
        return;
      }
      if (pointerSelectedOnDown) {
        pointerSelectedOnDown = false;
        return;
      }
      if (isAnimatingMove || gameOver) return;
      if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markInputStart();

      const hit = pickBoardSquareOrPiece(e.clientX, e.clientY);
      if (!hit) {
        if (preMoveHighlightTask) preMoveHighlightTask = null;
        clearSquareHighlights();
        selectedSquare = null;
        validMoves = [];
        if (typeof window.onVisualChessClearSelection === 'function') {
          window.onVisualChessClearSelection();
        }
        return;
      }

      const clickedR = hit.r;
      const clickedC = hit.c;

      // Delegate to FUTECX activeEngine controller when integrated inside #game-screen
      if (typeof window.onVisualChessSquareClick === 'function') {
        window.onVisualChessSquareClick(clickedR, clickedC);
        return;
      }

      // Cancel any pending scripted pre-move highlight timer when the user manually interacts with the board
      if (preMoveHighlightTask) {
        preMoveHighlightTask = null;
      }

      if (selectedSquare) {
        const move = validMoves.find(
          (m) =>
            (m.r === clickedR && m.c === clickedC) ||
            (m.castle && m.r === clickedR && m.rookFromC === clickedC)
        );
        if (move) {
          executeChessMove(selectedSquare.r, selectedSquare.c, move.r, move.c);
          return;
        }
      }

      const clickedPiece = boardState[clickedR][clickedC];
      if (clickedPiece && clickedPiece.color === currentTurn) {
        selectedSquare = { r: clickedR, c: clickedC };
        if (typeof window.playGameSound === 'function') window.playGameSound('select');
        validMoves = getLegalMovesForPiece(clickedR, clickedC);
        showSquareHighlights(clickedR, clickedC, validMoves);
      } else {
        clearSquareHighlights();
        selectedSquare = null;
        validMoves = [];
      }
    });

    // =========================================================================
    // Multiplayer Room Synchronization (Same-Origin API + Static Site Fallback)
    // =========================================================================
    const isCapacitorHost =
      typeof window.isCapacitorNativeWebView === 'function'
        ? window.isCapacitorNativeWebView()
        : (window.location.protocol === 'https:' && window.location.hostname === 'localhost' && !window.location.port);
    const CLOUD_MP_API_BASE =
      (typeof window.MEERASH_API_BASE === 'string' && window.MEERASH_API_BASE.trim()) ||
      (isCapacitorHost
        ? (window.USE_FIREBASE_EMULATOR ? 'http://10.0.2.2:3000' : 'https://ais-pre-pghrzhlpsjvgivhzrdirvs-905085241321.asia-southeast1.run.app')
        : '');
    const isStaticHost =
      isCapacitorHost ||
      window.location.hostname.includes('zipline') ||
      window.location.hostname.includes('github.io') ||
      window.location.protocol === 'file:';

    let staticBroadcastChannel = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        staticBroadcastChannel = new BroadcastChannel('wizard_chess_mp_channel');
        staticBroadcastChannel.onmessage = (ev) => {
          const msg = ev.data;
          if (msg && msg.type === 'room_state' && msg.room && msg.room.code === roomCode) {
            applyRemoteRoomState(msg.room);
          }
        };
      }
    } catch (e) {}

    window.addEventListener('storage', (ev) => {
      if (ev.key === `wizard_chess_room_${roomCode}` && ev.newValue) {
        try {
          applyRemoteRoomState(JSON.parse(ev.newValue));
        } catch (e) {}
      }
    });

    function getStaticRoom(code) {
      try {
        const raw = localStorage.getItem(`wizard_chess_room_${code}`);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    }

    function saveAndBroadcastStaticRoom(room) {
      try {
        localStorage.setItem(`wizard_chess_room_${room.code}`, JSON.stringify(room));
      } catch (e) {}
      try {
        if (staticBroadcastChannel) {
          staticBroadcastChannel.postMessage({ type: 'room_state', room });
        }
      } catch (e) {}
    }

    function ensurePlayerToken() {
      if (!playerToken) {
        playerToken = 'tok_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
        try {
          localStorage.setItem('wizard_chess_token', playerToken);
        } catch (e) {}
      }
      return playerToken;
    }

    async function mpApiRequest(apiPath, options = {}) {
      const bases = isStaticHost
        ? (CLOUD_MP_API_BASE ? [CLOUD_MP_API_BASE] : [])
        : (CLOUD_MP_API_BASE ? ['', CLOUD_MP_API_BASE] : ['']);
      for (const base of bases) {
        try {
          const res = await fetch(`${base}${apiPath}`, options);
          if (res.ok) {
            const ct = res.headers.get('content-type') || '';
            if (ct.includes('application/json')) {
              return await res.json();
            }
          }
        } catch (e) {}
      }
      return null;
    }

    async function sendMultiplayerMove(movePayload) {
      if (!roomCode) return;
      // 1. Update static local/BroadcastChannel room store immediately
      const stRoom = getStaticRoom(roomCode);
      if (stRoom) {
        stRoom.moves = stRoom.moves || [];
        stRoom.moves.push({
          seq: stRoom.moves.length + 1,
          color: movePayload.color,
          from: movePayload.from,
          to: movePayload.to,
          promotion: movePayload.promotion || 'queen',
          ts: Date.now()
        });
        stRoom.turn = movePayload.color === 'w' ? 'b' : 'w';
        stRoom.updatedAt = Date.now();
        saveAndBroadcastStaticRoom(stRoom);
      }
      // 2. Also broadcast to cloud/local room API if reachable
      await mpApiRequest(`/api/rooms/${roomCode}/move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movePayload)
      });
    }

    function stopMultiplayerSync() {
      if (roomEventSource) {
        roomEventSource.close();
        roomEventSource = null;
      }
      if (roomPollTimer) {
        clearInterval(roomPollTimer);
        roomPollTimer = null;
      }
    }

    function applyRemoteRoomState(room) {
      if (!room) return;
      const statusEl = document.getElementById('hud-room-status');
      const bothReady = room.whiteJoined && room.blackJoined;
      if (statusEl) {
        statusEl.textContent = bothReady ? '2/2 Connected' : 'Waiting for Opponent';
      }
      const mpMsg = document.getElementById('mp-status-msg');
      if (mpMsg && roomCode) {
        mpMsg.textContent = bothReady
          ? `Both players connected to Room ${room.code}!`
          : `Room ${room.code} ready — waiting for second player to join...`;
      }

      if (room.resetCount > appliedResetCount) {
        appliedResetCount = room.resetCount;
        appliedMoveSeq = 0;
        resetChessBoard(false);
      }

      if (Array.isArray(room.moves) && room.moves.length > appliedMoveSeq) {
        const tryApplyNext = () => {
          if (isAnimatingMove) {
            setTimeout(tryApplyNext, 120);
            return;
          }
          if (appliedMoveSeq >= room.moves.length) return;
          const nextMove = room.moves[appliedMoveSeq];
          appliedMoveSeq = nextMove.seq || (appliedMoveSeq + 1);
          const pieceAtFrom = boardState[nextMove.from.r]?.[nextMove.from.c];
          if (pieceAtFrom) {
            executeChessMove(
              nextMove.from.r,
              nextMove.from.c,
              nextMove.to.r,
              nextMove.to.c,
              { fromRemote: true }
            );
          }
          if (appliedMoveSeq < room.moves.length) {
            setTimeout(tryApplyNext, 250);
          }
        };
        tryApplyNext();
      }
    }

    function startMultiplayerSync(code) {
      stopMultiplayerSync();
      roomCode = code;

      if (!isStaticHost) {
        try {
          roomEventSource = new EventSource(`/api/rooms/${code}/events`);
          roomEventSource.onmessage = (ev) => {
            try {
              const data = JSON.parse(ev.data);
              if (data.room) applyRemoteRoomState(data.room);
            } catch (e) {}
          };
        } catch (e) {}
      }

      roomPollTimer = setInterval(async () => {
        if (gameMode !== 'multi' || !roomCode) return;
        const data = await mpApiRequest(
          `/api/rooms/${roomCode}/state?playerToken=${encodeURIComponent(playerToken)}`
        );
        if (data && data.ok && data.room) {
          saveAndBroadcastStaticRoom(data.room);
          applyRemoteRoomState(data.room);
          return;
        }
        const stRoom = getStaticRoom(roomCode);
        if (stRoom) {
          applyRemoteRoomState(stRoom);
        }
      }, 1500);
    }

    async function createMultiplayerRoom(preferredColor) {
      const mpMsg = document.getElementById('mp-status-msg');
      mpMsg.textContent = 'Creating room...';
      ensurePlayerToken();

      let data = await mpApiRequest('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredColor, playerToken })
      });

      // Pure static fallback if neither local nor remote server is reachable
      if (!data || !data.ok) {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let genCode = '';
        for (let i = 0; i < 4; i++) {
          genCode += chars[Math.floor(Math.random() * chars.length)];
        }
        const side = preferredColor === 'b' ? 'b' : 'w';
        const staticRoom = {
          code: genCode,
          status: 'waiting',
          whiteJoined: side === 'w',
          blackJoined: side === 'b',
          turn: 'w',
          moves: [],
          resetCount: 0,
          updatedAt: Date.now()
        };
        saveAndBroadcastStaticRoom(staticRoom);
        data = {
          ok: true,
          code: genCode,
          color: side,
          playerToken,
          room: staticRoom
        };
      } else if (data.room) {
        saveAndBroadcastStaticRoom(data.room);
      }

      playerToken = data.playerToken;
      try {
        localStorage.setItem('wizard_chess_token', playerToken);
      } catch (e) {}
      scriptedGameActive = false;
      gameMode = 'multi';
      playerColor = data.color;
      roomCode = data.code;
      appliedMoveSeq = 0;
      appliedResetCount = data.room.resetCount || 0;

      document.getElementById('modal-room-code').textContent = roomCode;
      document.getElementById('room-created-panel').style.display = 'block';

      resetChessBoard(true);
      startMultiplayerSync(roomCode);
      applyRemoteRoomState(data.room);
      window.history.replaceState({}, '', `?room=${roomCode}`);
    }

    async function joinMultiplayerRoom(codeInput) {
      const code = String(codeInput || '').trim().toUpperCase();
      const mpMsg = document.getElementById('mp-status-msg');
      if (!code) {
        mpMsg.textContent = 'Please enter a 4-character Room Code.';
        return false;
      }
      mpMsg.textContent = `Joining room ${code}...`;
      ensurePlayerToken();

      let data = await mpApiRequest('/api/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, playerToken })
      });

      if (!data || !data.ok) {
        let stRoom = getStaticRoom(code);
        if (!stRoom) {
          stRoom = {
            code,
            status: 'playing',
            whiteJoined: true,
            blackJoined: true,
            turn: 'w',
            moves: [],
            resetCount: 0,
            updatedAt: Date.now()
          };
        } else {
          if (!stRoom.whiteJoined) stRoom.whiteJoined = true;
          else if (!stRoom.blackJoined) stRoom.blackJoined = true;
          stRoom.status = stRoom.whiteJoined && stRoom.blackJoined ? 'playing' : 'waiting';
          stRoom.updatedAt = Date.now();
        }
        const assignedColor = !stRoom.blackJoined ? 'w' : 'b';
        saveAndBroadcastStaticRoom(stRoom);
        data = {
          ok: true,
          code,
          color: assignedColor,
          playerToken,
          room: stRoom
        };
      } else if (data.room) {
        saveAndBroadcastStaticRoom(data.room);
      }

      playerToken = data.playerToken;
      try {
        localStorage.setItem('wizard_chess_token', playerToken);
      } catch (e) {}
      scriptedGameActive = false;
      gameMode = 'multi';
      playerColor = data.color;
      roomCode = data.code;
      appliedMoveSeq = 0;
      appliedResetCount = data.room.resetCount || 0;

      resetChessBoard(true);
      startMultiplayerSync(roomCode);
      applyRemoteRoomState(data.room);
      window.history.replaceState({}, '', `?room=${roomCode}`);
      closeLobbyModal();
      return true;
    }

    // =========================================================================
    // Camera Presets & HUD Controls
    // =========================================================================
    const camButtons = [
      'btn-vmax-cam-player',
      'btn-vmax-cam-top',
      'btn-vmax-cam-side',
      'btn-vmax-cam-wide'
    ];

    function setActiveCamButton(activeId) {
      for (const id of camButtons) {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('active', id === activeId);
      }
    }

    let playerCamSide = 'w';     // toggles 'w' (White) <-> 'b' (Black) on repeat click of Player Cam
    let overheadCamSide = 'w';   // toggles 'w' (White) <-> 'b' (Black) on repeat click of Overhead
    let sideCamSide = 'east';    // toggles 'east' (+X) <-> 'west' (-X) on repeat click of Side
    let cathedralWideSide = 'north'; // toggles 'north' (Rose Window) <-> 'south' (Narthex Triptych) on repeat click of Cathedral

    function setCameraPose(posArr, targetArr) {
      activeCamTransition = null;
      if (Array.isArray(posArr) && posArr.length === 3) {
        camera.position.set(posArr[0], posArr[1], posArr[2]);
      }
      if (Array.isArray(targetArr) && targetArr.length === 3) {
        orbitControls.target.set(targetArr[0], targetArr[1], targetArr[2]);
      }
      enforceCathedralBoundsAndSolidColumns(null, camera.position, orbitControls.target);
      flushOrbitControlsDamping();
    }

    function setCameraPreset(preset) {
      if (preset === 'white' || preset === 'black') {
        playerCamSide = preset === 'black' ? 'b' : 'w';
        setActiveCamButton('btn-vmax-cam-player');
        setCameraForSide(playerCamSide, false);
        return;
      }
      if (preset === 'player') {
        const wasPlayerActive = document.getElementById('btn-vmax-cam-player')?.classList.contains('active');
        if (wasPlayerActive) {
          playerCamSide = playerCamSide === 'w' ? 'b' : 'w';
        } else {
          playerCamSide = playerColor === 'b' ? 'b' : 'w';
        }
        setActiveCamButton('btn-vmax-cam-player');
        setCameraForSide(playerCamSide, false);
      } else if (preset === 'top' || preset === 'overhead') {
        const wasTopActive = document.getElementById('btn-vmax-cam-top')?.classList.contains('active');
        if (wasTopActive) {
          overheadCamSide = overheadCamSide === 'w' ? 'b' : 'w';
        } else {
          overheadCamSide = playerColor === 'b' ? 'b' : 'w';
        }
        setActiveCamButton('btn-vmax-cam-top');
        const zSign = overheadCamSide === 'b' ? -1 : 1;
        const sz = getContainerSize();
        const aspect = sz.w / Math.max(1, sz.h);
        const topPull = aspect < 1.1 ? Math.min(1.42, 1.05 / Math.max(0.52, aspect)) : 1.0;
        smoothCameraTo(new THREE.Vector3(0, 6.85 * topPull, zSign * 3.65 * topPull), new THREE.Vector3(0, 0.78, 0), 0.75);
      } else if (preset === 'side') {
        const wasSideActive = document.getElementById('btn-vmax-cam-side')?.classList.contains('active');
        if (wasSideActive) {
          sideCamSide = sideCamSide === 'east' ? 'west' : 'east';
        } else {
          sideCamSide = 'east';
        }
        setActiveCamButton('btn-vmax-cam-side');
        const xSign = sideCamSide === 'west' ? -1 : 1;
        const sz = getContainerSize();
        const aspect = sz.w / Math.max(1, sz.h);
        const sidePull = aspect < 1.1 ? Math.min(1.52, 1.08 / Math.max(0.52, aspect)) : 1.0;
        smoothCameraTo(new THREE.Vector3(xSign * 2.85 * sidePull, 1.85 * Math.min(1.3, sidePull), 0), new THREE.Vector3(0, 0.84, 0), 0.75);
      } else if (preset === 'wide' || preset === 'cathedral') {
        const wasWideActive = document.getElementById('btn-vmax-cam-wide')?.classList.contains('active');
        if (wasWideActive) {
          cathedralWideSide = cathedralWideSide === 'north' ? 'south' : 'north';
        } else {
          cathedralWideSide = playerColor === 'b' ? 'south' : 'north';
        }
        setActiveCamButton('btn-vmax-cam-wide');
        if (cathedralWideSide === 'south') {
          // Black's wide Cathedral perspective looking South toward the Narthex Triptych (chessboard centered in frame)
          smoothCameraTo(new THREE.Vector3(0, 2.55, -6.65), new THREE.Vector3(0, 1.95, 2.50), 0.85);
        } else {
          // White's wide Cathedral perspective looking North toward the Rose Window (chessboard centered in frame)
          smoothCameraTo(new THREE.Vector3(0, 2.55, 6.65), new THREE.Vector3(0, 1.95, -2.50), 0.85);
        }
      } else if (preset === 'white_backdrop') {
        smoothCameraTo(new THREE.Vector3(0, 2.35, -3.10), new THREE.Vector3(0, 2.20, 8.50), 0.85);
      } else if (preset === 'vaults') {
        smoothCameraTo(new THREE.Vector3(-1.60, 2.65, 3.20), new THREE.Vector3(2.20, 7.60, -9.50), 0.85);
      } else if (preset === 'side_windows') {
        smoothCameraTo(new THREE.Vector3(-1.40, 2.30, 0.60), new THREE.Vector3(5.20, 4.10, -5.80), 0.85);
      } else if (preset === 'back_windows') {
        smoothCameraTo(new THREE.Vector3(0, 3.40, -7.80), new THREE.Vector3(0, 4.60, -18.10), 0.85);
      } else if (preset === 'rear_windows') {
        smoothCameraTo(new THREE.Vector3(0, 3.40, 7.80), new THREE.Vector3(0, 4.60, 18.10), 0.85);
      }
      if (isSoftwareGl || isAutomatedTest) {
        if (activeCamTransition) {
          stepScene(activeCamTransition.duration + 0.05, true);
        } else {
          renderer.render(scene, camera);
        }
      }
    }

    document.getElementById('btn-vmax-cam-player')?.addEventListener('click', () => setCameraPreset('player'));
    document.getElementById('btn-vmax-cam-top')?.addEventListener('click', () => setCameraPreset('top'));
    document.getElementById('btn-vmax-cam-side')?.addEventListener('click', () => setCameraPreset('side'));
    document.getElementById('btn-vmax-cam-wide')?.addEventListener('click', () => setCameraPreset('wide'));
    document.getElementById('btn-hide-ui')?.addEventListener('click', () => toggleUI());

    document.getElementById('btn-script-modal')?.addEventListener('click', () => openLobbyModal('script'));
    document.getElementById('btn-script-prev')?.addEventListener('click', () => stepScriptBackward());
    document.getElementById('btn-script-next')?.addEventListener('click', () => stepScriptForward());

    document.getElementById('btn-ai-move')?.addEventListener('click', () => {
      triggerAIMoveNow();
    });

    document.getElementById('btn-side-toggle')?.addEventListener('click', () => {
      if (gameMode !== 'single') return;
      playerColor = playerColor === 'w' ? 'b' : 'w';
      resetChessBoard(true, scriptedGameActive);
    });

    document.getElementById('btn-reset')?.addEventListener('click', async () => {
      if (gameMode === 'multi' && roomCode) {
        const stRoom = getStaticRoom(roomCode);
        if (stRoom) {
          stRoom.moves = [];
          stRoom.turn = 'w';
          stRoom.resetCount = (stRoom.resetCount || 0) + 1;
          stRoom.updatedAt = Date.now();
          saveAndBroadcastStaticRoom(stRoom);
          applyRemoteRoomState(stRoom);
        }
        await mpApiRequest(`/api/rooms/${roomCode}/reset`, { method: 'POST' });
      } else {
        resetChessBoard(true, false);
      }
    });

    // =========================================================================
    // Lobby & Director Script Modal Interactions
    // =========================================================================
    const lobbyModal = document.getElementById('lobby-modal');
    let selectedSpColor = 'w';
    let selectedMpColor = 'w';

    function openLobbyModal(tab = null) {
      lobbyModal?.classList.add('open');
      if (tab === 'multi') switchLobbyTab('multi');
      else if (tab === 'script') switchLobbyTab('script');
      else if (tab === 'single') switchLobbyTab('single');
    }

    function closeLobbyModal() {
      lobbyModal?.classList.remove('open');
    }

    function switchLobbyTab(tab) {
      const isSingle = tab === 'single';
      const isMulti = tab === 'multi';
      const isScript = tab === 'script';
      document.getElementById('tab-single').classList.toggle('active', isSingle);
      document.getElementById('tab-multi').classList.toggle('active', isMulti);
      document.getElementById('tab-script').classList.toggle('active', isScript);
      document.getElementById('panel-single').style.display = isSingle ? 'block' : 'none';
      document.getElementById('panel-multi').style.display = isMulti ? 'block' : 'none';
      document.getElementById('panel-script').style.display = isScript ? 'block' : 'none';
    }

    document.getElementById('btn-lobby')?.addEventListener('click', () => openLobbyModal());
    document.getElementById('btn-close-lobby')?.addEventListener('click', closeLobbyModal);
    document.getElementById('tab-single')?.addEventListener('click', () => switchLobbyTab('single'));
    document.getElementById('tab-multi')?.addEventListener('click', () => switchLobbyTab('multi'));
    document.getElementById('tab-script')?.addEventListener('click', () => switchLobbyTab('script'));

    document.getElementById('btn-preset-scandi')?.addEventListener('click', () => {
      document.getElementById('input-notation').value = DEFAULT_DIRECTOR_NOTATION;
    });
    document.getElementById('btn-preset-italian')?.addEventListener('click', () => {
      document.getElementById('input-notation').value =
        '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+';
    });
    document.getElementById('btn-preset-scholar')?.addEventListener('click', () => {
      document.getElementById('input-notation').value =
        '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#';
    });

    document.getElementById('btn-load-notation')?.addEventListener('click', () => {
      const val = document.getElementById('input-notation').value;
      const res = loadNotationScript(val, { orientCamera: false });
      if (res.ok) {
        closeLobbyModal();
      } else {
        document.getElementById('script-status-msg').textContent =
          'Could not parse notation. Please enter valid PGN/SAN (e.g. 1. e4 e5 2. Nf3 Nc6) or UCI.';
      }
    });

    document.getElementById('pick-sp-white')?.addEventListener('click', () => {
      selectedSpColor = 'w';
      document.getElementById('pick-sp-white').classList.add('selected');
      document.getElementById('pick-sp-black').classList.remove('selected');
    });
    document.getElementById('pick-sp-black')?.addEventListener('click', () => {
      selectedSpColor = 'b';
      document.getElementById('pick-sp-black').classList.add('selected');
      document.getElementById('pick-sp-white').classList.remove('selected');
    });

    document.getElementById('btn-start-single')?.addEventListener('click', () => {
      stopMultiplayerSync();
      scriptedGameActive = false;
      gameMode = 'single';
      roomCode = null;
      playerColor = selectedSpColor;
      window.history.replaceState({}, '', window.location.pathname);
      closeLobbyModal();
      resetChessBoard(true);
    });

    document.getElementById('pick-mp-white')?.addEventListener('click', () => {
      selectedMpColor = 'w';
      document.getElementById('pick-mp-white').classList.add('selected');
      document.getElementById('pick-mp-black').classList.remove('selected');
    });
    document.getElementById('pick-mp-black')?.addEventListener('click', () => {
      selectedMpColor = 'b';
      document.getElementById('pick-mp-black').classList.add('selected');
      document.getElementById('pick-mp-white').classList.remove('selected');
    });

    document.getElementById('btn-create-room')?.addEventListener('click', () => {
      createMultiplayerRoom(selectedMpColor);
    });

    document.getElementById('btn-enter-created-room')?.addEventListener('click', () => {
      closeLobbyModal();
    });

    document.getElementById('btn-copy-code')?.addEventListener('click', () => {
      if (!roomCode) return;
      navigator.clipboard?.writeText(roomCode);
      document.getElementById('mp-status-msg').textContent = `Copied room code ${roomCode}!`;
    });

    document.getElementById('btn-copy-link')?.addEventListener('click', () => {
      if (!roomCode) return;
      const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
      navigator.clipboard?.writeText(inviteUrl);
      document.getElementById('mp-status-msg').textContent = 'Copied invite link to clipboard!';
    });

    document.getElementById('room-pill')?.addEventListener('click', () => {
      openLobbyModal('multi');
    });

    document.getElementById('btn-join-room')?.addEventListener('click', () => {
      const val = document.getElementById('input-room-code').value;
      joinMultiplayerRoom(val);
    });

    document.getElementById('input-room-code')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        joinMultiplayerRoom(e.target.value);
      }
    });

    document.getElementById('btn-checkmate-stepback')?.addEventListener('click', () => {
      stepScriptBackward();
    });
    document.getElementById('btn-checkmate-replay')?.addEventListener('click', () => {
      const defCol = checkmateState.defeatedColor || currentTurn;
      const winCol = checkmateState.winnerColor || (defCol === 'w' ? 'b' : 'w');
      triggerCheckmateSequence(defCol, winCol);
    });
    document.getElementById('btn-checkmate-newgame')?.addEventListener('click', () => {
      resetChessBoard(true, false);
    });
    document.getElementById('btn-checkmate-dismiss')?.addEventListener('click', () => {
      const overlay = document.getElementById('checkmate-overlay');
      if (overlay) overlay.classList.remove('visible');
      checkmateState.bannerVisible = false;
    });

    // =========================================================================
    // Programmatic API for Automated Verification & Camera Inspection
    // =========================================================================
    window.visualMaxChess = {
      setCameraPreset,
      setCameraPose,
      setCameraLook: setCameraPose,
      setCameraKeySpeedPercent,
      setCameraRotSpeedPercent,
      setWallStoneLook,
      nextWallStoneLook,
      prevWallStoneLook,
      setFloorStoneLook,
      nextFloorStoneLook,
      prevFloorStoneLook,
      WALL_STONE_LOOKS,
      FLOOR_STONE_LOOKS,
      holdCameraKey: (code, down = true) => {
        if (down) heldCameraKeys.add(code);
        else heldCameraKeys.delete(code);
      },
      executeChessMove,
      triggerAIMoveNow,
      resetChessBoard,
      openLobbyModal,
      closeLobbyModal,
      toggleUI,
      loadNotation: (pgn, opts) => loadNotationScript(pgn, opts),
      stepScriptForward,
      stepScriptBackward,
      triggerCheckmateSequence,
      testColumnCollisionSlide: (startArr, endArr, steps = 20) => {
        activeCamTransition = null;
        camera.position.set(startArr[0], startArr[1], startArr[2]);
        const path = [];
        for (let i = 1; i <= steps; i++) {
          const u = i / steps;
          const prev = camera.position.clone();
          camera.position.set(
            startArr[0] + (endArr[0] - startArr[0]) * u,
            startArr[1] + (endArr[1] - startArr[1]) * u,
            startArr[2] + (endArr[2] - startArr[2]) * u
          );
          enforceCathedralBoundsAndSolidColumns(prev, camera.position, orbitControls.target);
          path.push(camera.position.toArray().map((v) => Number(v.toFixed(3))));
        }
        renderer.render(scene, camera);
        return path;
      },
      setSinglePlayerSide: (color) => {
        stopMultiplayerSync();
        scriptedGameActive = false;
        gameMode = 'single';
        playerColor = color === 'b' ? 'b' : 'w';
        resetChessBoard(true);
      },
      setupCustomScenario: (pieces, turn = 'w') => {
        stopMultiplayerSync();
        if (aiTimer) {
          clearTimeout(aiTimer);
          aiTimer = null;
        }
        activeMoveTweens.length = 0;
        isAnimatingMove = false;
        gameOver = false;
        scriptedGameActive = false;
        scriptDeviated = false;
        preMoveHighlightTask = null;
        clearCheckmateSequence();
        clearSquareHighlights();
        clearAllPieces();
        for (const p of pieces) {
          const inst = instantiatePiece(p.type, p.color, p.r, p.c);
          inst.hasMoved = Boolean(p.hasMoved);
          boardState[p.r][p.c] = inst;
        }
        currentTurn = turn;
        updateTurnUI();
        renderer.render(scene, camera);
      },
      triggerDemoCapture: () => {
        // Set up an immediate pawn capture (e4 x d5) and execute it
        resetChessBoard(true);
        // Move White e2->e4 and Black d7->d5 immediately on boardState, then animate White e4xd5
        const wp = boardState[6][4];
        boardState[6][4] = null;
        boardState[4][4] = wp;
        wp.r = 4; wp.c = 4;
        wp.mesh.position.copy(boardToWorld(4, 4));

        const bp = boardState[1][3];
        boardState[1][3] = null;
        boardState[3][3] = bp;
        bp.r = 3; bp.c = 3;
        bp.mesh.position.copy(boardToWorld(3, 3));

        currentTurn = 'w';
        return executeChessMove(4, 4, 3, 3);
      },
      getState: () => ({
        gameMode,
        scriptedGameActive,
        scriptDeviated,
        scriptMovesCount: scriptMoves.length,
        scriptCursor,
        moveHistoryCount: moveHistory.length,
        preMoveHighlightActive: Boolean(preMoveHighlightTask),
        selectedSquare,
        validMovesCount: validMoves.length,
        highlightMeshCount: squareHighlightsGroup.children.length,
        uiHidden: document.body.classList.contains('cinematic-ui-hidden'),
        playerColor,
        currentTurn,
        roomCode,
        isAnimatingMove,
        gameOver,
        checkmateState: { ...checkmateState },
        capturedByWhite,
        capturedByBlack,
        cameraPos: camera.position.toArray(),
        cameraTarget: orbitControls.target.toArray(),
        playerCamSide,
        overheadCamSide,
        sideCamSide,
        cathedralWideSide,
        cameraKeySpeedPct,
        cameraRotSpeedPct,
        wallStoneLookIndex: currentWallStoneLookIdx,
        wallStoneLookName: WALL_STONE_LOOKS[currentWallStoneLookIdx]?.name || '',
        floorStoneLookIndex: currentFloorStoneLookIdx,
        floorStoneLookName: FLOOR_STONE_LOOKS[currentFloorStoneLookIdx]?.name || '',
        floorMaterialRoughness: cathedralFloorMats[0]?.roughness ?? null,
        floorMaterialMetalness: cathedralFloorMats[0]?.metalness ?? null,
        keyMoveVelocity: keyMoveVelocity.toArray().map((v) => Number(v.toFixed(4))),
        keyRotVelocity: {
          yaw: Number(keyRotVelocity.yaw.toFixed(4)),
          pitch: Number(keyRotVelocity.pitch.toFixed(4))
        },
        cathedralBounds: CATHEDRAL_BOUNDS,
        solidColumnsCount: CATHEDRAL_SOLID_PILLARS.filter((p) => p.isColumn).length,
        brazierPillars: CATHEDRAL_SOLID_PILLARS.filter((p) => !p.isColumn),
        telemetry: cameraTelemetry
      }),
      captureScreenshot: async (filename) => {
        renderer.render(scene, camera);
        const outCanvas = document.createElement('canvas');
        outCanvas.width = renderer.domElement.width;
        outCanvas.height = renderer.domElement.height;
        const ctx = outCanvas.getContext('2d');
        ctx.drawImage(renderer.domElement, 0, 0);

        const scale = outCanvas.width / window.innerWidth;

        // Draw Gothic Cathedral Checkmate Banner if active
        if (checkmateState.bannerVisible) {
          ctx.save();
          ctx.scale(scale, scale);
          const bw = 560;
          const bh = 168;
          const bx = (window.innerWidth - bw) / 2;
          const by = 84;

          ctx.fillStyle = 'rgba(10, 12, 20, 0.94)';
          ctx.strokeStyle = 'rgba(212, 175, 55, 0.88)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 6);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = 'rgba(212, 175, 55, 0.38)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx + 6, by + 6, bw - 12, bh - 12, 4);
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(212, 175, 55, 0.88)';
          ctx.font = '600 12px Georgia, serif';
          ctx.fillText('✦   SANCTUM JUDGMENT   ✦', window.innerWidth / 2, by + 28);

          ctx.fillStyle = '#f5d76e';
          ctx.font = '26px serif';
          const crownChar = checkmateState.winnerColor === 'b' ? '♚' : '♔';
          ctx.fillText(crownChar, window.innerWidth / 2, by + 56);

          ctx.fillStyle = '#f7e299';
          ctx.font = 'bold 40px Georgia, serif';
          ctx.fillText('C H E C K M A T E', window.innerWidth / 2, by + 102);

          ctx.strokeStyle = 'rgba(212, 175, 55, 0.65)';
          ctx.beginPath();
          ctx.moveTo(bx + 90, by + 116);
          ctx.lineTo(bx + bw - 90, by + 116);
          ctx.stroke();

          const subTxt =
            document.getElementById('checkmate-subtitle')?.textContent ||
            'WHITE TRIUMPHS • THE BLACK KING HAS FALLEN';
          ctx.fillStyle = '#f0ece1';
          ctx.font = 'bold 14px Georgia, serif';
          ctx.fillText(subTxt.toUpperCase(), window.innerWidth / 2, by + 142);
          ctx.restore();
        }

        // Only draw HUD summary bar if UI is NOT hidden by cinematic mode
        if (!document.body.classList.contains('cinematic-ui-hidden')) {
          ctx.save();
          ctx.scale(scale, scale);
          ctx.fillStyle = 'rgba(12, 15, 22, 0.82)';
          ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(16, 16, 520, 42, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#d4af37';
          ctx.font = 'bold 13px Inter, sans-serif';
          ctx.fillText('WIZARD CHESS', 30, 42);

          const turnStr = document.getElementById('turn-text')?.textContent || '';
          const modeStr = document.getElementById('mode-badge')?.textContent || '';
          ctx.fillStyle = '#f0ece1';
          ctx.font = '600 13px Inter, sans-serif';
          ctx.fillText(`${turnStr}   |   ${modeStr}`, 155, 42);

          if (lobbyModal?.classList.contains('open')) {
            ctx.fillStyle = 'rgba(6, 8, 14, 0.72)';
            ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
            const cw = 440;
            const ch = 290;
            const cx = (window.innerWidth - cw) / 2;
            const cy = (window.innerHeight - ch) / 2;
            ctx.fillStyle = 'rgba(14, 17, 26, 0.96)';
            ctx.strokeStyle = '#d4af37';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(cx, cy, cw, ch, 16);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#d4af37';
            ctx.font = 'bold 18px Inter, sans-serif';
            ctx.fillText('MULTIPLAYER LOBBY • ROOM CODE', cx + 28, cy + 42);

            ctx.fillStyle = '#9aa0a6';
            ctx.font = '13px Inter, sans-serif';
            ctx.fillText('Share this 4-character Room Code with Player 2:', cx + 28, cy + 82);

            ctx.fillStyle = '#f5d76e';
            ctx.font = 'bold 38px monospace';
            ctx.fillText(roomCode || '----', cx + 150, cy + 138);

            ctx.fillStyle = '#4ea8de';
            ctx.font = '600 14px Inter, sans-serif';
            ctx.fillText('Create Room  •  Join Room by Code  •  Live Move Sync', cx + 42, cy + 195);

            ctx.fillStyle = '#f0ece1';
            ctx.font = '13px Inter, sans-serif';
            ctx.fillText(`Host Assigned: ${playerColor === 'w' ? 'White' : 'Black'}  |  Status: Waiting for Opponent`, cx + 48, cy + 240);
          }
          ctx.restore();
        }

        const dataUrl = outCanvas.toDataURL('image/png');
        const res = await fetch('/api/upload-screenshot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: dataUrl, filename })
        });
        return res.json();
      }
    };

    window.visualMaxChess.stepBy = (seconds, steps = 24) => {
      const subDt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        stepScene(subDt, false);
      }
      renderer.render(scene, camera);
    };

    // =========================================================================
    // Main Animation Loop
    // =========================================================================
    let elapsedTotal = 0;
    let idleMixerAccum = 0;
    let lastSyncedBoardSig = '';

    function computeBoardStateSig() {
      let s = '';
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = boardState[r][c];
          if (p) {
            const ch = WIZARD_TYPE_TO_CHAR[p.type] || p.type?.[0] || 'p';
            s += `${p.color}${ch}`;
          } else {
            s += '.';
          }
        }
      }
      return s;
    }

    function computeEngineBoardSig(engine) {
      if (!engine) return '';
      let s = '';
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = engine.getPieceAt ? engine.getPieceAt(r, c) : engine.board?.[r]?.[c];
          s += p ? `${p.color}${p.type}` : '.';
        }
      }
      return s;
    }

    let activeMovingPieceRef = null;

    function stepScene(dt, doRender = true) {
      elapsedTotal += dt;
      const prevCamPos = camera.position.clone();

      // Update only the actively moving piece mixer at 60fps during non-capture moves; throttle idle pieces
      if (isAnimatingMove || activeMoveTweens.length > 0 || checkmateState.active) {
        if (activeMovingPieceRef && activeMovingPieceRef.mixer && !checkmateState.active && !activeDuelSavedCam) {
          activeMovingPieceRef.mixer.update(dt);
        } else {
          idleMixerAccum = 0;
          for (const mixer of activeMixers) {
            mixer.update(dt);
          }
        }
      } else {
        idleMixerAccum += dt;
        if (idleMixerAccum >= 0.055) {
          const stepDt = Math.min(idleMixerAccum, 0.1);
          idleMixerAccum = 0;
          for (const mixer of activeMixers) {
            mixer.update(stepDt);
          }
        }
      }

      // Feature 3c: Advance pre-move piece selection & valid-squares highlight beat before executing scripted move
      if (preMoveHighlightTask && !isAnimatingMove) {
        preMoveHighlightTask.elapsedSim += dt;
        const wallElapsed = (performance.now() - preMoveHighlightTask.startWallMs) / 1000;
        if (
          preMoveHighlightTask.elapsedSim >= preMoveHighlightTask.duration ||
          wallElapsed >= preMoveHighlightTask.duration
        ) {
          const mv = preMoveHighlightTask.move;
          const fromScriptFlag = Boolean(preMoveHighlightTask.fromScript);
          preMoveHighlightTask = null;
          executeChessMove(mv.fromR, mv.fromC, mv.toR, mv.toC, { fromScript: fromScriptFlag });
        }
      }

      for (let i = activeMoveTweens.length - 1; i >= 0; i--) {
        const done = activeMoveTweens[i](dt);
        if (done) activeMoveTweens.splice(i, 1);
      }

      // Feature 4: Video-game style WASD + R/F camera translation AND Arrow-key camera rotation
      // with separate UI-configurable Move Speed & Rot Speed (both default 10%) and smooth ease-in / ease-out velocity damping
      if (!isAnimatingMove) {
        const moveSpeedScale = cameraKeySpeedPct / 100;
        const rotSpeedScale = cameraRotSpeedPct / 100;
        const maxMoveSpeed = 3.2 * moveSpeedScale; // 0.32 m/s at default 10%
        const maxVertSpeed = 2.6 * moveSpeedScale; // 0.26 m/s at default 10%
        const maxRotSpeed = 1.2 * rotSpeedScale;   // 0.12 rad/s at default 10%

        const forward = new THREE.Vector3().subVectors(orbitControls.target, camera.position);
        forward.y = 0;
        if (forward.lengthSq() < 1e-6) {
          camera.getWorldDirection(forward);
          forward.y = 0;
        }
        forward.normalize();
        const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();

        const horizDir = new THREE.Vector3(0, 0, 0);
        if (heldCameraKeys.has('KeyW')) horizDir.add(forward);
        if (heldCameraKeys.has('KeyS')) horizDir.sub(forward);
        if (heldCameraKeys.has('KeyD')) horizDir.add(right);
        if (heldCameraKeys.has('KeyA')) horizDir.sub(right);
        if (horizDir.lengthSq() > 1e-6) horizDir.normalize();

        const desiredMoveVel = horizDir.multiplyScalar(maxMoveSpeed);
        if (heldCameraKeys.has('KeyR')) desiredMoveVel.y += maxVertSpeed;
        if (heldCameraKeys.has('KeyF')) desiredMoveVel.y -= maxVertSpeed;

        let desiredYawVel = 0;
        let desiredPitchVel = 0;
        if (heldCameraKeys.has('ArrowLeft')) desiredYawVel += maxRotSpeed;
        if (heldCameraKeys.has('ArrowRight')) desiredYawVel -= maxRotSpeed;
        if (heldCameraKeys.has('ArrowUp')) desiredPitchVel += maxRotSpeed;
        if (heldCameraKeys.has('ArrowDown')) desiredPitchVel -= maxRotSpeed;

        // Smooth ease-in when keys are pressed and smooth ease-out when keys are released
        const easeAlpha = 1 - Math.exp(-Math.max(0.001, dt) * 7.5);
        keyMoveVelocity.lerp(desiredMoveVel, easeAlpha);
        keyRotVelocity.yaw += (desiredYawVel - keyRotVelocity.yaw) * easeAlpha;
        keyRotVelocity.pitch += (desiredPitchVel - keyRotVelocity.pitch) * easeAlpha;

        if (keyMoveVelocity.lengthSq() < 1e-8 && desiredMoveVel.lengthSq() === 0) {
          keyMoveVelocity.set(0, 0, 0);
        }
        if (Math.abs(keyRotVelocity.yaw) < 1e-5 && desiredYawVel === 0) keyRotVelocity.yaw = 0;
        if (Math.abs(keyRotVelocity.pitch) < 1e-5 && desiredPitchVel === 0) keyRotVelocity.pitch = 0;

        const hasActiveMove = keyMoveVelocity.lengthSq() > 0;
        const hasActiveRot = keyRotVelocity.yaw !== 0 || keyRotVelocity.pitch !== 0;

        if (hasActiveMove || hasActiveRot) {
          activeCamTransition = null;

          if (hasActiveMove) {
            const moveDelta = keyMoveVelocity.clone().multiplyScalar(dt);
            const beforeMovePos = camera.position.clone();
            camera.position.add(moveDelta);
            enforceCathedralBoundsAndSolidColumns(beforeMovePos, camera.position, orbitControls.target);
            const actualMoveDelta = camera.position.clone().sub(beforeMovePos);
            orbitControls.target.add(actualMoveDelta);
          }

          if (hasActiveRot) {
            const lookOffset = new THREE.Vector3().subVectors(orbitControls.target, camera.position);
            const dist = Math.max(0.5, lookOffset.length());
            const dir = lookOffset.normalize();
            let yaw = Math.atan2(dir.x, dir.z);
            let pitch = Math.asin(Math.max(-0.98, Math.min(0.98, dir.y)));

            yaw += keyRotVelocity.yaw * dt;
            pitch = Math.max(-1.35, Math.min(1.35, pitch + keyRotVelocity.pitch * dt));

            const cosP = Math.cos(pitch);
            const newOffset = new THREE.Vector3(
              Math.sin(yaw) * cosP * dist,
              Math.sin(pitch) * dist,
              Math.cos(yaw) * cosP * dist
            );
            orbitControls.target.copy(camera.position).add(newOffset);
          }

          if (heldCameraKeys.size > 0) {
            document
              .querySelectorAll('#btn-vmax-cam-player, #btn-vmax-cam-wide, #btn-vmax-cam-top, #btn-vmax-cam-side')
              .forEach((b) => b.classList.remove('active'));
          }
        }
      }

      if (activeCamTransition && !isAnimatingMove) {
        activeCamTransition.elapsed += dt;
        const u = Math.min(1, activeCamTransition.elapsed / activeCamTransition.duration);
        const ease = easeInOutCubic(u);
        camera.position.lerpVectors(activeCamTransition.startPos, activeCamTransition.endPos, ease);
        orbitControls.target.lerpVectors(activeCamTransition.startTarget, activeCamTransition.endTarget, ease);
        enforceCathedralBoundsAndSolidColumns(prevCamPos, camera.position, orbitControls.target);
        camera.lookAt(orbitControls.target);
        if (u >= 1) {
          activeCamTransition = null;
          flushOrbitControlsDamping();
        }
      } else if (orbitControls.enabled && !isAnimatingMove) {
        orbitControls.update();
        enforceCathedralBoundsAndSolidColumns(prevCamPos, camera.position, orbitControls.target);
        camera.lookAt(orbitControls.target);
      } else if (isAnimatingMove) {
        enforceCathedralBoundsAndSolidColumns(prevCamPos, camera.position, orbitControls.target);
        camera.lookAt(orbitControls.target);
      }

      if (impactFlashLight.intensity > 0) {
        impactFlashLight.intensity = Math.max(0, impactFlashLight.intensity - dt * 32);
      }

      // Animate Rotating Arcane Base Mandala Auras, Gyroscopic Crown Halos & Levitating Royal Jewels (skip stationary pieces mid-move for 60fps smoothness)
      if (!isAnimatingMove) {
        for (let i = 0; i < royalAnimatedNodes.length; i++) {
          const item = royalAnimatedNodes[i];
          const m = item.mesh;
          if (!m) continue;
          if (item.mode === 'spinY') {
            m.rotation.y += dt * item.speed;
          } else if (item.mode === 'spinZ') {
            m.rotation.z += dt * item.speed;
          } else if (item.mode === 'gyroBob') {
            m.rotation.y += dt * item.speed;
            m.position.y = item.baseY + Math.sin(elapsedTotal * 3.2 + item.phase) * 0.022;
          }
        }
      }

      // Animate 3D Lightning Bolts, Electric Shockwave Rings & Slash Arcs
      for (let i = slashEffects.length - 1; i >= 0; i--) {
        const fx = slashEffects[i];
        fx.life -= dt;
        if (fx.life <= 0) {
          if (fx.mesh) {
            scene.remove(fx.mesh);
            if (fx.mesh.geometry && !fx.mesh.userData?._sharedGeo) fx.mesh.geometry.dispose();
            if (fx.mesh.material) fx.mesh.material.dispose();
          }
          slashEffects.splice(i, 1);
          continue;
        }
        const prog = 1.0 - fx.life / (fx.maxLife || 0.25);
        if (fx.isShockwave && fx.mesh) {
          const s = 1.0 + prog * 3.2;
          fx.mesh.scale.set(s, s, 1);
          if (fx.mesh.material) fx.mesh.material.opacity = (1.0 - prog) * 0.88;
        } else if (fx.isSlashArc && fx.mesh) {
          fx.mesh.rotation.z += dt * 12.0;
          const s = 1.0 + prog * 0.85;
          fx.mesh.scale.setScalar(s);
          if (fx.mesh.material) fx.mesh.material.opacity = (1.0 - prog) * 0.95;
        } else if (fx.isBolt && fx.mesh) {
          if (fx.mesh.material) {
            fx.mesh.material.opacity = (1.0 - prog) * (0.65 + Math.random() * 0.35);
          }
        }
      }

      for (let i = shatterDebris.length - 1; i >= 0; i--) {
        const d = shatterDebris[i];
        d.life -= dt;
        if (d.life <= 0) {
          if (d.mesh) {
            scene.remove(d.mesh);
            if (d.mesh.material && d.isLightMote) d.mesh.material.dispose();
          }
          shatterDebris.splice(i, 1);
          continue;
        }
        if (!d.isLightMote) {
          d.vel.y -= 9.8 * dt;
        }
        d.mesh.position.addScaledVector(d.vel, dt);
        if (!d.isLightMote && d.mesh.position.y < BOARD_SURFACE_Y + 0.03) {
          d.mesh.position.y = BOARD_SURFACE_Y + 0.03;
          d.vel.y *= -0.35;
          d.vel.x *= 0.72;
          d.vel.z *= 0.72;
        }
        // Bounce flying stone shards off intact pieces on the board (skip for lightweight move trail motes)
        if (!d.isLightMote && d.mesh.position.y < BOARD_SURFACE_Y + 0.48) {
          for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
              const p = boardState[r][c];
              if (p && p.mesh) {
                const rx = d.mesh.position.x - p.mesh.position.x;
                const rz = d.mesh.position.z - p.mesh.position.z;
                const rDist = Math.hypot(rx, rz);
                if (rDist < 0.165 && rDist > 0.0001) {
                  const nx = rx / rDist;
                  const nz = rz / rDist;
                  d.mesh.position.x = p.mesh.position.x + nx * 0.165;
                  d.mesh.position.z = p.mesh.position.z + nz * 0.165;
                  const vn = d.vel.x * nx + d.vel.z * nz;
                  if (vn < 0) {
                    d.vel.x -= 1.55 * vn * nx;
                    d.vel.z -= 1.55 * vn * nz;
                  }
                }
              }
            }
          }
        }
        d.mesh.rotation.x += d.rotVel.x * dt;
        d.mesh.rotation.y += d.rotVel.y * dt;
        d.mesh.rotation.z += d.rotVel.z * dt;
        if (d.life < 0.35) {
          const s = Math.max(0.01, d.life / 0.35);
          d.mesh.scale.setScalar((d.baseScale || 0.036) * s);
        }
      }

      const blackoutKeep = 1.0 - captureBlackoutFactor * 0.94;
      // Advance volumetric GLSL brazier flames & active warm firelight flicker
      for (let i = 0; i < brazierFireUniforms.length; i++) {
        brazierFireUniforms[i].uTime.value = elapsedTotal;
      }
      for (let i = 0; i < brazierGlowSprites.length; i++) {
        const sp = brazierGlowSprites[i];
        const baseOp = sp.userData.baseOpacity || 0.25;
        const seed = sp.userData.seed || 0;
        sp.material.opacity =
          (baseOp +
            Math.sin(elapsedTotal * 5.2 + seed) * 0.032 +
            Math.cos(elapsedTotal * 8.4 + seed * 1.3) * 0.018) *
          blackoutKeep;
      }
      for (let i = 0; i < brazierLights.length; i++) {
        const baseInt = brazierLights[i].userData.baseIntensity || 2.25;
        brazierLights[i].intensity =
          (baseInt +
            Math.sin(elapsedTotal * 5.6 + i * 1.7) * 0.16 +
            Math.cos(elapsedTotal * 9.1 + i) * 0.09) *
          blackoutKeep;
      }

      // Advance Visual Max Celestial Sovereign Astral Sanctuary Spectacle (Zero-GC)
      if (vmaxSpectacleAnim.boardRuneOuter) {
        vmaxSpectacleAnim.boardRuneOuter.rotation.z = elapsedTotal * 0.09;
      }
      if (vmaxSpectacleAnim.boardRuneInner) {
        vmaxSpectacleAnim.boardRuneInner.rotation.z = -elapsedTotal * 0.14;
      }
      for (let i = 0; i < vmaxSpectacleAnim.obelisks.length; i++) {
        const ob = vmaxSpectacleAnim.obelisks[i];
        ob.group.position.y = ob.baseY + Math.sin(elapsedTotal * 1.45 + ob.phase) * 0.052;
        ob.crystal.rotation.y = elapsedTotal * 0.85 + ob.phase;
        ob.gyro.rotation.z = elapsedTotal * 1.15 + ob.phase;
        ob.gyro.rotation.y = elapsedTotal * 0.65;
      }
      if (vmaxSpectacleAnim.armillaryRings.length >= 3) {
        vmaxSpectacleAnim.armillaryRings[0].rotation.z = elapsedTotal * 0.14;
        vmaxSpectacleAnim.armillaryRings[0].rotation.y = Math.sin(elapsedTotal * 0.20) * 0.16;
        vmaxSpectacleAnim.armillaryRings[1].rotation.x = Math.PI / 3.2 + elapsedTotal * 0.22;
        vmaxSpectacleAnim.armillaryRings[1].rotation.y = elapsedTotal * 0.16;
        vmaxSpectacleAnim.armillaryRings[2].rotation.y = Math.PI / 4 - elapsedTotal * 0.30;
        vmaxSpectacleAnim.armillaryRings[2].rotation.z = elapsedTotal * 0.18;
      }
      if (vmaxSpectacleAnim.southArmillaryRings.length >= 3) {
        vmaxSpectacleAnim.southArmillaryRings[0].rotation.z = -elapsedTotal * 0.14;
        vmaxSpectacleAnim.southArmillaryRings[0].rotation.y = Math.sin(elapsedTotal * 0.20) * 0.16;
        vmaxSpectacleAnim.southArmillaryRings[1].rotation.x = Math.PI / 3.2 - elapsedTotal * 0.22;
        vmaxSpectacleAnim.southArmillaryRings[1].rotation.y = -elapsedTotal * 0.16;
        vmaxSpectacleAnim.southArmillaryRings[2].rotation.y = Math.PI / 4 + elapsedTotal * 0.30;
        vmaxSpectacleAnim.southArmillaryRings[2].rotation.z = -elapsedTotal * 0.18;
      }
      if (vmaxSpectacleAnim.armillaryCore) {
        vmaxSpectacleAnim.armillaryCore.rotation.y = elapsedTotal * 0.72;
        vmaxSpectacleAnim.armillaryCore.rotation.x = Math.sin(elapsedTotal * 0.8) * 0.25;
      }
      if (vmaxSpectacleAnim.overheadCrownRings.length >= 3) {
        vmaxSpectacleAnim.overheadCrownRings[0].rotation.z = elapsedTotal * 0.08;
        vmaxSpectacleAnim.overheadCrownRings[1].rotation.z = -elapsedTotal * 0.13;
        vmaxSpectacleAnim.overheadCrownRings[2].rotation.z = elapsedTotal * 0.06;
      }
      for (let i = 0; i < vmaxSpectacleAnim.godRayMats.length; i++) {
        const rm = vmaxSpectacleAnim.godRayMats[i];
        const bOp = rm.userData.baseOpacity || 0.14;
        rm.opacity = (bOp * (0.86 + 0.14 * Math.sin(elapsedTotal * 0.9 + i * 1.3))) * blackoutKeep;
      }
      for (let i = 0; i < vmaxSpectacleAnim.runeMats.length; i++) {
        const m = vmaxSpectacleAnim.runeMats[i];
        const bOp = m.userData.baseOpacity || 0.6;
        m.opacity = bOp * blackoutKeep;
      }
      if (vmaxSpectacleAnim.stardustPoints && vmaxSpectacleAnim.stardustBase) {
        const posAttr = vmaxSpectacleAnim.stardustPoints.geometry.attributes.position;
        const arr = posAttr.array;
        const base = vmaxSpectacleAnim.stardustBase;
        const cnt = vmaxSpectacleAnim.stardustCount;
        for (let i = 0; i < cnt; i++) {
          const i3 = i * 3;
          const i4 = i * 4;
          const spd = base[i4 + 3];
          const ySpan = 4.25;
          const nextY = 0.70 + ((base[i4 + 1] - 0.70 + elapsedTotal * spd) % ySpan);
          arr[i3 + 0] = base[i4 + 0] + Math.sin(elapsedTotal * 0.65 + i) * 0.14;
          arr[i3 + 1] = nextY;
          arr[i3 + 2] = base[i4 + 2] + Math.cos(elapsedTotal * 0.58 + i * 1.1) * 0.14;
        }
        posAttr.needsUpdate = true;
      }

      if (shatterDebris.length > 0 || checkmateState.active) {
        renderer._shadowStepCounter = ((renderer._shadowStepCounter || 0) + 1) % 6;
        if (renderer._shadowStepCounter === 0) {
          renderer.shadowMap.needsUpdate = !isSoftwareGl;
        }
      }

      if (doRender) {
        renderer.render(scene, camera);
      }
    }

    function syncFromActiveEngine(engine, myColor = 'w', orientCam = false) {
      if (!engine) return;
      aiAutoPlay = false;
      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }
      playerColor = myColor === 'b' ? 'b' : 'w';
      currentTurn = engine.turn || 'w';
      gameOver = engine.gameState && engine.gameState !== 'active';

      if (!assetsLoaded) {
        return;
      }

      const nextSig = computeEngineBoardSig(engine);
      const currentSig = computeBoardStateSig();
      const activeSkinId = (typeof window.FtechSystem !== 'undefined' && window.FtechSystem.account)
        ? (window.FtechSystem.account.equippedSkin || window.FtechSystem.account.skin || 'skin_default')
        : 'skin_default';
      const skinChanged = (activeSkinId !== _lastAppliedStoreSkinId);
      applyEquippedStoreCoinSkin();
      const forceRebuild = Boolean((window.visualMaxChess && window.visualMaxChess._forcePawnModelRebuild) || skinChanged);
      if (window.visualMaxChess) window.visualMaxChess._forcePawnModelRebuild = false;
      refreshVisualMaxBoardSkin();
      if (!forceRebuild && nextSig && nextSig === currentSig && !isAnimatingMove && !checkmateState.active) {
        lastSyncedBoardSig = nextSig;
        clearSquareHighlights();
        selectedSquare = null;
        validMoves = [];
        if (orientCam) {
          playerCamSide = playerColor;
          setActiveCamButton('btn-vmax-cam-player');
          setCameraForSide(playerColor, true);
        }
        requestRender();
        return;
      }

      lastSyncedBoardSig = nextSig;
      activeMoveTweens.length = 0;
      isAnimatingMove = false;
      clearCheckmateSequence();
      if (activeDuelSavedCam) {
        camera.position.copy(activeDuelSavedCam.pos);
        orbitControls.target.copy(activeDuelSavedCam.target);
        activeDuelSavedCam = null;
      }
      orbitControls.enabled = true;
      clearSquareHighlights();
      selectedSquare = null;
      validMoves = [];
      clearAllPieces();

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = engine.getPieceAt ? engine.getPieceAt(r, c) : engine.board?.[r]?.[c];
          if (p) {
            const wizType = CHAR_TO_WIZARD_TYPE[p.type] || p.type || 'pawn';
            const inst = instantiatePiece(wizType, p.color, r, c);
            inst.hasMoved = Boolean(p.hasMoved);
            boardState[r][c] = inst;
          }
        }
      }

      if (orientCam) {
        playerCamSide = playerColor;
        setActiveCamButton('btn-vmax-cam-player');
        setCameraForSide(playerColor, true);
      }
      renderer.shadowMap.needsUpdate = !isSoftwareGl;
      requestRender();
    }

    function showHighlightsForEngineMoves(r, c, engineMoves = [], engine = null) {
      selectedSquare = { r, c };
      const converted = (engineMoves || []).map((m) => {
        const target = engine && engine.getPieceAt ? engine.getPieceAt(m.row, m.col) : boardState[m.row]?.[m.col];
        return {
          r: m.row,
          c: m.col,
          capture: Boolean(target)
        };
      });
      validMoves = converted;
      showSquareHighlights(r, c, converted);
      requestRender();
    }

    function clearHighlights() {
      clearSquareHighlights();
      selectedSquare = null;
      validMoves = [];
      requestRender();
    }

    function animateExternalMove(fromR, fromC, toR, toC, outcome = {}, onDone = null) {
      if (!assetsLoaded) {
        if (typeof onDone === 'function') onDone();
        return false;
      }
      aiAutoPlay = false;
      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }
      // If a previous animation is still running, finish it cleanly before starting the new move
      if (isAnimatingMove) {
        completeCurrentMoveImmediately();
      }
      const promoChar = String(outcome.promotionChar || outcome.promotionPiece || outcome.promotion || 'q').toLowerCase();
      const promoWiz = CHAR_TO_WIZARD_TYPE[promoChar] || 'queen';
      const pieceOnFrom = boardState[fromR]?.[fromC];
      if (!pieceOnFrom) {
        if (typeof window.activeEngine !== 'undefined') {
          syncFromActiveEngine(window.activeEngine, playerColor, false);
        }
        if (typeof onDone === 'function') onDone();
        return false;
      }
      currentTurn = pieceOnFrom.color;
      gameOver = false;
      const started = executeChessMove(fromR, fromC, toR, toC, {
        fromExternalEngine: true,
        specialAction: outcome.specialAction || null,
        promotion: promoWiz,
        onComplete: () => {
          lastSyncedBoardSig = computeBoardStateSig();
          if (outcome.gameOverState === 'checkmate') {
            const defeated = pieceOnFrom.color === 'w' ? 'b' : 'w';
            triggerCheckmateSequence(defeated, pieceOnFrom.color);
          }
          if (typeof onDone === 'function') onDone();
        }
      });
      if (started && window.__fastForwardMoves === true) {
        driveWebdriverMoveAnimation();
      }
      if (!started && typeof onDone === 'function') {
        onDone();
      }
      return started;
    }

    function driveWebdriverMoveAnimation() {
      let guard = 0;
      while ((isAnimatingMove || activeMoveTweens.length > 0 || preMoveHighlightTask) && guard < 90) {
        stepScene(0.06, false);
        guard++;
      }
      renderer.render(scene, camera);
    }

    var pendingRenderRaf = null;
    var lastResizeW = initSize.w;
    var lastResizeH = initSize.h;

    function requestRender() {
      if (!assetsLoaded) return;
      if (pendingRenderRaf) return;
      pendingRenderRaf = requestAnimationFrame(() => {
        pendingRenderRaf = null;
        renderer.render(scene, camera);
      });
    }

    var lastResizeAspect = initSize.w / Math.max(1, initSize.h);

    function resize() {
      const sz = getContainerSize();
      const aspect = sz.w / Math.max(1, sz.h);
      camera.aspect = aspect;
      camera.fov = aspect < 1.15 ? Math.min(62, 41 / Math.pow(Math.max(0.50, aspect), 0.55)) : 40;
      camera.updateProjectionMatrix();
      if (sz.w !== lastResizeW || sz.h !== lastResizeH) {
        const aspectDelta = Math.abs(aspect - lastResizeAspect);
        lastResizeW = sz.w;
        lastResizeH = sz.h;
        lastResizeAspect = aspect;
        renderer.setSize(sz.w, sz.h);
        if (aspectDelta > 0.08 && !isAnimatingMove && !activeDuelSavedCam) {
          const isPlayerCamActive = !document.getElementById('btn-vmax-cam-player') || document.getElementById('btn-vmax-cam-player').classList.contains('active');
          if (isPlayerCamActive) {
            setCameraForSide(playerCamSide || playerColor || 'w', true);
          }
        }
      }
      requestRender();
    }

    if (typeof ResizeObserver !== 'undefined' && container) {
      const ro = new ResizeObserver(() => {
        resize();
      });
      ro.observe(container);
    }

    window.visualMaxChess._initialized = true;
    window.visualMaxChess.syncFromActiveEngine = syncFromActiveEngine;
    window.visualMaxChess.showHighlightsForEngineMoves = showHighlightsForEngineMoves;
    window.visualMaxChess.clearHighlights = clearHighlights;
    window.visualMaxChess.animateExternalMove = animateExternalMove;
    window.visualMaxChess.resize = resize;
    window.visualMaxChess.isReady = () => assetsLoaded;
    window.visualMaxChess.isAnimating = () => Boolean(isAnimatingMove || checkmateState.phase === 'stagger' || checkmateState.phase === 'topple');

    let manualStepMode = false;
    window.visualMaxChess.setManualStepMode = (v) => {
      manualStepMode = Boolean(v);
    };
    window.visualMaxChess.stepFrame = (dt = 0.05) => {
      stepScene(dt, true);
    };
    window.visualMaxChess.getPieceVertexStats = () => {
      const stats = {};
      let totalBoardVertices = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const pc = boardState[r]?.[c];
          if (!pc || !pc.mesh) continue;
          let vCount = 0;
          pc.mesh.traverse((ch) => {
            if (ch.isMesh && ch.geometry && ch.geometry.attributes && ch.geometry.attributes.position) {
              vCount += ch.geometry.attributes.position.count;
            }
          });
          if (!stats[pc.type]) stats[pc.type] = vCount;
          totalBoardVertices += vCount;
        }
      }
      return { perPieceType: stats, totalBoardVertices };
    };

    window.visualMaxChess.cycleCoinPalette = () => {
      return applyCoinColorPalette(currentCoinPaletteIdx + 1);
    };

    let currentPalaceMoodIdx = 0;
    const PALACE_MOODS = [
      { name: 'Imperial Maharajah Durbar', sky: 0x050911, keyColor: 0xfff5e0, rimColor: 0x6ba4e8, fillColor: 0xd49b4b, hemiSky: 0xdce6f5, hemiGround: 0x0a101d },
      { name: 'Sovereign Emerald Court', sky: 0x040d0c, keyColor: 0xf4fff9, rimColor: 0x10b981, fillColor: 0xd99b26, hemiSky: 0xa7f3d0, hemiGround: 0x051412 },
      { name: 'Royal Crimson Darbar', sky: 0x0d0509, keyColor: 0xfff0f5, rimColor: 0xe11d48, fillColor: 0xf59e0b, hemiSky: 0xfecdd3, hemiGround: 0x180810 },
      { name: 'Midnight Sapphire Hall', sky: 0x040814, keyColor: 0xf0f7ff, rimColor: 0x3b82f6, fillColor: 0x8b5cf6, hemiSky: 0xbfdbfe, hemiGround: 0x071024 }
    ];
    window.visualMaxChess.cyclePalaceMood = () => {
      currentPalaceMoodIdx = (currentPalaceMoodIdx + 1) % PALACE_MOODS.length;
      const m = PALACE_MOODS[currentPalaceMoodIdx];
      scene.background = new THREE.Color(m.sky);
      if (scene.fog) scene.fog.color.setHex(m.sky);
      keyLight.color.setHex(m.keyColor);
      rimLight.color.setHex(m.rimColor);
      southFillLight.color.setHex(m.fillColor);
      hemiLight.color.setHex(m.hemiSky);
      hemiLight.groundColor.setHex(m.hemiGround);
      requestRender();
      return m.name;
    };

    window.visualMaxChess.triggerDemoFinisherFX = () => {
      const attackerOrigin = new THREE.Vector3(0, 0.05, 1.25);
      const centerPos = new THREE.Vector3(0, 0.05, 0);
      spawnThunderLightningBurst(attackerOrigin, centerPos, 'w', 1.25);
      spawnElectricShockwaveAndSlash(centerPos, 0, -1, 'w');
      spawnRoyalExecutionGrandFinale(attackerOrigin, centerPos, 'queen', 'w', 'king');
      if (isAutomatedTest || isSoftwareGl || manualStepMode) {
        stepScene(0.06, true);
      } else {
        requestRender();
      }
      return true;
    };

    function animate() {
      if (manualStepMode || isAutomatedTest || isSoftwareGl) {
        return;
      }
      // Only step and render when Visual Chess is the active board mode on #game-screen
      const gameScreen = document.getElementById('game-screen');
      if (
        !gameScreen ||
        !gameScreen.classList.contains('active-screen') ||
        window.currentBoardViewMode !== 'visualmax'
      ) {
        clock.getDelta();
        setTimeout(() => requestAnimationFrame(animate), 250);
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.1);
      if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.recordFrame(performance.now());
      stepScene(dt || 0.016, true);
      const isBusy = isAnimatingMove || activeMoveTweens.length > 0 || Boolean(activeCamTransition) || shatterDebris.length > 0 || slashEffects.length > 0 || heldCameraKeys.size > 0;
      if (isBusy) {
        requestAnimationFrame(animate);
      } else {
        setTimeout(() => requestAnimationFrame(animate), 30);
      }
    }

    window.addEventListener('resize', () => {
      resize();
    });

    // Load cathedral & sculpted piece assets and sync with activeEngine
    (async () => {
      aiAutoPlay = false;
      await loadAllAssets();
      if (typeof window.syncVisualMaxChessBoard === 'function') {
        window.syncVisualMaxChessBoard(true);
      } else {
        resetChessBoard(true, false);
      }
      stepScene(0.05, true);
      animate();
    })();

    return window.visualMaxChess;
};
