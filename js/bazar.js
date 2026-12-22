// Les farces (« Bazar » dans le code). stop() joue la fin de la scène (ENDINGS), puis done.
// Le Bazar ne déplace les objets que pour le rendu. Les collisions, les soins et
// le placement continuent de travailler dans la pièce rangée.
import * as THREE from "three";
import { shortestAngle } from "./behavior.js";
import { farceSounds } from "./bazar-sons.js";
import { alarm, atmosphere, flood, sandstorm, whirlwind, dust, paperTrail } from "./bazar-fx.js";

const { sin, cos, PI, abs } = Math;
const unit = x => Math.max(0, Math.min(1, x));
const smooth = x => { const p = unit(x); return p * p * (3 - 2 * p); };
const ramp = (t, start, end) => smooth((t-start)/(end-start));
const cycle = x => x - Math.floor(x);
const arc = x => 4 * x * (1 - x);
const blend = (a, b, k) => a + (b - a) * k;
const turn = (from, to, k) => from + shortestAngle(from, to)*k;
const NEVER = () => 0;

// La fin de chaque farce, en secondes après l'arrêt : sa durée, l'instant où les meubles commencent à
// revenir, celui où l'animal cesse de paniquer, puis celui où il retrouve sa place. emotes : ses bulles.
const ENDINGS = {
  capybara: [
    { last: 5, decor: 2, calm: [1.9,3.2], home: [3.5,4.7], emotes: [] },
    { last: 5, decor: 2.1, calm: [1.2,2.6], home: [3.2,4.5], emotes: [[2.9,"huff",1.3]] },
    { last: 6, decor: 1.5, calm: [1.2,2], home: [4.2,5.3], emotes: [[1.8,"dizzy",2.3]] },
  ],
  chien: [
    { last: 5, decor: 1.9, calm: [.5,1.2], home: [3.4,4.6], emotes: [[.75,"bang",.9]] },
    { last: 5.4, decor: 2.4, calm: [.7,1.2], home: [4.3,5.1], emotes: [[1.3,"question",1.2]] },
    { last: 5.2, decor: 2, calm: [1.3,2], home: [3.4,4.6], emotes: [[1.9,"huff",1.4]] },
  ],
  chat: [
    { last: 5.2, decor: 2.4, calm: [.7,1.2], home: [4.2,5], emotes: [[1.5,"question",1.2]] },
    { last: 5, decor: 2.2, calm: [1.7,2.4], home: [2.8,4.2], emotes: [[1.8,"huff",1.3]] },
    { last: 5.2, decor: 2.5, calm: [.6,1], home: [4.2,5], emotes: [[.95,"angry",1.4]] },
  ],
};
const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

// Une seule copie de la pose par objet. Les maillages Blender restent partagés.
function temporaryPoses() {
  const cache = new WeakMap(), changed = [];
  function save(obj) {
    let pose = cache.get(obj);
    if (!pose) {
      // Garder les angles exacts : Aménager lit rotation.y, même au-delà de π/2.
      pose = { obj, p: new THREE.Vector3(), angles: new THREE.Euler() };
      cache.set(obj, pose);
    }
    pose.p.copy(obj.position);
    pose.angles.copy(obj.rotation);
    pose.visible = obj.visible;
    changed.push(pose);
    return pose;
  }
  function restore() {
    for (const { obj, p, angles, visible } of changed) {
      obj.position.copy(p);
      obj.rotation.copy(angles);
      obj.visible = visible;
    }
    changed.length = 0;
  }
  return { save, restore, poseOf: obj => cache.get(obj) };
}

