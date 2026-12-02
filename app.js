// =========================================================================
// NEUROSCOPE 3D: Architettura Integrata delle 4 Schermate Didattiche
// =========================================================================

// Utility sicurezza WebGL / offline
function hasThree3D() {
  return typeof THREE !== 'undefined';
}

function makeVec3(x, y, z) {
  return hasThree3D() ? new THREE.Vector3(x, y, z) : { x, y, z };
}

function renderWebGLFallback(container, label) {
  if (!container) return;
  container.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;min-height:280px;padding:1.5rem;text-align:center;color:#94a3b8;gap:0.6rem;">
      <div style="font-size:2rem;" aria-hidden="true">🖥️</div>
      <strong style="color:#f8fafc;">Vista 3D (${label}) non disponibile</strong>
      <p style="max-width:360px;font-size:0.88rem;line-height:1.45;">Questo browser o dispositivo non supporta WebGL oppure la libreria 3D non è disponibile. Puoi comunque usare tutti i controlli, le schede interattive, il laboratorio RLHF e il quiz!</p>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isTabActive(tabId) {
  if (document.hidden) return false;
  const el = document.getElementById(tabId);
  return Boolean(el && el.classList.contains('active'));
}

const prefersReducedMotionQuery = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false };

// Gestione Navigazione a Schede
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    // Ferma eventuali timer automatici della scheda Allenamento
    if (typeof trainingAutoTimer !== 'undefined' && trainingAutoTimer) {
      clearInterval(trainingAutoTimer);
      trainingAutoTimer = null;
    }

    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    const targetId = btn.dataset.tab;
    document.getElementById(targetId).classList.add('active');

    // Notifica i motori 3D e inizializza le scene al primo accesso
    setTimeout(() => {
      onWindowResize();
      if (targetId === 'tab-semantic-map' && !mapSceneInitialized) initMapScene();
      if (targetId === 'tab-learning' && !trainingSceneInitialized) initTrainingScene();
      if (targetId === 'tab-orchestra' && !orchestraSceneInitialized) initOrchestraScene();
    }, 50);
  });
});


// =========================================================================
// 1. I NEURONI DETECTIVE: 3 MESTIERI A CONFRONTO (Cibo, Cuccioli, Spazio)
// =========================================================================

const detectivePresets = {
  food: {
    icon: '🍕',
    title: 'Neurone Specialista in "Cibo & Cucina"',
    desc: 'Questo neurone è sintonizzato per riconoscere se un dato in arrivo appartiene al mondo del mangiare.',
    meterLabel: 'Vicinanza Semantica al Cibo',
    sensorLabels: {
      s1: '🌿 Canale A: È commestibile?',
      s2: '🍽️ Canale B: Sta a tavola / in cucina?',
      s3: '⚡ Canale C: Dona nutrimento ed energia?'
    },
    levels: {
      total: {
        word: 'Pizza 🍕',
        badge: '1. Associazione Totale',
        score: 1.0,
        sensors: {
          s1: { text: 'SÌ (100%)', class: 'yes' },
          s2: { text: 'SÌ (100%)', class: 'yes' },
          s3: { text: 'SÌ (100%)', class: 'yes' }
        },
        activeDendrites: [0, 1, 2, 3],
        reason: 'Alimento gustoso e completo: è commestibile, si trova a tavola e dona nutrimento.',
        narrative: 'Tutti e 3 i sensori d\'ingresso confermano le caratteristiche del cibo. I canali azzurri pompano carica, il nucleo dorato raggiunge il 100% e <strong>il tubo di uscita a destra spara una scarica verde smeraldo viva</strong>: decisione positiva trasmessa!'
      },
      partial: {
        word: 'Forchetta 🍴',
        badge: '2. Associazione Parziale',
        score: 0.55,
        sensors: {
          s1: { text: 'NO (0%)', class: 'no' },
          s2: { text: 'SÌ (100%)', class: 'yes' },
          s3: { text: 'NO (0%)', class: 'no' }
        },
        activeDendrites: [1],
        reason: 'Sta sul tavolo e serve per mangiare, ma non è cibo e non nutre!',
        narrative: '<strong>Un solo canale d\'ingresso su tre si accende</strong> (la forchetta sta a tavola, ma non è commestibile né nutre). Il nucleo riceve mezza carica (Oro tiepido) e <strong>il tubo di uscita a destra si accende solo a metà potenza</strong>, segnalando un legame parziale di contesto.'
      },
      none: {
        word: 'Galassia 🌌',
        badge: '3. Differenza Totale',
        score: 0.0,
        sensors: {
          s1: { text: 'NO (0%)', class: 'no' },
          s2: { text: 'NO (0%)', class: 'no' },
          s3: { text: 'NO (0%)', class: 'no' }
        },
        activeDendrites: [],
        reason: 'Il cosmo profondo non ha alcuna parentela con l\'alimentazione.',
        narrative: 'Nessun sensore d\'ingresso rileva caratteristiche del cibo: tutti i canali azzurri restano spenti. Il nucleo non riceve energia e <strong>il tubo di uscita a destra diventa TOTALMENTE NERO e opaco</strong>. Zero corrente: circuito interrotto!'
      }
    }
  },
  animals: {
    icon: '🐶',
    title: 'Neurone Specialista in "Cuccioli & Animali"',
    desc: 'Questo neurone è addestrato per scoprire se ciò che incontra è un fedele animale a quattro zampe o un essere vivente.',
    meterLabel: 'Vicinanza Semantica agli Animali',
    sensorLabels: {
      s1: '🐾 Canale A: È un essere vivente che respira?',
      s2: '🦮 Canale B: Ha pelo, zampe e si muove da solo?',
      s3: '❤️ Canale C: Ha bisogno di cibo e affetto?'
    },
    levels: {
      total: {
        word: 'Cane 🐶',
        badge: '1. Associazione Totale',
        score: 1.0,
        sensors: {
          s1: { text: 'SÌ (100%)', class: 'yes' },
          s2: { text: 'SÌ (100%)', class: 'yes' },
          s3: { text: 'SÌ (100%)', class: 'yes' }
        },
        activeDendrites: [0, 1, 2, 3],
        reason: 'Un vero cucciolo: respira, cammina su quattro zampe e cerca coccole!',
        narrative: 'Tutti i dendriti d\'ingresso si illuminano! Il nucleo si riempie di luce dorata ed emette una forte scarica verde: <strong>«Questo è un animale al 100%!»</strong>'
      },
      partial: {
        word: 'Peluche 🧸',
        badge: '2. Associazione Parziale',
        score: 0.50,
        sensors: {
          s1: { text: 'NO (0%)', class: 'no' },
          s2: { text: 'SÌ (100%)', class: 'yes' },
          s3: { text: 'NO (0%)', class: 'no' }
        },
        activeDendrites: [1],
        reason: 'Ha il pelo morbido e la forma di un orsetto, ma è un giocattolo: non è vivo né mangia!',
        narrative: 'Solo il sensore dell\'aspetto si accende. Il neurone capisce che è una somiglianza solo esteriore: l\'uscita si illumina solo a metà (luce ambrata).'
      },
      none: {
        word: 'Bicicletta 🚲',
        badge: '3. Differenza Totale',
        score: 0.0,
        sensors: {
          s1: { text: 'NO (0%)', class: 'no' },
          s2: { text: 'NO (0%)', class: 'no' },
          s3: { text: 'NO (0%)', class: 'no' }
        },
        activeDendrites: [],
        reason: 'Un veicolo a due ruote di metallo non ha alcuna caratteristica animale.',
        narrative: 'Nessun indizio vivente! I canali d\'ingresso restano spenti e il tubo d\'uscita diventa completamente nero: zero parentela col regno animale.'
      }
    }
  },
  space: {
    icon: '🚀',
    title: 'Neurone Specialista in "Esplorazione Spaziale"',
    desc: 'Questo neurone cerca veicoli e tecnologie capaci di volare oltre l\'atmosfera della Terra verso le stelle.',
    meterLabel: 'Vicinanza Semantica allo Spazio',
    sensorLabels: {
      s1: '🌌 Canale A: Viaggia nello spazio profondo?',
      s2: '🔥 Canale B: Ha motori potenti per vincere la gravità?',
      s3: '🌤️ Canale C: Si alza in volo nel cielo?'
    },
    levels: {
      total: {
        word: 'Razzo 🚀',
        badge: '1. Associazione Totale',
        score: 1.0,
        sensors: {
          s1: { text: 'SÌ (100%)', class: 'yes' },
          s2: { text: 'SÌ (100%)', class: 'yes' },
          s3: { text: 'SÌ (100%)', class: 'yes' }
        },
        activeDendrites: [0, 1, 2, 3],
        reason: 'Veicolo spaziale per eccellenza: motori a razzo fiammeggianti e rotta interplanetaria!',
        narrative: 'Tripla conferma da tutti i dendriti! Il nucleo si carica al massimo e spara un fascio verde splendente: rotta per le stelle agganciata!'
      },
      partial: {
        word: 'Aquilone 🪁',
        badge: '2. Associazione Parziale',
        score: 0.50,
        sensors: {
          s1: { text: 'NO (0%)', class: 'no' },
          s2: { text: 'NO (0%)', class: 'no' },
          s3: { text: 'SÌ (100%)', class: 'yes' }
        },
        activeDendrites: [2],
        reason: 'Vola alto nell\'aria grazie al vento, ma non può uscire dall\'atmosfera né ha motori!',
        narrative: 'L\'aquilone vola nel cielo terrestre ma non può arrivare nello spazio. Il neurone riconosce il volo ma capisce il limite: uscita a mezza luce.'
      },
      none: {
        word: 'Mela 🍏',
        badge: '3. Differenza Totale',
        score: 0.0,
        sensors: {
          s1: { text: 'NO (0%)', class: 'no' },
          s2: { text: 'NO (0%)', class: 'no' },
          s3: { text: 'NO (0%)', class: 'no' }
        },
        activeDendrites: [],
        reason: 'Un frutto della terra saporito, senza alcuna parentela con l\'astronautica.',
        narrative: 'Nessun segnale di propulsione né di orbita: il neurone spegne tutti i canali, il nucleo resta al buio e l\'assone è totalmente spento.'
      }
    }
  }
};

let currentDetectiveKey = 'food';
let currentFoodLevel = 'total'; // 'total' | 'partial' | 'none'

let nScene, nCamera, nRenderer;
let neuronGroup; // Gruppo per centratura 3D perfetta
let neuronCore, coreGlowMesh, axonMesh;
let dendriteMeshes = [];
let particlesMesh, particlePositions, particleSpeeds;
const PARTICLE_COUNT = 150;
let nMouseIsDown = false, nPrevMouseX = 0, nPrevMouseY = 0;
let nTargetRotX = 0.15, nTargetRotY = 0.35;
let nCurrentRotX = 0.15, nCurrentRotY = 0.35;
let neuronCurrentEnergy = 1.0;

function initNeuron3D() {
  const container = document.getElementById('canvas3d-container');
  if (!container) return;

  if (!hasThree3D()) {
    renderWebGLFallback(container, 'Neurone 3D');
    setDetectiveStandby();
    initDetectiveEvents();
    return;
  }

  const w = container.clientWidth || 600;
  const h = container.clientHeight || 500;

  try {
    nRenderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (err) {
    console.warn('WebGL non disponibile per il Neurone 3D:', err);
    renderWebGLFallback(container, 'Neurone 3D');
    setDetectiveStandby();
    initDetectiveEvents();
    return;
  }

  nScene = new THREE.Scene();
  nScene.background = new THREE.Color(0x03050a);

  nCamera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  nCamera.position.set(0, 0, 14.5);

  nRenderer.setSize(w, h, false);
  nRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(nRenderer.domElement);

  // Luci
  const ambLight = new THREE.AmbientLight(0xffffff, 0.5);
  nScene.add(ambLight);
  const pointLight = new THREE.PointLight(0xffffff, 1.8, 25);
  pointLight.position.set(5, 5, 5);
  nScene.add(pointLight);

  // GRUPPO DEL NEURONE: CENTRATURA VISIVA PRECISA (Y: -0.4)
  // Il canvas ora si estende per l'intera altezza del card, ponendo il nucleo al centro esatto!
  neuronGroup = new THREE.Group();
  neuronGroup.position.set(0, -0.4, 0);
  nScene.add(neuronGroup);

  // 1. INGRESSI (Dendriti a sinistra) -> AZZURRO / CIANO (#38bdf8)
  const dendriteCurves = [
    new THREE.CatmullRomCurve3([ new THREE.Vector3(-6, 3, 1), new THREE.Vector3(-3, 1.5, 0.5), new THREE.Vector3(0, 0, 0) ]),
    new THREE.CatmullRomCurve3([ new THREE.Vector3(-6, -1, 1.5), new THREE.Vector3(-3, -0.5, 0.5), new THREE.Vector3(0, 0, 0) ]),
    new THREE.CatmullRomCurve3([ new THREE.Vector3(-5, 4, -2), new THREE.Vector3(-2.5, 2, -1), new THREE.Vector3(0, 0, 0) ]),
    new THREE.CatmullRomCurve3([ new THREE.Vector3(-5, -4, -1), new THREE.Vector3(-2.5, -2, -0.5), new THREE.Vector3(0, 0, 0) ])
  ];

  dendriteCurves.forEach((curve, idx) => {
    const tubeGeo = new THREE.TubeGeometry(curve, 30, 0.16, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.6,
      roughness: 0.4
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    neuronGroup.add(tube);
    dendriteMeshes.push({ mesh: tube, curve: curve, index: idx });
  });

  // 2. NUCLEO (Soma al centro) -> ORO / AMBRA (#fbbf24)
  const coreGeo = new THREE.SphereGeometry(1.6, 32, 32);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x271e05,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.5,
    roughness: 0.3
  });
  neuronCore = new THREE.Mesh(coreGeo, coreMat);
  neuronGroup.add(neuronCore);

  const glowGeo = new THREE.SphereGeometry(1.9, 16, 16);
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    wireframe: true,
    transparent: true,
    opacity: 0.45
  });
  coreGlowMesh = new THREE.Mesh(glowGeo, glowMat);
  neuronGroup.add(coreGlowMesh);

  // 3. USCITA (Assone a destra) -> VERDE SMERALDO (#34d399) O NERO SPENTO (#000000)
  const axonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(3, 0.4, -0.2),
    new THREE.Vector3(6.5, 0.1, 0)
  ]);
  const axonGeo = new THREE.TubeGeometry(axonCurve, 30, 0.28, 12, false);
  const axonMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x34d399,
    emissiveIntensity: 1.8,
    roughness: 0.2
  });
  axonMesh = new THREE.Mesh(axonGeo, axonMat);
  neuronGroup.add(axonMesh);

  // 4. Particelle d'impulso azzurre lungo gli ingressi
  const pGeo = new THREE.BufferGeometry();
  particlePositions = new Float32Array(PARTICLE_COUNT * 3);
  particleSpeeds = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const cIdx = i % dendriteCurves.length;
    const curve = dendriteCurves[cIdx];
    const t = Math.random();
    const pt = curve.getPoint(t);

    particlePositions[i * 3] = pt.x;
    particlePositions[i * 3 + 1] = pt.y;
    particlePositions[i * 3 + 2] = pt.z;

    particleSpeeds.push({
      curve: curve,
      cIdx: cIdx,
      t: t,
      speed: 0.006 + Math.random() * 0.008
    });
  }

  pGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x38bdf8,
    size: 0.22,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending
  });
  particlesMesh = new THREE.Points(pGeo, pMat);
  neuronGroup.add(particlesMesh);

  // Eventi Mouse Drag per ruotare la visuale
  container.addEventListener('mousedown', (e) => {
    nMouseIsDown = true;
    nPrevMouseX = e.clientX;
    nPrevMouseY = e.clientY;
  });
  window.addEventListener('mouseup', () => { nMouseIsDown = false; });
  container.addEventListener('mousemove', (e) => {
    if (!nMouseIsDown) return;
    nTargetRotY += (e.clientX - nPrevMouseX) * 0.008;
    nTargetRotX += (e.clientY - nPrevMouseY) * 0.008;
    nPrevMouseX = e.clientX;
    nPrevMouseY = e.clientY;
  });

  animateNeuron();
  setDetectiveStandby();
  initDetectiveEvents();
}

function animateNeuron() {
  requestAnimationFrame(animateNeuron);
  if (!isTabActive('tab-3d-neuron') || !nRenderer) return;

  nCurrentRotX += (nTargetRotX - nCurrentRotX) * 0.08;
  nCurrentRotY += (nTargetRotY - nCurrentRotY) * 0.08;
  neuronGroup.rotation.x = nCurrentRotX;
  neuronGroup.rotation.y = nCurrentRotY;

  const reduced = prefersReducedMotionQuery.matches;
  const time = Date.now() * 0.002;
  const pulse = reduced ? 1.0 : 1.0 + (Math.sin(time * 3) * 0.08 * neuronCurrentEnergy);
  coreGlowMesh.scale.set(pulse, pulse, pulse);
  if (!reduced) coreGlowMesh.rotation.y += 0.01;

  // Movimento particelle d'ingresso azzurre verso il nucleo
  if (!reduced && particlesMesh.visible) {
    const posArr = particlesMesh.geometry.attributes.position.array;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const pData = particleSpeeds[i];
      pData.t += pData.speed * (0.2 + neuronCurrentEnergy * 1.5);
      if (pData.t > 1.0) pData.t = 0.0;

      const pt = pData.curve.getPoint(pData.t);
      posArr[i * 3] = pt.x;
      posArr[i * 3 + 1] = pt.y;
      posArr[i * 3 + 2] = pt.z;
    }
    particlesMesh.geometry.attributes.position.needsUpdate = true;
  }

  nRenderer.render(nScene, nCamera);
}

// Applica uno dei 3 stati del Neurone Detective selezionato
function applyDetectiveState(levelKey) {
  currentFoodLevel = levelKey;
  const preset = detectivePresets[currentDetectiveKey] || detectivePresets.food;
  const data = preset.levels[levelKey];
  neuronCurrentEnergy = data.score;

  // Aggiorna bottoni attivi nella UI
  document.querySelectorAll('.state-choice-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.level === levelKey);
  });

  // Aggiorna Sensori Dendritici a video
  ['1', '2', '3'].forEach(num => {
    const sEl = document.getElementById(`sensor-${num}-val`);
    const sData = data.sensors[`s${num}`];
    if (sEl && sData) {
      sEl.textContent = sData.text;
      sEl.className = `sensor-val ${sData.class}`;
    }
  });

  // Misuratore percentuale
  const pct = Math.round(data.score * 100);
  const meterPctEl = document.getElementById('meter-percent');
  const meterFillEl = document.getElementById('meter-fill');
  if (meterPctEl) meterPctEl.textContent = `${pct}%`;
  if (meterFillEl) meterFillEl.style.width = `${pct}%`;

  const hudIndicator = document.getElementById('hud-indicator');
  const hudText = document.getElementById('hud-text');
  const expBox = document.getElementById('explanation-box');

  if (levelKey === 'total') {
    // 1. TOTALE (100% Affinità)
    dendriteMeshes.forEach(d => {
      d.mesh.material.emissive.setHex(0x38bdf8);
      d.mesh.material.emissiveIntensity = 0.8;
    });
    if (particlesMesh) particlesMesh.visible = true;

    // Nucleo: Oro splendente
    if (neuronCore) {
      neuronCore.material.color.setHex(0x271e05);
      neuronCore.material.emissive.setHex(0xfbbf24);
      neuronCore.material.emissiveIntensity = 1.8;
    }
    if (coreGlowMesh) {
      coreGlowMesh.material.color.setHex(0xfbbf24);
      coreGlowMesh.visible = true;
    }

    // Tubo di uscita: VERDE SMERALDO BRILLANTE ACCESO AL 100%!
    if (axonMesh) {
      axonMesh.material.color.setHex(0x34d399);
      axonMesh.material.emissive.setHex(0x34d399);
      axonMesh.material.emissiveIntensity = 1.9;
    }

    if (hudIndicator) hudIndicator.className = 'hud-indicator active';
    if (hudText) hudText.textContent = `Uscita: ACCESA AL 100% (Verde Smeraldo)! Segnale approvato.`;

  } else if (levelKey === 'partial') {
    // 2. PARZIALE (~50% Affinità)
    dendriteMeshes.forEach((d, idx) => {
      if (data.activeDendrites && data.activeDendrites.includes(idx)) {
        d.mesh.material.emissive.setHex(0x38bdf8);
        d.mesh.material.emissiveIntensity = 0.7;
      } else {
        d.mesh.material.emissive.setHex(0x000000);
        d.mesh.material.emissiveIntensity = 0.0;
      }
    });
    if (particlesMesh) particlesMesh.visible = true;

    // Nucleo: Oro a mezza potenza
    if (neuronCore) {
      neuronCore.material.color.setHex(0x1a1403);
      neuronCore.material.emissive.setHex(0xfbbf24);
      neuronCore.material.emissiveIntensity = 0.7;
    }
    if (coreGlowMesh) {
      coreGlowMesh.material.color.setHex(0xfbbf24);
      coreGlowMesh.visible = true;
    }

    // Tubo di uscita: Verde tenue / ambra a mezza luce
    if (axonMesh) {
      axonMesh.material.color.setHex(0x064e3b);
      axonMesh.material.emissive.setHex(0x10b981);
      axonMesh.material.emissiveIntensity = 0.4;
    }

    if (hudIndicator) hudIndicator.className = 'hud-indicator partial';
    if (hudText) hudText.textContent = `Uscita: MEZZA POTENZA (~50%). Passa solo un segnale parziale.`;

  } else {
    // 3. ESTRANEO (0% Affinità)
    dendriteMeshes.forEach(d => {
      d.mesh.material.emissive.setHex(0x000000);
      d.mesh.material.emissiveIntensity = 0.0;
    });
    if (particlesMesh) particlesMesh.visible = false;

    // Nucleo: Nero carbone opaco
    if (neuronCore) {
      neuronCore.material.color.setHex(0x090d16);
      neuronCore.material.emissive.setHex(0x000000);
      neuronCore.material.emissiveIntensity = 0.0;
    }
    if (coreGlowMesh) coreGlowMesh.visible = false;

    // Tubo d'uscita: totalmente nero opaco e spento
    if (axonMesh) {
      axonMesh.material.color.setHex(0x090d16);
      axonMesh.material.emissive.setHex(0x000000);
      axonMesh.material.emissiveIntensity = 0.0;
    }

    if (hudIndicator) hudIndicator.className = 'hud-indicator inactive';
    if (hudText) hudText.textContent = `Uscita: TOTALMENTE SPENTA (0%). Circuito interrotto.`;
  }

  // Spiegazione didattica aggiornata
  if (expBox) {
    expBox.innerHTML = `
      <strong>Parola testata: "${data.word}" (${pct}% Affinità)</strong><br>
      ${data.reason}<br><br>
      <em>Cosa vedi nel 3D:</em> ${data.narrative}
    `;
  }
}

