// Effets temporaires : une seule surface pour l'eau, un voile pour le sable,
// des nuages de points et des rubans pour les particules et les traînées.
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
  const drops = Array.from({ length: 4 }, () => {
    const edge = new THREE.Mesh(geo, ink), fill = new THREE.Mesh(geo, water);
    fill.position.z = .012;
    fill.scale.set(.74, .82, 1);
    edge.add(fill);
    root.add(edge);
    return edge;
  });
  return (t, { pet, height, floorY }) => {
    const { x, y, z } = pet.position;
    drops.forEach((o, i) => {
      const side = i < 2 ? -1 : 1, high = i%2;
      const k = .5+.5*sin(t*9+i*3);
      o.position.set(x+side*(.35*height+.2*k+.17*high), y-floorY+height*(1.07-.14*high)+.23*k, z+.38);
      o.rotation.z = -side*(.65+.65*high);
      o.scale.setScalar(.76+.46*k);
    });
  };
}

function surface(root, geometry, vertexShader, fragmentShader) {
  const uniforms = { t: { value: 0 }, night: { value: 0 } };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  mesh.renderOrder = 5;
  root.add(mesh);
  return mesh;
}

export function flood(root) {
  const water = surface(root, new THREE.PlaneGeometry(32, 30, 96, 96), `
    uniform float t;
    varying vec2 p;
    void main() {
      p = position.xy;
      float h = .046*sin(p.y*4.+t*3.+sin(p.x*2.))+.03*cos(p.x*3.-t*2.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p,h,1.);
    }`, `
    uniform float t, night;
    varying vec2 p;
    void main(){
      vec2 q = p*vec2(2.,11.);
      float ripples = sin(q.y+t*2.+1.8*sin(q.x+t)) + cos(1.7*q.y+sin(q.x*1.6)+t*3.);
      float light = smoothstep(1.28,1.9,ripples);
      float wave = .5+.26*sin(p.x*1.5+t+sin(p.y*4.))+.24*cos(p.y*2.+t);
      vec3 sea = mix(vec3(.035,.48,.59),vec3(.18,.85,.77),wave);
      sea = mix(sea, vec3(.87,1.,.96), light*.76);
      gl_FragColor = vec4(sea*mix(vec3(1.),vec3(.49,.62,.78),night),.69+light*.23);
    }`);
  water.rotation.x = -PI/2;
  const rings = Array.from({ length: 5 }, () => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 50),
      new THREE.MeshBasicMaterial({ color: 0xe9ffff, transparent: true, depthWrite: false }));
    ring.rotation.x = -PI/2;
    ring.renderOrder = 6;
    root.add(ring);
    return ring;
  });
  return (t, y, night) => {
    water.position.y = y;
    water.material.uniforms.t.value = t;
    water.material.uniforms.night.value = night ? 1 : 0;
    rings.forEach((o, i) => {
      const r = wrap(t*.72+i*.2);
      o.scale.setScalar(.41+1.6*r);
      o.position.set(i<3 ? 0 : 2*cos(i*3), y+.064, i<3 ? .45 : -1);
      o.material.opacity = .8*(1-r);
    });
  };
}

function particles(root, count, color, size, opacity = .87) {
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(count*3), 3);
  geo.setAttribute("position", pos);
  const clouds = new THREE.Points(geo, new THREE.PointsMaterial({ size, color, transparent: true, opacity, depthWrite: false }));
  clouds.frustumCulled = false;
  clouds.renderOrder = 7;
  root.add(clouds);
  return pos;
}

export function sandstorm(root) {
  const veil = surface(root, new THREE.PlaneGeometry(2, 2), `
    varying vec2 v;
    void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}`, `
    uniform float t;
    varying vec2 v;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){
      vec2 a=floor(p), b=fract(p);
      b=b*b*(3.-2.*b);
      return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
        mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.)),b.x),b.y);
    }
    void main(){
      vec2 p=v*vec2(3.,7.)-vec2(t*2.5,t*.48);
      p.y+=.45*sin(p.x*2.+t*1.2);
      float d=.6*noise(p)+.28*noise(p*3.+t)+.12*noise(p*9.);
      float grit=hash(floor(gl_FragCoord.xy)+floor(t*18.));
      vec3 sand=mix(vec3(.72,.37,.11),vec3(1.,.87,.55),d)+.075*grit;
      float eye=1.-smoothstep(.06,.30,length(v-vec2(.5,.46)));
      gl_FragColor=vec4(sand,clamp(.63+.65*d+.12*sin(t*3.)-.38*eye,.32,.98));
    }`);
  veil.material.depthTest = false;
  veil.frustumCulled = false;
  const pos = particles(root, 950, 0xffe6a3, .037);
  return t => {
    veil.material.uniforms.t.value = t;
    for (let i=0; i<pos.count; i++) {
      const x = wrap(t*(.67+.12*sin(i))+i*.618)*14-7;
      pos.setXYZ(i, x, wrap(i*.127)*6+.14*x+.15*sin(t*4+i), 4.5*sin(5*i));
    }
    pos.needsUpdate = true;
  };
}

export function whirlwind(root) {
  const pos = particles(root, 460, 0xffefcf, .088);
  const geo = new THREE.PlaneGeometry(1,1,1,200);
  const ribbon = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color: 0xd9f4f9, transparent: true, opacity: .63, side: THREE.DoubleSide, depthWrite: false,
  }));
  ribbon.frustumCulled = false;
  root.add(ribbon);
  const strip = geo.attributes.position;
  return (t, x) => {
    for (let j=0; j<=200; j++) {
      const h = j/200, a = 30*h + 9*t, r = .55+1.68*h+.14*sin(16*h+t*2);
      const width = .06*sin(PI*h);
      strip.setXYZ(2*j, x+r*cos(a), .1+4.4*h-width, -.85+r*sin(a));
      strip.setXYZ(2*j+1, x+r*cos(a), .1+4.4*h+width, -.85+r*sin(a));
    }
    strip.needsUpdate = true;
    for (let i=0; i<pos.count; i++) {
      const h = wrap(.48*t+.618*i), r = .48+1.94*h+.22*sin(i*7), a = 9*t+i;
      pos.setXYZ(i, x+cos(a)*r, h*5, -.8+sin(a)*r);
    }
    pos.needsUpdate = true;
  };
}

export function dust(root, n, color, size) {
  const pos = particles(root, n, color, size);
  return (t,x,y,z) => {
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
  return a => {
    for (let j=0; j<=140; j++) {
      const u = j/140, b = a-u*14.8;
      const r = .68*sin(u*5.2)+.18*sin(b*5);
      const y = .048+.53*Math.exp(-42*u)+.09*(1+sin(b*8+u*24));
      for (let i=0; i<2; i++) {
        const d = r+(i-.5)*.37;
        pos.setXYZ(2*j+i, (2.18+d)*sin(b), y, .15+(1.64+d)*cos(b));
      }
    }
    pos.needsUpdate = true;
    strip.computeVertexNormals();
  };
}
