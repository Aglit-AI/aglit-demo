import * as THREE from 'three';

const colors = {
  Lawn: ['#353c34','#8a8553','#d4a26d'], Leaf: ['#2e3840','#63705b','#bca464'], Petal: ['#69545e','#b38186','#e9b69a'],
  Roof: ['#49383d','#815a55','#bb816c'], Timber: ['#29282a','#645044','#a9805e'], Plaster: ['#746060','#b7a084','#ead1a3'],
  Path: ['#574744','#9a785f','#dda77f'], Earth: ['#39332e','#766253','#b68c68'], Stone: ['#423a46','#827478','#c0a59c'],
  Door: ['#303f3f','#5d6c63','#a18d73'], Glass: ['#2d303d','#695b66','#b29183'], Ivory: ['#76666a','#b9a198','#e4c5a9'],
  Water: ['#2d3749','#697788','#d1a498'], Amber: ['#99604f','#e8a662','#ffdb99'], Gold: ['#554830','#9d8052','#d7ac6a'],
  Coat: ['#3a3448','#736480','#b4a0aa'], Hair: ['#73627d','#b4a3ba','#f0dfd8'], Skin: ['#b98286','#e9b8a4','#ffe6ce'],
  Lavender: ['#57435c','#9b7b94','#dbb1ac'], Indigo: ['#302a36','#575061','#8f797d'], Boot: ['#30282c','#59444a','#96706d']
};
const clock = {value: 0};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
export function advanceRiver(seconds) { clock.value = reducedMotion.matches ? 0 : seconds; }

const texture = `
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y);}
  float paper(){return .95+.10*hash(floor(gl_FragCoord.xy))+.035*(noise(gl_FragCoord.xy*vec2(.28,.52))-.5);}
  vec3 lift(vec3 pigment,float amount){return mix(pigment,vec3(.91,.80,.65),clamp(amount,0.,.52));}
`;

