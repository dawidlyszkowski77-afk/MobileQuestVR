import * as THREE from "three";

const view = document.querySelector("#view");
if (!view) throw new Error('Nie znaleziono elementu #view');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b13);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setScissorTest(true);
renderer.domElement.style.display = "block";
view.style.position = "relative";
view.style.overflow = "hidden";
view.appendChild(renderer.domElement);

// Kamera centralna i dwie kamery oczu są dziećmi tego samego rig-u,
// dzięki czemu obie prawidłowo otrzymują obrót telefonu.
const rig = new THREE.Group();
scene.add(rig);

const camera = new THREE.PerspectiveCamera(90, innerWidth / innerHeight, 0.05, 100);
rig.add(camera);

const leftCamera = new THREE.PerspectiveCamera(90, 1, 0.05, 100);
const rightCamera = new THREE.PerspectiveCamera(90, 1, 0.05, 100);
rig.add(leftCamera, rightCamera);

scene.add(new THREE.HemisphereLight(0xb9d2ff, 0x182033, 1.5));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
keyLight.position.set(-3, 5, 4);
scene.add(keyLight);

const room = new THREE.Group();
scene.add(room);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.MeshStandardMaterial({ color: 0x151d2d, roughness: 0.82, metalness: 0.12 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.02;
room.add(floor);

const grid = new THREE.GridHelper(14, 28, 0x5275a8, 0x283b59);
grid.position.y = 0.006;
room.add(grid);

const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.MeshBasicMaterial({ color: 0x080d18, side: THREE.DoubleSide })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = 4;
room.add(ceiling);

const wallMat = new THREE.MeshStandardMaterial({
  color: 0x111a2b, roughness: 0.95, side: THREE.BackSide
});
const walls = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 14), wallMat);
walls.position.y = 2;
room.add(walls);

