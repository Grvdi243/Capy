// Effets temporaires du Bazar. Tous les shaders avancent sur l'horloge de la
// farce pour figer aussi les vagues et les nuages en mouvement réduit.
import * as THREE from "three";

const { sin, cos, PI } = Math;
const wrap = n => n - Math.floor(n);

// Gouttes de sueur au-dessus des oreilles, avec un fin contour d'encre.
// La silhouette reste lisible de dos et en mouvement réduit.
export function alarm(root) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -.17);
  shape.bezierCurveTo(-.035, -.068, -.151, .08, 0, .13);
  shape.bezierCurveTo(.151, .08, .035, -.068, 0, -.17);
  const geo = new THREE.ShapeGeometry(shape);
  const ink = new THREE.MeshBasicMaterial({ color: 0x203841 });
  const water = new THREE.MeshBasicMaterial({ color: 0x80e9fa });
  const head = new THREE.Vector3();
  const drops = Array.from({ length: 2 }, () => {
    const edge = new THREE.Mesh(geo, ink), fill = new THREE.Mesh(geo, water);
    fill.position.z = .012;
    fill.scale.set(.74, .82, 1);
    edge.add(fill);
    root.add(edge);
    return edge;
  });
  return (t, { pet, height, floorY, rig, mouth }) => {
    // Le pivot est au cou. Suivre la tête quand le compagnon se retourne.
    if (rig && mouth) rig.head.localToWorld(head.copy(mouth).multiplyScalar(.48));
    else head.copy(pet.position).y += .5*height;
    const appear = Math.max(0, Math.min(1, (t-1.6)*2.5));
    drops.forEach((o, i) => {
      const side = i ? 1 : -1;
      const phase = wrap((t-1.6)*.92+i*.26);
      o.position.set(head.x+side*height*(.26+.2*phase),
        head.y-floorY+height*(.46+.2*phase-.105*i), head.z+.25);
      o.rotation.z = -side*(.65+.43*i);
      o.scale.setScalar((1.06-.22*i)*appear*sin(PI*phase)**2);
    });
  };
}

// Bruit interpolé partagé par les nuages, les courants et la poussière.
// On tourne les octaves pour ne pas voir le quadrillage, même en pose fixe.
const turbulence = `
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031, .11369, .13787));
    q += dot(q, q.yzx + 19.19);
    return fract((q.x+q.y)*q.z);
  }
  float noise2d(vec2 p) {
    vec2 a=floor(p), b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
      mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.)),b.x),b.y);
  }
  float clouds(vec2 p) {
    const mat2 stepUV = mat2(1.69,1.31,-1.31,1.69);
    float d = .53*noise2d(p);
    p = stepUV*p+13.2;
    d += .26*noise2d(p);
    p = stepUV*p-7.5;
    return d + .14*noise2d(p) + .07*noise2d(stepUV*p);
  }
`;

function surface(root, geometry, vertexShader, fragmentShader) {
  const uniforms = { t: { value: 0 }, strength: { value: 0 } };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader: turbulence + fragmentShader, transparent: true, depthWrite: false,
  }));
  mesh.renderOrder = 5;
  root.add(mesh);
  return mesh;
}

function update(mesh, t, strength) {
  mesh.visible = strength > 0;
  mesh.material.uniforms.t.value = t;
  mesh.material.uniforms.strength.value = strength;
}