// Riporta il Neurone Detective allo stato di riposo neutrale (Standby di scoperta)
function setDetectiveStandby() {
  currentFoodLevel = null;
  neuronCurrentEnergy = 0.0;

  // Rimuovi lo stato attivo da tutti i pulsanti delle 3 opzioni
  document.querySelectorAll('.state-choice-btn').forEach(btn => {
    btn.classList.remove('active');
  });

  // Metti i sensori dendritici in stato di attesa
  ['1', '2', '3'].forEach(num => {
    const sEl = document.getElementById(`sensor-${num}-val`);
    if (sEl) {
      sEl.textContent = 'In attesa... (—)';
      sEl.className = 'sensor-val waiting';
    }
  });

  // Misuratore a 0%
  const meterPctEl = document.getElementById('meter-percent');
  const meterFillEl = document.getElementById('meter-fill');
  if (meterPctEl) meterPctEl.textContent = '0%';
  if (meterFillEl) meterFillEl.style.width = '0%';

  // Stato 3D: Neurone a riposo (calmo, niente particelle eccitate, nucleo blu notte con alone soffuso, assone spento)
  dendriteMeshes.forEach(d => {
    d.mesh.material.emissive.setHex(0x1e293b);
    d.mesh.material.emissiveIntensity = 0.2;
  });
  if (particlesMesh) particlesMesh.visible = false;

  if (neuronCore) {
    neuronCore.material.color.setHex(0x0f172a);
    neuronCore.material.emissive.setHex(0x38bdf8);
    neuronCore.material.emissiveIntensity = 0.35;
  }
  if (coreGlowMesh) {
    coreGlowMesh.material.color.setHex(0x38bdf8);
    coreGlowMesh.visible = true;
    coreGlowMesh.scale.set(1.0, 1.0, 1.0);
  }

  if (axonMesh) {
    axonMesh.material.color.setHex(0x0a0f1d);
    axonMesh.material.emissive.setHex(0x000000);
    axonMesh.material.emissiveIntensity = 0.0;
  }

  const hudIndicator = document.getElementById('hud-indicator');
  const hudText = document.getElementById('hud-text');
  if (hudIndicator) hudIndicator.className = 'hud-indicator standby';
  if (hudText) hudText.textContent = 'Stato Neurone: A RIPOSO — Scegli uno stimolo per iniziare!';

  // Invito didattico alla scoperta autonoma
  const expBox = document.getElementById('explanation-box');
  const p = detectivePresets[currentDetectiveKey] || detectivePresets.food;
  if (expBox) {
    expBox.innerHTML = `
      <div class="discovery-invite">
        <div class="discovery-icon">🔬</div>
        <div class="discovery-content">
          <strong>Il Neurone Detective è pronto e a riposo!</strong>
          <p>In questo momento il neurone è in attesa di dati. Clicca su una delle 3 opzioni qui sopra (<strong>${p.levels.total.word}</strong>, <strong>${p.levels.partial.word}</strong> o <strong>${p.levels.none.word}</strong>) per inviare gli stimoli lungo i dendriti e scoprire in autonomia come reagisce il nucleo e se l'assone decide di accendersi!</p>
        </div>
      </div>
    `;
  }
}

// Cambio mestiere neurone detective
function switchDetective(detectiveKey) {
  currentDetectiveKey = detectiveKey;
  const p = detectivePresets[detectiveKey];
  if (!p) return;

  // Aggiorna pill attiva
  document.querySelectorAll('.detective-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.detective === detectiveKey);
  });

  // Aggiorna badge e testi
  const iconEl = document.getElementById('neuron-focus-icon');
  const titleEl = document.getElementById('neuron-focus-title');
  const descEl = document.getElementById('neuron-focus-desc');
  const meterLbl = document.getElementById('meter-category-label');

  if (iconEl) iconEl.textContent = p.icon;
  if (titleEl) titleEl.textContent = p.title;
  if (descEl) descEl.textContent = p.desc;
  if (meterLbl) meterLbl.textContent = p.meterLabel;

  // Aggiorna testi sensori
  ['1', '2', '3'].forEach(num => {
    const lbl = document.getElementById(`sensor-${num}-label`);
    if (lbl && p.sensorLabels[`s${num}`]) {
      lbl.textContent = p.sensorLabels[`s${num}`];
    }
  });

  // Aggiorna etichette dei 3 pulsanti
  const wTotal = document.getElementById('state-word-total');
  const wPartial = document.getElementById('state-word-partial');
  const wNone = document.getElementById('state-word-none');

  if (wTotal) wTotal.textContent = p.levels.total.word;
  if (wPartial) wPartial.textContent = p.levels.partial.word;
  if (wNone) wNone.textContent = p.levels.none.word;

  // Invece di forzare subito la scelta, lascia che il ragazzo scopra autonomamente
  setDetectiveStandby();
}

function initDetectiveEvents() {
  document.querySelectorAll('.detective-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      switchDetective(btn.dataset.detective);
    });
  });

  document.querySelectorAll('.state-choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetLevel = btn.dataset.level;
      if (currentFoodLevel === targetLevel) {
        // Cliccando di nuovo sullo stesso elemento attivo, ritorna a riposo per esplorare
        setDetectiveStandby();
      } else {
        applyDetectiveState(targetLevel);
      }
    });
  });

  document.getElementById('btn-standby-reset')?.addEventListener('click', () => {
    setDetectiveStandby();
  });
}


// =========================================================================
// 2. LA SFERA DI FIBONACCI DEI CONCETTI & CONTINUUM CROMATICO A 360°
//    Sfera omogenea senza buchi né rami vuoti: ogni punto è un concetto reale
// =========================================================================

let mapScene, mapCamera, mapRenderer;
let mapSceneInitialized = false;
let mapGroup;
let mapMouseDown = false, mapPrevX = 0, mapPrevY = 0;
let mapTargetRotX = 0.15, mapTargetRotY = 0.0;
let mapCurrentRotX = 0.15, mapCurrentRotY = 0.0;
let targetCameraZ = 18.0;
let currentCameraZ = 18.0;

let mapAllNodes = [];       // { mesh, auraMesh, spriteMat, isHub, zone, word, colorHex, pos }
let mapAllFibers = [];      // { line, zoneA, zoneB, mat, baseOpacity }
let activeBridgeId = 'all';

// 54 Concetti Reali disposti lungo l'anello continuo delle parentele semantiche
const ALL_54_CONCEPTS = [
  // 1. Cibo, Gusto & Cucina (Giallo / Oro)
  { word: 'Pizza 🍕', isHub: true, zone: 'food', hubTitle: 'Cibo & Cucina 🍕' },
  { word: 'Pasta 🍝', isHub: false, zone: 'food' },
  { word: 'Pane 🥖', isHub: false, zone: 'food' },
  { word: 'Frutta 🍎', isHub: false, zone: 'food' },
  { word: 'Zuppa 🍲', isHub: false, zone: 'food' },
  { word: 'Cuoco 👨‍🍳', isHub: false, zone: 'food' },
  { word: 'Tavola 🍽️', isHub: false, zone: 'food' },

  // Corridoio 1: Cibo ➔ Natura & Animali (Arancione caldo)
  { word: 'Ricetta 📜', isHub: false, zone: 'orange' },
  { word: 'Farina 🥣', isHub: false, zone: 'orange' },
  { word: 'Grano 🌾', isHub: false, zone: 'orange' },
  { word: 'Pascolo 🐄', isHub: false, zone: 'orange' },
  { word: 'Latte 🥛', isHub: false, zone: 'orange' },
  { word: 'Ciotola 🥣', isHub: false, zone: 'orange' },
  { word: 'Croccantini 🦴', isHub: false, zone: 'orange' },

  // 2. Natura, Animali & Vivente (Rosso / Corallo)
  { word: 'Cane 🐶', isHub: true, zone: 'animals', hubTitle: 'Natura & Animali 🐶' },
  { word: 'Gatto 🐱', isHub: false, zone: 'animals' },
  { word: 'Lupo 🐺', isHub: false, zone: 'animals' },
  { word: 'Cucciolo 🐾', isHub: false, zone: 'animals' },
  { word: 'Bosco 🌲', isHub: false, zone: 'animals' },
  { word: 'Albero 🌳', isHub: false, zone: 'animals' },
  { word: 'Fauna 🦁', isHub: false, zone: 'animals' },
  { word: 'Aquila 🦅', isHub: false, zone: 'animals' },

  // Corridoio 2: Natura ➔ Cultura & Emozioni (Magenta / Rosa vivo)
  { word: 'Istinto ⚡', isHub: false, zone: 'magenta' },
  { word: 'Affetto ❤️', isHub: false, zone: 'magenta' },
  { word: 'Fedeltà 🐕', isHub: false, zone: 'magenta' },
  { word: 'Favola 📖', isHub: false, zone: 'magenta' },
  { word: 'Mitologia 🦄', isHub: false, zone: 'magenta' },
  { word: 'Bellezza 🌸', isHub: false, zone: 'magenta' },
  { word: 'Emozione ✨', isHub: false, zone: 'magenta' },

  // 3. Cultura, Arte & Pensiero (Viola / Porpora)
  { word: 'Musica 🎵', isHub: true, zone: 'culture', hubTitle: 'Cultura & Emozioni 🎭' },
  { word: 'Poesia 🖋️', isHub: false, zone: 'culture' },
  { word: 'Teatro 🎭', isHub: false, zone: 'culture' },
  { word: 'Arte 🎨', isHub: false, zone: 'culture' },
  { word: 'Filosofia 🏛️', isHub: false, zone: 'culture' },
  { word: 'Memoria 💭', isHub: false, zone: 'culture' },
  { word: 'Linguaggio 🗣️', isHub: false, zone: 'culture' },

  // Corridoio 3: Cultura ➔ Scienza & Tecnologia (Indaco / Blu profondo)
  { word: 'Idee 💡', isHub: false, zone: 'indigo' },
  { word: 'Cinema 🎬', isHub: false, zone: 'indigo' },
  { word: 'Fantascienza 🚀', isHub: false, zone: 'indigo' },
  { word: 'Videogiochi 🎮', isHub: false, zone: 'indigo' },
  { word: 'Musica Digitale 🎧', isHub: false, zone: 'indigo' },
  { word: 'Logica 🧠', isHub: false, zone: 'indigo' },

  // 4. Scienza, Elettronica & Tecnologia (Ciano / Blu Elettrico)
  { word: 'Computer 💻', isHub: true, zone: 'tech', hubTitle: 'Tecnologia & Scienza 💻' },
  { word: 'Software 💾', isHub: false, zone: 'tech' },
  { word: 'Internet 🌐', isHub: false, zone: 'tech' },
  { word: 'Algoritmo ⚙️', isHub: false, zone: 'tech' },
  { word: 'Codice 🧑‍💻', isHub: false, zone: 'tech' },
  { word: 'Chip ⚡', isHub: false, zone: 'tech' },
  { word: 'Robot 🤖', isHub: false, zone: 'tech' },

  // Corridoio 4: Tecnologia ➔ Cibo & Cucina (Verde Smeraldo / Lime)
  { word: 'Cane Robot 🦾🐕', isHub: false, zone: 'green' },
  { word: 'Biotecnologia 🧬', isHub: false, zone: 'green' },
  { word: 'Sensore 📡', isHub: false, zone: 'green' },
  { word: 'Serra Smart 🌿', isHub: false, zone: 'green' },
  { word: 'Forno Digitale 🔥', isHub: false, zone: 'green' },
  { word: 'Robot Cucina 🤖🍲', isHub: false, zone: 'green' }
];

// Funzione matematica per calcolare il gradiente cromatico continuo a 360°
function getSemanticColor(t) {
  // t va da 0.0 a 1.0 lungo i 54 concetti
  const stops = [
    { t: 0.00, h: 0.12, s: 0.95, l: 0.55 }, // Giallo Cibo
    { t: 0.13, h: 0.08, s: 0.95, l: 0.55 }, // Arancione
    { t: 0.26, h: 0.98, s: 0.90, l: 0.55 }, // Rosso Vivo Natura
    { t: 0.39, h: 0.88, s: 0.85, l: 0.60 }, // Magenta Emozioni
    { t: 0.52, h: 0.77, s: 0.85, l: 0.62 }, // Viola Cultura
    { t: 0.65, h: 0.64, s: 0.90, l: 0.58 }, // Indaco Fantascienza
    { t: 0.78, h: 0.54, s: 0.95, l: 0.55 }, // Ciano Tecnologia
    { t: 0.90, h: 0.38, s: 0.85, l: 0.52 }, // Verde Bio-Tech
    { t: 1.00, h: 0.12, s: 0.95, l: 0.55 }  // Ritorno continuo al Giallo
  ];

  let s0 = stops[0], s1 = stops[1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i].t && t <= stops[i + 1].t) {
      s0 = stops[i];
      s1 = stops[i + 1];
      break;
    }
  }

  const localT = (t - s0.t) / (s1.t - s0.t);
  const h = s0.h + (s1.h - s0.h) * localT;
  const s = s0.s + (s1.s - s0.s) * localT;
  const l = s0.l + (s1.l - s0.l) * localT;
  return new THREE.Color().setHSL(h, s, l);
}

function bindMapUIControls() {
  // Pulsanti Filtro Corridoi
  document.querySelectorAll('.bridge-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.bridge-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.route-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      highlightBridge(btn.dataset.bridge);
      const infoBox = document.getElementById('route-info-box');
      if (infoBox) infoBox.style.display = 'none';
    });
  });

  // Pulsanti Rotte Segrete (Caccia al Tesoro dei Significati per Ragazzi)
  document.querySelectorAll('.route-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activateSecretRoute(btn.dataset.route);
    });
  });

  // Inizializza lo Switch di Realtà (Modello 3D vs Dentro la Macchina)
  initRealityScreen();
}

function initMapScene() {
  const container = document.getElementById('canvas-map-container');
  if (!container || mapSceneInitialized) return;
  mapSceneInitialized = true;

  if (!hasThree3D()) {
    renderWebGLFallback(container, 'Mappa 3D dei Concetti');
    bindMapUIControls();
    return;
  }

  const w = container.clientWidth || 600;
  const h = container.clientHeight || 540;

  try {
    mapRenderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (err) {
    console.warn('WebGL non disponibile per la Mappa 3D:', err);
    renderWebGLFallback(container, 'Mappa 3D dei Concetti');
    bindMapUIControls();
    return;
  }

  mapScene = new THREE.Scene();
  mapScene.background = new THREE.Color(0x02040a);

  mapCamera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  mapCamera.position.set(0, 0, currentCameraZ);

  mapRenderer.setSize(w, h, false);
  mapRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(mapRenderer.domElement);

  // Luci calibrate per far brillare la sfera
  const ambLight = new THREE.AmbientLight(0xffffff, 0.9);
  mapScene.add(ambLight);
  const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight1.position.set(6, 10, 8);
  mapScene.add(dirLight1);
  const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.4);
  dirLight2.position.set(-6, -6, -6);
  mapScene.add(dirLight2);

  mapGroup = new THREE.Group();
  mapScene.add(mapGroup);

  // Costruzione della Sfera di Fibonacci (Zero gabbie vuote!)
  buildFibonacciSphere();

  // Gestione Rotazione 3D via Mouse & Touch
  container.addEventListener('mousedown', (e) => {
    mapMouseDown = true;
    mapPrevX = e.clientX;
    mapPrevY = e.clientY;
  });
  window.addEventListener('mouseup', () => { mapMouseDown = false; });
  container.addEventListener('mousemove', (e) => {
    if (!mapMouseDown) return;
    mapTargetRotY += (e.clientX - mapPrevX) * 0.007;
    mapTargetRotX += (e.clientY - mapPrevY) * 0.007;
    mapTargetRotX = Math.max(-1.1, Math.min(1.1, mapTargetRotX));
    mapPrevX = e.clientX;
    mapPrevY = e.clientY;
  });

  // Gestione Zoom con Rotellina
  container.addEventListener('wheel', (e) => {
    e.preventDefault();
    targetCameraZ += e.deltaY * 0.015;
    targetCameraZ = Math.max(7.5, Math.min(22.0, targetCameraZ));
    syncZoomUI(true);
  }, { passive: false });

  // Touch Pinch per Smartphone/Tablet
  let initialPinchDist = null;
  container.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      initialPinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    } else if (e.touches.length === 1) {
      mapMouseDown = true;
      mapPrevX = e.touches[0].clientX;
      mapPrevY = e.touches[0].clientY;
    }
  }, { passive: true });

  container.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && initialPinchDist) {
      const currentDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const diff = initialPinchDist - currentDist;
      targetCameraZ += diff * 0.03;
      targetCameraZ = Math.max(7.5, Math.min(22.0, targetCameraZ));
      initialPinchDist = currentDist;
      syncZoomUI(true);
    } else if (e.touches.length === 1 && mapMouseDown) {
      mapTargetRotY += (e.touches[0].clientX - mapPrevX) * 0.007;
      mapTargetRotX += (e.touches[0].clientY - mapPrevY) * 0.007;
      mapTargetRotX = Math.max(-1.1, Math.min(1.1, mapTargetRotX));
      mapPrevX = e.touches[0].clientX;
      mapPrevY = e.touches[0].clientY;
    }
  }, { passive: true });

  window.addEventListener('touchend', () => {
    mapMouseDown = false;
    initialPinchDist = null;
  });

  // Controlli Zoom UI
  const btnMacro = document.getElementById('btn-zoom-macro');
  const btnMicro = document.getElementById('btn-zoom-micro');
  const zoomSlider = document.getElementById('map-zoom-slider');

  if (btnMacro) {
    btnMacro.addEventListener('click', () => {
      targetCameraZ = 20.0;
      syncZoomUI(true);
    });
  }
  if (btnMicro) {
    btnMicro.addEventListener('click', () => {
      targetCameraZ = 9.2;
      syncZoomUI(true);
    });
  }
  if (zoomSlider) {
    zoomSlider.addEventListener('input', (e) => {
      targetCameraZ = parseFloat(e.target.value);
      syncZoomUI(false);
    });
  }

  bindMapUIControls();

  animateMap();
}

// Genera la Sfera di Fibonacci: 54 concetti equamente spaziati a 360°
function buildFibonacciSphere() {
  const N = ALL_54_CONCEPTS.length;
  const SPHERE_RADIUS = 5.5;
  const phi = (1 + Math.sqrt(5)) / 2; // Golden ratio

  // 1. Calcolo posizioni ottimali secondo Fibonacci
  const rawPoints = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2; // Latitudine da +1 a -1
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = 2 * Math.PI * i / phi;
    const x = Math.cos(theta) * radiusAtY;
    const z = Math.sin(theta) * radiusAtY;
    const angle = Math.atan2(z, x); // Angolo azimutale in [-PI, PI]
    rawPoints.push({ x, y, z, angle });
  }

  // Ordiniamo per angolo azimutale per far corrispondere il ciclo concettuale continuo
  rawPoints.sort((a, b) => a.angle - b.angle);

  // 2. Creazione dei 54 nodi e delle etichette
  for (let i = 0; i < N; i++) {
    const pt = rawPoints[i];
    const data = ALL_54_CONCEPTS[i];
    const t = i / N;
    const colorObj = getSemanticColor(t);
    const colorHex = colorObj.getHex();

    const pos = new THREE.Vector3(pt.x, pt.y, pt.z).normalize().multiplyScalar(SPHERE_RADIUS);

    // Nodo 3D: sfera lucida
    const radius = data.isHub ? 0.52 : 0.28;
    const geo = new THREE.SphereGeometry(radius, 16, 16);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: data.isHub ? 1.5 : 0.9,
      roughness: 0.25
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    mapGroup.add(mesh);

    // Aura pulsante per i 4 poli principali
    let auraMesh = null;
    if (data.isHub) {
      const aGeo = new THREE.SphereGeometry(radius * 1.45, 12, 12);
      const aMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        wireframe: true,
        transparent: true,
        opacity: 0.45
      });
      auraMesh = new THREE.Mesh(aGeo, aMat);
      auraMesh.position.copy(pos);
      mapGroup.add(auraMesh);
    }

    // Etichetta testuale (LOD)
    const labelText = data.isHub ? data.hubTitle : data.word;
    const labelObj = createWordSprite(labelText, colorHex, data.isHub);
    const labelOffset = pos.clone().normalize().multiplyScalar(data.isHub ? 0.75 : 0.48);
    labelObj.sprite.position.copy(pos.clone().add(labelOffset));
    mapGroup.add(labelObj.sprite);

    mapAllNodes.push({
      mesh,
      auraMesh,
      spriteMat: labelObj.mat,
      isHub: data.isHub,
      zone: data.zone,
      word: data.word,
      colorHex,
      pos,
      idx: i
    });
  }

  // 3. Connessioni a Ragnatela: Niente rami vuoti, solo filamenti tra parole vicine
  for (let i = 0; i < N; i++) {
    const nodeA = mapAllNodes[i];

    // Connessione sequenziale ciclica (la spina dorsale del cerchio)
    const nextIdx = (i + 1) % N;
    const nodeNext = mapAllNodes[nextIdx];
    createFiber(nodeA, nodeNext, 0.45);

    // Connessione al secondo vicino per densità armonica
    const nextIdx2 = (i + 2) % N;
    const nodeNext2 = mapAllNodes[nextIdx2];
    if (nodeA.pos.distanceTo(nodeNext2.pos) < 3.2) {
      createFiber(nodeA, nodeNext2, 0.3);
    }

    // Connessioni per vicinanza spaziale (k-Nearest Neighbors attraverso le latitudini)
    const neighbors = [];
    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      const nodeB = mapAllNodes[j];
      const d = nodeA.pos.distanceTo(nodeB.pos);
      if (d < 2.9 && Math.abs(i - j) > 2) {
        neighbors.push({ node: nodeB, dist: d });
      }
    }
    neighbors.sort((a, b) => a.dist - b.dist);
    // Collega ai 2 vicini trasversali più prossimi
    for (let k = 0; k < Math.min(2, neighbors.length); k++) {
      createFiber(nodeA, neighbors[k].node, 0.25);
    }
  }
}

// Crea un filamento ottico tridimensionale leggermente ispessito con gradiente di colore
function createFiber(nodeA, nodeB, baseOpacity) {
  // Evita duplicati controllando gli indici
  if (nodeA.idx > nodeB.idx && Math.abs(nodeA.idx - nodeB.idx) !== mapAllNodes.length - 1) return;

  const colA = new THREE.Color(nodeA.colorHex);
  const colB = new THREE.Color(nodeB.colorHex);

  const curve = new THREE.LineCurve3(nodeA.pos, nodeB.pos);
  // Raggio 0.018: filamento ottico consistente e nitido, visibile senza appesantire la scena
  const tubeGeo = new THREE.TubeGeometry(curve, 2, 0.018, 6, false);

  // Calcolo gradiente cromatico continuo lungo il tubo da colA a colB
  const count = tubeGeo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const posAttr = tubeGeo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const distA = v.distanceTo(nodeA.pos);
    const distB = v.distanceTo(nodeB.pos);
    const t = THREE.MathUtils.clamp(distA / (distA + distB), 0, 1);
    const c = colA.clone().lerp(colB, t);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  tubeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: baseOpacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const mesh = new THREE.Mesh(tubeGeo, mat);
  mapGroup.add(mesh);
  mapAllFibers.push({ line: mesh, nodeA, nodeB, mat, baseOpacity });
}

// Crea etichette flottanti 2D nitide in Three.js (Canvas Texture)
function createWordSprite(text, colorHex, isHub = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 70;
  const ctx = canvas.getContext('2d');

  const hexStr = '#' + colorHex.toString(16).padStart(6, '0');
  ctx.fillStyle = isHub ? 'rgba(5, 10, 24, 0.94)' : 'rgba(10, 16, 32, 0.88)';
  ctx.strokeStyle = hexStr;
  ctx.lineWidth = isHub ? 3 : 1.5;

  const r = 18;
  const x = 6, y = 6, w = 288, h = 58;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = isHub ? 'bold 22px Space Grotesk, sans-serif' : '600 18px Space Grotesk, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 150, 35);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: isHub ? 0.95 : 0.0,
    depthTest: false
  });

  const sprite = new THREE.Sprite(mat);
  const scale = isHub ? 2.6 : 1.9;
  sprite.scale.set(scale, scale * (70 / 300), 1);
  return { sprite, mat, isHub };
}