export function createDaylightPaint(name, tones = [[.2,.3,.33],[.5,.61,.64]]) {
  const stream = ['Water','Azure','Foam','Current'].includes(name);
  return new THREE.ShaderMaterial({side:THREE.DoubleSide,
    uniforms:{ink:{value:new THREE.Color(...tones[0])},wash:{value:new THREE.Color(...tones[1])},seconds:clock},
    vertexShader:`varying vec3 pos;varying vec3 norm;void main(){vec4 point=modelMatrix*vec4(position,1.);pos=point.xyz;norm=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*point;}`,
    fragmentShader:`varying vec3 pos;varying vec3 norm;uniform vec3 ink,wash;uniform float seconds;${texture}
      void main(){vec2 uv=pos.xz+vec2(.35,.83)*pos.y;
        ${stream ? 'uv.y-=seconds*.29;uv.x+=.055*sin(pos.z*2.8-seconds*.8);' : ''}
        float large=noise(uv*1.05+.32*noise(uv*5.5));
        float wet=.62*large+.24*noise(uv*3.7)+.14*noise(uv*14.);
        float bloom=smoothstep(.39,.47,wet)*(1.-smoothstep(.49,.58,wet));
        float edge=1.-smoothstep(.008,.04,abs(wet-.415));
        vec3 pigment=mix(ink,wash,smoothstep(.20,.78,wet));
        float sun=.76+.24*max(0.,dot(normalize(gl_FrontFacing?norm:-norm),normalize(vec3(-.4,.7,.6))));
        float fibers=noise(uv*110.);
        vec3 col=mix(pigment*sun,vec3(.99,.92,.78),.066+.18*bloom+.085*smoothstep(.58,.77,wet)+.04*fibers);
        gl_FragColor=vec4(col*(1.-.10*edge)*mix(1.,paper(),.44),1.);
        #include <colorspace_fragment>
      }`});
}
export function createBackdrop() {
  const material = new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:{top:{value:new THREE.Color('#6b637c')},rose:{value:new THREE.Color('#cd968d')},glow:{value:new THREE.Color('#f8cb9a')},
      distant:{value:new THREE.Color('#95848d')},middle:{value:new THREE.Color('#716873')},near:{value:new THREE.Color('#535554')}},
    vertexShader:`varying vec2 page;void main(){page=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`varying vec2 page;uniform vec3 top,rose,glow,distant,middle,near;${texture}
      float ridge(float x,float seed){return noise(vec2(x*3.9,seed))*.57+noise(vec2(x*11.,seed+.9))*.29+noise(vec2(x*39.,seed+2.1))*.14;}
      void main(){vec2 p=page;float cloud=noise(p*vec2(5.,32.)+noise(p*vec2(3.,12.))*.65);
        vec2 light=(p-vec2(.39,.76))*vec2(2.6,4.2);float warm=exp(-dot(light,light));
        vec3 col=mix(rose,top,smoothstep(.56,1.12,p.y+cloud*.14));col=mix(col,glow,warm*.85);col*=.91+.17*cloud;
        float farLine=.779+ridge(p.x,7.7)*.115;
        float midLine=.758+ridge(p.x+.23,2.3)*.083;
        float nearLine=.731+ridge(p.x-.37,9.5)*.092;
        col=mix(col,mix(distant,rose,.22*cloud),1.-smoothstep(farLine-.021,farLine+.006,p.y));
        col=mix(col,mix(middle,distant,.28*cloud),1.-smoothstep(midLine-.016,midLine+.003,p.y));
        col=mix(col,mix(near,middle,.31*cloud),1.-smoothstep(nearLine-.02,nearLine+.004,p.y));
        float cloudBank=noise(p*vec2(8.,25.)+cloud*.72);
        float bloom=smoothstep(.44,.78,cloudBank)*(.12+.14*warm);
        col=lift(col,bloom+.04);col*=1.-.09*exp(-18.*abs(cloudBank-.45));
        gl_FragColor=vec4(col*paper(),1.);
        #include <colorspace_fragment>
      }`});
  const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  backdrop.frustumCulled=false;
  backdrop.renderOrder=-100;
  return backdrop;
}

export function createHedgerows() {
  const hedges=new THREE.Group();
  for(const [distance,crest,color,offset] of [[36,3.5,'#8b7680',1.4],[31,2.25,'#827378',2.6],[26,1.55,'#716765',3.7]]){
    const vertices=[],indices=[];
    for(let step=0;step<=280;step++){
      const x=-47+step*.35;
      const relief=.46+.22*Math.sin(x*.19+offset)+.14*Math.sin(x*.43+offset)+.09*Math.sin(x*.89+offset);
      const tops=.12*Math.sin(x*3.8+offset)+.07*Math.sin(x*8.1+offset);
      const riverGap=1-.86*Math.exp(-((x-1.2)*(x-1.2))/18);
      const z=-distance+.65*Math.sin(x*.32+offset);
      vertices.push(x,-.7,z,x,(.6+crest*relief+tops)*riverGap,z);
      if(step){const index=step*2;indices.push(index-2,index,index-1,index-1,index,index+1);}
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);
    const material=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{shade:{value:new THREE.Color(color)},haze:{value:new THREE.Color('#c89f96')}},
      vertexShader:`varying vec3 hill;void main(){hill=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 hill;uniform vec3 shade,haze;${texture}
        void main(){float wash=noise(hill.xy*vec2(.81,3.51));float valley=1.-smoothstep(.13,1.35,hill.y);
          vec3 col=mix(shade,haze,.13+.56*valley+.12*wash);gl_FragColor=vec4(col*paper(),1.);
          #include <colorspace_fragment>
        }`});
    hedges.add(new THREE.Mesh(geometry,material));
  }
  return hedges;
}

export function createPaint(name) {
  const [ink,wash,lit] = (colors[name] || colors.Stone).map(hex => new THREE.Color(hex));
  const water = name === 'Water';
  const skin = name === 'Skin';
  const foliage = name === 'Leaf' || name === 'Gold' || name === 'Petal';
  return new THREE.ShaderMaterial({name, side:THREE.DoubleSide,
    uniforms:{ink:{value:ink},wash:{value:wash},lit:{value:lit},mist:{value:new THREE.Color('#ba9291')},clock},
    vertexShader:`varying vec3 loc;varying float sun;void main(){vec4 world=modelMatrix*vec4(position,1.);
      ${foliage ? `float canopy=smoothstep(.95,1.65,world.y);vec3 p=world.xyz;
        world.xyz+=canopy*.055*vec3(sin(p.z*11.+p.y*7.3),sin(p.x*9.7+p.z*13.),sin(p.y*13.9+p.x*7.1));` : ''}
      loc=world.xyz;
      vec3 normalView=normalize(normalMatrix*normal);sun=dot(normalView,mat3(viewMatrix)*normalize(vec3(-.72,.47,-.58)));
      gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader:`varying vec3 loc;varying float sun;uniform vec3 ink,wash,lit,mist;uniform float clock;${texture}
      void main(){vec2 uv=loc.xz+vec2(.51,.72)*loc.y;
        float field=noise(uv*.25+vec2(4.2,1.));
        float washEdge=noise(uv*1.19+noise(uv*2.7)*.35);
        float granule=noise(uv*vec2(23.,29.));
        float penumbra=smoothstep(-.36,.63,sun+washEdge*.22-.11);
        float dapple=smoothstep(.32,.65,field+noise(uv*.69)*.15);
        float lights=${skin ? '.53+.47*penumbra' : 'penumbra*mix(.37,1.,dapple)'};
        float flood=smoothstep(.19,.84,washEdge*.76+field*.24);
        vec3 col=mix(ink,wash,.07+lights*.60+flood*.29);
        col=mix(col,lit,smoothstep(.33,.97,lights*.66+flood*.34)*${skin ? '.98' : '.8'});
        col*=1.-.115*(1.-smoothstep(.011,.06,abs(washEdge-.48)))*(.46+.54*granule);
        ${foliage ? `float pigment=noise(uv*vec2(9.,13.)+washEdge*.9);
          col=mix(col,ink,smoothstep(.53,.88,pigment)*.22);
          col=mix(col,lit,smoothstep(.63,.91,pigment+lights*.15)*.15);
          col=mix(ink,col,smoothstep(.20,1.7,loc.y)*.47+.53);` : ''}
        ${water ? `float center=1.75*sin(-loc.z*.24)+.52*sin(-loc.z*.43+.7);
          float crosswise=loc.x-center;
          float width=2.15+.26*sin(-loc.z*.32);
          float shallows=smoothstep(width-.72,width-.04,abs(crosswise));
          vec2 flow=vec2(crosswise,loc.z-clock*.69);
          float swirl=noise(flow*vec2(1.8,.87));
          float line=flow.y*8.6+swirl*3.1+sin(flow.x*2.8+flow.y*.41)*.62;
          float ribbon=smoothstep(.80,.995,sin(line))*smoothstep(.34,.69,noise(flow*vec2(.9,1.38)));
          float reflectionOffset=(crosswise-.43-sin(loc.z*.44)*.44)*1.02;
          float reflection=exp(-reflectionOffset*reflectionOffset);
          col=mix(ink,wash,(.32+.46*swirl)*(1.-shallows*.46));
          col=mix(col,lit,reflection*(.20+.25*swirl));
          col=mix(col,lit,ribbon*(.20+.54*reflection));
          col=mix(col,ink,shallows*.28);` : ''}
        vec2 brush=vec2(uv.x+.31*uv.y,uv.y-.21*uv.x);
        float veil=noise(brush*vec2(.7,1.45)+vec2(field,washEdge)*.83);
        float tide=1.-smoothstep(.018,.09,abs(veil-.49));
        float brokenStroke=smoothstep(.57,.85,noise(brush*vec2(4.,27.)+field*2.));
        float lightPaper=.035+.24*smoothstep(.35,.79,veil)*(.42+.58*lights)+.08*brokenStroke*lights;
        col=lift(col,lightPaper*${skin ? '.45' : water ? '.7' : '1.'});
        col=mix(col,ink,tide*(.06+.13*granule)*${skin ? '.35' : '1.'});
        float haze=smoothstep(9.,35.,-loc.z);
        col=mix(col,mist,haze*.73);
        gl_FragColor=vec4(col*mix(1.,paper(),${skin ? '.42' : '.88'}),1.);
        #include <colorspace_fragment>
      }`});
}