export function flood(root) {
  const water = surface(root, new THREE.PlaneGeometry(32, 30, 96, 96), `
    uniform float t, strength;
    varying vec2 p;
    varying float front;
    void main() {
      p = position.xy;
      front = p.y + mix(-6.3,9.,strength) + .48*sin(p.x*1.6+t) + .27*cos(3.1*p.x-t);
      float crest = exp(-2.7*front*front);
      float h = .056*sin(p.y*3.+t*3.+sin(p.x*2.))+.038*cos(p.x*2.6-t*2.);
      h += crest*(.22+.07*cos(3.*p.x+t));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p,h,1.);
    }`, `
    uniform float t, night;
    varying vec2 p;
    varying float front;
    void main(){
      if (front < -.36) discard;
      vec2 q = p*vec2(.62,1.1) + vec2(-.21,.64)*t;
      float depth = clouds(q);
      float swell = noise2d(q*vec2(1.7,3.8) + depth*1.8 - t*.43);
      float bubbles = noise2d(q*vec2(6.,7.) + swell*2.4);
      float shore = front + .7*(bubbles-.5);
      if (shore < 0.) discard;
      vec3 sea = mix(vec3(.01,.38,.53),vec3(.17,.85,.76),
        smoothstep(.16,.88,depth*.75+swell*.25));
      // Filaments de lumière sous l'eau et reflets du ciel sur les vaguelettes.
      float lace = 1.-smoothstep(.012,.085,abs(bubbles+.27*swell-.62));
      float gleam = noise2d(q*vec2(3.4,11.)+depth*2.);
      float glint = smoothstep(.70,.96,gleam+.22*swell-.13);
      sea += vec3(.13,.14,.08)*lace*swell;
      sea = mix(sea, vec3(1.,.94,.72), glint*.73);
      // Le bourrelet d'écume se déchire en plaques autour du compagnon.
      float wake = length((p+vec2(0.,.45))*vec2(.96,.81))+.38*(depth-.5);
      float eddy = (1.-smoothstep(.7,1.9,wake))*(.5+.5*sin(14.*wake-4.*t+1.6*swell));
      float foam = 1.-smoothstep(.06,1.1,shore);
      foam += smoothstep(.75,1.,swell)*.32 + (.28+.44*bubbles)*eddy;
      foam = smoothstep(.42,.64,foam+.44*bubbles);
      sea = mix(sea, vec3(.89,1.,.96),foam);
      gl_FragColor = vec4(sea*mix(vec3(1.),vec3(.39,.55,.72),night),
        (.72+.24*foam+.04*glint)*smoothstep(0.,.09,shore));
    }`);
  water.rotation.x = -PI/2;
  water.material.uniforms.night = { value: 0 };
  return (t, y, night, rise=1) => {
    water.position.y = y;
    update(water, t, rise);
    water.material.uniforms.night.value = night ? 1 : 0;
  };
}

function particles(root, count, color, size, opacity = .87) {
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(count*3), 3);
  geo.setAttribute("position", pos);
  const clouds = new THREE.Points(geo, new THREE.PointsMaterial({ size, color, transparent: true, opacity, depthWrite: false }));
  clouds.material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_particle_fragment>",
      "diffuseColor.a *= 1.0 - smoothstep(.16, .5, length(gl_PointCoord - .5));");
  };
  clouds.frustumCulled = false;
  clouds.renderOrder = 7;
  root.add(clouds);
  return clouds;
}

// En plaçant le ciel derrière les acteurs, les nuages peuvent masquer le soleil
// et les collines sans délaver la silhouette du compagnon ni les accessoires.
function veil(root, shader, background=false, depthZ=-4.8) {
  const mesh = surface(root, new THREE.PlaneGeometry(2, 2), `
    varying vec2 v, p;
    varying float ground;
    void main() {
      v = uv;
      float aspect = projectionMatrix[1][1]/projectionMatrix[0][0];
      p = (uv-.5)*vec2(aspect,1.);
      vec4 depth = projectionMatrix * modelViewMatrix * vec4(0.,0.,${depthZ.toFixed(1)},1.);
      ground = .5+.5*depth.y/depth.w;
      gl_Position = vec4(position.xy,depth.z/depth.w,1.);
    }`, `
    varying vec2 v, p;
    varying float ground;
    uniform float t, strength;
    void main() {
      vec2 uv = v*2.-1.;
      float edge = smoothstep(.08,1.92,dot(uv,uv));
      ${shader}
      ${background ? "alpha *= smoothstep(0.,.17,v.y-ground);" : ""}
      gl_FragColor = vec4(color,clamp(alpha,0.,1.)*strength);
    }`);
  mesh.material.depthTest = background;
  mesh.frustumCulled = false;
  mesh.renderOrder = background ? 4 : 9;
  return (t, strength=1) => update(mesh, t, strength);
}

export function atmosphere(root, species, level) {
  const quake = species === "chien" && level === 3;
  return veil(root, `
    vec3 color = mix(vec3(.24,.09,.16),vec3(.07,.08,.19),v.y);
    float alpha = .31*edge;
    ${quake ? `
      vec2 q = vec2(p.x*7.,v.y*9.-t*.65);
      float dust = clouds(q+clouds(q*.62+t*.31)*2.1);
      float haze = (1.-smoothstep(.05,.45,v.y+.3*(.5-dust)))*smoothstep(.25,.74,dust);
      color = mix(color,vec3(.99,.78,.51),sqrt(haze));
      alpha += .62*haze;` : ""}
  `);
}