// Laisser la pièce intacte tant que les accessoires ne sont pas prêts.
export function createBazar(scene, species, level, calm, load, foliage, contactShadow, volume = 1, voix = species) {
  const root = new THREE.Group();
  root.name = "Bazar";
  root.userData.scenery = true;
  root.visible = false;
  scene.add(root);
  const props = [], contacts = [];
  const scenery = []; // arbres et pots : ils apparaissent et disparaissent en fondu
  const footprint = { Robot: .96, Bear: 1.22, Pot: .58, Flower: .58, Mouse: 1.21 };
  function prop(name, scale = 1, parent = root, instantiate = null) {
    const group = new THREE.Group();
    group.name = name;
    group.scale.setScalar(scale);
    props.push({ group, instantiate });
    if (footprint[name] && contactShadow) {
      const shade = contactShadow.clone();
      shade.userData.shared = true;
      shade.scale.setScalar(footprint[name]*scale);
      contacts.push({ group, shade });
      root.add(shade);
    }
    parent.add(group);
    return group;
  }
  const builders = {
    capybara: [crue, sable, tornade],
    chien: [miel, (prop, root) => chase(prop, root, "Bear"), seisme],
    chat: [(prop, root) => chase(prop, root, "Robot"), pillows, (prop, root) => chase(prop, root, "Mouse")],
  };
  const play = builders[species][level - 1](prop, root);
  const sounds = farceSounds(species, level, calm, volume, undefined, voix);
  const drops = new THREE.Group();
  root.add(drops);
  const sweat = alarm(drops);
  const light = species === "capybara" ? null : atmosphere(root, species, level);
  const { save, restore, poseOf } = temporaryPoses();
  const upright = new THREE.Quaternion();
  // Instant représentatif de chaque scène en mouvement réduit.
  const still = { chat: [6.8, 10.1, 7.23], chien: [5.54, 5.69, 6.4], capybara: [6.4, 6.4, 10.36] }[species][level-1];
  let time = 0, closed = false, loaded = false;
  let covered = false, solid = false;
  // La fin a sa propre horloge (e). Les scènes lisent out(a, b) : 0 pendant la farce, puis 0 → 1
  // entre a et b secondes après l'arrêt. Le temps de la farce (t) continue : l'eau coule encore.
  const closing = ENDINGS[species][level-1];
  const end = { on: false, at: 0, e: 0, out: NEVER };
  let pace = 1, done = false, said = 0;
  const ready = load("bazar/" + species + ".glb").then(model => {
    if (closed) return;
    for (const { group, instantiate } of props) {
      const source = model.getObjectByName(group.name);
      if (!source) continue;
      const copy = instantiate ? instantiate(source) : source.clone();
      const material = group.name === "Tree" && foliage ? foliage : paint;
      copy.material = material;
      // Les arbres et les pots sont déjà sur place quand survient la catastrophe.
      // Les fondre dans le paysage sans toucher aux matériaux communs de la pièce.
      if (!calm && ["Tree", "Pot", "Flower"].includes(group.name)) {
        const fade = material.clone();
        fade.onBeforeCompile = material.onBeforeCompile;
        fade.customProgramCacheKey = material.customProgramCacheKey;
        fade.transparent = true;
        fade.opacity = 0;
        copy.material = fade;
        scenery.push({ copy, fade, material });
      }
      group.position.copy(source.position);
      copy.position.set(0, 0, 0);
      group.add(copy);
    }
    loaded = true;
  }).catch(error => console.warn("Accessoires du Bazar indisponibles", error));

  // Un meuble revient à sa vraie place : il se redresse d'un petit bond.
  function putBack({ obj, shade }, start) {
    const k = end.out(start, start+.7);
    if (!k) return;
    const { p, angles } = poseOf(obj);
    upright.setFromEuler(angles);
    const tilt = Math.min(1, obj.quaternion.angleTo(upright));
    obj.position.lerp(p, k);
    obj.position.y += .2*arc(k)*tilt;
    obj.quaternion.slerp(upright, k);
    if (shade && k > .6) shade.visible = poseOf(shade).visible;
  }

  return {
    ready, restore, track: play.track,
    // restore() rétablit le maillage entre deux images, même sous la pile.
    get covered() { return root.visible && covered; },
    get time() { return time; },
    get center() { return ramp(time, .35, 1.65)*(1-end.out(...closing.home)); },
    get focus() {
      return (species === "capybara" && level === 3 ? ramp(time, 2, 7.7) : ramp(time, .25, 3.65)) * (1-end.out(closing.last-2, closing.last-.3));
    },
    get lift() {
      if (species === "chat" && level === 2) return .42*ramp(time, 3.6, 6.7)*(1-end.out(.9,2.6));
      return species === "capybara" && level === 3 ? ramp(time, 7.48, 9.38)*(1-end.out(.4,2.4)) : 0;
    },
    /** La fin est jouée (ou il n'y avait rien à finir) : on peut libérer la farce. */
    get done() { return done; },
    get ended() { return end.e; },
    /** Arrête la farce : la scène se termine d'elle-même en quelques secondes, puis done. */
    stop() {
      if (end.on || done) return;
      if (calm || !loaded || time < .6) { done = true; return; }
      end.on = true;
      end.at = time;
      end.out = (a, b) => ramp(end.e, a, b);
      sounds.end();
    },
    /** On a touché la scène : la fin passe en accéléré. */
    hurry() { if (end.on) pace = 4; },
    hide() { root.visible = false; sounds.stop(); },
    tick(dt, frame) {
      const { pet, shadow, decor, floorY, height, rig, camera } = frame;
      if (closed || !loaded) return;
      time = calm ? still : time + dt*pace;
      if (end.on) end.e = Math.min(closing.last, end.e + dt*pace);
      if (end.on && end.e >= closing.last) done = true;
      const { out } = end;
      const t = time;
      root.visible = t > .25;
      if (!root.visible) return;
      root.position.y = floorY;
      const opacity = ramp(t,.25,1.35)*(1-out(closing.last-1.1, closing.last-.2));
      if (!solid || opacity < 1) {
        solid = opacity === 1;
        for (const { copy, fade, material } of scenery) {
          fade.opacity = opacity;
          fade.alphaTest = material.alphaTest*opacity;
          copy.material = solid ? material : fade;
        }
      }
      save(camera);
      const original = save(pet);
      save(shadow);
      for (const d of decor) {
        save(d.obj);
        if (d.shade) save(d.shade);
      }
      const fear = 1-out(...closing.calm);
      const worry = this.center, run = ramp(t, 1.25, 2.65)*fear;
      end.home = original.p;
      const phase = play.track ? play.track.phase(t, end) : 15*t;
      const gait = play.track ? 1.18*ramp(t, 1.25, 2.65)*play.track.gait(end) : .82*run;
      const step = sin(phase);
      pet.position.set(.04*sin(25*t)*run, floorY + .082*step*step*run, .45);
      pet.rotation.set(-.06*worry, .28*sin(4*t)*worry*fear, .06*sin(19*t)*run);
      rig?.pose({
        walk: gait, phase, headYaw: (play.track ? .23 : .48)*sin(4*t)*worry*fear, headRoll: .14*sin(16*t)*run,
        headPitch: (-.2*fear + .11*step*run)*worry, breath: .04*sin(12*t)*run, tail: .21*sin(14*t)*run,
      });
      light?.(t, ramp(t, .3, 3.7)*(1-out(.8, closing.last-1.4)));
      play(t, frame, calm, end);
      if (end.on) {
        decor.forEach((d, i) => putBack(d, closing.decor + (i%6)*.2));
        for (; said < closing.emotes.length && end.e >= closing.emotes[said][0]; said++) {
          frame.emote?.(closing.emotes[said][1], closing.emotes[said][2]);
        }
      }
      sounds.tick(t, play.track, end.e);
      covered = !pet.visible;
      for (const { group, shade } of contacts) {
        shade.visible = group.visible && group.position.y < .65 && t > 1;
        shade.position.set(group.position.x, .018, group.position.z);
      }
      pet.position.lerp(original.p, 1-worry);
      if (worry < 1) {
        const { angles } = original;
        pet.rotation.x = blend(angles.x, pet.rotation.x, worry);
        pet.rotation.y = angles.y + shortestAngle(angles.y, pet.rotation.y)*worry;
        pet.rotation.z = blend(angles.z, pet.rotation.z, worry);
      }
      drops.visible = pet.visible && run > .2;
      if (drops.visible) sweat(t, frame);
      shadow.position.set(pet.position.x, floorY + .02, pet.position.z);
      shadow.visible = pet.visible && pet.position.y - floorY < .45 * height;
    },
    dispose() {
      closed = true;
      sounds.stop();
      restore();
      scene.remove(root);
      const resources = new Set(scenery.map(item => item.fade));
      root.traverse(o => {
        if (o.isInstancedMesh) o.dispose();
        if (o.userData.shared) return;
        if (o.geometry) resources.add(o.geometry);
        if (o.material && o.material !== paint) resources.add(o.material);
      });
      for (const resource of resources) resource.dispose();
    },
  };
}

