import * as THREE from "three";

const view = document.querySelector("#view");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b13);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setScissorTest(true);
renderer.outputColorSpace = THREE.SRGBColorSpace;
view.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(90, innerWidth / innerHeight, 0.05, 100);
const leftCamera = new THREE.PerspectiveCamera(90, 1, 0.05, 100);
const rightCamera = new THREE.PerspectiveCamera(90, 1, 0.05, 100);
const rig = new THREE.Group();
scene.add(rig);
rig.add(camera);
const eyeTarget = new THREE.Vector3();

scene.add(new THREE.HemisphereLight(0x9ebcff, 0x141827, 1.15));
const ambient = new THREE.AmbientLight(0x526080, 0.35);
scene.add(ambient);

const room = new THREE.Group();
scene.add(room);
const half = 6, height = 4;
const floorMat = new THREE.MeshStandardMaterial({ color:0x101827, roughness:.88, metalness:.08 });
const wallMat = new THREE.MeshStandardMaterial({ color:0x171f31, roughness:.92, metalness:.04, side:THREE.BackSide });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(half*2,half*2), floorMat);
floor.rotation.x = -Math.PI/2; floor.position.y = 0; room.add(floor);
const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(half*2,half*2), new THREE.MeshStandardMaterial({color:0x0b1020,side:THREE.DoubleSide}));
ceiling.rotation.x = Math.PI/2; ceiling.position.y = height; room.add(ceiling);
const walls = new THREE.Mesh(new THREE.BoxGeometry(half*2,height,half*2), wallMat);
walls.position.y = height/2; room.add(walls);

function gridTexture() {
  const c = document.createElement("canvas"); c.width=512; c.height=512;
  const x = c.getContext("2d");
  x.fillStyle="#101827"; x.fillRect(0,0,512,512);
  x.strokeStyle="rgba(104,145,205,.18)"; x.lineWidth=1;
  for(let i=0;i<=512;i+=32){x.beginPath();x.moveTo(i,0);x.lineTo(i,512);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(512,i);x.stroke();}
  const t = new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(3,3); return t;
}
floor.material.map = gridTexture(); floor.material.needsUpdate = true;

function panelTexture(title, subtitle, rows, accent="#4c8dff") {
  const c=document.createElement("canvas"); c.width=1024; c.height=640;
  const x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,0,640); g.addColorStop(0,"#202533"); g.addColorStop(1,"#121520");
  x.fillStyle=g; x.fillRect(0,0,1024,640);
  x.strokeStyle="rgba(255,255,255,.18)"; x.lineWidth=3; x.strokeRect(3,3,1018,634);
  x.fillStyle="#fff"; x.font="bold 62px system-ui"; x.fillText(title,52,105);
  x.fillStyle="#9aa3b5"; x.font="27px system-ui"; x.fillText(subtitle,55,151);
  let y=225;
  for(const [a,b,color] of rows){
    x.fillStyle="rgba(255,255,255,.07)"; roundRect(x,50,y,924,82,20); x.fill();
    x.fillStyle=color||accent; x.beginPath(); x.arc(92,y+41,10,0,Math.PI*2); x.fill();
    x.fillStyle="#fff"; x.font="30px system-ui"; x.fillText(a,125,y+50);
    x.fillStyle="#9aa3b5"; x.font="25px system-ui"; x.textAlign="right"; x.fillText(b,940,y+49); x.textAlign="left";
    y+=105;
  }
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace; return tex;
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function makePanel(texture,w,h,angle,dist=2.4){
  const mat=new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
  mesh.position.set(Math.sin(angle)*dist,1.65,-Math.cos(angle)*dist);
  mesh.rotation.y=angle;
  scene.add(mesh); return mesh;
}
const homePanel=makePanel(panelTexture("Mobile Quest VR","Środowisko VR dla telefonu • Etap 1",[
 ["Śledzenie głowy","żyroskop","#3ddc84"],
 ["Renderowanie stereo","aktywne","#3ddc84"],
 ["Pulpit, wideo 360°","kolejne etapy","#ffb020"]
]),2.35,1.48,0);
const controlsPanel=makePanel(panelTexture("Sterowanie","",[
 ["Dotknięcie","wycentruj widok"],
 ["Przycisk VR","włącz / wyłącz"],
 ["Ustawienia","IPD i FOV"]
]),1.2,1.75,.78);
const envPanel=makePanel(panelTexture("Środowisko","",[
 ["Nowoczesny salon","aktywne","#3ddc84"],
 ["Kino","wkrótce"],
 ["Kosmos","wkrótce"],
 ["Widok na góry","wkrótce"]
]),1.2,1.75,-.78);