export function sandstorm(root) {
  const sky = veil(root, `
    vec2 q = p*vec2(4.,6.)-vec2(.85,.21)*t;
    float billow = clouds(q+clouds(q*.7+.29*t)*2.8);
    float light = smoothstep(.24,.8,billow+.18*p.y);
    vec3 color = mix(vec3(.59,.26,.12),vec3(1.,.79,.44),light);
    float alpha = .63+.35*smoothstep(.52,.79,v.y+.14*billow);
  `, true);
  const gust = veil(root, `
    vec2 q = vec2(p.x-.64*t,p.y-.19*p.x);
    q.y += .03*sin(9.*q.x+3.1*t)+.074*noise2d(q*5.+.32*t);
    float rolls = clouds(q*vec2(3.1,7.)+vec2(.72*t,0.));
    float swirl = clouds(q*vec2(5.,12.)+rolls*2.7);
    float body = smoothstep(.33,.79,.55*rolls+.45*swirl);
    float glow = smoothstep(.42,.78,swirl+.12*rolls);
    float stream = noise2d(q*vec2(6.,120.)+rolls*1.35);
    float grains = noise2d(q*vec2(28.,250.)-vec2(7.*t,0.));
    float streak = smoothstep(.78,.97,stream)+smoothstep(.88,.98,grains);
    vec3 color = mix(vec3(.7,.32,.11),vec3(1.,.77,.41),glow);
    color = mix(color,vec3(1.,.92,.68),min(1.,.76*streak+.25*body));
    float cover = smoothstep(.105,.5,length(vec2(p.x,p.y+.06))+.17*(rolls-.5));
    float alpha = .043 + (.12+.82*body)*(.13+.87*cover)+(.16+.22*cover)*streak;
  `);
  return (t, strength=1) => {
    sky(t, strength);
    gust(t, strength);
  };
}

export function whirlwind(root) {
  const sky = veil(root, `
    vec2 q = vec2(p.x*3.2-.19*t,p.y*5.7+.13*t);
    float layers = clouds(q*.83-.15*t);
    float storm = clouds(q*1.72+vec2(layers*2.7,layers*1.4));
    float density = .58*layers+.42*storm;
    float ceiling = smoothstep(.47,.86,v.y+.54*(density-.5));
    float light = smoothstep(.18,.73,1.-density-.24*ceiling);
    vec3 color = mix(vec3(.085,.087,.19),vec3(.44,.62,.71),light);
    // Lueur diffuse, lente et localisée dans les trouées des nuages.
    float glow = .5+.5*sin(1.38*t-6.*p.x);
    color += vec3(.24,.23,.26)*glow*glow*smoothstep(.55,.78,1.-density);
    float alpha = .63+.37*ceiling;
  `, true, -22);
  const wind = veil(root, `
    float mist = clouds(p*vec2(4.,8.)-vec2(.55,.13)*t);
    vec2 q = vec2(p.x-.84*t,p.y+.36*p.x+.024*sin(p.x*9.+t));
    float rain = smoothstep(.82,.99,noise2d(q*vec2(11.,153.)));
    vec3 color = mix(vec3(.035,.044,.145),vec3(.46,.61,.72),smoothstep(.46,.89,mist));
    color = mix(color,vec3(.82,.93,.97),rain);
    float shadow = (1.-smoothstep(ground-.15,ground+.23,v.y))*smoothstep(.09,.4,length(p));
    float alpha = .11+.39*edge+.27*shadow+.24*mist*mist+.22*rain;
  `);
  // Voile courbe devant le cône. Le profil évasé à sa base incorpore le
  // sable qui tourbillonne au sol. Les deux bords s'effacent dans la brume.
  const vortex = surface(root, new THREE.PlaneGeometry(1,1,44,52), `
    uniform float t;
    varying vec2 v;
    void main() {
      v = uv;
      float h = uv.y;
      float angle = (uv.x-.5)*3.141593;
      float radius = .59+.85*h+1.94*h*h+1.28*exp(-38.*h);
      radius += .11*sin(23.*h+angle*3.-7.2*t)+.08*cos(31.*h-3.*t);
      vec3 pos = vec3(radius*sin(angle),7.3*h,radius*cos(angle));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.);
    }`, `
    varying vec2 v;
    uniform float t, strength, shore;
    void main() {
      float h = v.y;
      float rim = abs(v.x*2.-1.);
      float foot = 1.-smoothstep(.015,.23,h);
      vec2 q = vec2(v.x-.8435*t,h+.066*v.x-.033*rim*rim-.16*t);
      float rolls = clouds(q*vec2(3.2,15.)+.29*t);
      float twist = clouds(q*vec2(6.,46.)+rolls*1.3);
      float spray = noise2d(q*vec2(34.,103.)+rolls*1.2);
      float debris = smoothstep(.79,.98,spray);
      float streak = smoothstep(.64,.83,twist);
      float fade = (1.-smoothstep(.35,.91,rim+.34*(.5-rolls))) *
        smoothstep(0.,.006,h)*(1.-smoothstep(.83,1.,h));
      float vapor = smoothstep(.27,.74,.62*rolls+.38*twist);
      vec3 haze = mix(vec3(.23,.29,.45),vec3(.74,.87,.94),vapor);
      vec3 sand = mix(vec3(.65,.39,.2),vec3(1.,.86,.63),vapor);
      vec3 sprayColor = mix(vec3(.39,.8,.83),vec3(.93,1.,1.),vapor);
      vec3 color = mix(haze,mix(sprayColor,sand,shore),foot);
      color = mix(color,vec3(.94,1.,1.),streak);
      color = mix(color,vec3(.18,.1,.07),debris);
      float alpha = .09+.43*vapor+.48*foot+.56*debris+.45*streak;
      gl_FragColor = vec4(color,fade*strength*min(1.,alpha));
    }`);
  vortex.frustumCulled = false;
  // Spirales au sol, ancrées au même pied que le maillage Blender.
  const wake = surface(root, new THREE.PlaneGeometry(5.3,5.3), `
    varying vec2 p;
    void main() {
      p = position.xy;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
    }`, `
    uniform float t, strength, shore;
    varying vec2 p;
    void main() {
      float r = length(p);
      float a = -2.65*t + 1.9*r;
      vec2 q = mat2(cos(a),sin(a),-sin(a),cos(a))*p;
      float eddy = clouds(3.*q+.42*t);
      float foam = smoothstep(.47,.81,eddy+.19*sin(14.*r+5.*eddy+3.*t));
      float alpha = (1.-smoothstep(.42,2.4,r+.7*(eddy-.5)))*(.4+.56*foam);
      vec3 spray = mix(vec3(.07,.46,.54),vec3(.96,1.,1.),foam);
      vec3 grit = mix(vec3(.29,.16,.1),vec3(1.,.79,.49),foam);
      gl_FragColor = vec4(mix(spray,grit,shore),alpha*strength);
    }`);
  wake.rotation.x = -PI/2;
  const shore = { value: 0 };
  wake.material.uniforms.shore = vortex.material.uniforms.shore = shore;
  return (t, x, y, z, size, beach, strength) => {
    sky(t, Math.sqrt(strength));
    wind(t, strength);
    shore.value = beach;
    for (const mesh of [vortex,wake]) {
      mesh.position.set(x,y+.021,z);
      mesh.scale.setScalar(size);
      update(mesh,t,Math.min(1,2*size));
    }
  };
}