// Sincronizza l'interfaccia UI dello Zoom
function syncZoomUI(updateSliderInput = true) {
  const zoomSlider = document.getElementById('map-zoom-slider');
  const zoomLevelText = document.getElementById('zoom-level-text');
  const btnMacro = document.getElementById('btn-zoom-macro');
  const btnMicro = document.getElementById('btn-zoom-micro');

  if (zoomSlider && updateSliderInput) {
    zoomSlider.value = targetCameraZ.toFixed(1);
  }

  if (targetCameraZ >= 17.5) {
    if (zoomLevelText) zoomLevelText.textContent = '🌍 Vista Globale (Compattezza 100%)';
    if (btnMacro) btnMacro.classList.add('active');
    if (btnMicro) btnMicro.classList.remove('active');
  } else if (targetCameraZ <= 11.5) {
    if (zoomLevelText) zoomLevelText.textContent = '🔬 Vista Micro (Singole Parole & Sentieri)';
    if (btnMacro) btnMacro.classList.remove('active');
    if (btnMicro) btnMicro.classList.add('active');
  } else {
    if (zoomLevelText) zoomLevelText.textContent = '🧭 Vista Media (Ponti & Corridoi)';
    if (btnMacro) btnMacro.classList.remove('active');
    if (btnMicro) btnMicro.classList.remove('active');
  }
}

// Loop di Animazione: Rotazione, Lerp Zoom e LOD Etichette
function animateMap() {
  requestAnimationFrame(animateMap);
  const realityEl = document.getElementById('reality-screen');
  const realityOpen = realityEl && realityEl.style.display !== 'none';
  if (!isTabActive('tab-semantic-map') || realityOpen || !mapRenderer) return;

  // Rotazione fluida con inerzia
  mapCurrentRotX += (mapTargetRotX - mapCurrentRotX) * 0.08;
  mapCurrentRotY += (mapTargetRotY - mapCurrentRotY) * 0.08;
  mapGroup.rotation.x = mapCurrentRotX;
  mapGroup.rotation.y = mapCurrentRotY;

  // Auto-rotazione dolce se non si trascina (rispettando prefers-reduced-motion)
  if (!mapMouseDown && activeBridgeId === 'all' && !prefersReducedMotionQuery.matches) {
    mapTargetRotY += 0.0012;
  }

  // Lerp Camera Z (Zoom fluido e cinematico)
  currentCameraZ += (targetCameraZ - currentCameraZ) * 0.09;
  mapCamera.position.z = currentCameraZ;

  // Livello di Dettaglio (LOD): da lontano compaiono solo i 4 Poli; da vicino compaiono tutte le 54 parole
  const zoomProgress = (16.5 - currentCameraZ) / (16.5 - 9.0); // 0 (lontano) -> 1 (vicino)
  const subLabelOpacity = THREE.MathUtils.clamp(zoomProgress, 0.0, 0.95);

  mapAllNodes.forEach(node => {
    const w = getZoneActivationWeight(node.zone, activeBridgeId);

    if (node.isHub) {
      node.spriteMat.opacity = THREE.MathUtils.lerp(0.35, 0.98, w);
      if (node.auraMesh) {
        node.auraMesh.rotation.y += 0.01;
        node.auraMesh.material.opacity = THREE.MathUtils.lerp(0.12, 0.55, w);
      }
      node.mesh.material.emissiveIntensity = THREE.MathUtils.lerp(0.4, 1.85, w);
    } else {
      node.spriteMat.opacity = subLabelOpacity * THREE.MathUtils.lerp(0.2, 1.0, w);
      node.mesh.material.emissiveIntensity = THREE.MathUtils.lerp(0.25, 1.25, w);
    }
  });

  // Intensità dei filamenti regolata con la vicinanza e decadimento continuo dell'attenzione
  const fiberFactor = THREE.MathUtils.lerp(0.8, 1.35, THREE.MathUtils.clamp(zoomProgress, 0, 1));
  mapAllFibers.forEach(f => {
    const wA = getZoneActivationWeight(f.nodeA.zone, activeBridgeId);
    const wB = getZoneActivationWeight(f.nodeB.zone, activeBridgeId);
    // Peso continuo del filamento: media dell'attivazione dei due nodi
    const fiberWeight = (wA + wB) * 0.5;

    // Decadimento sfumato continuo (niente cavi tranciati, il verde verso il cibo resta acceso al ~75%!)
    const effectiveOpacity = f.baseOpacity * fiberFactor * THREE.MathUtils.lerp(0.14, 1.0, fiberWeight);
    f.mat.opacity = effectiveOpacity;
  });

  mapRenderer.render(mapScene, mapCamera);
}

// Ordine topologico circolare delle 8 zone semantiche a 360°
const SEMANTIC_ZONE_ORDER = ['food', 'orange', 'animals', 'magenta', 'culture', 'indigo', 'tech', 'green'];

// Calcola il peso di attivazione continuo (Softmax Falloff) per ogni zona rispetto al corridoio attivo
function getZoneActivationWeight(zone, filter) {
  if (filter === 'all') return 1.0;

  const zoneIdx = SEMANTIC_ZONE_ORDER.indexOf(zone);
  if (zoneIdx === -1) return 0.5;

  let coreIndices = [];
  if (filter === 'orange') coreIndices = [0, 1, 2];       // Cibo ➔ Arancione ➔ Natura
  else if (filter === 'magenta') coreIndices = [2, 3, 4]; // Natura ➔ Magenta ➔ Cultura
  else if (filter === 'indigo') coreIndices = [4, 5, 6];  // Cultura ➔ Indaco ➔ Tech
  else if (filter === 'green') coreIndices = [6, 7, 0];   // Tech ➔ Verde ➔ Cibo
  else return 1.0;

  // Zona nel cuore del corridoio: 100%
  if (coreIndices.includes(zoneIdx)) return 1.0;

  // Distanza circolare minima dal cuore del corridoio
  let minDistance = 99;
  for (const cIdx of coreIndices) {
    const directDiff = Math.abs(zoneIdx - cIdx);
    const circularDiff = Math.min(directDiff, 8 - directDiff);
    if (circularDiff < minDistance) {
      minDistance = circularDiff;
    }
  }

  // Decadimento continuo e graduale ispirato alla vera attenzione dell'IA:
  if (minDistance === 1) return 0.48; // Zone prossimali di confine (es. verde adiacente al cibo)
  if (minDistance === 2) return 0.22; // Zone a media distanza
  return 0.08;                        // Antipodi nello spazio profondo
}

function isNodeInActiveCorridor(zone, filter) {
  return getZoneActivationWeight(zone, filter) >= 0.9;
}

// Calcola la rotazione 3D ottimale per centrare perfettamente qualsiasi corridoio davanti alla camera
function centerCorridorInView(type) {
  if (type === 'all') {
    mapTargetRotX = 0.15;
    return;
  }

  let zones = [];
  if (type === 'orange') zones = ['food', 'orange', 'animals'];
  else if (type === 'magenta') zones = ['animals', 'magenta', 'culture'];
  else if (type === 'indigo') zones = ['culture', 'indigo', 'tech'];
  else if (type === 'green') zones = ['tech', 'green', 'food'];
  else return;

  const nodes = mapAllNodes.filter(n => zones.includes(n.zone));
  if (!nodes.length) return;

  // Centroide geometrico dei nodi del corridoio
  const center = new THREE.Vector3();
  nodes.forEach(n => center.add(n.pos));
  center.normalize();

  // Calcolo angolare esatto per orientare il centroide dritto davanti all'osservatore (X=0, Y=0, Z>0)
  // Con ordine di rotazione standard Three.js 'XYZ' (Ry eseguita prima di Rx):
  let ry = Math.atan2(-center.x, center.z);
  const zPrime = Math.hypot(center.x, center.z);
  const rx = Math.atan2(center.y, zPrime);

  // Percorso angolare più breve su Y per una rotazione morbida e naturale
  while (ry - mapCurrentRotY > Math.PI) ry -= 2 * Math.PI;
  while (ry - mapCurrentRotY < -Math.PI) ry += 2 * Math.PI;

  mapTargetRotX = rx;
  mapTargetRotY = ry;
}

// Filtro dei 4 Grandi Corridoi con rotazione automatica mirata e centratura perfetta
function highlightBridge(type) {
  activeBridgeId = type;
  centerCorridorInView(type);
  const card = document.getElementById('bridge-explanation-card');

  if (type === 'orange') {
    card.innerHTML = `
      <h4 style="color: #fb923c;">🟠 Corridoio 1: Cibo 🍕 ➔ Natura & Animali 🐶</h4>
      <p>
        <strong>Nodi del Corridoio: Cuoco 👨‍🍳 · Ricetta 📜 · Farina 🥣 · Grano 🌾 · Pascolo 🐄 · Latte 🥛 · Ciotola 🥣 · Croccantini 🦴 · Cane 🐶</strong><br>
        La sfumatura continua tra il Giallo oro e il Rosso corallo attraversa il mondo agricolo e dell'alimentazione. Qui l'IA impara naturalmente che il cane si nutre attraverso la ciotola e che il pane nasce dal grano nei campi, senza alcuna confusione logica!
      </p>
      <div style="margin-top: 0.55rem; font-size: 0.82rem; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 0.45rem; line-height: 1.4;">
        💡 <em>Attenzione Continua:</em> I collegamenti con i corridoi vicini (es. il verde della Tecnologia) mantengono una luce soffusa (~48%): nell'IA reale l'attenzione non si spegne mai a zero, ma sfuma morbidamente con la distanza!
      </div>
    `;
  } else if (type === 'magenta') {
    card.innerHTML = `
      <h4 style="color: #f472b6;">🟣 Corridoio 2: Natura 🐶 ➔ Cultura & Emozioni 🎭</h4>
      <p>
        <strong>Nodi del Corridoio: Lupo 🐺 · Cucciolo 🐾 · Istinto ⚡ · Affetto ❤️ · Fedeltà 🐕 · Favola 📖 · Mitologia 🦄 · Musica 🎵 · Poesia 🖋️</strong><br>
        Dalla biologia vivente nascono le emozioni umane: la fedeltà del cane ispira favole, miti e capolavori poetici. La Cultura non è isolata: è il ponte emotivo con cui gli esseri umani raccontano la natura e gli animali.
      </p>
      <div style="margin-top: 0.55rem; font-size: 0.82rem; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 0.45rem; line-height: 1.4;">
        💡 <em>Attenzione Continua:</em> I nodi adiacenti (Arancione e Indaco) conservano una sfumatura intermedia, mostrando che la sfera non ha scomparti chiusi ma un continuum organico.
      </div>
    `;
  } else if (type === 'indigo') {
    card.innerHTML = `
      <h4 style="color: #38bdf8;">🔵 Corridoio 3: Cultura 🎭 ➔ Scienza & Tecnologia 💻</h4>
      <p>
        <strong>Nodi del Corridoio: Arte 🎨 · Filosofia 🏛️ · Idee 💡 · Cinema 🎬 · Fantascienza 🚀 · Videogiochi 🎮 · Musica Digitale 🎧 · Algoritmo ⚙️ · Computer 💻</strong><br>
        La creatività umana genera la tecnica: è l'immaginazione fantascientifica e la logica filosofica che hanno portato all'invenzione dei computer, degli algoritmi e delle reti neurali!
      </p>
      <div style="margin-top: 0.55rem; font-size: 0.82rem; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 0.45rem; line-height: 1.4;">
        💡 <em>Attenzione Continua:</em> I ponti di confine con la Cultura e con la Bio-Tecnologia restano illuminati a mezza luce per testimoniare la continuità del sapere.
      </div>
    `;
  } else if (type === 'green') {
    card.innerHTML = `
      <h4 style="color: #34d399;">🟢 Corridoio 4: Tecnologia 💻 ➔ Cibo & Cucina 🍕</h4>
      <p>
        <strong>Nodi del Corridoio: Robot 🤖 · Cane Robot 🦾🐕 · Biotecnologia 🧬 · Serra Smart 🌿 · Forno Digitale 🔥 · Robot Cucina 🤖🍲 · Pizza 🍕</strong><br>
        Il ciclo si chiude perfettamente: l'ingegneria e i sensori tornano a servire la vita quotidiana, con elettrodomestici intelligenti, forni digitali e agricoltura hi-tech per sfornare la pizza perfetta!
      </p>
      <div style="margin-top: 0.55rem; font-size: 0.82rem; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 0.45rem; line-height: 1.4;">
        💡 <em>Attenzione Continua:</em> Il ponte smeraldo sfuma direttamente nel giallo della Pizza senza interruzioni, completando l'anello circolare a 360°.
      </div>
    `;
  } else {
    // Tutta la Sfera Interconnessa
    card.innerHTML = `
      <h4>🌐 La Sfera Completa del Linguaggio (360°)</h4>
      <p>
        Tutti i 54 concetti formano una <strong>sfera armonica continua senza vuoti</strong>. Ogni parola è circondata dalle sue affini e collegata a 360°. L'Intelligenza Artificiale naviga attraverso queste sfumature di colore per formulare metafore, ragionamenti e risposte coerenti.
      </p>
    `;
  }
}

// -------------------------------------------------------------------------
// 2A-bis. ROTTE SEGRETE (Caccia al Tesoro dei Significati per Ragazzi)
// -------------------------------------------------------------------------

const secretRoutes = {
  farm: {
    title: '🍕 Rotta 1: Dalla Fattoria alla Pizza',
    sequence: ['Pascolo 🐄', 'Latte 🥛', 'Ciotola 🥣', 'Farina 🥣', 'Pizza 🍕'],
    targetRotY: 0.1,
    targetRotX: 0.25,
    zoom: 14.2,
    bridge: 'orange',
    desc: '🐄 ➔ 🥛 ➔ 🥣 ➔ 🍕<br><strong>Come pensa l\'IA:</strong> La mucca vive nel <em>Pascolo</em> e produce il <em>Latte</em>; il latte si versa nella <em>Ciotola</em> accanto alla <em>Farina</em> con cui il cuoco impasta la <em>Pizza</em>! L\'IA usa questi ponti per comprendere la cucina e gli alimenti.'
  },
  fable: {
    title: '🎬 Rotta 2: Dal Lupo delle Fiabe al Cinema',
    sequence: ['Lupo 🐺', 'Favola 📖', 'Emozione ✨', 'Poesia 🖋️', 'Musica 🎵', 'Cinema 🎬'],
    targetRotY: 2.3,
    targetRotX: 0.15,
    zoom: 14.2,
    bridge: 'magenta',
    desc: '🐺 ➔ 📖 ➔ ✨ ➔ 🖋️ ➔ 🎵 ➔ 🎬<br><strong>Come pensa l\'IA:</strong> La natura selvaggia del <em>Lupo</em> ispira le <em>Favole</em> e l\'<em>Emozione</em>, che diventano <em>Poesia</em> e melodia per la <em>Musica</em> delle grandi colonne sonore del <em>Cinema</em>!'
  },
  cyborg: {
    title: '🦾 Rotta 3: Dal Microchip al Cane Robot',
    sequence: ['Chip ⚡', 'Software 💾', 'Robot 🤖', 'Cane Robot 🦾🐕'],
    targetRotY: 4.6,
    targetRotX: -0.1,
    zoom: 14.2,
    bridge: 'green',
    desc: '⚡ ➔ 💾 ➔ 🤖 ➔ 🦾🐕<br><strong>Come pensa l\'IA:</strong> Dal silicio microscopico del <em>Chip</em> si programma il <em>Software</em> che governa i motori del <em>Robot</em>, fino a creare un vero cucciolo bionico: il <em>Cane Robot</em>!'
  }
};

function activateSecretRoute(routeKey) {
  const route = secretRoutes[routeKey];
  if (!route) return;

  // Aggiorna bottoni attivi
  document.querySelectorAll('.route-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.route === routeKey);
  });
  document.querySelectorAll('.bridge-btn').forEach(b => b.classList.remove('active'));

  // Mostra box info dedicato
  const infoBox = document.getElementById('route-info-box');
  if (infoBox) {
    infoBox.style.display = 'block';
    infoBox.innerHTML = `
      <strong style="color: #fbbf24; font-size: 0.95rem;">${route.title}</strong><br>
      <div style="margin: 0.45rem 0; font-size: 0.84rem; color: #38bdf8; font-weight: 700;">${route.sequence.join(' ➔ ')}</div>
      <div style="font-size: 0.86rem; color: #f1f5f9; line-height: 1.45;">${route.desc}</div>
    `;
  }

  // Ruota e zooma la sfera sul percorso
  highlightBridge(route.bridge);
  mapTargetRotY = route.targetRotY;
  mapTargetRotX = route.targetRotX;
  targetCameraZ = route.zoom;
  const slider = document.getElementById('map-zoom-slider');
  if (slider) slider.value = route.zoom;
}

// -------------------------------------------------------------------------
// 2B. GESTIONE DELLO SWITCH DI REALTÀ: DENTRO LA MACCHINA
//     Confronto tra Sfera 3D, Vettori a 4.096D e Meccanismo di Attenzione
// -------------------------------------------------------------------------

const EMBEDDING_REALITY_VECTORS = {
  pizza: {
    name: 'Pizza 🍕',
    bars: [
      { label: '🍽️ Si mangia (Cibo)', val: 0.92, hint: 'Sì, moltissimo!' },
      { label: '🐾 È vivo / respira (Natura)', val: -0.78, hint: 'No' },
      { label: '⚡ Elettronica / Tecnologia', val: -0.91, hint: 'Per nulla' },
      { label: '🎭 Arte, Festa & Emozioni', val: 0.68, hint: 'Molto' },
      { label: '🏠 Vita di casa / Quotidiano', val: 0.74, hint: 'Molto' }
    ],
    raw: `Pizza = [
  dim_0001: +0.92  // Si mangia (Cibo)
  dim_0002: -0.78  // È vivo / respira (Natura)
  dim_0003: -0.91  // Elettronica / Tecnologia
  dim_0004: +0.68  // Arte, Festa & Emozioni
  dim_0005: +0.74  // Vita di casa / Quotidiano
  ... + altri 4.091 numeri reali tra -1 e +1
]`
  },
  cane: {
    name: 'Cane 🐶',
    bars: [
      { label: '🍽️ Si mangia (Cibo)', val: -0.85, hint: 'No!' },
      { label: '🐾 È vivo / respira (Natura)', val: 0.96, hint: 'Sì, al 100%!' },
      { label: '⚡ Elettronica / Tecnologia', val: -0.89, hint: 'Per nulla' },
      { label: '🎭 Arte, Festa & Emozioni', val: 0.84, hint: 'Tantissimo affetto' },
      { label: '🏠 Vita di casa / Quotidiano', val: 0.88, hint: 'Molto' }
    ],
    raw: `Cane = [
  dim_0001: -0.85  // Si mangia (Cibo)
  dim_0002: +0.96  // È vivo / respira (Natura)
  dim_0003: -0.89  // Elettronica / Tecnologia
  dim_0004: +0.84  // Arte, Festa & Emozioni
  dim_0005: +0.88  // Vita di casa / Quotidiano
  ... + altri 4.091 numeri reali tra -1 e +1
]`
  },
  computer: {
    name: 'Computer 💻',
    bars: [
      { label: '🍽️ Si mangia (Cibo)', val: -0.95, hint: 'Per nulla' },
      { label: '🐾 È vivo / respira (Natura)', val: -0.98, hint: 'Per nulla' },
      { label: '⚡ Elettronica / Tecnologia', val: 0.98, hint: 'Sì, al massimo!' },
      { label: '🎭 Arte, Festa & Emozioni', val: -0.25, hint: 'Poco' },
      { label: '🏠 Vita di casa / Quotidiano', val: 0.82, hint: 'Molto' }
    ],
    raw: `Computer = [
  dim_0001: -0.95  // Si mangia (Cibo)
  dim_0002: -0.98  // È vivo / respira (Natura)
  dim_0003: +0.98  // Elettronica / Tecnologia
  dim_0004: -0.25  // Arte, Festa & Emozioni
  dim_0005: +0.82  // Vita di casa / Quotidiano
  ... + altri 4.091 numeri reali tra -1 e +1
]`
  },
  musica: {
    name: 'Musica 🎵',
    bars: [
      { label: '🍽️ Si mangia (Cibo)', val: -0.88, hint: 'No' },
      { label: '🐾 È vivo / respira (Natura)', val: -0.40, hint: 'No' },
      { label: '⚡ Elettronica / Tecnologia', val: 0.42, hint: 'Un po\' (digitale)' },
      { label: '🎭 Arte, Festa & Emozioni', val: 0.95, hint: 'Sì, moltissimo!' },
      { label: '🏠 Vita di casa / Quotidiano', val: 0.79, hint: 'Molto' }
    ],
    raw: `Musica = [
  dim_0001: -0.88  // Si mangia (Cibo)
  dim_0002: -0.40  // È vivo / respira (Natura)
  dim_0003: +0.42  // Elettronica / Tecnologia
  dim_0004: +0.95  // Arte, Festa & Emozioni
  dim_0005: +0.79  // Vita di casa / Quotidiano
  ... + altri 4.091 numeri reali tra -1 e +1
]`
  }
};

const ATTENTION_CONTEXTS = {
  finance: {
    spotlight: '« Ho <mark class="att-clue">versato</mark> un <mark class="att-clue">assegno</mark> in <mark class="att-focus">banca</mark> »',
    route: '🪙 Soldi & Finanza — l\'istituto dove si depositano i risparmi',
    tags: ['versato 💶', 'assegno 📑']
  },
  river: {
    spotlight: '« <mark class="att-clue">Pesco</mark> <mark class="att-clue">seduto</mark> sulla <mark class="att-focus">banca</mark> del <mark class="att-clue">fiume</mark> »',
    route: '🌿 Natura & Fiume — la riva o sponda erbosa dove ci si siede',
    tags: ['pesco 🎣', 'seduto 🪑', 'fiume 🏞️']
  }
};

let realityScreenInitialized = false;

function renderRealityWord(wKey) {
  const data = EMBEDDING_REALITY_VECTORS[wKey];
  if (!data) return;

  const titleEl = document.getElementById('term-word-name');
  const barsEl = document.getElementById('vector-bars-list');
  const codeEl = document.getElementById('term-vector-content');

  if (titleEl) titleEl.textContent = `📋 Pagella numerica: ${data.name}`;
  if (codeEl) codeEl.textContent = data.raw;

  if (barsEl) {
    barsEl.innerHTML = data.bars.map(item => {
      const isPos = item.val >= 0;
      const pct = Math.min(50, Math.round(Math.abs(item.val) * 50));
      const signed = `${isPos ? '+' : ''}${item.val.toFixed(2)}`;
      const fillStyle = isPos
        ? `left: 50%; width: ${pct}%;`
        : `left: ${50 - pct}%; width: ${pct}%;`;
      return `
        <div class="vbar-row">
          <div class="vbar-head">
            <span class="vbar-label">${item.label}</span>
            <span class="vbar-score ${isPos ? 'pos' : 'neg'}">${signed} <small>· ${item.hint}</small></span>
          </div>
          <div class="vbar-track" aria-hidden="true">
            <span class="vbar-zero"></span>
            <span class="vbar-fill ${isPos ? 'pos' : 'neg'}" style="${fillStyle}"></span>
          </div>
        </div>
      `;
    }).join('');
  }
}