export function drawLucas(actor, parts) {
  const [line,white,iris,shine] = ['#4b3948','#ece0d8','#786480','#fff0d0'].map(color=>new THREE.MeshBasicMaterial({color}));
  const hair=createPaint('Hair'), bead=new THREE.SphereGeometry(1,16,10);
  function accent(material,position,scale,tilt=0) {
    const mesh=new THREE.Mesh(bead,material);
    mesh.position.set(...position);mesh.scale.set(...scale);mesh.rotation.z=tilt;actor.add(mesh);
  }
  function strand(points,width,depth,bend){
    const path=new THREE.CubicBezierCurve3(...points.map(point=>new THREE.Vector3(...point)));
    const vertices=[],indices=[];
    for(let row=0;row<=12;row++){
      const time=row/12,center=path.getPoint(time),direction=path.getTangent(time);
      const taper=Math.max(.015,Math.sin(Math.PI*(.19+.81*time))**.75);
      for(let column=0;column<9;column++){
        const angle=column*Math.PI/4;
        const edge=Math.cos(angle)*width*taper;
        vertices.push(center.x-direction.y*edge,center.y+direction.x*edge,center.z+Math.sin(angle)*depth*taper+bend*edge);
        if(row&&column){const index=row*9+column;indices.push(index-10,index-1,index,index-10,index,index-9);}
      }
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    actor.add(new THREE.Mesh(geometry,hair));
  }
  for(const part of parts){
    if(/eye|catchlight|fringe/i.test(part.name))part.visible=false;
    if(/midnight hair/i.test(part.name))part.scale.multiply(new THREE.Vector3(1.03,.90,1.02));
  }
  strand([[.16,1.77,.16],[.04,1.77,.29],[-.20,1.65,.30],[-.24,1.46,.21]],.103,.047,.08);
  strand([[.18,1.75,.17],[.13,1.69,.31],[-.06,1.64,.31],[-.09,1.49,.28]],.079,.036,.02);
  strand([[.19,1.75,.17],[.25,1.67,.29],[.26,1.53,.28],[.22,1.35,.18]],.079,.046,-.07);
  strand([[-.23,1.68,.08],[-.30,1.56,.14],[-.26,1.37,.18],[-.20,1.27,.08]],.061,.041,.04);
  for(const side of [-1,1]){
    accent(line,[side*.113,1.462,.274],[.073,.035,.019],side*.13);
    accent(white,[side*.112,1.455,.286],[.062,.024,.013],side*.13);
    accent(iris,[side*.112+.011,1.458,.297],[.027,.026,.012]);
    accent(shine,[side*.112+.004,1.468,.307],[.009,.009,.005]);
    accent(line,[side*.117,1.524,.261],[.045,.006,.008],side*.16);
  }
  accent(line,[.013,1.360,.276],[.025,.005,.006],-.1);
  actor.scale.set(.98,1.21,1.02);
}
