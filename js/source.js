// La source chaude de la lagune : vapeur sur l'eau, bulles et reflets le jour ;
// la nuit, l'eau s'illumine et des méduses en sortent pour flotter au-dessus de la rive.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RIVE_GLSL } from "./lisieres.js";

const NOISE = `
  float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
  }
  float fbm(vec2 p){ return .55*noise(p)+.3*noise(p*2.1+7.)+.15*noise(p*4.3-3.); }
`;
// pow() d'un nombre négatif n'existe pas : point blanc ou noir selon le téléphone. Le lissage des bords lit un peu en dehors
// de la forme (v.y < 0), d'où les max(0., …) : sans eux, des lignes traversaient l'écran au bord des nappes de vapeur.
const VERTEX = `
  varying vec2 p; varying vec2 v; varying float face;
  void main(){
    p = position.xy; v = uv;
    // 1 : vu de face ; 0 : vu d'en haut (Aménager), où une nappe debout ne serait qu'un trait
    face = abs(normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz).z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;

function veil(width, height, shared, fragment, own = {}) {
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.ShaderMaterial({
    uniforms: { ...shared, ...own }, vertexShader: VERTEX, transparent: true, depthWrite: false,
    fragmentShader: `uniform float t, night; varying vec2 p; varying vec2 v; varying float face; ${NOISE} ${RIVE_GLSL} ${fragment}`,
  }));
}

function jellyGeometry() {
  const parts = [new THREE.SphereGeometry(.3, 20, 10, 0, 2*Math.PI, 0, Math.PI*.54)];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI/3, r = .17, len = .55 + .16*(i%3);
    const points = [0, 1, 2, 3].map(k => new THREE.Vector3(Math.cos(a)*r*(1-.12*k), -len*k/3, Math.sin(a)*r*(1-.12*k)));
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 9, .017, 5));
  }
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}

// Méduses : départ (x, z), hauteur, taille, décalage dans le temps, couleur. Hors de la zone des meubles,
// sauf la première, qui s'approche et que le capybara suit du regard.
const JELLIES = [
  [-1.9, -5.6, 1.75, .8, 0, 0], [1.1, -8.4, 2.1, 1.1, 2.1, 1], [-4.6, -9, 1.5, 1.25, 4, 0],
  [4.9, -8.8, 2.4, 1, 1.2, 0], [-.9, -12, 2.9, 1.3, 5.2, 1], [-7.6, -11.5, 2.6, 1.4, 3.1, 1], [7.8, -12, 3, 1.35, .6, 0],
];
const GLOWS = [0x4fe3ff, 0xa08bff];

/** halo : texture ronde blanche qui s'efface vers le bord. */
export function createSpring({ shore, far, span, halo }) {
  const root = new THREE.Group();
  const shared = { t: { value: 4 }, night: { value: 0 } };
  const depth = shore - far;

  const shine = veil(span, depth, shared, `
    void main(){
      float near = rive(p.x) - (${(far + depth/2).toFixed(3)} - p.y); // 0 : rive, puis les mètres vers le large
      vec2 q = p*vec2(.55,1.5);
      float swell = fbm(q+vec2(t*.09,-t*.13));
      float lace = 1.-smoothstep(.0,.055,abs(fbm(q*1.7+swell*1.6+vec2(-t*.06,t*.05))-.5));
      // Bulles de la source : des ronds qui s'ouvrent et disparaissent
      vec2 cell = p*vec2(1.1,1.5), id = floor(cell);
      float k = hash(id), age = fract(t*.28+k*9.);
      float ring = length(fract(cell)-.5-.22*vec2(k-.5,hash(id+3.)-.5));
      ring = (1.-smoothstep(.0,.05,abs(ring-.26*age)))*(1.-age)*step(.72,k);
      vec3 day = mix(vec3(.72,1.,.94),vec3(1.),ring);
      float dayA = .28*lace*swell*1.6 + .7*ring + .22*smoothstep(.45,.8,swell);
      float edge = exp(-near*1.5)*(.65+.35*sin(t*1.3+p.x*1.7+3.*swell));
      vec3 glow = mix(vec3(.02,.42,.95),vec3(.25,1.,.98),clamp(lace*swell*1.8+edge+ring,0.,1.));
      float nightA = .26 + .75*lace*swell + .7*edge + .8*ring;
      gl_FragColor = vec4(mix(day,glow,night), min(.92,mix(dayA,nightA,night))*smoothstep(0.,mix(1.8,.12,night),near)*smoothstep(0.,.12,1.-v.y));
      #include <colorspace_fragment>
    }`);
  shine.rotation.x = -Math.PI/2;
  shine.position.set(0, -.016, far + depth/2);
  root.add(shine);

  // La lueur de l'eau déborde sur le sable
  const spill = veil(span, 5.4, shared, `
    void main(){
      float sec = (${(shore + .7).toFixed(3)} - p.y) - rive(p.x); // les mètres depuis la rive, vers nous
      float a = pow(max(0.,1.-sec/3.4),2.2)*smoothstep(-.15,.05,sec)*(.42+.1*sin(t*1.3+p.x*.8));
      gl_FragColor = vec4(.12,.78,1.,a*night);
      #include <colorspace_fragment>
    }`);
  spill.rotation.x = -Math.PI/2;
  spill.position.set(0, .006, shore + .7);
  spill.renderOrder = 1;
  root.add(spill);

  // Nappes de vapeur debout, de plus en plus hautes vers le fond ; la dernière derrière les cabanes (js/voisins.js), pour ne pas les ternir
  for (const [z, height, power, seed] of [[-21.6, 6.6, 1.15, 3], [-11.2, 4.8, 1.1, 11], [-7.3, 3.2, .95, 23]]) {
    const steam = veil(46, height, shared, `
      uniform float power, seed;
      void main(){
        vec2 q = vec2(p.x*.34+seed, p.y*.5-t*.13);
        float puff = fbm(q+.9*fbm(q*1.4+vec2(t*.05,-t*.07)));
        float a = smoothstep(.36,.78,puff+.28*(1.-v.y));
        a *= smoothstep(.55,.9,face)*smoothstep(.03,.16,v.y)*pow(max(0.,1.-v.y),1.15)*smoothstep(0.,.12,v.x)*smoothstep(0.,.12,1.-v.x);
        gl_FragColor = vec4(mix(vec3(.96,1.,.985),vec3(.22,.62,.78),night), a*power*mix(.55,.5,night));
        #include <colorspace_fragment>
      }`, { power: { value: power }, seed: { value: seed } });
    steam.position.set(0, height/2 - .12, z);
    root.add(steam);
  }

  const swarm = new THREE.Group();
  const body = jellyGeometry();
  const skins = GLOWS.map(color => new THREE.ShaderMaterial({
    uniforms: { ...shared, tone: { value: new THREE.Color(color) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      uniform float t; varying float rim; varying float h;
      void main(){
        vec3 q = position; h = q.y;
        float low = max(0.,-q.y);
        q.x += .16*low*sin(t*2.1+q.y*7.+modelMatrix[3].x);
        q.z += .13*low*cos(t*1.7+q.y*6.);
        vec4 mv = modelViewMatrix*vec4(q,1.);
        rim = max(0.,1.-abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz))));
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 tone; varying float rim; varying float h;
      void main(){
        float bord = clamp(rim,0.,1.); // le lissage des bords peut lire en dehors de la forme
        float bell = step(0.,h);
        float a = mix(.75*(1.-smoothstep(.2,.8,-h)), .38+.6*pow(bord,1.6), bell);
        gl_FragColor = vec4(mix(tone,vec3(1.),.25+.5*pow(bord,2.)*bell), a);
        #include <colorspace_fragment>
      }`,
  }));
  const light = (color, opacity) => ({ map: halo, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const jellies = JELLIES.map(([x, z, y, size, phase, tone]) => {
    const jelly = new THREE.Group();
    const bell = new THREE.Mesh(body, skins[tone]);
    const aura = new THREE.Sprite(new THREE.SpriteMaterial(light(GLOWS[tone], .5)));
    aura.scale.setScalar(2.1);
    jelly.add(aura, bell);
    jelly.scale.setScalar(size);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), new THREE.MeshBasicMaterial(light(GLOWS[tone], .55)));
    pool.rotation.x = -Math.PI/2;
    swarm.add(jelly, pool);
    return { jelly, bell, pool, x, z, y, phase };
  });
  root.add(swarm);
  root.traverse(o => { o.raycast = () => {}; });

  function tick(t) {
    shared.t.value = t + 4;
    if (!swarm.visible) return null;
    for (const { jelly, bell, pool, x, z, y, phase } of jellies) {
      const a = t*.23 + phase;
      // Une poussée, puis elle se laisse porter
      const beat = Math.sin(t*1.9 + phase*3);
      jelly.position.set(x + 1.1*Math.sin(a), y + .38*Math.sin(a*2.3) + .07*beat, z + .45*Math.cos(a*1.4));
      jelly.rotation.z = -.16*Math.cos(a);
      bell.scale.set(1 + .09*beat, 1 - .11*beat, 1 + .09*beat);
      pool.position.set(jelly.position.x, .012, jelly.position.z);
    }
    return jellies[0].jelly.position;
  }
  tick(0);
  return {
    root, tick,
    setNight(night) { shared.night.value = night ? 1 : 0; swarm.visible = night; },
  };
}