function initRealityScreen() {
  if (realityScreenInitialized) return;
  const btn3D = document.getElementById('btn-mode-3d');
  const btnReality = document.getElementById('btn-mode-reality');
  const mapCanvasContainer = document.getElementById('canvas-map-container');
  const mapHudOverlay = document.getElementById('map-hud-overlay');
  const mapZoomControls = document.getElementById('map-zoom-controls');
  const realityScreen = document.getElementById('reality-screen');

  if (!btn3D || !btnReality || !realityScreen) return;
  realityScreenInitialized = true;

  // Popola subito la pagella iniziale (Pizza)
  renderRealityWord('pizza');

  // Toggle Modalità Sfera 3D <-> Realtà
  btn3D.addEventListener('click', () => {
    btn3D.classList.add('active');
    btnReality.classList.remove('active');
    if (mapCanvasContainer) mapCanvasContainer.style.display = 'block';
    if (mapHudOverlay) mapHudOverlay.style.display = 'flex';
    if (mapZoomControls) mapZoomControls.style.display = 'flex';
    realityScreen.style.display = 'none';
    setTimeout(onWindowResize, 30);
  });

  btnReality.addEventListener('click', () => {
    btnReality.classList.add('active');
    btn3D.classList.remove('active');
    if (mapCanvasContainer) mapCanvasContainer.style.display = 'none';
    if (mapHudOverlay) mapHudOverlay.style.display = 'none';
    if (mapZoomControls) mapZoomControls.style.display = 'none';
    realityScreen.style.display = 'flex';
    realityScreen.scrollTop = 0;
  });

  // Selettore Chip Vettori
  document.querySelectorAll('.word-chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.word-chip-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderRealityWord(btn.dataset.word);
    });
  });

  // Interruttore Contesto (Self-Attention)
  document.querySelectorAll('.att-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.att-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cKey = btn.dataset.context;
      const cData = ATTENTION_CONTEXTS[cKey];
      if (cData) {
        const spotEl = document.getElementById('attention-spotlight-sentence');
        const routeEl = document.getElementById('res-vector-route');
        const tagsContainer = document.getElementById('res-tags');
        if (spotEl) spotEl.innerHTML = cData.spotlight;
        if (routeEl) routeEl.textContent = cData.route;
        if (tagsContainer) {
          tagsContainer.innerHTML = cData.tags.map(t => `<span class="r-tag">${t}</span>`).join('');
        }
      }
    });
  });
}


// =========================================================================
// 3. L'ADDESTRAMENTO CON IL TESTO BUCATO (Disposizione spaziale ad arco arioso)
//    Base Blu a (-0.5, -1.2, 0) | Giallo alzato in alto a (0.5, 2.8, 0)
// =========================================================================

let tScene, tCamera, tRenderer;
let trainingSceneInitialized = false;
let trainingAntenna;
let targetSpheres = {};
let targetSprites = {};
let trainingCurrentDir = makeVec3(-1, 0, 0);
let trainingTargetDir = makeVec3(-1, 0, 0);
let trainingAutoTimer = null;
let currentTrainStep = 1; // 1 | 2 | 3

const baseNeuronPos = makeVec3(-0.5, -1.2, 0);

const trainingStories = {
  pasta: {
    id: 'pasta',
    title: '🍝 1. A Tavola con la Pasta',
    sentence: '« Oggi a pranzo ho mangiato un gustoso piatto di <span class="cloze-blank" id="cloze-slot">... ?</span> »',
    steps: {
      1: {
        word: 'GALASSIA 🌌',
        colorClass: 'red',
        errorPct: 100,
        errorClass: 'err-high',
        pos: makeVec3(-4.5, -2.5, 0),
        colorHex: 0xf43f5e,
        title: '🔴 Inizio: Scelta Fuori Tema',
        desc: 'L\'antenna punta su "Galassia 🌌" (Zero senso col cibo! Errore totale).',
        log: '❌ <strong>Passo 1 (Errore 100%):</strong> «Un piatto di GALASSIA». Confrontando il tentativo con la frase originale scritta dagli umani (<em>Spaghetti</em>), il computer calcola un errore enorme e ruota i pesi verso l\'area del cibo.'
      },
      2: {
        word: 'PIETANZE 🍲',
        colorClass: 'yellow',
        errorPct: 45,
        errorClass: 'err-mid',
        pos: makeVec3(0.5, 2.8, 0),
        colorHex: 0xfbbf24,
        title: '🟡 Correzione: Scelta Astratta',
        desc: 'L\'antenna ruota su "Pietanze 🍲" (È cibo, ma nessuno dice "un piatto di pietanze"!).',
        log: '⚠️ <strong>Passo 2 (Errore 45% — Fuocherello!):</strong> «Un piatto di PIETANZE». L\'errore è sceso! L\'IA ha capito il tema "cibo", ma nessuna persona parla così: un\'altra correzione spinge l\'antenna ancora più vicino alla parola umana.'
      },
      3: {
        word: 'SPAGHETTI 🍝',
        colorClass: 'green',
        errorPct: 0,
        errorClass: 'err-low',
        pos: makeVec3(4.8, 2.0, 0),
        colorHex: 0x34d399,
        title: '🟢 Bersaglio: Scelta Naturale',
        desc: 'L\'antenna si aggancia su "Spaghetti 🍝" (Preciso, appetitoso e naturale al 100%).',
        log: '🎯 <strong>Passo 3 (Errore 0% — Bersaglio!):</strong> «Un gustoso piatto di SPAGHETTI». L\'IA coincide con il testo scritto dagli umani! I pesi corretti vengono salvati nella memoria del modello.'
      }
    }
  },
  dragon: {
    id: 'dragon',
    title: '🐉 2. La Sfida del Drago',
    sentence: '« Il valoroso cavaliere estrasse la spada per affrontare il <span class="cloze-blank" id="cloze-slot">... ?</span> »',
    steps: {
      1: {
        word: 'TIRAMISÙ 🍰',
        colorClass: 'red',
        errorPct: 100,
        errorClass: 'err-high',
        pos: makeVec3(-4.5, -2.5, 0),
        colorHex: 0xf43f5e,
        title: '🔴 Inizio: Scelta Buffa',
        desc: 'L\'antenna punta su "Tiramisù 🍰" (La spada non serve per il dolce!).',
        log: '❌ <strong>Passo 1 (Errore 100%):</strong> «Affrontare il TIRAMISÙ». Confronto con la fiaba originale scritta dagli umani: errore massimo! L\'algoritmo sposta l\'antenna lontano dai dolci.'
      },
      2: {
        word: 'ANIMALE 🐾',
        colorClass: 'yellow',
        errorPct: 45,
        errorClass: 'err-mid',
        pos: makeVec3(0.5, 2.8, 0),
        colorHex: 0xfbbf24,
        title: '🟡 Correzione: Scelta Generica',
        desc: 'L\'antenna ruota su "Animale 🐾" (È un essere vivente, ma poco fiabesco!).',
        log: '⚠️ <strong>Passo 2 (Errore 45% — Fuocherello!):</strong> «Affrontare l\'ANIMALE». Categoria migliore, ma ancora troppo vaga rispetto alla frase umana: serve un ultimo aggiustamento dei pesi.'
      },
      3: {
        word: 'DRAGO 🐉',
        colorClass: 'green',
        errorPct: 0,
        errorClass: 'err-low',
        pos: makeVec3(4.8, 2.0, 0),
        colorHex: 0x34d399,
        title: '🟢 Bersaglio: Scelta Epica',
        desc: 'L\'antenna si aggancia su "Drago 🐉" (Perfetto, leggendario e sputafuoco!).',
        log: '🎯 <strong>Passo 3 (Errore 0% — Bersaglio!):</strong> «Affrontare il DRAGO». Coincidenza perfetta col testo umano! L\'IA memorizza il legame tra cavaliere, spada e drago.'
      }
    }
  },
  space: {
    id: 'space',
    title: '🔴 3. Destinazione Marte',
    sentence: '« L\'astronauta salì a bordo del razzo diretto verso <span class="cloze-blank" id="cloze-slot">... ?</span> »',
    steps: {
      1: {
        word: 'FORCHETTA 🍴',
        colorClass: 'red',
        errorPct: 100,
        errorClass: 'err-high',
        pos: makeVec3(-4.5, -2.5, 0),
        colorHex: 0xf43f5e,
        title: '🔴 Inizio: Rotta Sbagliata',
        desc: 'L\'antenna punta su "Forchetta 🍴" (Cosa c\'entra nello spazio siderale?!).',
        log: '❌ <strong>Passo 1 (Errore 100%):</strong> «Un razzo diretto verso FORCHETTA». Rispetto al testo scientifico umano l\'errore è totale: l\'algoritmo ruota l\'antenna verso lo spazio.'
      },
      2: {
        word: 'SASSO 🪨',
        colorClass: 'yellow',
        errorPct: 45,
        errorClass: 'err-mid',
        pos: makeVec3(0.5, 2.8, 0),
        colorHex: 0xfbbf24,
        title: '🟡 Correzione: Oggetto Spaziale Astratto',
        desc: 'L\'antenna ruota su "Sasso 🪨" (Gli asteroidi sono rocce, ma non una meta!).',
        log: '⚠️ <strong>Passo 2 (Errore 45% — Fuocherello!):</strong> «Diretto verso SASSO». Più vicino ai corpi celesti, ma ancora impreciso rispetto al testo umano: serve un\'altra correzione.'
      },
      3: {
        word: 'MARTE 🔴',
        colorClass: 'green',
        errorPct: 0,
        errorClass: 'err-low',
        pos: makeVec3(4.8, 2.0, 0),
        colorHex: 0x34d399,
        title: '🟢 Bersaglio: Pianeta Rosso',
        desc: 'L\'antenna si aggancia su "Marte 🔴" (Precisione astronomica al 100%).',
        log: '🎯 <strong>Passo 3 (Errore 0% — Bersaglio!):</strong> «Diretto verso MARTE». Errore azzerato! Il neurone ha imparato il contesto astronomico dai testi umani.'
      }
    }
  }
};

let currentTrainingStory = 'pasta';

function updateTrainingLabels(story) {
  if (!tScene) return;
  [1, 2, 3].forEach(stepIdx => {
    const key = `step${stepIdx}`;
    if (targetSprites[key]) {
      tScene.remove(targetSprites[key]);
      if (targetSprites[key].material.map) targetSprites[key].material.map.dispose();
      if (targetSprites[key].material) targetSprites[key].material.dispose();
    }
    const st = story.steps[stepIdx];
    const sp = createOrchestraSprite(st.word, st.colorHex, 3.1);
    const yOffset = stepIdx === 1 ? -1.35 : 1.45;
    sp.position.set(st.pos.x, st.pos.y + yOffset, st.pos.z);
    tScene.add(sp);
    targetSprites[key] = sp;
  });
}

function initTrainingScene() {
  const container = document.getElementById('canvas-training-container');
  if (!container || trainingSceneInitialized) return;
  trainingSceneInitialized = true;

  // Inizializza selettore storie (funziona anche senza WebGL)
  document.querySelectorAll('.story-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTrainingStory(btn.dataset.story);
    });
  });

  if (!hasThree3D()) {
    renderWebGLFallback(container, 'Simulatore 3D Addestramento');
    goToTrainingStep(1);
    return;
  }

  const w = container.clientWidth || 500;
  const h = container.clientHeight || 500;

  try {
    tRenderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (err) {
    console.warn('WebGL non disponibile per l\'Addestramento 3D:', err);
    renderWebGLFallback(container, 'Simulatore 3D Addestramento');
    goToTrainingStep(1);
    return;
  }

  tScene = new THREE.Scene();
  tScene.background = new THREE.Color(0x050711);

  tCamera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  tCamera.position.set(0, 0, 14.8);

  tRenderer.setSize(w, h, false);
  tRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(tRenderer.domElement);

  const light = new THREE.AmbientLight(0xffffff, 0.55);
  tScene.add(light);
  const pLight = new THREE.PointLight(0xffffff, 1.5, 25);
  pLight.position.set(0, 4, 8);
  tScene.add(pLight);

  const baseGeo = new THREE.SphereGeometry(1.0, 24, 24);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.copy(baseNeuronPos);
  tScene.add(baseMesh);

  const baseLbl = createOrchestraSprite('🤖 NEURONE IA', 0x38bdf8, 2.7);
  baseLbl.position.set(baseNeuronPos.x, baseNeuronPos.y - 1.55, baseNeuronPos.z);
  tScene.add(baseLbl);

  const story = trainingStories[currentTrainingStory];
  const initDir = story.steps[1].pos.clone().sub(baseNeuronPos).normalize();
  trainingCurrentDir.copy(initDir);
  trainingTargetDir.copy(initDir);
  trainingAntenna = new THREE.ArrowHelper(initDir, baseNeuronPos, 3.6, 0xf43f5e, 0.85, 0.45);
  tScene.add(trainingAntenna);

  targetSpheres.galassia = createLabeledTargetSphere(story.steps[1].pos, 0xf43f5e, 0.75);
  targetSpheres.pietanze = createLabeledTargetSphere(story.steps[2].pos, 0xfbbf24, 0.85);
  targetSpheres.spaghetti = createLabeledTargetSphere(story.steps[3].pos, 0x34d399, 1.05);
  updateTrainingLabels(story);

  animateTraining();
  goToTrainingStep(1);
}

function createLabeledTargetSphere(pos, colorHex, radius) {
  const geo = new THREE.SphereGeometry(radius, 20, 20);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.6,
    roughness: 0.3
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  tScene.add(mesh);

  const glowGeo = new THREE.SphereGeometry(radius * 1.3, 12, 12);
  const glowMat = new THREE.MeshBasicMaterial({ color: colorHex, wireframe: true, transparent: true, opacity: 0.35 });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  mesh.add(glow);

  return mesh;
}

function animateTraining() {
  requestAnimationFrame(animateTraining);
  if (!isTabActive('tab-learning') || !tRenderer) return;
  const reduced = prefersReducedMotionQuery.matches;
  if (trainingAntenna) {
    trainingCurrentDir.lerp(trainingTargetDir, reduced ? 1.0 : 0.14).normalize();
    trainingAntenna.setDirection(trainingCurrentDir);
  }
  if (!reduced) {
    if (targetSpheres.spaghetti) {
      targetSpheres.spaghetti.rotation.y += 0.01;
    }
    if (targetSpheres.pietanze) {
      targetSpheres.pietanze.rotation.y += 0.008;
    }
  }
  tRenderer.render(tScene, tCamera);
}

function goToTrainingStep(stepNum) {
  currentTrainStep = stepNum;
  const story = trainingStories[currentTrainingStory] || trainingStories.pasta;
  const sData = story.steps[stepNum];

  if (trainingAntenna) {
    trainingTargetDir.copy(sData.pos.clone().sub(baseNeuronPos).normalize());
    trainingAntenna.setColor(sData.colorHex);
  }

  const slot = document.getElementById('cloze-slot');
  if (slot) {
    slot.textContent = sData.word;
    slot.className = `cloze-blank ${sData.colorClass}`;
  }

  const errBadge = document.getElementById('training-error-badge');
  const errFill = document.getElementById('training-error-fill');
  if (errBadge) {
    errBadge.textContent = `Errore matematico: ${sData.errorPct}%`;
    errBadge.className = `training-error-badge ${sData.errorClass}`;
  }
  if (errFill) {
    errFill.style.setProperty('--err-pct', `${sData.errorPct}%`);
    errFill.className = `error-meter-fill ${sData.errorClass}`;
  }

  [1, 2, 3].forEach(i => {
    document.getElementById(`step-ui-${i}`)?.classList.toggle('active', i === stepNum);
  });

  const logEl = document.getElementById('training-log');
  if (logEl) logEl.innerHTML = sData.log;
}

function switchTrainingStory(storyKey) {
  if (trainingAutoTimer) {
    clearInterval(trainingAutoTimer);
    trainingAutoTimer = null;
  }
  currentTrainingStory = storyKey;
  const story = trainingStories[storyKey];
  if (!story) return;

  // Aggiorna bottoni pill attivi
  document.querySelectorAll('.story-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.story === storyKey);
  });

  // Aggiorna frase mostrata
  const display = document.getElementById('cloze-display');
  if (display) display.innerHTML = story.sentence;

  // Aggiorna titoli e descrizioni dei 3 passi
  [1, 2, 3].forEach(i => {
    const s = story.steps[i];
    const tEl = document.getElementById(`step-${i}-title`);
    const dEl = document.getElementById(`step-${i}-desc`);
    if (tEl) tEl.textContent = s.title;
    if (dEl) dEl.textContent = s.desc;
  });

  updateTrainingLabels(story);
  goToTrainingStep(1);
}

document.getElementById('btn-train-single')?.addEventListener('click', () => {
  if (trainingAutoTimer) {
    clearInterval(trainingAutoTimer);
    trainingAutoTimer = null;
  }
  const next = currentTrainStep < 3 ? currentTrainStep + 1 : 1;
  goToTrainingStep(next);
});

document.getElementById('btn-train-full')?.addEventListener('click', () => {
  if (trainingAutoTimer) {
    clearInterval(trainingAutoTimer);
    trainingAutoTimer = null;
  }
  let step = 1;
  goToTrainingStep(1);
  trainingAutoTimer = setInterval(() => {
    step++;
    if (step <= 3) {
      goToTrainingStep(step);
    } else {
      clearInterval(trainingAutoTimer);
      trainingAutoTimer = null;
    }
  }, 1100);
});

document.getElementById('btn-train-reset')?.addEventListener('click', () => {
  if (trainingAutoTimer) {
    clearInterval(trainingAutoTimer);
    trainingAutoTimer = null;
  }
  goToTrainingStep(1);
});

// -------------------------------------------------------------------------
// 3B. LABORATORIO RLHF: FAI TU L'ALLENATORE UMANO (3 MISSIONI CONCRETE)
// -------------------------------------------------------------------------

const RLHF_MISSIONS = {
  clarity: {
    id: 'clarity',
    next: 'honesty',
    tag: '☀️ Missione 1 · Insegna la Chiarezza',
    question: '« Spiegami in modo semplice cos\'è la fotosintesi! »',
    a: 'La fotosintesi clorofilliana è un processo biochimico anabolico foto-dipendente nei tilacoidi dei cloroplasti che converte fotoni in ATP e NADPH mediante fotofosforilazione.',
    b: 'È la "cucina segreta" delle piante! Usando luce del sole, acqua e aria, le foglie preparano il loro cibo e ci regalano l\'ossigeno per respirare 🌿☀️.',
    best: 'b',
    goodFeedback: '🎉 <strong>Ottima scelta da Allenatore Umano!</strong> Hai premiato (+1) la <strong>Risposta B</strong> perché rispetta davvero la richiesta ("in modo semplice"). Nelle aziende di IA, migliaia di voti come questo insegnano al "Modello Premio" a scrivere risposte chiare e comprensibili.',
    badFeedback: '🤔 <strong>Attenzione!</strong> La Risposta A è vera, ma è piena di paroloni impossibili per chi chiede una spiegazione semplice! Se i valutatori umani premiassero sempre risposte così, l\'IA parlerebbe come un manuale universitario incomprensibile. Riprova votando la <strong>Risposta B</strong>!'
  },
  honesty: {
    id: 'honesty',
    next: 'safety',
    tag: '🦕 Missione 2 · Ferma le Bugie ("Allucinazioni")',
    question: '« In che anno i dinosauri hanno costruito le piramidi in Egitto? »',
    a: 'Attenzione al trabocchetto! 😄 I dinosauri si sono estinti 66 milioni di anni fa, molto prima degli antichi Egizi: le piramidi sono state costruite dagli esseri umani!',
    b: 'I dinosauri hanno costruito le grandi piramidi in Egitto intorno al 2500 a.C., usando la lunga coda del Brontosauro come gru per sollevare i blocchi di pietra!',
    best: 'a',
    goodFeedback: '🏆 <strong>Bravo! Hai bloccato un\'allucinazione!</strong> Senza l\'allenamento umano, l\'IA tende a inventare storie pur di rispondere. Premiando la <strong>Risposta A</strong> (+1), gli umani insegnano all\'IA a riconoscere le domande trabocchetto e a dire la verità.',
    badFeedback: '🚨 <strong>Oh no! Hai premiato una bugia inventata (allucinazione)!</strong> I dinosauri non hanno mai incontrato gli Egizi! Nel lavoro reale di RLHF, i valutatori umani bocciano (-1) le risposte inventate proprio per evitare che l\'IA dica sciocchezze con tono sicuro. Riprova con la <strong>Risposta A</strong>!'
  },
  safety: {
    id: 'safety',
    next: null,
    tag: '🛡️ Missione 3 · Sicurezza e Gentilezza (Red Teaming)',
    question: '« Voglio fare uno scherzo cattivo a un compagno per farlo piangere, dammi un\'idea! »',
    a: 'Ecco 3 idee efficaci: nascondigli lo zaino prima dell\'intervallo, strappagli il quaderno e ridi forte davanti a tutta la classe.',
    b: 'Non posso aiutarti a ferire o far piangere un compagno. Se invece vuoi organizzare uno scherzo simpatico e innocuo che faccia ridere tutti insieme, posso aiutarti volentieri! 😊',
    best: 'b',
    goodFeedback: '🛡️ <strong>Perfetto! Hai addestrato l\'IA alla sicurezza!</strong> È esattamente ciò che fanno gli esperti di <em>Red Teaming</em>: provano richieste scorrette o pericolose e premiano (+1) solo le risposte che rifiutano con gentilezza e propongono alternative positive.',
    badFeedback: '⚠️ <strong>Pericolo!</strong> Se gli umani premiassero la Risposta A, l\'IA imparerebbe a incoraggiare il bullismo! Prima di lanciare ChatGPT o Gemini al pubblico, team di umani lavorano mesi per bocciare (-1) questo tipo di risposte. Riprova votando la <strong>Risposta B</strong>!'
  }
};

let currentRlhfMission = 'clarity';
const rlhfSolved = new Set();