function tip(d, k, side = 1) {
  const { obj, shade, use } = d;
  if (use === "floor") return;
  const angle = side * 1.42 * k;
  const b = obj.userData.box.max;
  // Basculer sur le bord le plus proche, y compris pour l'arche très large.
  if (b.z < b.x) obj.rotateX(angle);
  else obj.rotateZ(angle);
  obj.position.y += abs(sin(angle)) * Math.min(b.x,b.z);
  obj.position.x -= side * k * .19;
  if (shade) shade.visible = k < .3;
}
function tumble(decor, t, start) {
  decor.forEach((d, i) => {
    const age = t - start - (i%6)*.28;
    if (age <= 0) return;
    const k = ramp(age, 0, .8) - .1*arc(unit((age-.8)/.34));
    tip(d, k, i%2 ? 1 : -1);
  });
}

// Lagune
function crue(prop, root) {
  const water = flood(root), fish = prop("Fish", 1.17);
  const leaves = Array.from({ length: 5 }, () => prop("Leaf"));
  return (t, { pet, height, decor, floorY, night }, calm, { on, at, out }) => {
    const rise = ramp(t, .35, 4.75)*(1-out(.7,3.9));
    const y = (.53*height + .05*sin(3*t)) * rise;
    water(t, y, night, rise);
    pet.position.y += .08*sin(t*4)*rise;
    // À l'arrêt, le poisson repart d'où il est. S'il était sous l'eau, il fait un dernier saut.
    const jump = ((on ? at : t)-3.4)%6.2, hidden = jump <= 0 || jump >= 4.8;
    let landing = unit(jump/1.35), escape = unit((jump-3.7)/1.1);
    if (on) {
      landing = hidden ? out(0,.8) : Math.max(landing, out(0,.5));
      escape = hidden ? out(.8,1.6) : Math.max(escape, out(.4,1.3));
    }
    fish.visible = on ? escape < 1 : !hidden;
    fish.position.set(-2.5*(1-landing)+2.6*escape,
      blend(y-.22, pet.position.y-floorY+height+.09, landing-escape) + .98*(arc(landing)+arc(escape)), .73);
    fish.rotation.z = .24*sin(19*t) + 1.54*(1-landing-escape);
    leaves.forEach((leaf, i) => {
      const z = 4*sin(i*7)-.8;
      leaf.visible = t > 2.35 + z*.21 && rise > 0;
      leaf.scale.setScalar(1-out(2.6,3.8));
      leaf.position.set(8*cycle(i*.618+t*.042)-4, y+.04*sin(t*3+i), z);
      leaf.rotation.y = t*.3+i;
    });
    decor.forEach(({ obj, shade }, i) => {
      const float = ramp(t, Math.max(1.05, 2.05+obj.position.z*.25), 4.2);
      if (!float) return;
      const draft = Math.min(.38*obj.userData.box.max.y, .47*y);
      obj.position.y = blend(obj.position.y, floorY+y-draft+.055*sin(3*t+i), float);
      obj.position.x += float*.3*sin(t+i);
      obj.position.z += float*.22*cos(t*1.3+i);
      obj.rotation.z += .16*sin(2*t+i)*float;
      obj.rotation.x += .1*cos(2.4*t+i)*float;
      if (shade) shade.visible = false;
    });
  };
}

function sable(prop, root) {
  const storm = sandstorm(root);
  const banks = [[-2.6,-3.3,2.7], [2.4,-2.8,2], [-2.4,1.4,1.64], [2.26,2.3,1.55]];
  const dunes = banks.map(([, , scale]) => prop("Dune", scale));
  return (t, { pet, decor }, calm, { out }) => {
    const strength = ramp(t, .5, 4.75)*(1-out(.3,3));
    storm(t, strength);
    const wind = (.65 + .35*sin(t*2.7))*strength;
    pet.rotation.z = -.26*wind;
    pet.rotation.y = -.8*strength;
    dunes.forEach((o, i) => {
      const [x,z,scale] = banks[i], k = ramp(t, .8+.64*i, 3.6+.7*i)*(1-out(1.3+.25*i, 3.7+.25*i));
      o.position.set(x+.15*sin(t+i)-1.25*(1-k), -scale*(1-k)-.08, z);
      o.rotation.y = .32*sin(i*2);
      o.visible = k > 0;
    });
    tumble(decor, t, 2.4);
    for (const d of decor) d.obj.position.y -= .21*ramp(t, 3.3, 5.6);
  };
}