// Delikatne świetlne listwy nadają wnętrzu bardziej dopracowany wygląd.
function lightBar(x, y, z, sx, sy, sz, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(sx, sy, sz),
    new THREE.MeshBasicMaterial({ color })
  );
  mesh.position.set(x, y, z);
  room.add(mesh);
}
lightBar(0, 3.65, -6.94, 8, 0.025, 0.025, 0x3c82ff);
lightBar(-6.94, 2.2, 0, 0.025, 2.2, 5, 0x2454a0);
lightBar(6.94, 2.2, 0, 0.025, 2.2, 5, 0x2454a0);

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function panelTexture(title, subtitle, rows, accent = "#68a0ff") {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 640;
  const x = c.getContext("2d");

  const gradient = x.createLinearGradient(0, 0, 0, 640);
  gradient.addColorStop(0, "#252d40");
  gradient.addColorStop(1, "#101522");
  x.fillStyle = gradient;
  roundedRect(x, 0, 0, 1024, 640, 34);
  x.fill();

  x.strokeStyle = "rgba(255,255,255,.20)";
  x.lineWidth = 3;
  roundedRect(x, 3, 3, 1018, 634, 30);
  x.stroke();

  x.fillStyle = accent;
  roundedRect(x, 48, 48, 10, 78, 5);
  x.fill();

  x.fillStyle = "#ffffff";
  x.font = "bold 62px system-ui";
  x.fillText(title, 82, 105);
  x.fillStyle = "#aeb9ce";
  x.font = "27px system-ui";
  x.fillText(subtitle, 84, 151);

  let y = 218;
  for (const [label, value, color] of rows) {
    x.fillStyle = "rgba(255,255,255,.075)";
    roundedRect(x, 50, y, 924, 82, 18);
    x.fill();
    x.fillStyle = color || accent;
    x.beginPath();
    x.arc(91, y + 41, 10, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#ffffff";
    x.font = "30px system-ui";
    x.fillText(label, 125, y + 50);
    x.fillStyle = "#aeb9ce";
    x.font = "25px system-ui";
    x.textAlign = "right";
    x.fillText(value, 940, y + 49);
    x.textAlign = "left";
    y += 100;
  }

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makePanel(texture, width, height, angle, distance = 2.65, y = 1.65) {
  const material = new THREE.MeshBasicMaterial({
    map: texture, side: THREE.DoubleSide, transparent: true
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  panel.position.set(Math.sin(angle) * distance, y, -Math.cos(angle) * distance);
  panel.rotation.y = angle;
  scene.add(panel);
  return panel;
}

makePanel(panelTexture("MobileQuestVR", "Wirtualne środowisko • pulpit główny", [
  ["Śledzenie głowy", "żyroskop", "#42d995"],
  ["Widok stereoskopowy", "lewe + prawe oko", "#42d995"],
  ["Środowisko 3D", "aktywne", "#42d995"],
  ["Więcej aplikacji", "w przygotowaniu", "#ffbd55"]
]), 2.55, 1.6, 0, 2.7, 1.65);

makePanel(panelTexture("Szybkie ustawienia", "Dostosuj widok gogli", [
  ["Wycentruj widok", "przycisk poniżej"],
  ["Rozstaw oczu", "regulowany IPD"],
  ["Pole widzenia", "regulowane FOV"]
]), 1.75, 1.25, 0.72, 2.8, 1.6);

makePanel(panelTexture("Środowiska", "Wybierz wirtualną przestrzeń", [
  ["Nowoczesny salon", "aktywne", "#42d995"],
  ["Kino VR", "wkrótce"],
  ["Kosmos", "wkrótce"],
  ["Góry", "wkrótce"]
]), 1.75, 1.25, -0.72, 2.8, 1.6);

// Maska dwóch soczewek: przezroczyste okręgi pokazują obraz,
// a reszta ekranu zostaje przyciemniona. To wizualna maska Cardboard,
// nie pełna optyczna korekcja dystorsji konkretnego modelu soczewek.
const lensMask = document.createElement("canvas");
lensMask.style.cssText =
  "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;display:none;";
view.appendChild(lensMask);
const maskCtx = lensMask.getContext("2d");

function drawLensMask() {
  const w = renderer.domElement.clientWidth;
  const h = renderer.domElement.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  lensMask.width = Math.round(w * dpr);
  lensMask.height = Math.round(h * dpr);
  maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  maskCtx.clearRect(0, 0, w, h);
  maskCtx.fillStyle = "#000";
  maskCtx.fillRect(0, 0, w, h);

  const radius = Math.min(w * 0.235, h * 0.43);
  const cy = h * 0.5;
  const centers = [w * 0.25, w * 0.75];

  for (const cx of centers) {
    maskCtx.save();
    maskCtx.globalCompositeOperation = "destination-out";
    maskCtx.beginPath();
    maskCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    maskCtx.fill();
    maskCtx.restore();

    const edge = maskCtx.createRadialGradient(cx, cy, radius * 0.80, cx, cy, radius * 1.02);
    edge.addColorStop(0, "rgba(0,0,0,0)");
    edge.addColorStop(0.82, "rgba(0,0,0,0)");
    edge.addColorStop(1, "rgba(0,0,0,.92)");
    maskCtx.fillStyle = edge;
    maskCtx.beginPath();
    maskCtx.arc(cx, cy, radius * 1.02, 0, Math.PI * 2);
    maskCtx.fill();
  }
}

const state = {
  vr: false,
  tracking: false,
  ipd: Number(localStorage.getItem("mqvr_ipd") || 63),
  fov: Number(localStorage.getItem("mqvr_fov") || 90)
};

const status = document.querySelector("#sensor-status");
const toastEl = document.querySelector("#toast");
let toastTimer;

function toast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
}

let head = new THREE.Quaternion();
let recenter = new THREE.Quaternion();
let screenAngle = 0;

function orientationQuaternion(event) {
  const alpha = THREE.MathUtils.degToRad(event.alpha || 0);
  const beta = THREE.MathUtils.degToRad(event.beta || 0);
  const gamma = THREE.MathUtils.degToRad(event.gamma || 0);
  const euler = new THREE.Euler(beta, alpha, -gamma, "YXZ");
  const q = new THREE.Quaternion().setFromEuler(euler);
  const screen = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1), -screenAngle
  );
  return q.multiply(screen);
}

function onOrientation(event) {
  if (event.alpha === null && event.beta === null && event.gamma === null) return;
  head.copy(orientationQuaternion(event));
  if (!state.tracking) recenter.copy(head);
  const corrected = recenter.clone().invert().multiply(head);
  rig.quaternion.copy(corrected);
  if (status) {
    status.textContent = "ŻYROSKOP: AKTYWNY";
    status.style.color = "#69df9a";
  }
}

async function startMotion() {
  try {
    if (!("DeviceOrientationEvent" in window)) {
      throw new Error("Ta przeglądarka nie obsługuje czujników ruchu.");
    }
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      const permission = await DeviceOrientationEvent.requestPermission();
      if (permission !== "granted") throw new Error("Brak zgody na czujniki ruchu.");
    }
    screenAngle = THREE.MathUtils.degToRad(screen.orientation?.angle ?? 0);
    removeEventListener("deviceorientation", onOrientation, true);
    addEventListener("deviceorientation", onOrientation, true);
    state.tracking = true;
    toast("Żyroskop włączony. Porusz telefonem.");
  } catch (error) {
    toast(error.message || "Nie udało się uruchomić żyroskopu.");
  }
}