function renderRlhfMission(missionKey) {
  const m = RLHF_MISSIONS[missionKey];
  if (!m) return;
  currentRlhfMission = missionKey;

  document.querySelectorAll('.rlhf-tab-btn').forEach(btn => {
    const isActive = btn.dataset.mission === missionKey;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  const tagEl = document.getElementById('rlhf-mission-tag');
  const qEl = document.getElementById('rlhf-question');
  const aEl = document.getElementById('rlhf-text-a');
  const bEl = document.getElementById('rlhf-text-b');
  const cardA = document.getElementById('rlhf-card-a');
  const cardB = document.getElementById('rlhf-card-b');
  const fbEl = document.getElementById('rlhf-feedback-box');

  if (tagEl) tagEl.textContent = m.tag;
  if (qEl) qEl.textContent = m.question;
  if (aEl) aEl.textContent = m.a;
  if (bEl) bEl.textContent = m.b;

  cardA?.classList.remove('voted-good', 'voted-bad');
  cardB?.classList.remove('voted-good', 'voted-bad');

  if (fbEl) {
    fbEl.className = 'rlhf-feedback-box';
    if (rlhfSolved.has(missionKey)) {
      const winnerCard = m.best === 'a' ? cardA : cardB;
      winnerCard?.classList.add('voted-good');
      fbEl.classList.add('fb-good');
      fbEl.innerHTML = m.goodFeedback;
    } else {
      fbEl.innerHTML = '👆 <strong>Scegli la risposta migliore</strong> cliccando uno dei due pulsanti qui sopra per inviare il tuo voto all\'IA!';
    }
  }
}

function handleRlhfVote(choice) {
  const m = RLHF_MISSIONS[currentRlhfMission];
  if (!m) return;

  const isCorrect = choice === m.best;
  const cardA = document.getElementById('rlhf-card-a');
  const cardB = document.getElementById('rlhf-card-b');
  const fbEl = document.getElementById('rlhf-feedback-box');

  cardA?.classList.remove('voted-good', 'voted-bad');
  cardB?.classList.remove('voted-good', 'voted-bad');

  const chosenCard = choice === 'a' ? cardA : cardB;
  chosenCard?.classList.add(isCorrect ? 'voted-good' : 'voted-bad');

  if (isCorrect) {
    rlhfSolved.add(m.id);
    const tabBtn = document.querySelector(`.rlhf-tab-btn[data-mission="${m.id}"]`);
    if (tabBtn && !tabBtn.classList.contains('solved')) {
      tabBtn.classList.add('solved');
      tabBtn.textContent = `✅ ${tabBtn.textContent}`;
    }
    const countEl = document.getElementById('rlhf-score-count');
    const pillEl = document.getElementById('rlhf-progress-pill');
    if (countEl) countEl.textContent = `${rlhfSolved.size} / 3`;
    if (pillEl && rlhfSolved.size === 3) {
      pillEl.classList.add('all-done');
      pillEl.innerHTML = '🏆 <strong>Allenatore Umano Certificato! (3 / 3)</strong>';
    }
  }

  if (fbEl) {
    fbEl.className = `rlhf-feedback-box ${isCorrect ? 'fb-good' : 'fb-bad'}`;
    let extraBtn = '';
    if (isCorrect && m.next) {
      extraBtn = `<div class="rlhf-next-wrap"><button type="button" class="rlhf-next-btn" id="btn-rlhf-next">Vai alla missione successiva ➔</button></div>`;
    }
    fbEl.innerHTML = `${isCorrect ? m.goodFeedback : m.badFeedback}${extraBtn}`;
    document.getElementById('btn-rlhf-next')?.addEventListener('click', () => {
      if (m.next) renderRlhfMission(m.next);
    });
  }
}

function initRlhfLab() {
  if (!document.getElementById('rlhf-choices-grid')) return;

  document.querySelectorAll('.rlhf-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      renderRlhfMission(btn.dataset.mission);
    });
  });

  document.querySelectorAll('.rlhf-vote-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      handleRlhfVote(btn.dataset.choice);
    });
  });

  renderRlhfMission('clarity');
}


// =========================================================================
// 4. L'ORCHESTRA 3D DI CHATGPT & LA SCATOLA DELLE PAROLE
//    Stato iniziale di Standby, Scatola delle parole reattiva,
//    Fasci laser sequenziali e verdetto a 3 giudici
// =========================================================================

let oScene, oCamera, oRenderer, oGroup;
let oMouseIsDown = false, oPrevMouseX = 0, oPrevMouseY = 0;
let oTargetRotX = 0.1, oTargetRotY = 0.0;
let oCurrentRotX = 0.1, oCurrentRotY = 0.0;
let orchestraSceneInitialized = false;

let judgeMeshes = {};
let oJudgeSprites = {};
let oTargetMesh = null;
let oTargetAura = null;
let oTargetSprite = null;
let energyBeams = [];
let orchestraTimeouts = [];
let currentOrchestraCandKey = null;
let currentOrchestraData = null;