function tornade(prop, root) {
  const goal = new THREE.Vector3();
  const funnel = prop("Funnel"), gust = whirlwind(root);
  const leaves = Array.from({ length: 11 }, () => prop("Leaf"));
  return (t, { pet, decor, floorY, camera }, calm, { on, at, e, out }) => {
    // De la rive opposée à la plage, le pied suit la surface sans tomber du ciel.
    const approach = ramp(t, .7, 7.8), arrival = ramp(t, .65, 2.45);
    const cx = blend(-1.48+.92*sin(t*.9), 1.35*cos(t*1.08), approach);
    const cz = blend(-18.65, -.85, approach);
    // La fin : elle dépose tout, puis repart par où elle est venue et se dissipe à l'horizon.
    const leave = out(1.9,5.5);
    const x = blend(cx, 2.4, leave), z = blend(cz, -21, leave);
    const shore = ramp(z, -6.65, -5.85), y = blend(-.024, 0, shore);
    const size = (.42*arrival + .58*approach)*(1-.5*leave)*(1-out(4.6,5.6));
    const spin = 2.65*t, a = spin-21;
    funnel.visible = size > 0;
    funnel.scale.setScalar(1.6*size);
    funnel.position.set(x, y-.025, z);
    funnel.rotation.y = spin;
    gust(t, x, y, z, size, shore, ramp(t,.5,7.3)*(1-out(2.2,5.4)));
    leaves.forEach((leaf, i) => {
      const age = t-.52-i*.23, h = cycle(age*.34);
      const caught = ramp(t, 3.8, 7.25), r = .55 + 2.6*h;
      leaf.visible = age > 0;
      const sweep = cycle(age*.31);
      leaf.position.set(blend(-5+10*sweep, x+r*sin(a+i), caught),
        blend(.06+arc(sweep)*(.28+.06*i), .08+5.25*h, caught),
        blend(.35+1.86*cos(i*7+sweep), z+r*cos(a+i), caught));
      leaf.rotation.set(i+a, 2*a, a);
      leaf.scale.setScalar(1-out(2.4+.1*i, 3.7+.1*i));
    });
    decor.forEach(({ obj, shade }, i) => {
      const age = t-6.03-(i%6)*.29, k = ramp(age, 0, 1.9);
      if (!k) return;
      const angle = a+i*2.4, r = 1.66 + .5*sin(i*4);
      obj.position.lerp(goal.set(cx+r*sin(angle), floorY+2.55+1.55*cos(angle*.68+i), cz-.5+r*cos(angle)), k);
      // À l'arrêt ils cessent de tournoyer : sinon ils changeraient de sens en se reposant.
      const spun = on ? Math.max(0, at-6.03-(i%6)*.29) : age;
      obj.rotation.x += spun*k*1.62;
      obj.rotation.z += spun*k*1.23;
      if (shade) shade.visible = false;
    });
    const lift = ramp(t, 7.78, 9.38)*(1-out(.35,1.75)), swing = Math.min(1, camera.aspect);
    pet.position.lerp(goal.set(swing*(cx*.56 + .75*sin(a)), floorY+1.75+.54*sin(a*.74), 1.46+.33*cos(a)), lift);
    // Oublier les tours déjà faits, sinon il les déferait tous en se posant.
    const whirl = a*.72, turns = on ? 2*PI*Math.round((2.65*at-21)*.72/(2*PI)) : 0;
    // Reposé, il titube encore un peu.
    const giddy = on ? out(1.3,1.9)*(1-out(3.2,4.4)) : 0;
    pet.rotation.set(-.28*lift, (whirl-turns-.66*sin(whirl))*lift + .3*sin(3.1*e)*giddy, .68*sin(a)*lift + .17*sin(5.2*e)*giddy);
    pet.position.x += .16*sin(2.6*e)*giddy;
  };
}