const state={vr:false,tracking:false,ipd:Number(localStorage.getItem("mqvr_ipd")||63),fov:Number(localStorage.getItem("mqvr_fov")||90)};
const status=document.querySelector("#sensor-status");
const toastEl=document.querySelector("#toast");
let toastTimer;
function toast(msg){toastEl.textContent=msg;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2400);}
const neutral=new THREE.Quaternion();
let head=new THREE.Quaternion();
let recenter=new THREE.Quaternion();
let screenAngle=0;
function currentOrientation(e){
  const alpha=THREE.MathUtils.degToRad(e.alpha||0);
  const beta=THREE.MathUtils.degToRad(e.beta||0);
  const gamma=THREE.MathUtils.degToRad(e.gamma||0);
  const orient=new THREE.Euler(beta,alpha,-gamma,"YXZ");
  const q=new THREE.Quaternion().setFromEuler(orient);
  const screen=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-screenAngle);
  q.multiply(screen);
  return q;
}
function onOrientation(e){
  if(e.alpha===null && e.beta===null && e.gamma===null) return;
  head.copy(currentOrientation(e));
  if(!state.tracking) {recenter.copy(head);state.tracking=true;}
  const corrected=recenter.clone().invert().multiply(head);
  rig.quaternion.copy(corrected);
  status.textContent="ŻYROSKOP: AKTYWNY";
  status.style.color="#69df9a";
}
async function startMotion(){
  try{
    if(typeof DeviceOrientationEvent==="undefined") throw new Error("Brak obsługi czujników ruchu w tej przeglądarce.");
    if(typeof DeviceOrientationEvent.requestPermission==="function"){
      const result=await DeviceOrientationEvent.requestPermission();
      if(result!=="granted") throw new Error("Nie przyznano dostępu do czujników.");
    }
    screenAngle=THREE.MathUtils.degToRad(screen.orientation?.angle ?? 0);
    addEventListener("deviceorientation",onOrientation,true);
    state.tracking=true;
    toast("Śledzenie głowy włączone. Porusz telefonem.");
  }catch(err){toast(err.message||"Nie udało się uruchomić żyroskopu.");}
}
function doRecenter(){recenter.copy(head);rig.quaternion.identity();toast("Widok wycentrowany.");}
function setVR(on){
  state.vr=on; document.body.classList.toggle("vr",on);
  document.querySelector("#vr-toggle span").textContent=on?"Wyjdź z VR":"Tryb VR";
  document.querySelector("#vr-help").classList.toggle("hidden",!on);
  if(on && !state.tracking) toast("Najpierw włącz śledzenie głowy.");
}
document.querySelector("#start-motion").addEventListener("click",startMotion);
document.querySelector("#enter-vr").addEventListener("click",()=>setVR(true));
document.querySelector("#vr-toggle").addEventListener("click",()=>setVR(!state.vr));
document.querySelector("#recenter").addEventListener("click",doRecenter);
document.querySelector("#settings-toggle").addEventListener("click",()=>document.querySelector("#settings").classList.toggle("hidden"));
document.querySelector("#close-settings").addEventListener("click",()=>document.querySelector("#settings").classList.add("hidden"));
const ipd=document.querySelector("#ipd"), fov=document.querySelector("#fov");
ipd.value=state.ipd; fov.value=state.fov;
function updateSettings(){
  state.ipd=Number(ipd.value);state.fov=Number(fov.value);
  document.querySelector("#ipd-value").textContent=state.ipd+" mm";
  document.querySelector("#fov-value").textContent=state.fov+"°";
  localStorage.setItem("mqvr_ipd",state.ipd);localStorage.setItem("mqvr_fov",state.fov);
}
ipd.addEventListener("input",updateSettings);fov.addEventListener("input",updateSettings);updateSettings();
renderer.domElement.addEventListener("click",()=>{if(state.vr)doRecenter();});
addEventListener("orientationchange",()=>{screenAngle=THREE.MathUtils.degToRad(screen.orientation?.angle ?? 0);resize();});

function resize(){
  const w=innerWidth,h=innerHeight;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.fov=state.fov;camera.updateProjectionMatrix();
}
addEventListener("resize",resize);
function render(){
  requestAnimationFrame(render);
  camera.fov=state.fov;camera.updateProjectionMatrix();
  if(!state.vr){
    renderer.setScissorTest(false);
    renderer.setViewport(0,0,innerWidth,innerHeight);
    renderer.render(scene,camera);
  }else{
    const w=renderer.domElement.width,h=renderer.domElement.height,halfW=Math.floor(w/2);
    const eyeOffset=state.ipd/2000;
    leftCamera.fov=rightCamera.fov=state.fov;
    leftCamera.aspect=rightCamera.aspect=halfW/h;
    leftCamera.position.set(-eyeOffset,0,0);rightCamera.position.set(eyeOffset,0,0);
    leftCamera.quaternion.copy(camera.quaternion);rightCamera.quaternion.copy(camera.quaternion);
    leftCamera.updateProjectionMatrix();rightCamera.updateProjectionMatrix();
    renderer.setScissorTest(true);
    renderer.setViewport(0,0,halfW,h);renderer.setScissor(0,0,halfW,h);renderer.render(scene,leftCamera);
    renderer.setViewport(halfW,0,w-halfW,h);renderer.setScissor(halfW,0,w-halfW,h);renderer.render(scene,rightCamera);
  }
}
render();