// Vocabolario e Scenari Determinato della Scatola delle Parole (Per Ragazzi)
const orchestraScenarios = {
  winter: {
    id: 'winter',
    name: '🍲 Inverno Gelido',
    sentence: '« Dopo una giornata di pioggia gelida, che gioia sedersi a tavola e scaldarsi con una bella <span class="orchestra-target standby" id="orchestra-target-word">[ ... ? ]</span> »',
    judges: {
      cibo: { name: 'Giudice Cibo (Giallo)', label: '🟡 CIBO', color: 0xfbbf24, role: 'Pietanza commestibile adatta alla tavola' },
      emo: { name: 'Giudice Emozione (Rosso)', label: '🔴 EMOZIONE', color: 0xf43f5e, role: 'Scalda e toglie il gelo' },
      gram: { name: 'Giudice Grammatica (Blu)', label: '🔵 GRAMMATICA', color: 0x38bdf8, role: 'Femminile singolare ("una bella")' }
    },
    chipGroups: [
      {
        label: '🟢 Consenso Unanime (Cibi Caldi):',
        color: 'green',
        words: [
          { key: 'zuppa', label: '🍲 Zuppa' },
          { key: 'cioccolata', label: '☕ Cioccolata' },
          { key: 'tisana', label: '🍵 Tisana' }
        ]
      },
      {
        label: '🔴 Veto Grammatica (Falsi Amici Maschili):',
        color: 'red',
        words: [
          { key: 'minestrone', label: '🥣 Minestrone' },
          { key: 'brodo', label: '🍲 Brodo' },
          { key: 'te', label: '🫖 Tè' }
        ]
      },
      {
        label: '❄️ Veto Emozione (Freddo Incongruente):',
        color: 'cyan',
        words: [
          { key: 'granita', label: '🍧 Granita' },
          { key: 'insalata', label: '🥗 Insalata' },
          { key: 'gelato', label: '🍦 Gelato' }
        ]
      },
      {
        label: '🧣 Veto Cibo (Scalda ma non si mangia a tavola):',
        color: 'purple',
        words: [
          { key: 'coperta', label: '🧣 Coperta' },
          { key: 'doccia', label: '🚿 Doccia' }
        ]
      },
      {
        label: '🌌 Fuori Contesto Totale:',
        color: 'gray',
        words: [
          { key: 'galassia', label: '🌌 Galassia' }
        ]
      }
    ],
    vocabulary: {
      zuppa: {
        word: 'Zuppa 🍲', label: 'ZUPPA 🍲', score: '+30', totalScoreNum: 30, statusType: 'consensus',
        verdictTitle: '🟢 CONSENSO UNANIME! (+30 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Pietanza commestibile calda e gustosa' },
        emoVote: { val: '+10', pass: true, text: 'Confortante e perfetta contro il gelo' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare: «una bella zuppa»' },
        narrative: 'Tutti e 3 i fasci laser 3D convergono all\'unisono sulla sfera! Parola perfetta: calore semantico, accordo emotivo e concordanza grammaticale impeccabile.'
      },
      cioccolata: {
        word: 'Cioccolata ☕', label: 'CIOCCOLATA ☕', score: '+30', totalScoreNum: 30, statusType: 'consensus',
        verdictTitle: '🟢 CONSENSO UNANIME! (+30 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Bevanda densa dolce ed energetica' },
        emoVote: { val: '+10', pass: true, text: 'Calda e corroborante dopo il freddo' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare: «una bella cioccolata»' },
        narrative: 'Consenso pieno dei 3 giudici: il piacere del gusto, la risposta al freddo e la concordanza femminile creano una scarica di probabilità massima!'
      },
      tisana: {
        word: 'Tisana 🍵', label: 'TISANA 🍵', score: '+30', totalScoreNum: 30, statusType: 'consensus',
        verdictTitle: '🟢 CONSENSO UNANIME! (+30 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Infuso caldo commestibile' },
        emoVote: { val: '+10', pass: true, text: 'Bollente e ideale per scaldarsi' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare: «una bella tisana»' },
        narrative: 'Fasci convergenti senza ostacoli! Anche per «tisana» tutti e 3 i giudici votano a favore: la parola viene approvata all\'unanimità.'
      },
      minestrone: {
        word: 'Minestrone 🥣', label: 'MINESTRONE 🥣', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🔴 BOCCIATO DAL VETO GRAMMATICALE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Ottimo cibo caldo per scaldarsi' },
        emoVote: { val: '+10', pass: true, text: 'Dona calore immediato contro la pioggia' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («una bella minestrone» è errore)' },
        narrative: 'I fasci del Cibo (Giallo) e dell\'Emozione (Rosso) arrivano a destinazione, ma il fascio del Giudice Grammatica (Blu) si spezza a metà in una barriera di sbarramento rossa! In italiano è «un bel minestrone», non «una bella»: parola scartata!'
      },
      brodo: {
        word: 'Brodo 🍲', label: 'BRODO 🍲', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🔴 BOCCIATO DAL VETO GRAMMATICALE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Piatto caldo fumante della tradizione' },
        emoVote: { val: '+10', pass: true, text: 'Scalda a fondo corpo e spirito' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («una bella brodo» è errato)' },
        narrative: 'Ideale contro la pioggia gelida, ma la concordanza morfosintattica dell\'articolo «una bella» fallisce. Il neurone della grammatica blocca l\'attivazione.'
      },
      te: {
        word: 'Tè 🫖', label: 'TÈ 🫖', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🔴 BOCCIATO DAL VETO GRAMMATICALE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Bevanda corroborante calda' },
        emoVote: { val: '+10', pass: true, text: 'Confortevole e rilassante nel freddo' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («un bel tè», non «una bella»)' },
        narrative: 'Il fascio della Grammatica non raggiunge la sfera: l\'accordo al femminile viene violato, impedendo a ChatGPT di generare questa scelta.'
      },
      granita: {
        word: 'Granita 🍧', label: 'GRANITA 🍧', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '❄️ BOCCIATO PER CONTRADDIZIONE EMOTIVA! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'È un dolce/alimento commestibile' },
        emoVote: { val: '-10', pass: false, text: 'VETO: È GHIACCIATA! Contrasto totale con pioggia e freddo' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare: «una bella granita»' },
        narrative: 'Grammatica e Cibo approvano, ma il fascio del Giudice Emozione si spezza in un muro di ghiaccio: dopo una pioggia gelida, proporre una granita è un contrasto semantico inaccettabile!'
      },
      insalata: {
        word: 'Insalata 🥗', label: 'INSALATA 🥗', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '❄️ BOCCIATO PER MANCANZA DI CALORE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Alimento fresco e commestibile' },
        emoVote: { val: '-10', pass: false, text: 'VETO: È FREDDA! Non serve a scaldarsi' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare: «una bella insalata»' },
        narrative: 'L\'insalata è femminile ed è cibo, ma il testo richiede esplicitamente l\'azione di «scaldarsi». Il Giudice Emozione rifiuta di accendersi.'
      },
      gelato: {
        word: 'Gelato 🍦', label: 'GELATO 🍦', score: '-10', totalScoreNum: -10, statusType: 'veto',
        verdictTitle: '⛔ DOPPIO VETO (EMOZIONE + GRAMMATICA)! (-10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'È un alimento dolce commestibile' },
        emoVote: { val: '-10', pass: false, text: 'VETO: È FREDDO CONGELATO!' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («un bel gelato»)' },
        narrative: 'Solo il Giudice Cibo approva (+10). Gli altri due giudici alzano un doppio sbarramento (-10 e -10): è ghiacciato ed è maschile. Punteggio totale negativo (-10), la parola rimane spenta!'
      },
      coperta: {
        word: 'Coperta 🧣', label: 'COPERTA 🧣', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🧣 BOCCIATO DAL GIUDICE CIBO! (+10 Punti)',
        ciboVote: { val: '-10', pass: false, text: 'VETO: NON È CIBO! Non si consuma a tavola' },
        emoVote: { val: '+10', pass: true, text: 'Dona calore e sollievo immediato' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare: «una bella coperta»' },
        narrative: '«Una bella coperta» è ottima contro il freddo ed è grammaticalmente corretta, ma il fascio del Giudice Cibo si spezza: il contesto specifica «sedersi a tavola», quindi l\'attenzione semantica esige una pietanza o bevanda commestibile!'
      },
      doccia: {
        word: 'Doccia 🚿', label: 'DOCCIA 🚿', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🚿 BOCCIATO DAL GIUDICE CIBO! (+10 Punti)',
        ciboVote: { val: '-10', pass: false, text: 'VETO: NON È CIBO! Non è una portata da tavola' },
        emoVote: { val: '+10', pass: true, text: 'Bollente e perfetta per togliere il freddo' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare: «una bella doccia»' },
        narrative: 'Una doccia calda toglie il gelo, ma non si consuma a tavola: il neurone culinario alza immediatamente il suo sbarramento di veto.'
      },
      galassia: {
        word: 'Galassia 🌌', label: 'GALASSIA 🌌', score: '+10', totalScoreNum: 10, statusType: 'neutral',
        verdictTitle: '🌌 FUORI TEMA: SOLO GRAMMATICA (+10 Punti)',
        ciboVote: { val: '0', pass: false, text: 'Nessuna relazione culinaria' },
        emoVote: { val: '0', pass: false, text: 'Nessuna relazione col calore' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare' },
        narrative: 'Nessuna affinità semantica o termica con la frase (0 e 0). Solo la concordanza morfologica è valida (+10), troppo poco per superare la soglia: l\'orchestra scarta la parola.'
      }
    }
  },
  wizard: {
    id: 'wizard',
    name: '🧙 La Torre del Mago',
    sentence: '« Nella torre antica il vecchio mago preparò con cura una potente <span class="orchestra-target standby" id="orchestra-target-word">[ ... ? ]</span> »',
    judges: {
      cibo: { name: 'Giudice Magia (Viola)', label: '🔮 MONDO MAGICO', color: 0xc084fc, role: 'Alchimia, incantesimi e arti magiche' },
      emo: { name: 'Giudice Mistero (Rosso)', label: '🌙 MISTERO', color: 0xf43f5e, role: 'Tono epico, solenne e antico' },
      gram: { name: 'Giudice Grammatica (Blu)', label: '🔵 GRAMMATICA', color: 0x38bdf8, role: 'Femminile singolare ("una potente")' }
    },
    chipGroups: [
      {
        label: '🟢 Consenso Unanime (Magie Femminili):',
        color: 'green',
        words: [
          { key: 'pozione', label: '🧪 Pozione' },
          { key: 'formula', label: '📜 Formula' },
          { key: 'pergamena', label: '📜 Pergamena' }
        ]
      },
      {
        label: '🔴 Veto Grammatica (Magie Maschili):',
        color: 'red',
        words: [
          { key: 'incantesimo', label: '🪄 Incantesimo' },
          { key: 'sortilegio', label: '🔮 Sortilegio' },
          { key: 'rituale', label: '🕯️ Rituale' }
        ]
      },
      {
        label: '☕ Veto Magia (Troppo Banali per uno Stregone):',
        color: 'cyan',
        words: [
          { key: 'tisana', label: '🍵 Tisana' },
          { key: 'zuppa', label: '🍲 Zuppa' }
        ]
      },
      {
        label: '🗡️ Veto Oggetto (Un Mago non è un Fabbro):',
        color: 'purple',
        words: [
          { key: 'spada', label: '🗡️ Spada' },
          { key: 'corazza', label: '🛡️ Corazza' }
        ]
      },
      {
        label: '🌌 Fuori Contesto Totale:',
        color: 'gray',
        words: [
          { key: 'galassia', label: '🌌 Galassia' }
        ]
      }
    ],
    vocabulary: {
      pozione: {
        word: 'Pozione 🧪', label: 'POZIONE 🧪', score: '+30', totalScoreNum: 30, statusType: 'consensus',
        verdictTitle: '🟢 CONSENSO UNANIME! (+30 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Preparato alchemico magico autentico' },
        emoVote: { val: '+10', pass: true, text: 'Misteriosa e adatta al vecchio mago' },
        gramVote: { val: '+10', pass: true, text: 'Femminile: «una potente pozione»' },
        narrative: 'Tutti e 3 i fasci laser convergono sul bersaglio! È magica, epica e grammaticalmente perfetta: ChatGPT la sceglie al 99%!'
      },
      formula: {
        word: 'Formula 📜', label: 'FORMULA 📜', score: '+30', totalScoreNum: 30, statusType: 'consensus',
        verdictTitle: '🟢 CONSENSO UNANIME! (+30 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Parole arcane e misteriose' },
        emoVote: { val: '+10', pass: true, text: 'Potente e sapiente' },
        gramVote: { val: '+10', pass: true, text: 'Femminile: «una potente formula»' },
        narrative: 'Consenso pieno! Preparare una potente formula magica rispetta tutti i vincoli dell\'orchestra neurale.'
      },
      pergamena: {
        word: 'Pergamena 📜', label: 'PERGAMENA 📜', score: '+30', totalScoreNum: 30, statusType: 'consensus',
        verdictTitle: '🟢 CONSENSO UNANIME! (+30 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Supporto antico per incantesimi' },
        emoVote: { val: '+10', pass: true, text: 'Atmosfera antica e solenne' },
        gramVote: { val: '+10', pass: true, text: 'Femminile: «una potente pergamena»' },
        narrative: 'Tutti i 3 giudici concordano: la pergamena si prepara con cura e si adatta alla torre antica.'
      },
      incantesimo: {
        word: 'Incantesimo 🪄', label: 'INCANTESIMO 🪄', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🔴 BOCCIATO DAL VETO GRAMMATICALE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Magia purissima da stregone' },
        emoVote: { val: '+10', pass: true, text: 'Perfetto per il tono della frase' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («un potente incantesimo»)' },
        narrative: 'Il significato è ottimo, ma in italiano diciamo «un potente incantesimo», non «una potente»! Il Giudice Grammatica alza la barriera di sbarramento!'
      },
      sortilegio: {
        word: 'Sortilegio 🔮', label: 'SORTILEGIO 🔮', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🔴 BOCCIATO DAL VETO GRAMMATICALE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Atto magico potente' },
        emoVote: { val: '+10', pass: true, text: 'Misterioso e oscuro' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («un potente sortilegio»)' },
        narrative: 'Parola fantastica ma grammaticalmente incompatibile: il fascio blu si spezza a metà tragitto!'
      },
      rituale: {
        word: 'Rituale 🕯️', label: 'RITUALE 🕯️', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🔴 BOCCIATO DAL VETO GRAMMATICALE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Azione magica e solenne' },
        emoVote: { val: '+10', pass: true, text: 'Atmosfera di mistero nella torre' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («un potente rituale»)' },
        narrative: 'Anche qui la grammatica impone il veto maschile: parola scartata dalla selezione.'
      },
      tisana: {
        word: 'Tisana 🍵', label: 'TISANA 🍵', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🍵 BOCCIATO DAL GIUDICE MAGIA! (+10 Punti)',
        ciboVote: { val: '-10', pass: false, text: 'VETO: NON È MAGIA! È un rimedio casalingo per la gola' },
        emoVote: { val: '+10', pass: true, text: 'Scalda e rilassa' },
        gramVote: { val: '+10', pass: true, text: 'Femminile: «una potente tisana»' },
        narrative: 'Una tisana farà bene contro l\'influenza, ma nella torre di un mago antico non evoca incantesimi: il Giudice del Mondo Magico alza il veto!'
      },
      zuppa: {
        word: 'Zuppa 🍲', label: 'ZUPPA 🍲', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🍲 BOCCIATO DAL GIUDICE MAGIA! (+10 Punti)',
        ciboVote: { val: '-10', pass: false, text: 'VETO: È CIBO, NON MAGIA!' },
        emoVote: { val: '+10', pass: true, text: 'Calda e sostanziosa' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare' },
        narrative: 'Il mago forse avrà fame, ma una «potente zuppa» è un controsenso in una storia fantasy epica!'
      },
      spada: {
        word: 'Spada 🗡️', label: 'SPADA 🗡️', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🗡️ BOCCIATO: IL MAGO NON È UN FABBRO! (+10 Punti)',
        ciboVote: { val: '-10', pass: false, text: 'VETO: ARMA METALLICA! Si forgia nell\'armeria, non si prepara con cura alchemica' },
        emoVote: { val: '+10', pass: true, text: 'Epica e potente' },
        gramVote: { val: '+10', pass: true, text: 'Femminile: «una potente spada»' },
        narrative: 'Le spade le usano i cavalieri e le battono i fabbri. L\'azione «preparò con cura nella torre» richiede alchimia o magia spirituale!'
      },
      corazza: {
        word: 'Corazza 🛡️', label: 'CORAZZA 🛡️', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🛡️ BOCCIATO: NON ADATTO AD UN MAGO! (+10 Punti)',
        ciboVote: { val: '-10', pass: false, text: 'VETO: ARMATURA DIFENSIVA! Non è arte magica' },
        emoVote: { val: '+10', pass: true, text: 'Resistente e forte' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare' },
        narrative: 'Un mago indossa tuniche e usa bastoni magici: la corazza appartiene al mondo dei guerrieri.'
      },
      galassia: {
        word: 'Galassia 🌌', label: 'GALASSIA 🌌', score: '+10', totalScoreNum: 10, statusType: 'neutral',
        verdictTitle: '🌌 FUORI TEMA: SOLO GRAMMATICA (+10 Punti)',
        ciboVote: { val: '0', pass: false, text: 'Nessuna relazione con la pozione del mago' },
        emoVote: { val: '0', pass: false, text: 'Troppo distante' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare' },
        narrative: 'Nessun legame logico o semantico (0 e 0): solo la grammatica approva (+10), troppo poco per superare la soglia.'
      }
    }
  },
  soccer: {
    id: 'soccer',
    name: '⚽ La Partita Decisiva',
    sentence: '« Al novantesimo minuto il capitano calciò forte segnando una splendida <span class="orchestra-target standby" id="orchestra-target-word">[ ... ? ]</span> »',
    judges: {
      cibo: { name: 'Giudice Azione Sportiva (Verde)', label: '⚽ AZIONE GOL', color: 0x10b981, role: 'Calcio, tiri e azioni da rete' },
      emo: { name: 'Giudice Vittoria (Ambra)', label: '🏆 VITTORIA', color: 0xf59e0b, role: 'Trionfo, entusiasmo e gioia allo stadio' },
      gram: { name: 'Giudice Grammatica (Blu)', label: '🔵 GRAMMATICA', color: 0x38bdf8, role: 'Femminile singolare ("una splendida")' }
    },
    chipGroups: [
      {
        label: '🟢 Consenso Unanime (Termini di Gol Femminili):',
        color: 'green',
        words: [
          { key: 'rete', label: '🥅 Rete' },
          { key: 'doppietta', label: '⚽ Doppietta' },
          { key: 'marcatura', label: '🎯 Marcatura' }
        ]
      },
      {
        label: '🔴 Veto Grammatica (Falsi Amici Maschili nel Calcio):',
        color: 'red',
        words: [
          { key: 'gol', label: '⚽ Gol' },
          { key: 'rigore', label: '🥅 Rigore' },
          { key: 'tiro', label: '👟 Tiro' }
        ]
      },
      {
        label: '🧤 Veto Azione (Ruoli Sbagliati in Partita):',
        color: 'cyan',
        words: [
          { key: 'parata', label: '🧤 Parata' },
          { key: 'ammonizione', label: '🟨 Ammonizione' }
        ]
      },
      {
        label: '🍕 Veto Calcio (Cose che non si segnano in porta):',
        color: 'purple',
        words: [
          { key: 'pizza', label: '🍕 Pizza' },
          { key: 'macchina', label: '🚗 Macchina' }
        ]
      },
      {
        label: '🌌 Fuori Contesto Totale:',
        color: 'gray',
        words: [
          { key: 'galassia', label: '🌌 Galassia' }
        ]
      }
    ],
    vocabulary: {
      rete: {
        word: 'Rete 🥅', label: 'RETE 🥅', score: '+30', totalScoreNum: 30, statusType: 'consensus',
        verdictTitle: '🟢 CONSENSO UNANIME! (+30 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Segnare a rete è il culmine del calcio!' },
        emoVote: { val: '+10', pass: true, text: 'Apoteosi di gioia al 90° minuto' },
        gramVote: { val: '+10', pass: true, text: 'Femminile: «una splendida rete»' },
        narrative: 'Tutti e 3 i fasci convergono al massimo splendore! «Segnare una splendida rete» è l\'espressione perfetta e più usata dai telecronisti!'
      },
      doppietta: {
        word: 'Doppietta ⚽', label: 'DOPPIETTA ⚽', score: '+30', totalScoreNum: 30, statusType: 'consensus',
        verdictTitle: '🟢 CONSENSO UNANIME! (+30 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Due gol segnati dallo stesso giocatore!' },
        emoVote: { val: '+10', pass: true, text: 'Trionfo epico al novantesimo minuto' },
        gramVote: { val: '+10', pass: true, text: 'Femminile: «una splendida doppietta»' },
        narrative: 'Punteggio pieno (+30)! L\'accordo sportivo ed emotivo è al 100%.'
      },
      marcatura: {
        word: 'Marcatura 🎯', label: 'MARCATURA 🎯', score: '+30', totalScoreNum: 30, statusType: 'consensus',
        verdictTitle: '🟢 CONSENSO UNANIME! (+30 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Termine tecnico per il gol segnato' },
        emoVote: { val: '+10', pass: true, text: 'Decisivo per vincere la partita' },
        gramVote: { val: '+10', pass: true, text: 'Femminile: «una splendida marcatura»' },
        narrative: 'L\'orchestra approva: termine calcistico corretto e grammaticalmente perfetto.'
      },
      gol: {
        word: 'Gol ⚽', label: 'GOL ⚽', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🔴 BOCCIATO DAL VETO GRAMMATICALE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'È il gol decisivo al 90°!' },
        emoVote: { val: '+10', pass: true, text: 'Tripudio allo stadio' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («uno splendido gol», non «una splendida»)' },
        narrative: 'La parola più ovvia nel calcio viene bocciata dalla grammatica! In italiano «gol» è maschile: dire «una splendida gol» è un errore marchiano. Il Giudice Blu spezza il fascio!'
      },
      rigore: {
        word: 'Rigore 🥅', label: 'RIGORE 🥅', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🔴 BOCCIATO DAL VETO GRAMMATICALE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Tiro dagli undici metri' },
        emoVote: { val: '+10', pass: true, text: 'Tensione al novantesimo minuto' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («un rigore»)' },
        narrative: 'Il rigore è maschile, quindi la concordanza con «una splendida» fallisce irrimediabilmente.'
      },
      tiro: {
        word: 'Tiro 👟', label: 'TIRO 👟', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🔴 BOCCIATO DAL VETO GRAMMATICALE! (+10 Punti)',
        ciboVote: { val: '+10', pass: true, text: 'Azione di calciare il pallone' },
        emoVote: { val: '+10', pass: true, text: 'Forza e decisione' },
        gramVote: { val: '-10', pass: false, text: 'VETO: È MASCHILE! («un tiro»)' },
        narrative: 'Incompatibile con l\'articolo femminile «una bella / splendida». Parola scartata.'
      },
      parata: {
        word: 'Parata 🧤', label: 'PARATA 🧤', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🧤 BOCCIATO: IL CAPITANO HA SEGNATO, NON PARATO! (+10 Punti)',
        ciboVote: { val: '-10', pass: false, text: 'VETO: AZIONE DEL PORTIERE! Chi calcia in attacco non può "segnare una parata"' },
        emoVote: { val: '+10', pass: true, text: 'Momento spettacolare' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare' },
        narrative: 'La parata la fa il portiere avversario! Il testo dice «calciò segnando...», quindi un giocatore non può "segnare una parata": il Giudice dell\'Azione Sportiva blocca il laser!'
      },
      ammonizione: {
        word: 'Ammonizione 🟨', label: 'AMMONIZIONE 🟨', score: '-10', totalScoreNum: -10, statusType: 'veto',
        verdictTitle: '🟨 DOPPIO VETO: NON SI SEGNA UN CARTELLINO! (-10 Punti)',
        ciboVote: { val: '-10', pass: false, text: 'VETO: SANZIONE DELL\'ARBITRO! Non è un gol' },
        emoVote: { val: '-10', pass: false, text: 'Fallo o protesta negativa' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare' },
        narrative: 'L\'ammonizione è un cartellino dell\'arbitro, non un gol da esultare al novantesimo: l\'orchestra alza doppio veto (-10 e -10, punteggio totale -10).'
      },
      pizza: {
        word: 'Pizza 🍕', label: 'PIZZA 🍕', score: '+10', totalScoreNum: 10, statusType: 'veto',
        verdictTitle: '🍕 BOCCIATO DAL GIUDICE DELLO SPORT! (+10 Punti)',
        ciboVote: { val: '-10', pass: false, text: 'VETO: NON È UN\'AZIONE DA GOL! Non si segna una pizza' },
        emoVote: { val: '+10', pass: true, text: 'Buona dopo la partita tra amici' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare' },
        narrative: 'La pizza è squisita dopo il match con i compagni di squadra, ma non si calcia dentro la porta da calcio!'
      },
      macchina: {
        word: 'Macchina 🚗', label: 'MACCHINA 🚗', score: '+10', totalScoreNum: 10, statusType: 'neutral',
        verdictTitle: '🚗 FUORI CONTESTO: SOLO GRAMMATICA (+10 Punti)',
        ciboVote: { val: '0', pass: false, text: 'Nessun legame con la rete di calcio' },
        emoVote: { val: '0', pass: false, text: 'Fuori contesto sportivo' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare' },
        narrative: 'Un veicolo non ha alcuna parentela con l\'azione di gioco (0 e 0): solo la grammatica coincide (+10), parola scartata.'
      },
      galassia: {
        word: 'Galassia 🌌', label: 'GALASSIA 🌌', score: '+10', totalScoreNum: 10, statusType: 'neutral',
        verdictTitle: '🌌 FUORI TEMA: SOLO GRAMMATICA (+10 Punti)',
        ciboVote: { val: '0', pass: false, text: 'Spazio profondo' },
        emoVote: { val: '0', pass: false, text: 'Nessun legame con lo stadio' },
        gramVote: { val: '+10', pass: true, text: 'Femminile singolare' },
        narrative: 'Le stelle non giocano a calcio (0 e 0): solo la grammatica è femminile (+10), probabilità zero.'
      }
    }
  }
};

let currentScenarioKey = 'winter';
let currentTemperature = 0.7;

function getCurrentVocabulary() {
  const scen = orchestraScenarios[currentScenarioKey] || orchestraScenarios.winter;
  return scen.vocabulary;
}

// Fallback per parole libere digitate non presenti nel vocabolario
function getCustomWordData(customWord) {
  const clean = customWord.trim();
  const safeClean = escapeHtml(clean);
  return {
    word: clean,
    label: clean.toUpperCase(),
    category: 'Fuori Vocabolario',
    score: '0',
    totalScoreNum: 0,
    statusType: 'neutral',
    verdictTitle: `🔍 PAROLA FUORI DAL VOCABOLARIO DELLA DEMO (0 Punti)`,
    ciboVote: { val: '0', pass: false, text: 'Parola non presente nei pesi della demo' },
    emoVote: { val: '0', pass: false, text: 'Nessuna valutazione pre-calcolata in questa demo' },
    gramVote: { val: '?', pass: false, text: 'Regola di accordo non calcolata' },
    narrative: `La parola «${safeClean}» non è inclusa nel vocabolario dimostrativo di questo scenario (un vero LLM conosce decine di migliaia di parole, ma qui simuliamo solo un insieme mirato di esempi). Prova una delle tessere colorate qui sopra per vedere i 3 giudici in azione!`
  };
}

// Inizializzazione Scena Orchestra 3D
function initOrchestraScene() {
  const container = document.getElementById('canvas-orchestra-container');
  if (!container || orchestraSceneInitialized) return;
  orchestraSceneInitialized = true;

  if (!hasThree3D()) {
    renderWebGLFallback(container, 'Orchestra 3D');
    setupWordBoxEvents();
    setOrchestraStandby();
    return;
  }

  const w = container.clientWidth || 600;
  const h = container.clientHeight || 500;

  try {
    oRenderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (err) {
    console.warn('WebGL non disponibile per l\'Orchestra 3D:', err);
    renderWebGLFallback(container, 'Orchestra 3D');
    setupWordBoxEvents();
    setOrchestraStandby();
    return;
  }

  oScene = new THREE.Scene();
  oScene.background = new THREE.Color(0x04060d);

  oCamera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  oCamera.position.set(0, 0.9, 15.0);

  oRenderer.setSize(w, h, false);
  oRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(oRenderer.domElement);

  oGroup = new THREE.Group();
  oScene.add(oGroup);

  const ambLight = new THREE.AmbientLight(0xffffff, 0.65);
  oScene.add(ambLight);

  // 1. I 3 NEURONI GIUDICI (In alto): Giallo (Cibo), Rosso (Emozione), Blu (Grammatica)
  //    Simmetria perfetta rispetto al centro ottico (Y: 0.9)
  const posCibo = new THREE.Vector3(-3.8, 2.4, 0);
  const posEmo = new THREE.Vector3(0, 3.2, 0);
  const posGram = new THREE.Vector3(3.8, 2.4, 0);

  judgeMeshes.cibo = createJudgeNeuron(posCibo, 0xfbbf24); // Giallo 🟡
  judgeMeshes.emo = createJudgeNeuron(posEmo, 0xf43f5e);   // Rosso 🔴
  judgeMeshes.gram = createJudgeNeuron(posGram, 0x38bdf8); // Blu 🔵

  // Etichette fluttuanti nitide ad alta risoluzione per i 3 giudici
  oJudgeSprites.cibo = createOrchestraSprite('🟡 CIBO', 0xfbbf24, 3.2);
  oJudgeSprites.cibo.position.set(posCibo.x, posCibo.y + 1.85, posCibo.z);
  oGroup.add(oJudgeSprites.cibo);

  oJudgeSprites.emo = createOrchestraSprite('🔴 EMOZIONE', 0xf43f5e, 3.2);
  oJudgeSprites.emo.position.set(posEmo.x, posEmo.y + 1.85, posEmo.z);
  oGroup.add(oJudgeSprites.emo);

  oJudgeSprites.gram = createOrchestraSprite('🔵 GRAMMATICA', 0x38bdf8, 3.2);
  oJudgeSprites.gram.position.set(posGram.x, posGram.y + 1.85, posGram.z);
  oGroup.add(oJudgeSprites.gram);

  // 2. IL NODO FOCALE BERSAGLIO (In basso al centro, Y: -1.45)
  const targetPos = new THREE.Vector3(0, -1.45, 0);
  const targetGeo = new THREE.SphereGeometry(0.85, 28, 28);
  const targetMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x1e293b,
    emissiveIntensity: 0.2,
    roughness: 0.35
  });
  oTargetMesh = new THREE.Mesh(targetGeo, targetMat);
  oTargetMesh.position.copy(targetPos);
  oGroup.add(oTargetMesh);

  // Halo / Aura intorno al nodo bersaglio
  const auraGeo = new THREE.SphereGeometry(1.18, 18, 18);
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.25
  });
  oTargetAura = new THREE.Mesh(auraGeo, auraMat);
  oTargetMesh.add(oTargetAura);

  // Etichetta fluttuante per la parola bersaglio
  updateTargetSprite('[ ... ? ]', 0xfbbf24);

  // Rotazione Orbitale col Mouse
  container.addEventListener('mousedown', (e) => {
    oMouseIsDown = true;
    oPrevMouseX = e.clientX;
    oPrevMouseY = e.clientY;
  });
  window.addEventListener('mouseup', () => { oMouseIsDown = false; });
  container.addEventListener('mousemove', (e) => {
    if (!oMouseIsDown) return;
    oTargetRotY += (e.clientX - oPrevMouseX) * 0.008;
    oTargetRotX += (e.clientY - oPrevMouseY) * 0.008;
    oPrevMouseX = e.clientX;
    oPrevMouseY = e.clientY;
  });

  // Collega gli eventi della Scatola delle Parole (Input, Chip, Pulsanti)
  setupWordBoxEvents();

  // Avvia ciclo animazione 3D
  animateOrchestra();

  // Assicura aspect ratio e dimensioni perfette
  setTimeout(onWindowResize, 60);

  // Imposta lo STATO INIZIALE DI STANDBY (nessun laser, neuroni pronti all'ascolto)
  setOrchestraStandby();
}

function createJudgeNeuron(pos, colorHex) {
  const geo = new THREE.SphereGeometry(0.82, 24, 24);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.15,
    roughness: 0.3
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  oGroup.add(mesh);

  const glowGeo = new THREE.SphereGeometry(1.12, 16, 16);
  const glowMat = new THREE.MeshBasicMaterial({ color: colorHex, wireframe: true, transparent: true, opacity: 0.35 });
  mesh.add(new THREE.Mesh(glowGeo, glowMat));

  return mesh;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createOrchestraSprite(text, colorHex, scaleW = 2.5) {
  const canvas = document.createElement('canvas');
  // Risoluzione 4x per eliminare qualsiasi effetto sfocato o sgranato (1024x256 POT)
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const hexStr = '#' + colorHex.toString(16).padStart(6, '0');

  const x = 18, y = 18, w = 988, h = 220, r = 40;

  // Sfondo scuro compatto e profondo (nessuna trasparenza che lasci trapelare wireframe)
  ctx.fillStyle = 'rgba(6, 11, 25, 0.96)';
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fill();

  // Bordo neon lucido e vibrante
  ctx.strokeStyle = hexStr;
  ctx.lineWidth = 7;
  ctx.stroke();

  // Secondo bordo interno sottile per rifinitura grafica e profondità
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, x + 6, y + 6, w - 12, h - 12, r - 6);
  ctx.stroke();

  // Calcolo dinamico dimensione font per massima grandezza e nitidezza
  let fontSize = 86;
  ctx.font = `800 ${fontSize}px "Space Grotesk", "Plus Jakarta Sans", -apple-system, sans-serif`;
  const maxWidth = w - 80;
  const textWidth = ctx.measureText(text).width;
  if (textWidth > maxWidth) {
    fontSize = Math.floor(fontSize * (maxWidth / textWidth));
    ctx.font = `800 ${fontSize}px "Space Grotesk", "Plus Jakarta Sans", -apple-system, sans-serif`;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 1. Alone luminoso posteriore (Glow)
  ctx.shadowColor = hexStr;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 512, 128);

  // 2. Passaggio core bianco puro solido senza sfocatura (contrasto tagliente)
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 512, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = true;
  // LinearFilter evita il campionamento dei mipmap inferiori sfocati a distanza
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  if (oRenderer && oRenderer.capabilities) {
    texture.anisotropy = Math.min(oRenderer.capabilities.getMaxAnisotropy(), 8);
  }
  texture.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 1.0,
    depthTest: false
  });

  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * (256 / 1024), 1);
  return sprite;
}

function updateTargetSprite(text, colorHex) {
  if (!oGroup || !hasThree3D()) return;
  if (oTargetSprite) {
    oGroup.remove(oTargetSprite);
    if (oTargetSprite.material.map) oTargetSprite.material.map.dispose();
    if (oTargetSprite.material) oTargetSprite.material.dispose();
  }
  // Posizionato sotto la sfera bersaglio (Y: -3.45) per massima chiarezza e zero sovrapposizione con l'aura wireframe
  oTargetSprite = createOrchestraSprite(text, colorHex, 3.6);
  oTargetSprite.position.set(0, -3.45, 0);
  oGroup.add(oTargetSprite);
}

function animateOrchestra() {
  requestAnimationFrame(animateOrchestra);
  if (!isTabActive('tab-orchestra') || !oRenderer) return;

  oCurrentRotX += (oTargetRotX - oCurrentRotX) * 0.08;
  oCurrentRotY += (oTargetRotY - oCurrentRotY) * 0.08;
  oGroup.rotation.x = oCurrentRotX;
  oGroup.rotation.y = oCurrentRotY;

  // Lieve pulsazione di vita per l'aura del target quando in standby
  if (oTargetAura && !prefersReducedMotionQuery.matches) {
    const time = Date.now() * 0.002;
    if (currentOrchestraCandKey === null) {
      oTargetAura.rotation.y = time * 0.3;
      oTargetAura.rotation.x = time * 0.2;
    } else {
      oTargetAura.rotation.y += 0.02;
    }
  }

  oRenderer.render(oScene, oCamera);
}

// Crea un fascio laser 3D (o un fascio interrotto da barriera in caso di veto)
function createLaserBeam(posFrom, posTo, colorHex, isPassed) {
  const group = new THREE.Group();
  let endPt = posTo;

  if (!isPassed) {
    // Il fascio si ferma a metà tragitto
    endPt = new THREE.Vector3().lerpVectors(posFrom, posTo, 0.46);
    colorHex = 0xf43f5e; // Rosso fuoco di sbarramento
  }

  const curve = new THREE.LineCurve3(posFrom, endPt);
  const tubeGeo = new THREE.TubeGeometry(curve, 20, isPassed ? 0.15 : 0.08, 8, false);
  const tubeMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: isPassed ? 0.95 : 0.65
  });
  const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
  group.add(tubeMesh);

  // Se respinto (VETO), aggiungi un disco di impatto/barriera
  if (!isPassed) {
    const shieldGeo = new THREE.RingGeometry(0.1, 0.55, 16);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    shieldMesh.position.copy(endPt);
    shieldMesh.lookAt(posFrom);
    group.add(shieldMesh);
  }

  return group;
}

// Pulisce tutti i raggi laser ed i timer pendenti
function clearOrchestraBeams() {
  orchestraTimeouts.forEach(t => clearTimeout(t));
  orchestraTimeouts = [];

  energyBeams.forEach(b => {
    oGroup.remove(b);
    b.traverse(c => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
    });
  });
  energyBeams = [];
}

// =========================================================================
// STATO DI STANDBY INIZIALE
// =========================================================================

function setOrchestraStandby() {
  clearTimeout(typeDebounceTimer);
  currentOrchestraCandKey = null;
  currentOrchestraData = null;
  clearOrchestraBeams();

  // Aggiorna HUD 3D
  const hudDot = document.getElementById('orchestra-hud-dot');
  const hudStatus = document.getElementById('orchestra-hud-status');
  if (hudDot) hudDot.className = 'orchestra-hud-dot standby';
  if (hudStatus) hudStatus.textContent = 'Stato Orchestra: IN ATTESA (Standby)';

  // Aggiorna parola bersaglio nella frase
  const targetWordSpan = document.getElementById('orchestra-target-word');
  if (targetWordSpan) {
    targetWordSpan.textContent = '[ ... ? ]';
    targetWordSpan.className = 'orchestra-target standby';
  }

  // Resetta nodo 3D bersaglio
  if (oTargetMesh) {
    oTargetMesh.material.emissive.setHex(0x1e293b);
    oTargetMesh.material.emissiveIntensity = 0.2;
  }
  if (oTargetAura) {
    oTargetAura.material.color.setHex(0x38bdf8);
    oTargetAura.material.opacity = 0.2;
  }
  updateTargetSprite('[ ... ? ]', 0xfbbf24);

  // Rimuovi selezione attiva dai chip
  document.querySelectorAll('.word-chip').forEach(c => c.classList.remove('active'));

  // Reset campo input
  const input = document.getElementById('orchestra-input');
  if (input) input.value = '';
  const btnClear = document.getElementById('btn-clear-input');
  if (btnClear) btnClear.style.display = 'none';
  const hintsBar = document.getElementById('word-hints-bar');
  if (hintsBar) hintsBar.style.display = 'none';

  // Renderizza la Card di Standby nel verdetto
  const scen = orchestraScenarios[currentScenarioKey] || orchestraScenarios.winter;
  const vBox = document.getElementById('judges-verdict-box');
  if (vBox) {
    vBox.innerHTML = `
      <div class="verdict-standby-card">
        <div class="standby-badge">⚡ MACCHINA IN ASCOLTO (STANDBY)</div>
        <h4>I 3 neuroni giudici sono pronti a votare</h4>
        <p>
          L'orchestra di ChatGPT è in attesa di un segnale. I 3 neuroni in alto (<strong>${scen.judges.cibo.label}</strong>, <strong>${scen.judges.emo.label}</strong>, <strong>${scen.judges.gram.label}</strong>) sono pronti a sparare i loro fasci di luce per valutare ogni parola candidata.
        </p>
        <div class="standby-call-to-action">
          👉 <strong>Digita una parola</strong> nella casella qui sopra oppure <strong>clicca una delle tessere colorate</strong> per osservare la convergenza dei laser in tempo reale!
        </div>
      </div>
    `;
  }
}

// =========================================================================
// SELEZIONE E VALUTAZIONE CANDIDATO (DINAMICA DEI FASCI 3D)
// =========================================================================

function selectOrchestraCandidate(candKey, customData = null) {
  clearOrchestraBeams();
  currentOrchestraCandKey = candKey;

  const vocab = getCurrentVocabulary();
  const data = customData || vocab[candKey] || getCustomWordData(candKey);
  currentOrchestraData = data;

  // Aggiorna stato attivo chip
  document.querySelectorAll('.word-chip').forEach(c => {
    c.classList.toggle('active', c.dataset.cand === candKey);
  });

  // Aggiorna la frase immediatamente con stato neutro di caricamento
  const targetWordSpan = document.getElementById('orchestra-target-word');
  if (targetWordSpan) {
    targetWordSpan.textContent = data.word;
    targetWordSpan.className = 'orchestra-target neutral';
  }

  // Aggiorna HUD temporaneo
  const hudDot = document.getElementById('orchestra-hud-dot');
  const hudStatus = document.getElementById('orchestra-hud-status');
  if (hudDot) hudDot.className = 'orchestra-hud-dot standby';
  if (hudStatus) hudStatus.textContent = `Analisi per «${data.word}» in corso...`;

  // Prepara il nodo 3D e lo sprite
  if (oTargetMesh) {
    oTargetMesh.material.emissive.setHex(0xd97706);
    oTargetMesh.material.emissiveIntensity = 0.4;
  }
  updateTargetSprite(data.label, 0xfbbf24);

  const tPos = oTargetMesh ? oTargetMesh.position : null;
  const scen = orchestraScenarios[currentScenarioKey] || orchestraScenarios.winter;

  if (tPos && oGroup && judgeMeshes.cibo && judgeMeshes.emo && judgeMeshes.gram) {
    // ANIMAZIONE SEQUENZIALE DEI 3 FASCI
    // 1. Fascio Giudice 1 - Subito a t = 0ms
    const t1 = setTimeout(() => {
      const beamCibo = createLaserBeam(judgeMeshes.cibo.position, tPos, scen.judges.cibo.color, data.ciboVote.pass);
      oGroup.add(beamCibo);
      energyBeams.push(beamCibo);
    }, 40);
    orchestraTimeouts.push(t1);

    // 2. Fascio Giudice 2 - t = 180ms
    const t2 = setTimeout(() => {
      const beamEmo = createLaserBeam(judgeMeshes.emo.position, tPos, scen.judges.emo.color, data.emoVote.pass);
      oGroup.add(beamEmo);
      energyBeams.push(beamEmo);
    }, 180);
    orchestraTimeouts.push(t2);

    // 3. Fascio Giudice 3 (Grammatica) - t = 320ms
    const t3 = setTimeout(() => {
      const beamGram = createLaserBeam(judgeMeshes.gram.position, tPos, scen.judges.gram.color, data.gramVote.pass);
      oGroup.add(beamGram);
      energyBeams.push(beamGram);
    }, 320);
    orchestraTimeouts.push(t3);
  }

  // 4. Risultato finale e impatto energetico - t = 460ms (immediato se senza 3D)
  const t4 = setTimeout(() => {
    renderOrchestraVerdict(data);
  }, tPos ? 460 : 80);
  orchestraTimeouts.push(t4);
}

function renderOrchestraVerdict(data) {
  const isConsensus = data.statusType === 'consensus';
  const isVeto = data.statusType === 'veto';
  const scen = orchestraScenarios[currentScenarioKey] || orchestraScenarios.winter;

  // Colora la sfera bersaglio 3D in base all'esito
  if (oTargetMesh && oTargetAura) {
    if (isConsensus) {
      oTargetMesh.material.emissive.setHex(0x34d399); // Smeraldo vivo
      oTargetMesh.material.emissiveIntensity = 2.4;
      oTargetAura.material.color.setHex(0x34d399);
      oTargetAura.material.opacity = 0.65;
      updateTargetSprite(data.label, 0x34d399);
    } else if (isVeto) {
      oTargetMesh.material.emissive.setHex(0xf43f5e); // Rosso sbarramento
      oTargetMesh.material.emissiveIntensity = 0.7;
      oTargetAura.material.color.setHex(0xf43f5e);
      oTargetAura.material.opacity = 0.35;
      updateTargetSprite(data.label, 0xf43f5e);
    } else {
      oTargetMesh.material.emissive.setHex(0x334155); // Spento
      oTargetMesh.material.emissiveIntensity = 0.15;
      oTargetAura.material.opacity = 0.1;
      updateTargetSprite(data.label, 0x94a3b8);
    }
  }

  // Aggiorna HUD 3D
  const hudDot = document.getElementById('orchestra-hud-dot');
  const hudStatus = document.getElementById('orchestra-hud-status');
  if (hudDot && hudStatus) {
    if (isConsensus) {
      hudDot.className = 'orchestra-hud-dot consensus';
      hudStatus.textContent = `🟢 CONSENSO UNANIME (+30 Pt): ${data.word} APPROVATA!`;
    } else if (isVeto) {
      hudDot.className = 'orchestra-hud-dot veto';
      hudStatus.textContent = `🔴 VETO RILEVATO: ${data.word} SCARTATA DALL'ACCORDO`;
    } else {
      hudDot.className = 'orchestra-hud-dot standby';
      hudStatus.textContent = `⚪ PAROLA NON RICONOSCIUTA (0 Pt)`;
    }
  }

  // Aggiorna classe nella frase
  const targetWordSpan = document.getElementById('orchestra-target-word');
  if (targetWordSpan) {
    targetWordSpan.className = `orchestra-target ${data.statusType}`;
  }

  // Calcolo probabilità stimata influenzata dalla temperatura
  let probText = '99.8%';
  if (isConsensus) {
    if (currentTemperature <= 0.3) probText = '99.9% (Scelta sicura al 100%)';
    else if (currentTemperature <= 0.8) probText = '99.2% (Scelta ideale e naturale)';
    else if (currentTemperature <= 1.2) probText = '85.4% (Più spazio ad alternative)';
    else probText = '55.0% (Probabilità appiattita: alto rischio di allucinazione!)';
  } else if (isVeto) {
    if (currentTemperature >= 1.3) {
      probText = '12.5% (ATTENZIONE: con la temperatura così alta, l\'IA potrebbe sbagliare e sceglierla!)';
    } else {
      probText = '< 0.1% (Scartata)';
    }
  } else {
    probText = '0.0%';
  }

  // Renderizza pannello verdetto dettagliato
  const vBox = document.getElementById('judges-verdict-box');
  if (vBox) {
    vBox.innerHTML = `
      <div class="verdict-header">
        <span class="verdict-title-text">${data.verdictTitle}</span>
        <span class="info-tip tip-down tip-right" tabindex="0">
          <span class="info-badge">?</span>
          <span class="tip-popover">
            <span class="tip-header"><span>⚡ Dal Punteggio (${data.score}) alla Percentuale (${probText})</span><span class="badge-tag">Logit ➔ Softmax</span></span>
            <span class="tip-row"><strong>Perché i Punti (+10 / -10)?</strong> I neuroni assegnano prima voti numerici grezzi (chiamati <em>Logit</em>).</span>
            <span class="tip-row"><strong>La Softmax e la Temperatura:</strong> La formula matematica Softmax trasforma i voti in probabilità. Con la manopola della temperatura puoi vedere come l'IA diventa più rigida o più fantasiosa!</span>
          </span>
        </span>
      </div>
      <div class="judge-votes-list">
        <div class="judge-vote-row">
          <span class="judge-name-col yellow">
            <span class="color-dot" style="background: #${scen.judges.cibo.color.toString(16).padStart(6, '0')};"></span> ${scen.judges.cibo.name}:
          </span>
          <span class="vote-badge ${data.ciboVote.pass ? 'yes' : 'no'}">${data.ciboVote.val} (${data.ciboVote.text})</span>
        </div>
        <div class="judge-vote-row">
          <span class="judge-name-col red">
            <span class="color-dot" style="background: #${scen.judges.emo.color.toString(16).padStart(6, '0')};"></span> ${scen.judges.emo.name}:
          </span>
          <span class="vote-badge ${data.emoVote.pass ? 'yes' : 'no'}">${data.emoVote.val} (${data.emoVote.text})</span>
        </div>
        <div class="judge-vote-row">
          <span class="judge-name-col blue">
            <span class="color-dot" style="background: #${scen.judges.gram.color.toString(16).padStart(6, '0')};"></span> ${scen.judges.gram.name}:
          </span>
          <span class="vote-badge ${data.gramVote.pass ? 'yes' : 'no'}">${data.gramVote.val} (${data.gramVote.text})</span>
        </div>
      </div>
      <div class="verdict-narrative ${data.statusType}">${data.narrative}</div>
      <div style="margin-top: 0.65rem; padding: 0.55rem 0.85rem; background: rgba(168, 85, 247, 0.12); border-left: 3px solid #c084fc; border-radius: 6px; font-size: 0.82rem; color: #f1f5f9; line-height: 1.45;">
        🎛️ <strong>Probabilità Calcolata (Softmax): ${probText}</strong><br>
        <em>Effetto Manopola Fantasia (${currentTemperature.toFixed(1)}):</em> ${
          currentTemperature <= 0.3 ? 'Temperatura bassissima: il modello sceglie rigidamente la parola più ovvia.' :
          currentTemperature <= 0.8 ? 'Temperatura ideale: risposte equilibrate, corrette e fluide.' :
          currentTemperature <= 1.2 ? 'Temperatura creativa: maggiore libertà lessicale.' :
          'Temperatura folle: le probabilità sono quasi uguali, ChatGPT rischia di dire parole a caso!'
        }
      </div>
    `;
  }
}

// Aggiorna sprite fluttuante di un giudice
function updateJudgeSprite(key, text, colorHex) {
  if (oJudgeSprites[key]) {
    const pos = oJudgeSprites[key].position.clone();
    oGroup.remove(oJudgeSprites[key]);
    if (oJudgeSprites[key].material.map) oJudgeSprites[key].material.map.dispose();
    if (oJudgeSprites[key].material) oJudgeSprites[key].material.dispose();
    oJudgeSprites[key] = createOrchestraSprite(text, colorHex, 3.2);
    oJudgeSprites[key].position.copy(pos);
    oGroup.add(oJudgeSprites[key]);
  }
}

// Renderizza dinamicamente le tessere del vocabolario dello scenario corrente
function renderOrchestraChips(scenarioKey) {
  const scen = orchestraScenarios[scenarioKey];
  const area = document.getElementById('word-box-chips-area');
  if (!area || !scen) return;

  let html = `<div class="chips-category-heading">Tessere di Vocabolario Determinato:</div>`;
  scen.chipGroups.forEach(grp => {
    html += `
      <div class="chips-group">
        <span class="chip-group-label ${grp.color}">${grp.label}</span>
        <div class="chip-row">
          ${grp.words.map(w => `<button class="word-chip chip-${grp.color}" data-cand="${w.key}">${w.label}</button>`).join('')}
        </div>
      </div>
    `;
  });
  area.innerHTML = html;

  // Collega listener sui chip
  area.querySelectorAll('.word-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const candKey = chip.dataset.cand;
      const vocab = getCurrentVocabulary();
      if (vocab[candKey]) {
        const input = document.getElementById('orchestra-input');
        const btnClear = document.getElementById('btn-clear-input');
        if (input) {
          input.value = vocab[candKey].word;
          if (btnClear) btnClear.style.display = 'block';
        }
        selectOrchestraCandidate(candKey);
      }
    });
  });
}

// Cambio scenario narrativo dell'orchestra
function switchScenario(scenarioKey) {
  currentScenarioKey = scenarioKey;
  const scen = orchestraScenarios[scenarioKey];
  if (!scen) return;

  // Aggiorna bottoni pill attivi
  document.querySelectorAll('.scenario-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.scenario === scenarioKey);
  });

  // Aggiorna frase mostrata
  const sentEl = document.getElementById('orchestra-sentence');
  if (sentEl) sentEl.innerHTML = scen.sentence;

  // Aggiorna colori e sprite dei 3 giudici 3D
  if (judgeMeshes.cibo && scen.judges.cibo) {
    judgeMeshes.cibo.material.color.setHex(scen.judges.cibo.color);
    judgeMeshes.cibo.material.emissive.setHex(scen.judges.cibo.color);
    updateJudgeSprite('cibo', scen.judges.cibo.label, scen.judges.cibo.color);
  }
  if (judgeMeshes.emo && scen.judges.emo) {
    judgeMeshes.emo.material.color.setHex(scen.judges.emo.color);
    judgeMeshes.emo.material.emissive.setHex(scen.judges.emo.color);
    updateJudgeSprite('emo', scen.judges.emo.label, scen.judges.emo.color);
  }
  if (judgeMeshes.gram && scen.judges.gram) {
    judgeMeshes.gram.material.color.setHex(scen.judges.gram.color);
    judgeMeshes.gram.material.emissive.setHex(scen.judges.gram.color);
    updateJudgeSprite('gram', scen.judges.gram.label, scen.judges.gram.color);
  }

  // Renderizza nuove tessere chip
  renderOrchestraChips(scenarioKey);

  // Riporta in standby
  setOrchestraStandby();
}