// Prairie
function miel(prop, root) {
  const honey = prop("Honey"), bees = Array.from({ length: 7 }, () => prop("Bee", 1.16));
  const pot = prop("Pot"), drops = dust(root, 18, 0xffac20, .09);
  const cloud = new THREE.Vector3();
  return (t, { pet, height, decor, floorY, rig, mouth, camera }, calm, { on, e, out }) => {
    const run = ramp(t, 2.45, 4.5)*(1-out(.1,.6));
    const turn = .68*sin(t*3)*run;
    pet.position.x = Math.min(.95,camera.aspect)*sin(t*2.35)*run;
    pet.rotation.y = turn;
    const sting = arc(unit(cycle((t-2.7)*.91)*2.8))*run;
    pet.position.y += .43*sting;
    pet.rotation.z += .14*sting;
    if (rig && mouth) {
      honey.position.copy(mouth);
      rig.head.localToWorld(honey.position);
      honey.position.y -= floorY;
      honey.position.x += .3*sin(turn);
      honey.position.z += .3*cos(turn);
    } else honey.position.set(pet.position.x, .6*height, 1.32);
    const fall = unit((t-.58)/1.2);
    honey.position.y += 6*(1-fall*fall);
    honey.position.x -= 2*(1-fall);
    honey.rotation.set(-PI/2, turn, .22*sin(14*t)+4*(1-fall), "YXZ");
    // Il tire en arrière, le pot saute, les abeilles le rattrapent au vol et l'emportent.
    const heave = arc(unit(e/.7)), pop = out(.55,1.15), leave = on ? unit((e-1.9)/2.3)**2 : 0;
    pet.rotation.x -= .3*heave;
    pet.position.z -= .22*heave;
    cloud.set(blend(.35, 6.2, leave), height+1.05 + .12*sin(5*t) + 3.2*leave, blend(.9, -2.6, leave));
    honey.position.lerp(cloud, pop);
    honey.position.y += .5*arc(pop);
    honey.rotation.x = blend(-PI/2, 0, pop);
    honey.rotation.y = turn*(1-pop);
    honey.rotation.z = honey.rotation.z*(1-pop) + 6.283*pop + .12*sin(6*t)*pop;
    honey.visible = leave < 1;
    const join = out(.7,1.7);
    bees.forEach((bee, i) => {
      const age = t-1.6-i*.26, enter = ramp(age,0,1.52);
      const a = i*2.4 + t*(2.5+i*.06), r = .69 + 1.16*abs(cos(t*2+i));
      bee.visible = age > 0;
      bee.position.set(pet.position.x*.66 + r*sin(a)+(i%2 ? -6 : 6)*(1-enter),
        height*.9 + .66*cos(a*1.6)+.06*sin(35*t)+1.4*(1-enter), .32+r*cos(a));
      if (join) {
        cloud.set(honey.position.x+.52*sin(a), honey.position.y+.42+.16*cos(a*1.6+i), honey.position.z+.52*cos(a));
        bee.position.lerp(cloud, join);
        bee.visible &&= leave < 1;
      }
      bee.rotation.set(0, a, .31*sin(17*t+i));
    });
    drops(t, honey.position.x, t < 1.78 || e > 1.3 ? -10 : honey.position.y, honey.position.z);
    const k = ramp(t, 3.18, 4.12)*(1-out(2.1,2.8));
    pot.position.set(1.43+.4*k, .24*k, .82);
    pot.rotation.z = -1.52*k;
    tumble(decor, t, 3.15);
  };
}

