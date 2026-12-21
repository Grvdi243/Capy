// Le Bazar ne déplace les objets que pour le rendu. Les collisions, les soins et
// le placement continuent de travailler dans la pièce rangée.
import * as THREE from "three";
import { shortestAngle } from "./behavior.js";
import { alarm, atmosphere, flood, sandstorm, whirlwind, dust, paperTrail } from "./bazar-fx.js";

const { sin, cos, PI, abs } = Math;
const unit = x => Math.max(0, Math.min(1, x));
const smooth = x => { const p = unit(x); return p * p * (3 - 2 * p); };
const ramp = (t, start, end) => smooth((t-start)/(end-start));
const cycle = x => x - Math.floor(x);
const arc = x => 4 * x * (1 - x);
const blend = (a, b, k) => a + (b - a) * k;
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
  return { save, restore };
}

// Laisser la pièce intacte tant que les accessoires ne sont pas prêts.
export function createBazar(scene, species, level, calm, load, foliage, contactShadow) {
  const root = new THREE.Group();
  root.name = "Bazar";
  root.userData.scenery = true;
  root.visible = false;
  scene.add(root);
  const props = [], contacts = [];
  const scenery = [];
  const footprint = { Robot: .96, Bear: 1.22, Pot: .58, Flower: .58, Box: .91 };
  function prop(name, scale = 1, parent = root) {
    const group = new THREE.Group();
    group.name = name;
    group.scale.setScalar(scale);
    props.push(group);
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
    chien: [miel, (prop, root) => chase(prop, root, true), seisme],
    chat: [chase, plumes, cartons],
  };
  const play = builders[species][level - 1](prop, root);
  const drops = new THREE.Group();
  root.add(drops);
  const sweat = alarm(drops);
  const light = species === "capybara" ? null : atmosphere(root, species, level);
  const { save, restore } = temporaryPoses();
  // Instant représentatif de chaque scène en mouvement réduit.
  const still = { chat: [6.8, 5.13, 6.4], chien: [5.54, 5.69, 6.4], capybara: [6.4, 6.4, 10.36] }[species][level-1];
  let time = 0, closed = false, loaded = false;
  const ready = load("bazar/" + species + ".glb").then(model => {
    if (closed) return;
    for (const group of props) {
      const source = model.getObjectByName(group.name);
      if (!source) continue;
      const copy = source.clone();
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

  return {
    ready, restore, track: play.track,
    get time() { return time; },
    get center() { return ramp(time, .35, 1.65); },
    get focus() { return species === "capybara" && level === 3 ? ramp(time, 2, 7.7) : ramp(time, .25, 3.65); },
    get lift() {
      if (level !== 3 || species === "chien") return 0;
      return species === "chat" ? ramp(time, 2.85, 4.65) : ramp(time, 7.48, 9.38);
    },
    hide() { root.visible = false; },
    tick(dt, frame) {
      const { pet, shadow, decor, floorY, height, rig, camera } = frame;
      if (closed || !loaded) return;
      time = calm ? still : time + dt;
      const t = time;
      root.visible = t > .25;
      if (!root.visible) return;
      root.position.y = floorY;
      if (scenery.length) {
        const opacity = ramp(t,.25,1.35);
        for (const { copy, fade, material } of scenery) {
          fade.opacity = opacity;
          fade.alphaTest = material.alphaTest*opacity;
          if (opacity === 1) {
            copy.material = material;
            fade.dispose();
          }
        }
        if (opacity === 1) scenery.length = 0;
      }
      save(camera);
      const original = save(pet);
      save(shadow);
      for (const d of decor) {
        save(d.obj);
        if (d.shade) save(d.shade);
      }
      const worry = this.center, run = ramp(t, 1.25, 2.65);
      const phase = play.track ? play.track.phase(t) : 15*t;
      const step = sin(phase);
      pet.position.set(.04*sin(25*t)*run, floorY + .082*step*step*run, .45);
      pet.rotation.set(-.06*worry, .28*sin(4*t)*worry, .06*sin(19*t)*run);
      rig?.pose({
        walk: (play.track ? 1.18 : .82)*run, phase, headYaw: (play.track ? .23 : .48)*sin(4*t)*worry, headRoll: .14*sin(16*t)*run,
        headPitch: (-.2 + .11*step*run)*worry, breath: .04*sin(12*t)*run, tail: .21*sin(14*t)*run,
      });
      light?.(t, ramp(t, .3, 3.7));
      play(t, frame, calm);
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
      drops.visible = run > .2;
      if (drops.visible) sweat(t, frame);
      shadow.position.set(pet.position.x, floorY + .02, pet.position.z);
      shadow.visible = pet.position.y - floorY < .45 * height;
    },
    dispose() {
      closed = true;
      restore();
      scene.remove(root);
      const resources = new Set(scenery.map(item => item.fade));
      root.traverse(o => {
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
  return (t, { pet, height, decor, floorY, night }) => {
    const rise = ramp(t, .35, 4.75);
    const y = (.53*height + .05*sin(3*t)) * rise;
    water(t, y, night, rise);
    pet.position.y += .08*sin(t*4)*rise;
    const jump = (t-3.4)%6.2;
    const landing = unit(jump/1.35), escape = unit((jump-3.7)/1.1);
    fish.visible = jump > 0 && jump < 4.8;
    fish.position.set(-2.5*(1-landing)+2.6*escape,
      blend(y-.22, pet.position.y-floorY+height+.09, landing-escape) + .98*(arc(landing)+arc(escape)), .73);
    fish.rotation.z = .24*sin(19*t) + 1.54*(1-landing-escape);
    leaves.forEach((leaf, i) => {
      const z = 4*sin(i*7)-.8;
      leaf.visible = t > 2.35 + z*.21;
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
  return (t, { pet, decor }) => {
    const strength = ramp(t, .5, 4.75);
    storm(t, strength);
    const wind = (.65 + .35*sin(t*2.7))*strength;
    pet.rotation.z = -.26*wind;
    pet.rotation.y = -.8*strength;
    dunes.forEach((o, i) => {
      const [x,z,scale] = banks[i], k = ramp(t, .8+.64*i, 3.6+.7*i);
      o.position.set(x+.15*sin(t+i)-1.25*(1-k), -scale*(1-k)-.08, z);
      o.rotation.y = .32*sin(i*2);
    });
    tumble(decor, t, 2.4);
    for (const d of decor) d.obj.position.y -= .21*ramp(t, 3.3, 5.6);
  };
}

function tornade(prop, root) {
  const goal = new THREE.Vector3();
  const funnel = prop("Funnel"), gust = whirlwind(root);
  const leaves = Array.from({ length: 11 }, () => prop("Leaf"));
  return (t, { pet, decor, floorY, camera }) => {
    // De la rive opposée à la plage, le pied suit la surface sans tomber du ciel.
    const approach = ramp(t, .7, 7.8), arrival = ramp(t, .65, 2.45);
    const x = blend(-1.48+.92*sin(t*.9), 1.35*cos(t*1.08), approach);
    const z = blend(-18.65, -.85, approach);
    const shore = ramp(z, -6.65, -5.85), y = blend(-.024, 0, shore);
    const size = .42*arrival + .58*approach;
    const spin = 2.65*t, a = spin-21;
    funnel.visible = size > 0;
    funnel.scale.setScalar(1.6*size);
    funnel.position.set(x, y-.025, z);
    funnel.rotation.y = spin;
    gust(t, x, y, z, size, shore, ramp(t,.5,7.3));
    leaves.forEach((leaf, i) => {
      const age = t-.52-i*.23, h = cycle(age*.34);
      const caught = ramp(t, 3.8, 7.25), r = .55 + 2.6*h;
      leaf.visible = age > 0;
      const sweep = cycle(age*.31);
      leaf.position.set(blend(-5+10*sweep, x+r*sin(a+i), caught),
        blend(.06+arc(sweep)*(.28+.06*i), .08+5.25*h, caught),
        blend(.35+1.86*cos(i*7+sweep), z+r*cos(a+i), caught));
      leaf.rotation.set(i+a, 2*a, a);
    });
    decor.forEach(({ obj, shade }, i) => {
      const age = t-6.03-(i%6)*.29, k = ramp(age, 0, 1.9);
      if (!k) return;
      const angle = a+i*2.4, r = 1.66 + .5*sin(i*4);
      obj.position.lerp(goal.set(x+r*sin(angle), floorY+2.55+1.55*cos(angle*.68+i), z-.5+r*cos(angle)), k);
      obj.rotation.x += age*k*1.62;
      obj.rotation.z += age*k*1.23;
      if (shade) shade.visible = false;
    });
    const lift = ramp(t, 7.78, 9.38), swing = Math.min(1, camera.aspect);
    pet.position.lerp(goal.set(swing*(x*.56 + .75*sin(a)), floorY+1.75+.54*sin(a*.74), 1.46+.33*cos(a)), lift);
    pet.rotation.set(-.28*lift, (a*.72-.66*sin(a*.72))*lift, .68*sin(a)*lift);
  };
}

// Prairie
function miel(prop, root) {
  const honey = prop("Honey"), bees = Array.from({ length: 7 }, () => prop("Bee", 1.16));
  const pot = prop("Pot"), drops = dust(root, 18, 0xffac20, .09);
  return (t, { pet, height, decor, floorY, rig, mouth, camera }) => {
    const run = ramp(t, 2.45, 4.5);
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
    bees.forEach((bee, i) => {
      const age = t-1.6-i*.26, enter = ramp(age,0,1.52);
      const a = i*2.4 + t*(2.5+i*.06), r = .69 + 1.16*abs(cos(t*2+i));
      bee.visible = age > 0;
      bee.position.set(pet.position.x*.66 + r*sin(a)+(i%2 ? -6 : 6)*(1-enter),
        height*.9 + .66*cos(a*1.6)+.06*sin(35*t)+1.4*(1-enter), .32+r*cos(a));
      bee.rotation.set(0, a, .31*sin(17*t+i));
    });
    drops(t, honey.position.x, t < 1.78 ? -10 : honey.position.y, honey.position.z);
    const k = ramp(t, 3.18, 4.12);
    pot.position.set(1.43+.4*k, .24*k, .82);
    pot.rotation.z = -1.52*k;
    tumble(decor, t, 3.15);
  };
}

// Le meneur et son poursuivant parcourent la même courbe en mètres, y compris
// dans les virages. Le dernier tronçon sert aussi d'entrée au poursuivant.
function chase(prop, root, dog) {
  const waypoints = dog ? [
    [0,.45], [3.7,2.9], [6.22,1.35], [5.51,-3.8], [2.4,-5.85], [-2.4,-3.2],
    [-5.9,-1.7], [-5.6,2.2], [-2.7,3.1], [1.95,-.8], [1,-4.2], [-4.7,-5.65], [-4.2,-2.8],
  ] : [
    [0,.45], [-3.34,2.86], [-5.72,1.04], [-4.8,-3.21], [-1.9,-4.65], [2.65,-3.8],
    [5.66,-1.6], [5.05,2.42], [2.27,2.6], [-1.8,-.81], [-.35,-3.1], [3.84,-2.45],
  ];
  const curve = new THREE.CatmullRomCurve3(waypoints.map(([x,z]) => new THREE.Vector3(x,0,z)), true);
  const length = curve.getLength();
  const speed = dog ? 5.2 : 4.65, lag = dog ? .75 : .65;
  const follower = prop(dog ? "Bear" : "Robot", dog ? 1.16 : 1.17);
  const animate = dog ? gallop(prop, root, follower) : vacuum(prop, root, follower);
  const pots = [prop(dog ? "Pot" : "Flower"), prop(dog ? "Pot" : "Flower")];
  const track = { x: 0, z: 0, weight: 0, phase: t => travelled(t)*2.85 };
  const collisions = new WeakMap();
  function travelled(t) {
    const age = Math.max(0, t-1.6);
    return speed*(age < .8 ? age*age/1.6 : age-.4);
  }
  const ahead = new THREE.Vector3(), tangent = new THREE.Vector3();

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
  function run(t, { pet, decor, floorY }) {
    const distance = travelled(t);
    const behind = speed*(t-2-lag);
    const yaw = follow(distance, pet);
    const turn = follow(behind, follower);
    const sprint = ramp(t,1.45,2.25), stride = track.phase(t);
    pet.rotation.y = blend(pet.rotation.y, yaw, ramp(t,1.1,1.85));
    pet.rotation.z = .08*sin(stride)*sprint;
    pet.position.y = floorY + sprint*(dog ? .21 : .17)*sin(stride)**2;
    // Une arrivée depuis le bord du lieu, avant de rejoindre la trace.
    const enter = ramp(t,.35,1.84), side = dog ? -1 : 1;
    follower.position.x = blend(side*8.15, follower.position.x, enter);
    follower.position.z = blend(-4.95, follower.position.z, enter);
    follower.rotation.y = blend(-side*1.12, turn, enter);
    animate(t, behind, speed, sample);
    // Garder de l'avance à l'écran tout en montrant le poursuivant.
    track.weight = ramp(t,1.08,2.6);
    track.x = blend(follower.position.x, pet.position.x, .57);
    track.z = blend(follower.position.z, pet.position.z, .57);
    pots.forEach((pot,i) => {
      const mark = i ? 14.8 : 4.3;
      sample(mark, pot.position);
      const side = Math.sign(pot.position.x), k = ramp(distance, mark-1.32, mark+.7);
      pot.position.x += side*(.7+.83*k);
      pot.position.y = .22*k+.29*arc(k);
      pot.rotation.z = -side*1.52*k;
    });
    decor.forEach((d,i) => scatter(d,i,t));
  }
  run.track = track;
  return run;
}

function gallop(prop, root, bear) {
  const dirt = dust(root, 44, 0xa97743, .11);
  const arms = [prop("BearArmL", 1, bear), prop("BearArmR", 1, bear)];
  const legs = [prop("BearLegL", 1, bear), prop("BearLegR", 1, bear)];
  return (t, distance) => {
    const stride = sin(distance*1.55);
    bear.position.y = .18*stride*stride;
    bear.rotation.set(.16+.09*sin(distance*3.1), bear.rotation.y, .12*stride, "YXZ");
    for (let i=0; i<2; i++) {
      const side = i ? 1 : -1;
      arms[i].rotation.x = -.3 + side*.55*stride;
      legs[i].rotation.x = -side*(.42+.64*stride);
    }
    dirt(t, bear.position.x, .15, bear.position.z);
  };
}

function vacuum(prop, root, bot) {
  const roll = prop("Roll"), paper = paperTrail(root);
  return (t, distance, speed, sample) => {
    bot.position.y = .02;
    roll.position.set(bot.position.x-.18*sin(bot.rotation.y),.62,bot.position.z-.18*cos(bot.rotation.y));
    roll.rotation.set(PI/2, bot.rotation.y+PI/2, 0, "YXZ");
    roll.rotateY(distance*4);
    paper(sample, distance-.18, Math.min(19, Math.max(0, t-1.84)*speed));
  };
}

function seisme(prop, root) {
  const trees = [prop("Tree"), prop("Tree", 1.15)];
  const crack = prop("Crack");
  const grit = dust(root, 72, 0xd7b378, .14);
  return (t, { pet, camera, decor, floorY }, calm) => {
    const quake = ramp(t, 1.15, 3.15)*(.23 + .77*(.5+.5*cos(t*4))**3);
    if (!calm) {
      camera.position.x += .072*quake*sin(42*t);
      camera.position.y += .062*quake*cos(37*t);
      camera.rotation.z += .022*quake*sin(31*t);
    }
    pet.position.y = floorY + .35*quake*abs(sin(10*t));
    pet.rotation.z += .23*sin(12*t)*quake;
    trees.forEach((o, i) => {
      const side = i ? 1 : -1, age = t-2.5-i*1.38;
      const fall = unit(age/1.26)**2 - .09*arc(unit((age-1.26)/.48));
      o.position.set(side*(2.73+i*.69), 0, -1.52-i*1.34);
      o.rotation.set(-.23*fall, 0, side*((1.28-.16*i)*fall + .058*quake*sin(16*t+i)));
    });
    const split = ramp(t, 1.54, 4.3);
    crack.visible = split > 0;
    crack.position.set(0, .035, -1.25+split*2.86);
    crack.rotation.y = .32;
    crack.scale.set(1.96*split, 1.24*split, 1.64*split);
    grit(t, 2.25*sin(t*4), .16, -16+15.93*split);
    tumble(decor, t, 2.7);
    decor.forEach(({ obj }, i) => {
      obj.position.y += .22*abs(sin(t*12+i))*quake;
      obj.rotation.z += .16*quake*sin(t*15+i);
    });
  };
}

// Salon
function plumes(prop) {
  const pillows = [prop("Cushion"), prop("Cushion")];
  const feathers = Array.from({ length: 24 }, () => prop("Feather"));
  return (t, { pet, decor, camera }) => {
    const width = Math.min(1.44, camera.aspect*1.88);
    pet.rotation.x = .28*abs(sin(t*4));
    pet.position.x = width*.36*sin(t*3);
    pillows.forEach((o, i) => {
      const age = (t-.6-i*2.38)%4.76, side = i ? -1 : 1;
      const u = unit(age/1.64), z = i ? .97 : -.26;
      o.visible = age > 0 && age < 1.64;
      o.position.set(side*(width+5*(1-u)**2), .22+1.35*u+.83*arc(u), z);
      o.rotation.set(2*u, .45*i, 3.8*u);
      o.scale.setScalar(1.16+.48*ramp(u,.73,1));
      const burst = age-1.64;
      for (let j=0; j<12; j++) {
        const f = feathers[i*12+j], fly = unit(burst/3.05);
        f.visible = burst >= 0;
        if (!f.visible) continue;
        const drift = 1-(1-fly)**4;
        f.position.set(side*width+drift*(2.88*sin(j*7)+.42*cos(6*t+j)-side*.68),
          .07+1.5*(1-fly)+(.82+.71*sin(j))*arc(unit(fly*1.8)), z+4*sin(9*j)*drift);
        f.rotation.set(j+t*2, sin(t*3+j), j+fly*7.5);
        f.scale.setScalar((1.24+(j%5)*.24)*(1-ramp(fly,.87,1)));
      }
      const recoil = arc(unit(burst/.64));
      pet.rotation.z += side*.33*recoil;
      pet.position.y += .33*recoil;
      pet.rotation.x += .17*recoil;
    });
    tumble(decor, t, 2.3);
  };
}

function cartons(prop) {
  // x, z, hauteur de la pile, taille, instant de départ
  const pile = [
    [-2.4,-2.8,0,1.56,.54], [1.32,-2.7,0,1.27,1.08], [-1.17,-1,0,1.12,1.42],
    [2.4,-.54,0,1.55,1.78], [-2.53,.39,0,1.38,1.98], [1.53,1.12,0,1.04,2.44],
    [-2.65,-2.68,1.3,1.23,2.96], [1.6,-2.62,1.06,1.21,3.3], [-1.84,2,0,1.41,3.55],
    [2.23,-.49,1.31,1.19,3.8], [-1.07,-1,.94,1.07,4.14], [1.12,-2.7,2.08,1.24,4.52],
  ];
  const boxes = pile.map(([, , , size]) => prop("Box",size));
  const raft = [prop("Box", 1.24), prop("Box", 1.13)];
  const showers = [prop("Box",1.33),prop("Box",1.19)];
  return (t, { pet, floorY, decor }) => {
    const first = ramp(t,2.9,3.76), next = ramp(t,3.76,4.62);
    const x = next*(.48*sin(t*2.4) + .1*sin(t*7)), roll = next*.17*sin(4*t);
    raft.forEach((o, i) => {
      const slide = i ? next : first, side = i ? -1 : 1;
      o.visible = slide > 0;
      o.position.set(x*.78-i*.11+side*4*(1-slide), 1.04*i+4.8*(1-slide)**2, .74);
      o.rotation.set(0, .45*sin(t+i), roll*(i+.58)+side*2.7*(1-slide));
    });
    pet.position.set(x-.12*next, floorY+1.04*first+.95*next+.91*(arc(first)+arc(next))+.09*abs(sin(10*t)), .78);
    pet.rotation.z = roll*1.7;
    boxes.forEach((o,i) => {
      const [x,z,height,,start] = pile[i];
      const age = t-start, h = 9*(1-unit(age/1.04)**2);
      o.visible = age >= 0;
      const bounce = .36*arc(unit((age-1.04)/.41));
      o.position.set(x+h*.28*sin(i), height+h+bounce, z-h*.3);
      o.rotation.set(.05*sin(i)+h*.3, i, .09*cos(i)+h*.51+bounce*.6);
    });
    showers.forEach((o, i) => {
      const u = (t-4.45-1.93*i)%3.86;
      o.visible = u >= 0 && u < 2;
      const side = i ? 1 : -1;
      o.position.set(side*(1.46+4*ramp(u,1.04,2)), 7*(1-unit(u/1.14)**2)+1.4*arc(unit((u-1.14)/.86)), 2.74);
      o.rotation.set(.19*u, u, side*(u-1.14)*2.8);
    });
    tumble(decor, t, 2.16);
  };
}