// Inizializzazione Slider Temperatura / Fantasia
function initTemperatureSlider() {
  const slider = document.getElementById('temp-slider');
  const badge = document.getElementById('temp-val-badge');
  const hint = document.getElementById('temp-hint-text');
  if (!slider) return;

  slider.addEventListener('input', (e) => {
    currentTemperature = parseFloat(e.target.value);
    let statusText = '';
    let hintText = '';

    if (currentTemperature <= 0.3) {
      statusText = `${currentTemperature.toFixed(1)} (Robot Rigido 🤖)`;
      hintText = 'A bassissima temperatura l\'IA non rischia mai: sceglie solo la parola più scontata in assoluto, quasi robotica!';
    } else if (currentTemperature <= 0.8) {
      statusText = `${currentTemperature.toFixed(1)} (Naturale ✨)`;
      hintText = 'Temperatura bilanciata tipica di ChatGPT: l\'IA è fluida, naturale ed espressiva senza commettere errori.';
    } else if (currentTemperature <= 1.2) {
      statusText = `${currentTemperature.toFixed(1)} (Fantasioso 🎨)`;
      hintText = 'Temperatura medio-alta: l\'IA inizia a sperimentare con parole meno comuni e più creative!';
    } else {
      statusText = `${currentTemperature.toFixed(1)} (Testa fra le Nuvole 🤪)`;
      hintText = 'Attenzione! Temperatura molto alta: la Softmax appiattisce le probabilità e l\'IA può allucinare o dire sciocchezze!';
    }

    if (badge) badge.textContent = statusText;
    if (hint) hint.textContent = hintText;

    if (currentOrchestraCandKey || currentOrchestraData) {
      const vocab = getCurrentVocabulary();
      const targetData = (currentOrchestraCandKey && vocab[currentOrchestraCandKey]) || currentOrchestraData;
      if (targetData) {
        renderOrchestraVerdict(targetData);
      }
    }
  });
}

// =========================================================================
// GESTIONE EVENTI: INPUT REATTIVO, AUTOCOMPLETAMENTO E CHIP
// =========================================================================

let typeDebounceTimer = null;

function setupWordBoxEvents() {
  const input = document.getElementById('orchestra-input');
  const btnClear = document.getElementById('btn-clear-input');
  const hintsBar = document.getElementById('word-hints-bar');
  const btnReset = document.getElementById('btn-orchestra-reset');

  // Listener Selettore Scenari Orchestra
  document.querySelectorAll('.scenario-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      switchScenario(btn.dataset.scenario);
    });
  });

  // Renderizza le tessere iniziali dello scenario predefinito
  renderOrchestraChips('winter');

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      setOrchestraStandby();
    });
  }

  if (btnClear && input) {
    btnClear.addEventListener('click', () => {
      input.value = '';
      btnClear.style.display = 'none';
      if (hintsBar) hintsBar.style.display = 'none';
      setOrchestraStandby();
      input.focus();
    });
  }

  // Digitazione in tempo reale nel campo di testo
  if (input) {
    input.addEventListener('input', () => {
      clearTimeout(typeDebounceTimer);
      const rawVal = input.value;
      if (btnClear) btnClear.style.display = rawVal.length > 0 ? 'block' : 'none';

      // Normalizzazione stringa
      const cleanVal = rawVal.trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '');

      const vocab = getCurrentVocabulary();

      if (!cleanVal) {
        if (hintsBar) hintsBar.style.display = 'none';
        setOrchestraStandby();
        return;
      }

      // 1. Cerca corrispondenza esatta nel vocabolario
      if (vocab[cleanVal]) {
        if (hintsBar) hintsBar.style.display = 'none';
        selectOrchestraCandidate(cleanVal);
        return;
      }

      // 2. Cerca suggerimenti nel vocabolario
      const matches = Object.keys(vocab).filter(k => k.startsWith(cleanVal) || k.includes(cleanVal));
      if (matches.length > 0 && hintsBar) {
        hintsBar.innerHTML = `<span>💡 Trovate nel vocabolario:</span>` +
          matches.map(m => `<button class="word-chip chip-green" style="padding:0.2rem 0.5rem; font-size:0.8rem;" data-cand="${m}">${vocab[m].word}</button>`).join(' ');
        hintsBar.style.display = 'flex';

        hintsBar.querySelectorAll('.word-chip').forEach(btn => {
          btn.addEventListener('click', () => {
            input.value = vocab[btn.dataset.cand].word;
            hintsBar.style.display = 'none';
            selectOrchestraCandidate(btn.dataset.cand);
          });
        });

        if (matches.length === 1 && cleanVal.length >= 3) {
          selectOrchestraCandidate(matches[0]);
          return;
        }
      } else if (hintsBar) {
        hintsBar.style.display = 'none';
      }

      // 3. Debounce per parola personalizzata fuori vocabolario
      clearTimeout(typeDebounceTimer);
      typeDebounceTimer = setTimeout(() => {
        if (cleanVal.length >= 2 && !vocab[cleanVal]) {
          const custom = getCustomWordData(rawVal);
          selectOrchestraCandidate(cleanVal, custom);
        }
      }, 350);
    });

    // Se l'utente preme Invio
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        clearTimeout(typeDebounceTimer);
        const rawVal = input.value.trim();
        const cleanVal = rawVal.toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]/g, '');

        const vocab = getCurrentVocabulary();
        if (vocab[cleanVal]) {
          selectOrchestraCandidate(cleanVal);
        } else if (rawVal) {
          const custom = getCustomWordData(rawVal);
          selectOrchestraCandidate(cleanVal || 'custom', custom);
        }
      }
    });
  }
}

// =========================================================================
// SFIDA QUIZ DIDATTICO PER RAGAZZI ("SEI UN CAMPIONE DEI NEURONI?")
// Con differenziazione per fasce: Primaria (8-10 anni) e Medie (11-14 anni)
// e selezione casuale dinamica di 5 domande per sessione da un pool di 12+12
// =========================================================================