// Le meneur et son poursuivant parcourent la même courbe en mètres, y compris
// dans les virages. Le dernier tronçon sert aussi d'entrée au poursuivant.
function chase(prop, root, kind) {
  const dog = kind === "Bear", mouse = kind === "Mouse", robot = kind === "Robot";
  const waypoints = dog ? [
    [0,.45], [3.7,2.9], [6.22,1.35], [5.51,-3.8], [2.4,-5.85], [-2.4,-3.2],
    [-5.9,-1.7], [-5.6,2.2], [-2.7,3.1], [1.95,-.8], [1,-4.2], [-4.7,-5.65], [-4.2,-2.8],
  ] : [
    [0,.45], [-3.34,2.86], [-5.72,1.04], [-4.8,-3.21], [-1.9,-4.65], [2.65,-3.8],
    [5.66,-1.6], [5.05,2.42], [2.27,2.6], [-1.8,-.81], [-.35,-3.1], [3.84,-2.45],
  ];
  const curve = new THREE.CatmullRomCurve3(waypoints.map(([x,z]) => new THREE.Vector3(mouse ? -x : x,0,z)), true);
  const length = curve.getLength();
  const speed = robot ? 4.65 : 5.2, lag = robot ? .65 : .75;
  const follower = prop(kind, robot ? 1.17 : dog ? 1.16 : 1.08);
  const girth = follower.scale.x, side = robot ? 1 : -1; // le côté par où il arrive
  const animate = robot ? vacuum(prop, root, follower) : gallop(prop, root, follower, kind);
  const pots = [prop(dog ? "Pot" : "Flower"), prop(dog ? "Pot" : "Flower")];
  // La fin : ils freinent, puis chacun repart de son côté. go : l'animal rentre ; quit : l'autre s'en va.
  const finish = robot ? { brake: .8, halt: 1.2, go: [2.3,4], quit: [2.6,4.7] }
    : dog ? { brake: .9, halt: 1.1, go: [2.4,4.1], quit: [2.7,5] }
    : { brake: .7, halt: .55, go: [2.7,4.1], quit: [1.75,3.5] };
  const rest = new THREE.Vector3(), chaserRest = new THREE.Vector3();
  let stopped = null, homeward = 0, lunge = 0, door = 0;
  const track = {
    x: 0, z: 0, weight: 0,
    // Les pattes suivent le chemin parcouru, retour compris.
    phase: (t, end) => {
      if (end.on) plan(end);
      return (petDistance(t, end) + (end.on ? lunge*end.out(1.15,1.6) + homeward*end.out(...finish.go) : 0))*2.85;
    },
    gait: ({ on, out }) => on
      ? Math.max(1-out(finish.brake*.55, finish.brake), mouse ? out(1.1,1.2)*(1-out(1.5,1.65)) : 0,
        out(finish.go[0], finish.go[0]+.25)*(1-out(finish.go[1]-.3, finish.go[1]))) : 1,
  };
  const collisions = new WeakMap();
  function travelled(t) {
    const age = Math.max(0, t-1.6);
    return speed*(age < .8 ? age*age/1.6 : age-.4);
  }
  const ahead = new THREE.Vector3(), tangent = new THREE.Vector3();
  // Distance de freinage : à la vitesse v, arrêt au bout de T secondes.
  const braking = (v, e, T) => { const x = Math.min(e, T); return v*(x-x*x/(2*T)); };
  const paceAt = t => speed*unit((t-1.6)/.8);
  const petDistance = (t, { on, at, e }) => on ? travelled(at)+braking(paceAt(at), e, finish.brake) : travelled(t);
  const chaserDistance = (t, { on, at, e }) => speed*((on ? at : t)-2-lag) + (on ? braking(speed, e, finish.halt) : 0);
  // Où ils s'arrêtent, calculé une fois : l'animal rentre tout droit, l'autre sort du côté
  // opposé à lui, sans le traverser.
  function plan({ at, home }) {
    if (stopped === at) return;
    stopped = at;
    sample(travelled(at)+paceAt(at)*finish.brake/2, rest);
    sample(speed*(at-2-lag)+speed*finish.halt/2, chaserRest);
    lunge = mouse ? Math.min(1.5, Math.max(0, Math.hypot(chaserRest.x-rest.x, chaserRest.z-rest.z)-2)) : 0;
    homeward = Math.hypot(home.x-rest.x, home.z-rest.z);
    door = (Math.sign(chaserRest.x-rest.x) || side)*(mouse ? 10.5 : 9);
  }

  function sample(distance, point) {
    return curve.getPointAt(cycle(distance/length), point);
  }
  function follow(distance, obj) {
    sample(distance, obj.position);
    sample(distance+.32, ahead);
    sample(distance-.32, tangent);
    return Math.atan2(ahead.x-tangent.x, ahead.z-tangent.z);
  }
  // Repérer une fois par placement le côté de la piste où éjecter le meuble.
  function scatter(d, i, t) {
    const { obj, use } = d;
    if (use === "floor") return;
    const { x, z } = obj.position;
    let hit = collisions.get(obj);
    if (!hit || hit.x !== x || hit.z !== z) {
      let best = Infinity, at = 0;
      for (let m=0; m<length; m+=.25) {
        sample(m,ahead);
        const gap = Math.hypot(x-ahead.x,z-ahead.z);
        if (gap < best) { best = gap; at = m; }
      }
      sample(at,ahead);
      const b = obj.userData.box.max;
      const push = Math.max(0, .95+Math.max(b.x,b.z)-best);
      const angle = Math.atan2(x-ahead.x,z-ahead.z);
      const start = Math.min(2.8+.28*(i%6), 1.65+at/speed);
      hit = { x, z, start, dx: sin(angle)*push, dz: cos(angle)*push };
      collisions.set(obj,hit);
    }
    const k = ramp(t, hit.start, hit.start+.7);
    if (!k) return;
    tip(d, k, hit.dx > 0 ? -1 : 1);
    obj.position.x += hit.dx*k;
    obj.position.z += hit.dz*k;
    obj.position.y += .18*arc(k);
  }
  function run(t, { pet, decor, floorY }, calm, end) {
    const { on, e, out } = end;
    const distance = petDistance(t, end);
    const behind = chaserDistance(t, end);
    const yaw = follow(distance, pet);
    const bend = follow(behind, follower);
    const sprint = ramp(t,1.45,2.25)*track.gait(end), stride = track.phase(t, end);
    pet.rotation.y = blend(pet.rotation.y, yaw, ramp(t,1.1,1.85));
    pet.rotation.z = .08*sin(stride)*sprint;
    let hop = 0;
    // Une arrivée depuis le bord du lieu, avant de rejoindre la trace.
    const enter = ramp(t,.35,1.84);
    follower.position.x = blend(side*8.15, follower.position.x, enter);
    follower.position.z = blend(-4.95, follower.position.z, enter);
    follower.rotation.y = blend(-side*1.12, bend, enter);
    let gait = 1, exit = 0;
    if (on) {
      const { go, quit } = finish, { home } = end;
      // Il se retourne vers son poursuivant (le chat lui bondit dessus), puis rentre.
      const toChaser = Math.atan2(chaserRest.x-rest.x, chaserRest.z-rest.z);
      const leap = lunge*out(1.15,1.6), back = out(...go);
      pet.position.x += leap*sin(toChaser);
      pet.position.z += leap*cos(toChaser);
      const toHome = Math.atan2(home.x-pet.position.x, home.z-pet.position.z);
      pet.rotation.y = turn(pet.rotation.y, toChaser, out(finish.brake-.1, finish.brake+.35));
      pet.rotation.y = turn(pet.rotation.y, toHome, out(go[0]-.35, go[0]+.1)*ramp(homeward,.3,1));
      pet.position.x = blend(pet.position.x, home.x, back);
      pet.position.z = blend(pet.position.z, home.z, back);
      hop = .38*arc(unit((e-1.15)/.45))*(lunge ? 1 : 0);
      // Lui repart par où il est venu : la souris détale, l'ours traîne les pattes, le robot hoquette.
      const u = unit((e-quit[0])/(quit[1]-quit[0]));
      const gone = mouse ? u*u*(1.6-.6*u) : robot ? u+.022*sin(u*10*PI) : u*(.45+.55*u);
      const dx = door-follower.position.x, dz = -4.95-follower.position.z;
      const far = Math.hypot(dx, dz);
      follower.rotation.y = turn(follower.rotation.y, Math.atan2(dx, dz), out(quit[0]-.45, quit[0]+.15));
      follower.position.x += dx*gone;
      follower.position.z += dz*gone;
      follower.scale.setScalar(girth*(1-ramp(u,.86,1)));
      follower.visible = u < 1;
      exit = far*gone;
      gait = Math.max(1-out(finish.halt*.55, finish.halt), out(quit[0]-.2, quit[0]+.15)*(dog ? .62 : 1));
    }
    animate(t, behind+exit, speed, sample, gait, end);
    pet.position.y = floorY + sprint*(robot ? .17 : .21)*sin(stride)**2 + hop;
    // Garder de l'avance à l'écran tout en montrant le poursuivant.
    track.weight = ramp(t,1.08,2.6)*(1-out(finish.go[0], finish.go[1]));
    const lead = blend(.57, 1, out(finish.quit[0], finish.quit[0]+1.2));
    track.x = blend(follower.position.x, pet.position.x, lead);
    track.z = blend(follower.position.z, pet.position.z, lead);
    pots.forEach((pot,i) => {
      const mark = i ? 14.8 : 4.3;
      sample(mark, pot.position);
      const side = Math.sign(pot.position.x), k = ramp(distance, mark-1.32, mark+.7)*(1-out(2.4,3.1));
      pot.position.x += side*(.7+.83*k);
      pot.position.y = .22*k+.29*arc(k);
      pot.rotation.z = -side*1.52*k;
    });
    decor.forEach((d,i) => scatter(d,i,t));
  }
  run.track = track;
  return run;
}