function doRecenter() {
  recenter.copy(head);
  rig.quaternion.identity();
  toast("Widok wycentrowany.");
}

function setVR(enabled) {
  state.vr = enabled;
  document.body.classList.toggle("vr", enabled);
  lensMask.style.display = enabled ? "block" : "none";
  if (enabled) drawLensMask();

  const toggleLabel = document.querySelector("#vr-toggle span");
  if (toggleLabel) toggleLabel.textContent = enabled ? "Wyjdź z VR" : "Tryb VR";
  const help = document.querySelector("#vr-help");
  if (help) help.classList.toggle("hidden", !enabled);

  if (enabled && !state.tracking) {
    toast("Włącz najpierw śledzenie głowy.");
  }
}

function bindClick(selector, callback) {
  const element = document.querySelector(selector);
  if (element) element.addEventListener("click", callback);
}
bindClick("#start-motion", startMotion);
bindClick("#enter-vr", () => setVR(true));
bindClick("#vr-toggle", () => setVR(!state.vr));
bindClick("#recenter", doRecenter);
bindClick("#settings-toggle", () => {
  document.querySelector("#settings")?.classList.toggle("hidden");
});
bindClick("#close-settings", () => {
  document.querySelector("#settings")?.classList.add("hidden");
});

const ipdInput = document.querySelector("#ipd");
const fovInput = document.querySelector("#fov");

if (ipdInput && fovInput) {
  ipdInput.value = state.ipd;
  fovInput.value = state.fov;

  function updateSettings() {
    state.ipd = Number(ipdInput.value);
    state.fov = Number(fovInput.value);
    const ipdValue = document.querySelector("#ipd-value");
    const fovValue = document.querySelector("#fov-value");
    if (ipdValue) ipdValue.textContent = state.ipd + " mm";
    if (fovValue) fovValue.textContent = state.fov + "°";
    localStorage.setItem("mqvr_ipd", String(state.ipd));
    localStorage.setItem("mqvr_fov", String(state.fov));
  }

  ipdInput.addEventListener("input", updateSettings);
  fovInput.addEventListener("input", updateSettings);
  updateSettings();
}

renderer.domElement.addEventListener("click", () => {
  if (state.vr) doRecenter();
});

function resize() {
  const width = innerWidth;
  const height = innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.fov = state.fov;
  camera.updateProjectionMatrix();
  drawLensMask();
}
addEventListener("resize", resize);
addEventListener("orientationchange", () => {
  screenAngle = THREE.MathUtils.degToRad(screen.orientation?.angle ?? 0);
  resize();
});

function render() {
  requestAnimationFrame(render);
  camera.fov = state.fov;
  camera.updateProjectionMatrix();

  if (!state.vr) {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, renderer.domElement.width, renderer.domElement.height);
    renderer.render(scene, camera);
    return;
  }

  const width = renderer.domElement.width;
  const height = renderer.domElement.height;
  const halfWidth = Math.floor(width / 2);
  const eyeOffset = state.ipd / 2000;

  leftCamera.position.set(-eyeOffset, 0, 0);
  rightCamera.position.set(eyeOffset, 0, 0);

  leftCamera.fov = rightCamera.fov = state.fov;
  leftCamera.aspect = halfWidth / height;
  rightCamera.aspect = (width - halfWidth) / height;
  leftCamera.updateProjectionMatrix();
  rightCamera.updateProjectionMatrix();

  renderer.setScissorTest(true);
  renderer.setViewport(0, 0, halfWidth, height);
  renderer.setScissor(0, 0, halfWidth, height);
  renderer.render(scene, leftCamera);

  renderer.setViewport(halfWidth, 0, width - halfWidth, height);
  renderer.setScissor(halfWidth, 0, width - halfWidth, height);
  renderer.render(scene, rightCamera);
}

resize();
render();