export function dust(root, n, color, size) {
  const cloud = particles(root, n, color, size);
  const pos = cloud.geometry.attributes.position;
  return (t,x,y,z) => {
    cloud.visible = y >= 0;
    if (!cloud.visible) return;
    for (let i=0; i<n; i++) {
      const u = wrap(t*1.46+i*.618);
      pos.setXYZ(i, x+1.26*u*sin(i*9), Math.max(.05,y+u*(1.9+sin(i)-2.5*u)), z+u*cos(13*i));
    }
    pos.needsUpdate = true;
  };
}

export function paperTrail(root) {
  const strip = new THREE.PlaneGeometry(1,1,1,140);
  const pos = strip.attributes.position;
  const paper = new THREE.Mesh(strip, new THREE.MeshStandardMaterial({ color: 0xfff9e3, side: THREE.DoubleSide }));
  paper.frustumCulled = false;
  root.add(paper);
  const point = new THREE.Vector3(), ahead = new THREE.Vector3();
  return (sample, distance, length) => {
    paper.visible = length > 0;
    if (!paper.visible) return;
    for (let j=0; j<=140; j++) {
      const along = j/140*length, at = distance-along;
      sample(at, point);
      sample(at+.06, ahead);
      const yaw = Math.atan2(ahead.x-point.x,ahead.z-point.z);
      const y = .044+.5*Math.exp(-2.8*along)+.055*(1+sin(at*4));
      for (let i=0; i<2; i++) {
        const d = .12*sin(at*2.1)+(i-.5)*.37;
        pos.setXYZ(2*j+i, point.x+d*cos(yaw), y, point.z-d*sin(yaw));
      }
    }
    pos.needsUpdate = true;
    strip.computeVertexNormals();
  };
}