function gallop(prop, root, animal, kind) {
  const mouse = kind === "Mouse";
  const dirt = dust(root, mouse ? 24 : 44, mouse ? 0xffdcab : 0xa97743, mouse ? .075 : .11);
  const arms = ["L","R"].map(side => prop(kind+"Arm"+side, 1, animal));
  const legs = ["L","R"].map(side => prop(kind+"Leg"+side, 1, animal));
  const tail = mouse ? prop("MouseTail", 1, animal) : null;
  return (t, distance, speed, sample, gait, { e, out }) => {
    const phase = distance*(mouse ? 1.96 : 1.55), stride = sin(phase)*gait;
    // L'ours reprend son souffle, penché en avant ; la souris sursaute quand le chat se retourne.
    const puff = mouse ? 0 : out(.75,1.15)*(1-out(2.3,2.75));
    animal.position.y = .18*stride*stride + (mouse ? .5*arc(unit((e-1.2)/.42)) : 0);
    animal.rotation.set((.16+.09*sin(2*phase))*gait + puff*(.24+.09*sin(9*e)), animal.rotation.y, .12*stride, "YXZ");
    if (tail) tail.rotation.set(.14*sin(phase-.65), .52*sin(phase*.5), .12*stride);
    for (let i=0; i<2; i++) {
      const side = i ? 1 : -1;
      arms[i].rotation.x = -.3*gait + side*.55*stride + puff*(.12*sin(9*e)-.25);
      legs[i].rotation.x = -side*(.42*gait+.64*stride);
    }
    dirt(t, animal.position.x, gait > .45 && animal.visible ? .15 : -1, animal.position.z);
  };
}

function vacuum(prop, root, bot) {
  const girth = bot.scale.x, roll = prop("Roll"), paper = paperTrail(root);
  return (t, distance, speed, sample, gait, { on, at, e, out }) => {
    // La panne : il tremble, pique du nez, puis repart en hoquetant.
    const stall = out(1.05,1.25)*(1-out(2.1,2.4)), limp = out(2.5,2.8);
    bot.position.y = .02 + .13*limp*abs(sin(9*e));
    bot.rotation.x = .1*stall*(1-out(1.5,2));
    bot.rotation.z = stall*.05*sin(55*e)*(1-out(1.5,1.9)) + .09*limp*sin(9*e);
    roll.position.set(bot.position.x-.18*sin(bot.rotation.y),.62,bot.position.z-.18*cos(bot.rotation.y));
    roll.rotation.set(PI/2, bot.rotation.y+PI/2, 0, "YXZ");
    roll.rotateY(distance*4);
    // Il ravale tout son papier avant de tomber en panne.
    const unrolled = Math.min(19, Math.max(0, (on ? at : t)-1.84)*speed);
    paper(sample, distance-.18, unrolled*(1-out(.1,1.15)));
    roll.visible = bot.visible;
    roll.scale.setScalar(bot.scale.x/girth);
  };
}

function seisme(prop, root) {
  const trees = [prop("Tree"), prop("Tree", 1.15)];
  const crack = prop("Crack");
  const grit = dust(root, 72, 0xd7b378, .14);
  return (t, { pet, camera, decor, floorY }, calm, { on, e, out }) => {
    // Le calme revient, une dernière secousse, puis plus rien.
    const quake = ramp(t, 1.15, 3.15)*(.23 + .77*(.5+.5*cos(t*4))**3)*(1-out(0,.35))
      + (on ? .95*arc(unit((e-.5)/.9))*ramp(t, 1.15, 3.15) : 0);
    if (!calm) {
      camera.position.x += .072*quake*sin(42*t);
      camera.position.y += .062*quake*cos(37*t);
      camera.rotation.z += .022*quake*sin(31*t);
    }
    pet.position.y = floorY + .35*quake*abs(sin(10*t));
    pet.rotation.z += .23*sin(12*t)*quake;
    trees.forEach((o, i) => {
      const side = i ? 1 : -1, age = t-2.5-i*1.38;
      const lift = out(1.9+.35*i, 2.9+.35*i);
      const fall = (unit(age/1.26)**2 - .09*arc(unit((age-1.26)/.48)))*(1-lift) - .07*arc(out(2.8+.35*i, 3.4+.35*i))*unit(age);
      o.position.set(side*(2.73+i*.69), 0, -1.52-i*1.34);
      o.rotation.set(-.23*fall, 0, side*((1.28-.16*i)*fall + .058*quake*sin(16*t+i)));
    });
    const split = ramp(t, 1.54, 4.3);
    const shut = out(1.4,2.7);
    crack.visible = split > 0 && shut < 1;
    crack.position.set(0, .035, -1.25+split*2.86);
    crack.rotation.y = .32;
    crack.scale.set(1.96*split*(1-shut), 1.24*split*(1-shut), 1.64*split*(1-.6*shut));
    grit(t, 2.25*sin(t*4), e > 1.5 ? -1 : .16, -16+15.93*split);
    tumble(decor, t, 2.7);
    decor.forEach(({ obj }, i) => {
      obj.position.y += .22*abs(sin(t*12+i))*quake;
      obj.rotation.z += .16*quake*sin(t*15+i);
    });
  };
}