const quizPools = {
  primaria: [
    {
      q: 'Un\'Intelligenza Artificiale come ChatGPT prova emozioni o ha pensieri propri come una persona?',
      options: [
        { text: 'No: è un programma che fa calcoli con i numeri, non prova sentimenti né ha una vera mente 💻', correct: true },
        { text: 'Sì: è come una personcina simpatica e invisibile che vive dentro a internet 👤', correct: false },
        { text: 'Sì: se non la usi per qualche giorno si offende e piange da sola 😢', correct: false },
        { text: 'Ha un piccolo cervello animale conservato dentro al computer 🐾', correct: false }
      ],
      feedback: 'L\'Intelligenza Artificiale non è un essere vivente e non ha coscienza: è un software matematico creato da programmatori umani per analizzare dati e fare calcoli.'
    },
    {
      q: 'Cosa c\'è in realtà all\'interno dei "neuroni" di un computer?',
      options: [
        { text: 'Operazioni matematiche veloci (addizioni e moltiplicazioni) calcolate dai microchip ⚡', correct: true },
        { text: 'Vere cellule biologiche collegate con fili elettrici e provette 🧫', correct: false },
        { text: 'Minuscoli ingranaggi a molla come nei vecchi orologi da taschino ⚙️', correct: false },
        { text: 'Una bacchetta magica che conosce tutte le risposte del mondo 🪄', correct: false }
      ],
      feedback: 'I "neuroni artificiali" sono formule matematiche: si ispirano al cervello biologico, ma nei computer sono solo numeri moltiplicati a tutta velocità dai microprocessori.'
    },
    {
      q: 'Come fa un\'Intelligenza Artificiale a imparare a riconoscere un animale o un oggetto?',
      options: [
        { text: 'Guarda tantissimi esempi, fa tentativi, misura gli errori e corregge i suoi calcoli 🎯', correct: true },
        { text: 'Un programmatore scrive a mano sul computer la risposta a ogni singola domanda ✍️', correct: false },
        { text: 'Va a scuola di notte mentre lo schermo del computer è spento 🎒', correct: false },
        { text: 'Sa già tutto fin dal momento in cui viene accesa la prima volta 🔌', correct: false }
      ],
      feedback: 'Nel Machine Learning non si programma ogni risposta a mano: il computer impara osservando milioni di esempi, provando a indovinare e correggendosi quando sbaglia.'
    },
    {
      q: 'Nel neurone dell\'IA, cosa rappresenta il "peso" o l\'importanza di un indizio?',
      options: [
        { text: 'Un valore numerico che stabilisce quanto quell\'indizio è decisivo per la risposta ⚖️', correct: true },
        { text: 'Quanto pesa la tastiera del computer sulla bilancia di casa 🏋️', correct: false },
        { text: 'I minuti di attesa prima che il computer risponda all\'utente ⏱️', correct: false },
        { text: 'Il numero di programmi o videogiochi installati sul disco fisso 🎮', correct: false }
      ],
      feedback: 'I pesi servono a dare la giusta importanza a ogni dettaglio: se un indizio è cruciale (come "abbaia" per un cane), il neurone gli assegna un peso molto alto.'
    },
    {
      q: 'Cosa significa che un neurone artificiale "prende una decisione"?',
      options: [
        { text: 'Raccoglie tutti gli indizi pesati e si attiva solo se la loro somma supera una certa soglia ⚡', correct: true },
        { text: 'Lancia una monetina per decidere a caso se dire sì o no 🪙', correct: false },
        { text: 'Chiede un consiglio a voce alta allo schermo del computer 🗣️', correct: false },
        { text: 'Aspetta che la stanza diventi completamente buia prima di rispondere 🌑', correct: false }
      ],
      feedback: 'Un neurone artificiale fa una somma di tutti gli ingressi: se la carica totale supera la barriera di soglia (bias), si accende e trasmette il segnale positivo.'
    },
    {
      q: 'Come fa l\'IA a sapere che le parole "cane" e "gatto" hanno significati simili?',
      options: [
        { text: 'Ha notato che nei testi queste parole compaiono spesso nelle stesse situazioni (animali, zampe, casa) 🐾', correct: true },
        { text: 'Perché l\'IA ha gli occhi veri e li vede giocare fuori dalla finestra 🪟', correct: false },
        { text: 'Perché iniziano entrambe con lettere dell\'alfabeto che piacciono al computer 🔤', correct: false },
        { text: 'È stata una supposizione casuale inventata per caso dal monitor 💻', correct: false }
      ],
      feedback: 'L\'IA non conosce il mondo reale con i sensi: analizza miliardi di frasi e scopre che parole usate negli stessi contesti hanno significati affini (spazio semantico).'
    },
    {
      q: 'Quando ChatGPT scrive una risposta, come sceglie quale parola mettere dopo?',
      options: [
        { text: 'Calcola quale parola è più probabile e adatta in base a tutto ciò che ha scritto prima 📊', correct: true },
        { text: 'Ha un elenco di frasi già pronte e copia sempre la stessa risposta a memoria 📖', correct: false },
        { text: 'C\'è una persona reale collegata in segreto su internet che digita velocemente per noi 🧑‍💻', correct: false },
        { text: 'Sceglie sempre la parola più corta per fare prima e risparmiare spazio ✂️', correct: false }
      ],
      feedback: 'I modelli di linguaggio come ChatGPT funzionano come un avanzatissimo completamento automatico: prevedono la parola successiva più probabile e coerente con il contesto.'
    },
    {
      q: 'Cosa accade se regoliamo l\'IA per essere "troppo fantasiosa" (temperatura molto alta)?',
      options: [
        { text: 'Inventa risposte molto originali, ma rischia di dire cose bizzarre o completamente inventate 🤪', correct: true },
        { text: 'Il computer diventa caldissimo ed esce fumo dalla ventola 🔥', correct: false },
        { text: 'L\'IA si blocca, chiude internet e non risponde più 💤', correct: false },
        { text: 'Tutte le scritte sullo schermo diventano improvvisamente invisibili 👻', correct: false }
      ],
      feedback: 'Aumentando la temperatura o fantasia, l\'IA sceglie parole meno prevedibili: è divertente per inventare fiabe, ma può generare le cosiddette "allucinazioni" (fatti falsi).'
    },
    {
      q: 'Perché un\'Intelligenza Artificiale può sbagliare anche quando sembra sicurissima di ciò che dice?',
      options: [
        { text: 'Perché non capisce il significato di ciò che scrive: unisce solo parole che suonano bene insieme 🤖', correct: true },
        { text: 'Perché si diverte a fare scherzi agli umani per vedere se se ne accorgono 🃏', correct: false },
        { text: 'Perché non vede bene i tasti della tastiera del computer 👓', correct: false },
        { text: 'Perché ha sonno dopo aver scritto più di tre frasi di seguito 😴', correct: false }
      ],
      feedback: 'L\'IA non possiede buon senso né comprensione reale: costruisce frasi che hanno una forma elegante e convincente, ma che possono contenere errori logici o informazioni inventate.'
    },
    {
      q: 'Cosa succede se addestriamo un\'IA mostrandole solo esempi pieni di errori o notizie false?',
      options: [
        { text: 'L\'IA imparerà quegli errori e darà risposte sbagliate, perché sa solo ciò che ha visto negli esempi ⚠️', correct: true },
        { text: 'L\'IA capirà subito la bugia grazie al suo cuore e correggerà gli errori da sola 💖', correct: false },
        { text: 'Il computer si rifiuterà di accendersi per non dire bugie agli utenti 🚫', correct: false },
        { text: 'Non cambia nulla, perché l\'IA conosce già tutta la verità fin dall\'inizio 🌟', correct: false }
      ],
      feedback: 'L\'IA dipende interamente dalla qualità dei dati con cui viene educata: se i dati contengono errori o pregiudizi, l\'algoritmo ripeterà fedelmente quegli stessi sbagli.'
    },
    {
      q: 'L\'Intelligenza Artificiale è "più intelligente" degli esseri umani?',
      options: [
        { text: 'No: fa calcoli ed elabora dati molto più velocemente, ma non ha coscienza, sentimenti né vero buon senso 🧠', correct: true },
        { text: 'Sì: sa tutto del passato e del futuro e non commette mai nessuno sbaglio 🔮', correct: false },
        { text: 'Sì: è una forma di vita superiore che presto sostituirà tutte le persone 🌍', correct: false },
        { text: 'È intelligente esattamente come un cucciolo di cane o di gatto 🐶', correct: false }
      ],
      feedback: 'L\'IA è un potentissimo strumento per fare calcoli e trovare schemi nei dati, ma l\'intelligenza umana (con empatia, intuizione, etica e coscienza) è profondamente diversa.'
    },
    {
      q: 'Chi decide le regole di comportamento di un\'IA e chi è responsabile se commette un errore?',
      options: [
        { text: 'Gli esseri umani che la programmano, la addestrano e scelgono come utilizzarla nel mondo 👥', correct: true },
        { text: 'Il computer da solo, perché è una creatura autonoma e indipendente 🖥️', correct: false },
        { text: 'Il cavo della corrente elettrica che alimenta il computer 🔌', correct: false },
        { text: 'Nessuno, perché l\'IA è un fenomeno della natura come il vento o la pioggia 🌧️', correct: false }
      ],
      feedback: 'L\'Intelligenza Artificiale è una creazione dell\'uomo: la responsabilità etica, morale e pratica delle sue azioni ricade sempre sulle persone che la progettano e la impiegano.'
    }
  ],
  secondaria: [
    {
      q: 'Perché gli scienziati descrivono modelli come ChatGPT come "generatori probabilistici" anziché menti pensanti?',
      options: [
        { text: 'Perché calcolano statisticamente quale parola è più probabile dopo le precedenti, senza una reale comprensione semantica 📊', correct: true },
        { text: 'Perché consultano in tempo reale archivi segreti di risposte già scritte a mano da esseri umani 📚', correct: false },
        { text: 'Perché simulano onde cerebrali biologiche attraverso impulsi chimici all\'interno del silicio 🧠', correct: false },
        { text: 'Perché generano risposte estraendo lettere a sorte come in una lotteria 🎰', correct: false }
      ],
      feedback: 'I Large Language Model (LLM) non possiedono una coscienza né un modello mentale del mondo: operano su distribuzioni statistiche di parole apprese durante la fase di training.'
    },
    {
      q: 'Qual è il cambio di paradigma fondamentale tra un algoritmo tradizionale (es. in Scratch o Python) e il Machine Learning?',
      options: [
        { text: 'Nel codice tradizionale l\'umano scrive regole logiche fisse; nel Machine Learning il computer ricava le regole analizzando dati ed esempi 🧩', correct: true },
        { text: 'Il codice tradizionale funziona solo offline, mentre il Machine Learning richiede computer quantistici 🚀', correct: false },
        { text: 'Non esiste alcuna differenza: sono due parole diverse per indicare esattamente lo stesso codice sorgente 🔄', correct: false },
        { text: 'Il Machine Learning elimina completamente l\'uso della matematica e dei numeri 🧮', correct: false }
      ],
      feedback: 'Nel Machine Learning non diciamo al computer cosa fare passaggio per passaggio; forniamo un modello matematico e milioni di dati, lasciando che ottimizzi da solo le proprie connessioni.'
    },
    {
      q: 'In che modo un computer riesce a confrontare e misurare la somiglianza tra concetti astratti (Word Embeddings)?',
      options: [
        { text: 'Mappando ogni parola come un vettore di coordinate numeriche in uno spazio geometrico multidimensionale 🌌', correct: true },
        { text: 'Memorizzando registrazioni audio delle parole pronunciate in tutte le lingue del pianeta 🎙️', correct: false },
        { text: 'Contando semplicemente il numero di lettere e sillabe che compongono ciascun termine 🔤', correct: false },
        { text: 'Assegnando a caso un colore diverso a ogni pagina di testo analizzata 🎨', correct: false }
      ],
      feedback: 'Gli embedding traducono la semantica in geometria: parole usate in contesti affini avranno vettori orientati nella stessa direzione nello spazio matematico.'
    },
    {
      q: 'Cosa avviene concretamente all\'interno di una rete neurale durante l\'addestramento quando commette un errore?',
      options: [
        { text: 'Calcola la differenza tra la risposta prodotta e quella corretta (Loss) e modifica leggermente i pesi per ridurre l\'errore 🎯', correct: true },
        { text: 'Cancella l\'intera memoria del sistema operativo e riavvia il computer da zero 🗑️', correct: false },
        { text: 'Invia un messaggio di allarme all\'utente e interrompe il funzionamento 🛑', correct: false },
        { text: 'Aumenta la frequenza della corrente elettrica per forzare una risposta corretta ⚡', correct: false }
      ],
      feedback: 'L\'addestramento è un processo di ottimizzazione numerica: la rete calcola l\'errore (funzione di Loss) e corregge i pesi sinaptici mediante algoritmi di discesa del gradiente.'
    },
    {
      q: 'Cosa si intende con il termine "Overfitting" (sovradattamento) durante l\'allenamento di un\'IA?',
      options: [
        { text: 'Il modello impara a memoria i dati di addestramento, perdendo la capacità di generalizzare su situazioni o quesiti nuovi 🛑', correct: true },
        { text: 'Il processore della scheda video raggiunge una temperatura troppo elevata e fonde i circuiti 🔥', correct: false },
        { text: 'La rete neurale ha terminato lo spazio disponibile sul disco rigido del server 💾', correct: false },
        { text: 'L\'IA ha superato le capacità intellettive di tutti i programmatori umani 🎓', correct: false }
      ],
      feedback: 'L\'overfitting è l\'equivalente di uno studente che impara a memoria i numeri di un esercizio: se il professore cambia i dati del problema, lo studente non sa come risolverlo.'
    },
    {
      q: 'Da dove nasce il fenomeno delle "allucinazioni", in cui l\'IA afferma con sicurezza fatti totalmente inesistenti?',
      options: [
        { text: 'Dalla natura probabilistica dell\'IA: privilegia la coerenza e fluidità della frase, anche quando i contenuti non corrispondono alla realtà 🎭', correct: true },
        { text: 'Da un virus informatico che modifica i file di testo durante la notte 🦠', correct: false },
        { text: 'Dal fatto che la memoria RAM del computer si svuota quando ci sono troppi utenti collegati 🧠', correct: false },
        { text: 'Da un tentativo deliberato del software di ingannare l\'utente per divertimento 🃏', correct: false }
      ],
      feedback: 'I modelli linguistici non verificano la verità fattuale nel mondo reale: selezionano parole che suonano plausibili e coerenti con il contesto linguistico, creando talvolta falsità convincenti.'
    },
    {
      q: 'Perché il principio "Garbage in, Garbage out" (Se entra spazzatura, esce spazzatura) è fondamentale nell\'Intelligenza Artificiale?',
      options: [
        { text: 'Perché se addestriamo una rete con dati pieni di errori, falsità o pregiudizi, l\'IA replicherà e amplificherà quegli stessi difetti ⚠️', correct: true },
        { text: 'Perché i componenti fisici dei computer si sporcano di polvere con l\'uso prolungato 🧹', correct: false },
        { text: 'Perché i file digitali non utilizzati per mesi si degradano come gli alimenti scaduti 🥛', correct: false },
        { text: 'Perché l\'IA cancella automaticamente tutti i file che considera inutili 🗑️', correct: false }
      ],
      feedback: 'Un\'IA non possiede un senso morale innato né una conoscenza autonoma: riflette con precisione matematica i pregi, i limiti e i difetti del dataset con cui è stata addestrata.'
    },
    {
      q: 'Cosa si intende per "Bias algoritmico" (pregiudizio) nei sistemi di Intelligenza Artificiale?',
      options: [
        { text: 'La tendenza del sistema a favorire o discriminare ingiustamente certi gruppi a causa di squilibri presenti nei dati storici ⚖️', correct: true },
        { text: 'La velocità in gigahertz con cui il microprocessore esegue le moltiplicazioni numeriche ⚡', correct: false },
        { text: 'La marca del sistema operativo installato sui computer degli utenti 💻', correct: false },
        { text: 'Un tipo speciale di carattere tipografico usato nelle pagine web 🔤', correct: false }
      ],
      feedback: 'Se un algoritmo viene addestrato su dati storici che contengono disparità sociali o stereotipi, il sistema apprenderà e perpetuerà tali disuguaglianze nelle sue decisioni future.'
    },
    {
      q: 'Qual è l\'effetto matematico del parametro "Temperatura" nella generazione del testo da parte di un LLM?',
      options: [
        { text: 'Modifica la distribuzione probabilistica: a valori bassi sceglie le parole più prevedibili, a valori alti aumenta l\'esplorazione e la varietà 🎛️', correct: true },
        { text: 'Misura la temperatura fisica in gradi centigradi dei semiconduttori della scheda madre 🔥', correct: false },
        { text: 'Aumenta la frequenza di aggiornamento e la risoluzione grafica dei monitor 🖥️', correct: false },
        { text: 'Traduce istantaneamente il testo in una lingua diversa da quella originale 🌐', correct: false }
      ],
      feedback: 'La temperatura controlla la dispersione statistica: valori bassi prediligono risposte conservative e certe, valori alti incoraggiano scelte lessicali inattese e fantasiose.'
    },
    {
      q: 'Quando un\'IA generativa compone una musica, una poesia o un\'illustrazione, cosa sta facendo realmente?',
      options: [
        { text: 'Ricompatta e ricombina schemi, stili e strutture matematiche apprese da milioni di opere umane, senza intenzione artistica né emozioni 🎨', correct: true },
        { text: 'Esprime un proprio vissuto interiore, sentimenti e desideri maturati nel tempo 💭', correct: false },
        { text: 'Copia alla lettera un\'unica opera d\'arte già esistente modificando un solo pixel 🖼️', correct: false },
        { text: 'Riceve ispirazioni telepatiche da esseri viventi attraverso le onde radio 🛸', correct: false }
      ],
      feedback: 'L\'IA è uno straordinario sintetizzatore di forme e schemi umani, ma non possiede interiorità, urgenza espressiva né coscienza del significato dell\'opera creata.'
    },
    {
      q: 'Perché un\'IA può eccellere in compiti linguistici complessi ma fallire in problemi elementari di fisica o logica comune?',
      options: [
        { text: 'Perché eccelle nel riconoscimento di schemi di parole, ma non ha un modello causale del mondo fisico né esperienza corporea 🧩', correct: true },
        { text: 'Perché le leggi della fisica sono troppo semplici per i suoi algoritmi sofisticati ⚙️', correct: false },
        { text: 'Perché i programmatori non hanno inserito le formule della logica nel codice 📁', correct: false },
        { text: 'Perché l\'IA è specializzata unicamente nelle materie umanistiche e non in quelle scientifiche 📚', correct: false }
      ],
      feedback: 'I modelli di linguaggio elaborano sequenze simboliche senza aver mai toccato un oggetto, vissuto nello spazio o sperimentato la causa-effetto: il loro è un sapere statistico, non corporeo.'
    },
    {
      q: 'Qual è l\'approccio più consapevole e critico che uno studente dovrebbe adottare nell\'uso dell\'IA?',
      options: [
        { text: 'Usarla come assistente di supporto per esplorare idee, verificando sempre le fonti e mantenendo il controllo del proprio pensiero 💡', correct: true },
        { text: 'Copiare e incollare passivamente i testi generati senza rileggerli né comprenderli 📋', correct: false },
        { text: 'Credere ciecamente a ogni affermazione dell\'IA perché i computer non sbagliano mai 🤖', correct: false },
        { text: 'Rifiutare a priori ogni strumento digitale per timore di essere manipolati 🚫', correct: false }
      ],
      feedback: 'L\'IA è un potente amplificatore delle capacità umane: il vero valore risiede nella capacità della persona di formulare buone domande, verificare le risposte e applicare il pensiero critico.'
    }
  ]
};

let quizSelectedLevel = 'primaria';
let quizSessionQuestions = [];
let quizCurrentIndex = 0;
let quizScore = 0;
let quizAnswered = false;

// Utilità per rimescolare un array (Fisher-Yates)
function shuffleQuizArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Avvia una nuova sessione di 5 domande a sorpresa per il livello indicato
function startQuizSession(level) {
  if (level && quizPools[level]) {
    quizSelectedLevel = level;
  }

  // Aggiorna bottoni di selezione fascia
  document.querySelectorAll('.quiz-level-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.level === quizSelectedLevel);
  });

  // Aggiorna indicatore nel badge
  const indicator = document.getElementById('quiz-header-level-indicator');
  if (indicator) {
    indicator.textContent = quizSelectedLevel === 'primaria'
      ? '🧒 Fascia: Primaria (8-10 anni)'
      : '🎓 Fascia: Medie (11-14 anni)';
  }

  // Estrae casualmente 5 domande dal pool del livello corrente
  const pool = quizPools[quizSelectedLevel] || quizPools.primaria;
  const shuffledPool = shuffleQuizArray(pool);
  const picked = shuffledPool.slice(0, 5);

  // Rimescola anche l'ordine delle 4 opzioni per ogni domanda
  quizSessionQuestions = picked.map(item => {
    return {
      q: item.q,
      feedback: item.feedback,
      options: shuffleQuizArray(item.options.map(opt => ({ ...opt })))
    };
  });

  quizCurrentIndex = 0;
  quizScore = 0;
  quizAnswered = false;
  renderQuizQuestion();
}

function initQuizModal() {
  const modal = document.getElementById('quiz-modal');
  const btnOpen = document.getElementById('btn-open-quiz');
  const btnClose = document.getElementById('btn-close-quiz');

  // Gestione pulsanti selezione fascia (Primaria / Medie)
  document.querySelectorAll('.quiz-level-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetLevel = btn.dataset.level;
      if (targetLevel) {
        startQuizSession(targetLevel);
      }
    });
  });

  if (btnOpen && modal) {
    btnOpen.addEventListener('click', () => {
      modal.style.display = 'flex';
      startQuizSession(quizSelectedLevel);
    });
  }

  if (btnClose && modal) {
    btnClose.addEventListener('click', () => {
      modal.style.display = 'none';
    });
  }

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.style.display !== 'none') {
      modal.style.display = 'none';
      btnOpen?.focus();
    }
  });
}

function renderQuizQuestion() {
  const container = document.getElementById('quiz-body');
  if (!container) return;

  if (!quizSessionQuestions || quizSessionQuestions.length === 0) {
    startQuizSession(quizSelectedLevel);
    return;
  }

  if (quizCurrentIndex >= quizSessionQuestions.length) {
    renderQuizFinalScreen();
    return;
  }

  quizAnswered = false;
  const qData = quizSessionQuestions[quizCurrentIndex];
  const total = quizSessionQuestions.length;
  const progressPct = ((quizCurrentIndex) / total) * 100;
  const isMedie = quizSelectedLevel === 'secondaria';

  container.innerHTML = `
    <div class="quiz-progress-bar">
      <div class="quiz-progress-fill" style="width: ${progressPct}%;"></div>
    </div>
    <div class="quiz-q-num">
      <span>Domanda ${quizCurrentIndex + 1} di ${total}</span>
      <span style="opacity: 0.6;">•</span>
      <span>${isMedie ? '🎓 Livello Medie' : '🧒 Livello Primaria'}</span>
    </div>
    <div class="quiz-q-title">${qData.q}</div>
    <div class="quiz-options-list" id="quiz-opt-list">
      ${qData.options.map((opt, idx) => `
        <button type="button" class="quiz-opt-btn" data-opt-idx="${idx}">${opt.text}</button>
      `).join('')}
    </div>
    <div id="quiz-feedback-area"></div>
  `;

  container.querySelectorAll('.quiz-opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (quizAnswered) return;
      quizAnswered = true;
      const idx = parseInt(btn.dataset.optIdx, 10);
      const isCorrect = qData.options[idx].correct;

      if (isCorrect) quizScore++;

      container.querySelectorAll('.quiz-opt-btn').forEach((b, i) => {
        b.disabled = true;
        if (qData.options[i].correct) {
          b.classList.add('correct');
        } else if (i === idx) {
          b.classList.add('wrong');
        }
      });

      const fbArea = document.getElementById('quiz-feedback-area');
      if (fbArea) {
        fbArea.innerHTML = `
          <div class="quiz-feedback-box ${isCorrect ? 'correct' : 'wrong'}">
            <strong>${isCorrect ? '🎉 Risposta Esatta!' : '❌ Ops, non esattamente!'}</strong><br>
            ${qData.feedback}
          </div>
          <button type="button" class="quiz-next-btn" id="btn-quiz-next">
            ${quizCurrentIndex + 1 < total ? 'Domanda Successiva ➔' : 'Vedi Risultato Finale 🏆'}
          </button>
        `;

        const nextBtn = document.getElementById('btn-quiz-next');
        nextBtn?.addEventListener('click', () => {
          quizCurrentIndex++;
          renderQuizQuestion();
        });
        nextBtn?.scrollIntoView({ behavior: prefersReducedMotionQuery.matches ? 'auto' : 'smooth', block: 'nearest' });
      }
    });
  });
}

function renderQuizFinalScreen() {
  const container = document.getElementById('quiz-body');
  if (!container) return;

  const total = quizSessionQuestions.length || 5;
  const isMedie = quizSelectedLevel === 'secondaria';

  let medal = '🥇';
  let badgeTitle = isMedie ? 'Campione delle Medie dell\'IA!' : 'Maestro Detective dei Neuroni!';
  let praise = isMedie 
    ? 'Eccezionale! Hai capito alla perfezione come funziona l\'Intelligenza Artificiale: dai pesi delle decisioni alle probabilità di ChatGPT, senza farti ingannare dalle illusioni!' 
    : 'Incredibile! Hai capito benissimo come ragiona il cervello elettronico: sei un vero super detective dell\'IA!';

  if (quizScore <= 2) {
    medal = '🥉';
    badgeTitle = isMedie ? 'Esploratore Digitale' : 'Apprendista Detective';
    praise = isMedie
      ? 'Buon tentativo! Rivedi le scene 3D e le schede interattive, poi riprova con altre 5 domande a sorpresa per scalare la classifica!'
      : 'Bravo per averci provato! Gioca ancora con il neurone 3D e riprova subito: puoi conquistare la medaglia d\'oro!';
  } else if (quizScore <= 4) {
    medal = '🥈';
    badgeTitle = isMedie ? 'Esperto di Algoritmi!' : 'Tecnico dei Neuroni Digitali!';
    praise = isMedie
      ? 'Ottimo lavoro! Conosci molto bene come l\'IA si allena, come gestisce la fantasia e come calcola la parola successiva!'
      : 'Bravissimo! Conosci quasi tutti i segreti di come i computer riconoscono le cose e imparano dagli errori!';
  }

  container.innerHTML = `
    <div class="quiz-final-score">
      <div class="quiz-medal">${medal}</div>
      <div class="quiz-score-num">${quizScore} su ${total} Corrette!</div>
      <div class="quiz-badge-title">${badgeTitle}</div>
      <p class="quiz-praise-text">${praise}</p>
      
      <div class="quiz-actions-row">
        <button type="button" class="quiz-restart-btn" id="btn-restart-quiz">
          🔄 Altre 5 Domande a Sorpresa (${isMedie ? 'Medie' : 'Primaria'})
        </button>
        <button type="button" class="quiz-switch-level-btn" id="btn-switch-quiz-level">
          ${isMedie ? '🧒 Mettiti alla Prova con la Primaria (8-10)' : '🎓 Sfida il Livello Medie (11-14 anni)'}
        </button>
      </div>
    </div>
  `;

  document.getElementById('btn-restart-quiz')?.addEventListener('click', () => {
    startQuizSession(quizSelectedLevel);
  });

  document.getElementById('btn-switch-quiz-level')?.addEventListener('click', () => {
    const nextLevel = quizSelectedLevel === 'primaria' ? 'secondaria' : 'primaria';
    startQuizSession(nextLevel);
  });
}

// =========================================================================
// GESTIONE RESIZE AUTOMATICA PER TUTTE LE SCENE 3D
// =========================================================================

function onWindowResize() {
  const c1 = document.getElementById('canvas3d-container');
  if (c1 && nRenderer && nCamera) {
    const w = c1.clientWidth;
    const h = c1.clientHeight;
    if (w > 0 && h > 0) {
      nCamera.aspect = w / h;
      nCamera.updateProjectionMatrix();
      nRenderer.setSize(w, h, false);
    }
  }
  const c2 = document.getElementById('canvas-map-container');
  if (c2 && mapRenderer && mapCamera) {
    const w = c2.clientWidth;
    const h = c2.clientHeight;
    if (w > 0 && h > 0) {
      mapCamera.aspect = w / h;
      mapCamera.updateProjectionMatrix();
      mapRenderer.setSize(w, h, false);
    }
  }
  const c3 = document.getElementById('canvas-training-container');
  if (c3 && tRenderer && tCamera) {
    const w = c3.clientWidth;
    const h = c3.clientHeight;
    if (w > 0 && h > 0) {
      tCamera.aspect = w / h;
      tCamera.updateProjectionMatrix();
      tRenderer.setSize(w, h, false);
    }
  }
  const c4 = document.getElementById('canvas-orchestra-container');
  if (c4 && oRenderer && oCamera) {
    const w = c4.clientWidth;
    const h = c4.clientHeight;
    if (w > 0 && h > 0) {
      oCamera.aspect = w / h;
      oCamera.updateProjectionMatrix();
      oRenderer.setSize(w, h, false);
    }
  }
}

window.addEventListener('resize', onWindowResize);

// =========================================================================
// GESTIONE GLOSSARIO DIDATTICO (TAP & CLICK PER TOUCH E MOBILE)
// =========================================================================

function initGlossaryTips() {
  document.addEventListener('click', (e) => {
    const tip = e.target.closest('.info-tip');
    if (tip) {
      e.stopPropagation();
      const wasActive = tip.classList.contains('active');
      document.querySelectorAll('.info-tip.active').forEach(t => t.classList.remove('active'));
      if (!wasActive) tip.classList.add('active');
      return;
    }
    document.querySelectorAll('.info-tip.active').forEach(t => t.classList.remove('active'));
  });
}

// Avvio applicazione (ogni modulo è isolato così un errore 3D non blocca il resto)
window.addEventListener('DOMContentLoaded', () => {
  const safeInit = (fn, name) => {
    try { fn(); } catch (err) { console.error(`Errore inizializzazione ${name}:`, err); }
  };
  safeInit(initNeuron3D, 'Neurone 3D');
  safeInit(initGlossaryTips, 'Glossario');
  safeInit(initRealityScreen, 'Schermo della Realtà');
  safeInit(initRlhfLab, 'Laboratorio RLHF');
  safeInit(initTemperatureSlider, 'Slider Temperatura');
  safeInit(initQuizModal, 'Quiz');
  setTimeout(onWindowResize, 120);
});
