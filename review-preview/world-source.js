import * as T from 'three';
import {createDaylightPaint, advanceRiver, drawLucas} from './sketchbook.js';
import palette from './paint.json';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
const status=document.querySelector('#state'),canvas=document.querySelector('canvas');
async function start(){const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));const scene=new T.Scene();scene.background=new T.Color('#f6e8cf');const camera=new T.OrthographicCamera(-10,10,6,-6,.1,130),aim=new T.Vector3(),offset=new T.Vector3(4.8,2.55,18);function resize(){const aspect=innerWidth/innerHeight;let h=aspect<1?Math.max(4.35,2.9/aspect):Math.max(3.6,6.5/aspect);camera.left=-h*aspect;camera.right=h*aspect;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)}resize();addEventListener('resize',resize);
const gltf=await new GLTFLoader().loadAsync('orchard.glb');scene.add(gltf.scene);const actor=new T.Group();actor.position.set(.75,1.14,.05);scene.add(actor);const parts=[],materials=new Map();
function paint(original){
  if(!materials.has(original.name)) materials.set(original.name,createDaylightPaint(original.name,palette[original.name]));
  return materials.get(original.name);
}
gltf.scene.updateMatrixWorld(true);gltf.scene.traverse(obj=>{if(obj.isMesh)obj.material=Array.isArray(obj.material)?obj.material.map(paint):paint(obj.material);if(obj.name.startsWith('Lucas')&&obj.isMesh)parts.push(obj)});const walkers=[];for(const part of parts){actor.attach(part);if(/trouser|boot|sleeve|hand/i.test(part.name))walkers.push([part,part.position.clone(),part.quaternion.clone(),part.position.x<0?-1:1,/sleeve|hand/i.test(part.name)?-1:1]);}if(!parts.length)throw Error('Lucas model was not found');
drawLucas(actor,parts);
actor.position.set(-3.75,.47,2.7);
actor.rotation.y=.30;
function shadow(x,z,w,d,y){const geo=new T.PlaneGeometry(w,d);const m=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){float f=1.-smoothstep(.15,.50,length(v-.5));gl_FragColor=vec4(.16,.19,.23,f*.24);}'});const obj=new T.Mesh(geo,m);obj.rotation.x=-Math.PI/2;obj.position.set(x,y,z);scene.add(obj);return obj}const shade=shadow(0,0,1.05,.68,1);for(const [x,y] of [[-8,.7],[-9,5.8],[6,1],[8.6,3],[-7,-4.5],[5.8,-5.9],[-6.6,8],[8.3,12],[-4.2,14]])shadow(x+.4,-y+.1,3.6,2.45,.494);
const pos=actor.position,keys=new Set(),tapUntil=new Map();const bank=y=>1.75*Math.sin(y*.24)+.52*Math.sin(y*.43+.7);const width=y=>2.15+.26*Math.sin(y*.32);function allowed(x,z){const y=-z;if(Math.abs(x)>10.5||y< -11||y>14)return false;if(Math.abs(x-bank(y))<width(y)+.11&&!(Math.abs(z)<.59&&Math.abs(x)<3.69))return false;return ![[-5.75,3.8,3.55,3.25],[6,7.4,3.1,3],[-6.1,10.8,2.95,2.8],[4.1,14.8,3.7,3.4]].some(([hx,hy,w,d])=>Math.abs(x-hx)<w/2+.2&&Math.abs(y-hy)<d/2+.19)}
const aliases={w:'ArrowUp',s:'ArrowDown',a:'ArrowLeft',d:'ArrowRight'};
function key(event){
  if(document.getElementById('nocturne')?.open)return;
  const direction=aliases[event.key.toLowerCase()]||event.key;
  if(!direction.startsWith('Arrow'))return;
  event.preventDefault();
  if(event.type==='keydown'){keys.add(direction);if(!event.repeat)tapUntil.set(direction,Infinity)}else keys.delete(direction);
}
addEventListener('keydown',key);addEventListener('keyup',key);addEventListener('blur',()=>{keys.clear();tapUntil.clear()});
for(const button of document.querySelectorAll('[data-dir]')){
  const direction=button.dataset.dir;
  button.onpointerdown=event=>{button.setPointerCapture(event.pointerId);keys.add(direction);tapUntil.set(direction,Infinity)};
  button.onpointerup=button.onpointercancel=()=>keys.delete(direction);
  button.onclick=event=>{if(event.detail===0)tapUntil.set(direction,Infinity)};
}
const right=new T.Vector3(offset.z,0,-offset.x).normalize(),forward=new T.Vector3(-offset.x,0,-offset.z).normalize(),velocity=new T.Vector3(),framing=new T.Vector3();
let previous=performance.now(),phase=0;
const up=new T.Vector3(0,1,0), relative=new T.Vector3(), defaultYaw=Math.atan2(offset.x,offset.z);
function frameLucas(yaw=defaultYaw){framing.set(innerWidth<innerHeight?.58:1.6,0,-2.15).applyAxisAngle(up,yaw-defaultYaw);return framing.set(framing.x+pos.x,2.53,framing.z+pos.z)}
aim.copy(frameLucas());camera.position.copy(aim).add(offset);
const orbit=new OrbitControls(camera,canvas);
orbit.target.copy(aim);orbit.enablePan=false;orbit.minZoom=.8;orbit.maxZoom=2.1;
orbit.minPolarAngle=.42;orbit.maxPolarAngle=Math.PI/2-.075;orbit.rotateSpeed=.65;
orbit.mouseButtons.LEFT=T.MOUSE.ROTATE;orbit.mouseButtons.RIGHT=T.MOUSE.ROTATE;
orbit.update();
function resetCamera(){aim.copy(frameLucas());orbit.target.copy(aim);camera.position.copy(aim).add(offset);camera.zoom=1;camera.updateProjectionMatrix();orbit.update()}
const highAngle=new T.Vector3(5.6,13,18);
function overview(){resetCamera();camera.position.copy(aim).add(highAngle);camera.zoom=.8;camera.updateProjectionMatrix();orbit.update()}
document.querySelector('#camera-overview').addEventListener('click',overview);
document.querySelector('#camera-reset').addEventListener('click',resetCamera);
addEventListener('keydown',event=>{
  if(document.getElementById('nocturne')?.open||event.ctrlKey||event.metaKey||event.altKey)return;
  const key=event.key.toLowerCase();
  if(!['q','e','r','+','=','-'].includes(key))return;
  event.preventDefault();
  if(key==='r')resetCamera();
  else if(key==='q'||key==='e'){
    relative.copy(camera.position).sub(orbit.target).applyAxisAngle(up,(key==='q'?1:-1)*Math.PI/12);
    camera.position.copy(orbit.target).add(relative);orbit.update();
  }else{camera.zoom=T.MathUtils.clamp(camera.zoom*(key==='-'?1/1.12:1.12),orbit.minZoom,orbit.maxZoom);camera.updateProjectionMatrix();}
});
status.textContent='';if(!document.getElementById('nocturne')?.open)canvas.focus({preventScroll:true});
function frame(now){
  requestAnimationFrame(frame);if(document.hidden)return;
  advanceRiver(now*.001);const dt=Math.min(.08,(now-previous)/1000);previous=now;
  const active=direction=>{
    const until=tapUntil.get(direction);
    if(until===Infinity)tapUntil.set(direction,now+130);
    return keys.has(direction)||until>now;
  };
  const yaw=orbit.getAzimuthalAngle();right.set(Math.cos(yaw),0,-Math.sin(yaw));forward.set(-Math.sin(yaw),0,-Math.cos(yaw));
  velocity.copy(right).multiplyScalar(Number(active('ArrowRight'))-Number(active('ArrowLeft'))).addScaledVector(forward,Number(active('ArrowUp'))-Number(active('ArrowDown')));
  if(velocity.lengthSq()){
    velocity.normalize();const nx=pos.x+velocity.x*dt*3.4,nz=pos.z+velocity.z*dt*3.4;
    if(allowed(nx,nz)){pos.x=nx;pos.z=nz}else{if(allowed(nx,pos.z))pos.x=nx;if(allowed(pos.x,nz))pos.z=nz}
    actor.rotation.y=Math.atan2(velocity.x,velocity.z);phase+=dt*9.5;
  }else phase=0;
  const base=Math.abs(pos.z)<.83&&Math.abs(pos.x)<3.62?.55+.60*Math.max(0,1-(pos.x/3.6)**2):.47;
  pos.y=base+.035*Math.abs(Math.sin(phase));
  for(const [part,rest,rotation,side,arm] of walkers){
    const swing=Math.sin(phase)*side*arm;part.position.copy(rest);part.quaternion.copy(rotation);
    part.position.z+=swing*.09;part.position.y+=Math.max(0,swing)*.029;
  }
  shade.position.set(pos.x,base+.018,pos.z);aim.lerp(frameLucas(yaw),1-Math.exp(-dt*2.8));
  relative.copy(aim).sub(orbit.target);camera.position.add(relative);orbit.target.copy(aim);orbit.update();
  canvas.dataset.position=[pos.x,pos.z].map(value=>value.toFixed(2)).join(',');renderer.render(scene,camera);
}requestAnimationFrame(frame)}start().catch(error=>status.textContent='The world could not open: '+error.message);