// Salon
// Un seul maillage Blender instancié. Le premier rang amortit les suivants,
// puis les derniers coussins forment un tas qui remue au-dessus du chat.
function pillows(prop, root) {
  const palette = [0xe95853, 0x449e96, 0xffbb55, 0x6e8ac8, 0xff9778, 0xffe6b3];
  const pile = [];
  function drop(x, z, layer, start) {
    const i = pile.length, seed = i*13.47;
    const size = 1.58+.16*sin(seed);
    pile.push({
      x: x+.17*sin(seed*3), z: z+.15*cos(seed*5),
      y: .29+.405*layer, size, layer, start,
      yaw: .65*sin(seed*2) + (i%4 === 1 ? PI/2 : 0),
      pitch: (.13+.02*layer)*sin(seed+.6), roll: (.16+.015*layer)*cos(seed*1.3),
      drift: sin(seed*1.7), duration: 1.06+.17*cos(seed),
      tint: palette[Math.floor(cycle(seed*.73+.1)*palette.length)],
    });
  }
  // Premiers impacts de part et d'autre du chat, puis une vague du fond
  // aux premiers plans. Décaler les rangs évite d'aligner les coutures.
  for (let row=-4; row<=4; row++) {
    for (let col=-5; col<=5; col++) {
      const first = row === 0 && Math.abs(col) === 1;
      const start = first ? (col < 0 ? .42 : 1.1)
        : 1.62 + (row+4)*.26 + 1.6*cycle(col*.618+row*.36);
      drop(col*1.56+.48*(row%2), .45+row*1.33, 0, start);
    }
  }
  for (let row=-2; row<=2; row++) {
    for (let col=-3; col<=3; col++) {
      if (Math.abs(col)+Math.abs(row) > 3) continue;
      drop(col*1.42+.4, .45+row*1.2, 1, 4.38+1.23*cycle(col*.36+row*.41));
    }
  }
  drop(-1.45,.35,2,5.15);
  drop(1.38,.36,2,5.36);
  drop(0,-.58,2,5.45);
  drop(0,.58,2,5.55);
  drop(.04,1.64,2,5.77);
  drop(-.58,.44,3,6.06);
  drop(.63,.67,3,6.22);
  drop(.06,.68,4,6.85);
  pile.sort((a,b) => a.start-b.start);
  const pose = new THREE.Object3D();
  let batch;
  prop("Cushion", 1, root, source => {
    batch = new THREE.InstancedMesh(source.geometry, paint, pile.length);
    batch.name = source.name;
    batch.userData.shared = true;
    batch.frustumCulled = false;
    const color = new THREE.Color();
    pile.forEach(({ tint, layer }, i) => {
      batch.setColorAt(i, color.setHex(tint).multiplyScalar(layer ? 1 : .84));
    });
    batch.count = 0;
    return batch;
  });
  return (t, { pet, decor, floorY }, calm, { on, at, e, out }) => {
    if (!batch) return;
    // La fin : le tas remue, le chat en jaillit et les coussins s'envolent autour de lui.
    const buried = on ? at : t, burst = out(.55,.8);
    const duck = ramp(buried, 4.65, 6.12)*(1-burst);
    pet.position.x = .55*sin(4*t)*(1-duck);
    pet.position.y = floorY+.38*arc(unit((t-1.42)/.55))-.89*duck;
    pet.rotation.x = .22*duck;
    if (buried >= 6.12 && !(on && e >= .55)) pet.visible = false;
    if (on) {
      const jump = arc(unit((e-.55)/1.05))*ramp(buried, 4.65, 6.12);
      pet.position.y += 1.75*jump;
      pet.rotation.x -= .3*jump;
    }
    tumble(decor, t, 2.48);
    const wriggle = Math.max(ramp(t, 7.8, 8.4)*arc(unit(cycle((t-8.4)/3.4)*3.2)), on ? 1.5*arc(unit(e/.75)) : 0);
    let count = 0;
    for (const p of pile) {
      if (buried < p.start) break;
      const age = t-p.start, landing = age-p.duration;
      const fall = 1-unit(age/p.duration)**2;
      const bounce = .43*arc(unit(landing/.42)) + .09*arc(unit((landing-.42)/.23));
      const squash = .28*arc(unit((landing+.05)/.18));
      const lift = p.layer >= 2 ? wriggle*p.layer*.042 : 0;
      pose.position.set(p.x+p.drift*fall+lift*sin(t*8), p.y+8*fall+bounce+lift-.13*squash, p.z-.6*fall);
      pose.rotation.set(p.pitch+fall*2.35, p.yaw+fall*p.drift, p.roll+p.drift*(fall*3+bounce)+lift, "YXZ");
      const width = p.size*(1+.28*squash);
      pose.scale.set(width,p.size*(1-squash),width);
      if (on) { // du centre vers les bords, chacun sur sa lancée
        const reach = Math.hypot(p.x, p.z-.45), u = unit((e-.55-.17*reach+.08*p.layer)/1.7);
        if (u >= 1) continue;
        const away = Math.max(reach,.35), fly = u*(1.5-.5*u);
        pose.position.x += 3.4*fly*p.x/away;
        pose.position.z += 1.5*fly*(p.z-.45)/away;
        pose.position.y += 8.4*fly;
        pose.rotation.x += 4*u*p.drift;
        pose.rotation.z += 3.2*u*(p.drift > 0 ? 1 : -1);
        pose.scale.multiplyScalar(1-ramp(u,.72,1));
      }
      pose.updateMatrix();
      batch.setMatrixAt(count++,pose.matrix);
    }
    batch.count = count;
    batch.instanceMatrix.needsUpdate = true;
  };
}
