// Le Bazar ne déplace les objets que pour le rendu. Les collisions, les soins et
// le placement continuent de travailler dans la pièce rangée.
import * as THREE from "three";
import { alarm, flood, sandstorm, whirlwind, dust, paperTrail } from "./bazar-fx.js";

const { sin, cos, PI, abs } = Math;
const tau = PI * 2;
const unit = x => Math.max(0, Math.min(1, x));
const smooth = x => { const p = unit(x); return p * p * (3 - 2 * p); };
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

// Chaque accessoire a un pivot indépendant dans le GLB de son lieu. Préparer
// les groupes tout de suite pour laisser l'animation démarrer pendant le chargement.
export function createBazar(scene, species, level, calm, load) {
  const root = new THREE.Group();
  root.name = "Bazar";
  root.userData.scenery = true;
  root.visible = false;
  scene.add(root);
  const props = [];
  function prop(name, scale = 1, parent = root) {
    const group = new THREE.Group();
    group.name = name;
    group.scale.setScalar(scale);
    props.push(group);
    parent.add(group);
    return group;
  }
  const builders = {
    capybara: [crue, sable, tornade],
    chien: [miel, poursuite, seisme],
    chat: [aspirateur, plumes, cartons],
  };
  const play = builders[species][level - 1](prop, root);
  const sweat = alarm(root);
  const { save, restore } = temporaryPoses();
  let time = 0, closed = false;
  const ready = load("bazar/" + species + ".glb").then(model => {
    if (closed) return;
    for (const group of props) {
      const source = model.getObjectByName(group.name);
      if (!source) continue;
      const copy = source.clone();
      copy.material = paint;
      group.position.copy(source.position);
      copy.position.set(0, 0, 0);
      group.add(copy);
    }
  }).catch(error => console.warn("Accessoires du Bazar indisponibles", error));

  return {
    ready, restore,
    hide() { root.visible = false; },
    tick(dt, frame) {
      const { pet, shadow, decor, floorY, height, rig, camera } = frame;
      root.visible = true;
      time = calm ? 3.2 : time + dt;
      const t = time;
      root.position.y = floorY;
      save(camera);
      save(pet);
      save(shadow);
      for (const d of decor) {
        save(d.obj);
        if (d.shade) save(d.shade);
      }
      const step = sin(17*t);
      pet.position.set(.04*sin(25*t), floorY + .082*step*step, .45);
      pet.rotation.set(-.06, .3*sin(4*t), .06*sin(19*t));
      rig?.pose({
        walk: .82, phase: 17*t, headYaw: .48*sin(5*t), headRoll: .14*sin(16*t),
        headPitch: -.17 + .11*step, breath: .04*sin(12*t), tail: .21*sin(14*t),
      });
      play(t, frame);
      sweat(t, frame);
      shadow.position.set(pet.position.x, floorY + .02, pet.position.z);
      shadow.visible = pet.position.y - floorY < .45 * height;
    },
    dispose() {
      closed = true;
      restore();
      scene.remove(root);
      const resources = new Set();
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
  obj.rotateZ(angle);
  obj.position.y += abs(sin(angle)) * b.x;
  obj.position.x -= side * k * .19;
  if (shade) shade.visible = k < .3;
}
function tumble(decor, t, speed = 1) {
  decor.forEach((d, i) => tip(d, smooth((t * speed - (i%5)*.24)*2.6), i%2 ? 1 : -1));
}

// Lagune
function crue(prop, root) {
  const water = flood(root), fish = prop("Fish");
  const leaves = Array.from({ length: 10 }, () => prop("Leaf"));
  return (t, { pet, height, decor, floorY, night }) => {
    const rise = smooth(t / 1.25);
    const y = (.5*height + .05*sin(3*t)) * rise;
    water(t, y, night);
    pet.position.y += .08*sin(t*4)*rise;
    const jump = cycle(t/4.5);
    const landing = unit((jump-.12)/.28), escape = unit((jump-.79)/.21);
    fish.position.set(-2.2*(1-landing)+2.4*escape,
      blend(y-.18, pet.position.y-floorY+height+.09, landing-escape) + .98*(arc(landing)+arc(escape)), .85);
    fish.rotation.z = .24*sin(19*t) + 1.8*(escape-landing+1)*(jump < .4 ? 1 : -1);
    leaves.forEach((leaf, i) => {
      leaf.position.set(8*cycle(i*.618+t*.042)-4, y+.04*sin(t*3+i), 4*sin(i*7)-.8);
      leaf.rotation.y = t*.3+i;
    });
    for (let i=0; i<decor.length; i++) {
      const { obj, shade } = decor[i];
      const draft = Math.min(.38*obj.userData.box.max.y, .47*y);
      obj.position.y = floorY + y - draft + .055*sin(3*t+i)*rise;
      obj.position.x += rise*.3*sin(t+i);
      obj.position.z += rise*.22*cos(t*1.3+i);
      obj.rotation.z = .16*sin(2*t+i);
      obj.rotation.x = .1*cos(2.4*t+i);
      if (shade) shade.visible = false;
    }
  };
}

function sable(prop, root) {
  const storm = sandstorm(root);
  const dunes = Array.from({ length: 13 }, (_, i) => prop("Dune", 1.1 + (i%3)*.44));
  return (t, { pet, decor, camera }) => {
    storm(t, camera);
    const wind = .65 + .35*sin(t*2.7);
    pet.rotation.z = -.26*wind;
    pet.rotation.y = -.8;
    dunes.forEach((o, i) => {
      const back = i < 7;
      const x = back ? (i-3)*2.1 : (i%2 ? -1 : 1)*(2.35+(i%3)*.55);
      o.position.set(x+.22*sin(t+i), -.85*(1-smooth(t*.76-i*.024))-.12, back ? -3.4+sin(i) : .6+(i%3)*1.4);
      o.rotation.y = .3*sin(i);
    });
    tumble(decor, t);
    for (const d of decor) d.obj.position.y -= .21*smooth(t*.6);
  };
}

function tornade(prop, root) {
  const goal = new THREE.Vector3();
  const funnel = prop("Funnel"), gust = whirlwind(root);
  const leaves = Array.from({ length: 18 }, () => prop("Leaf"));
  return (t, { pet, decor, floorY }) => {
    const x = 1.85*cos(t*1.44), a = t*4.9;
    const pull = smooth(t*.85) * (.72 + .28*sin(2.88*t-1));
    funnel.position.set(x, 0, -.85);
    funnel.rotation.set(.08, -6*t, .17*sin(t*1.44));
    gust(t, x);
    leaves.forEach((leaf, i) => {
      const h = cycle(t*.37 + i*.618), r = .55 + 1.86*h;
      leaf.position.set(x+r*cos(a+i), .08+4.4*h, -.85+r*sin(a+i));
      leaf.rotation.set(i+a, 2*a, a);
    });
    pet.position.set(x*pull + .83*sin(a)*pull, floorY + pull*(1.58+.52*sin(a)), .94+.48*cos(a));
    pet.rotation.set(-.28, a*.72, .68*sin(a));
    decor.forEach(({ obj, shade }, i) => {
      const k = smooth(t*1.5-i*.13), angle = a+i*2.4;
      const r = 1.38 + .48*sin(i*4);
      obj.position.lerp(goal.set(x+r*sin(angle), floorY+1.75+1.35*cos(angle*.68+i), -.9+r*cos(angle)), k);
      obj.rotation.x = k*angle;
      obj.rotation.z = k*angle*.7;
      if (shade) shade.visible = false;
    });
  };
}

// Prairie
function miel(prop, root) {
  const honey = prop("Honey"), bees = Array.from({ length: 12 }, () => prop("Bee"));
  const pots = [prop("Pot"), prop("Pot")], drops = dust(root, 38, 0xffac20, .09);
  return (t, { pet, height, decor, floorY, rig, mouth }) => {
    const turn = .78*sin(t*4);
    pet.position.x = .86*sin(t*3);
    pet.rotation.y = turn;
    const sting = arc(unit(cycle(t*1.6)*2.8));
    pet.position.y += .32*sting;
    pet.rotation.z += .14*sting;
    if (rig && mouth) {
      honey.position.copy(mouth);
      rig.head.localToWorld(honey.position);
      honey.position.y -= floorY;
      honey.position.x += .3*sin(turn);
      honey.position.z += .3*cos(turn);
    } else honey.position.set(pet.position.x, .6*height, 1.32);
    honey.rotation.set(-PI/2, turn, .22*sin(14*t), "YXZ");
    bees.forEach((bee, i) => {
      const a = i*2.4 + t*(3.3+i*.06), r = .55 + 1.28*abs(cos(t*2+i));
      bee.position.set(pet.position.x*.66 + r*sin(a), height*.9 + .66*cos(a*1.6)+.06*sin(35*t), .32+r*cos(a));
      bee.rotation.set(0, a, .31*sin(17*t+i));
    });
    drops(t, honey.position.x, honey.position.y, honey.position.z);
    pots.forEach((o, i) => {
      const side = i ? -1 : 1, k = smooth((t-.36-i*.52)*3);
      o.position.set(side*(1.55+.47*k), .24*k, .82-i*1.2);
      o.rotation.z = -side*1.52*k;
    });
    tumble(decor, t);
  };
}

function poursuite(prop, root) {
  const bear = prop("Bear"), dirt = dust(root, 74, 0xa97743, .11);
  const arms = [prop("BearArmL", 1, bear), prop("BearArmR", 1, bear)];
  const legs = [prop("BearLegL", 1, bear), prop("BearLegR", 1, bear)];
  const trail = Array.from({ length: 10 }, (_, i) => prop("Pot", .68 + .18*(i%2)));
  return (t, { pet, floorY, decor }) => {
    const a = t*2.12, b = a-1.76;
    pet.position.set(1.86*sin(a), floorY+.16*abs(sin(t*11)), .1+1.48*cos(a));
    pet.rotation.y = Math.atan2(1.86*cos(a), -1.48*sin(a));
    const stride = sin(t*7);
    bear.position.set(2.06*sin(b), .22*abs(stride), -.46+1.53*cos(b));
    bear.rotation.set(.16+.09*sin(t*14), Math.atan2(2.06*cos(b), -1.53*sin(b)), .15*sin(t*7), "YXZ");
    for (let i=0; i<2; i++) {
      const side = i ? 1 : -1;
      arms[i].rotation.x = -.3 + side*.55*stride;
      legs[i].rotation.x = -side*(.42+.64*stride);
    }
    dirt(t, bear.position.x, .15, bear.position.z);
    trail.forEach((o, i) => {
      const phase = i*.628, k = smooth((a-phase+.4)*1.8);
      o.position.set((2.32+.54*k)*sin(phase), .14*k, -.38+(1.84+.4*k)*cos(phase));
      o.rotation.set(1.55*k, phase, 0, "YXZ");
    });
    tumble(decor, t);
  };
}

function seisme(prop, root) {
  const trees = [prop("Tree"), prop("Tree", .86), prop("Tree", 1.13)];
  const cracks = [prop("Crack"), prop("Crack"), prop("Crack")];
  const grit = dust(root, 120, 0xd7b378, .14);
  return (t, { pet, camera, decor, floorY }) => {
    const quake = .19 + .81*(.5+.5*cos(t*4))**3;
    camera.position.x += .095*quake*sin(42*t);
    camera.position.y += .074*quake*cos(37*t);
    camera.rotation.z += .024*quake*sin(31*t);
    pet.position.y = floorY + .35*quake*abs(sin(10*t));
    pet.rotation.z += .23*sin(12*t);
    trees.forEach((o, i) => {
      const side = i===1 ? 1 : -1;
      const k = unit((t-.45-i*.58)*1.52);
      const fall = k*k*(1.28-i*.16);
      o.position.set(side*(3.12+i*.27), 0, -1.65-i*1.14);
      o.rotation.set(-.22*k, 0, side*(fall + .058*quake*sin(16*t+i)));
      const c = cracks[i];
      c.position.set((i-1)*2.3, .035+i*.006, i===1 ? 1.65 : -.48);
      c.rotation.y = i*1.4;
      c.scale.setScalar(1.36*smooth(1.8*t-.5*i));
    });
    grit(t, 2.25*sin(t*4), .16, -.56);
    tumble(decor, t, .74);
    decor.forEach(({ obj }, i) => {
      obj.position.y += .22*abs(sin(t*12+i))*quake;
      obj.rotation.z += .16*quake*sin(t*15+i);
    });
  };
}

// Salon
function aspirateur(prop, root) {
  const bot = prop("Robot"), roll = prop("Roll"), paper = paperTrail(root);
  const pots = [prop("Flower"), prop("Flower"), prop("Flower")];
  return (t, { pet, decor }) => {
    const a = 2.25*t;
    const x = 2.18*sin(a), z = .15+1.64*cos(a);
    bot.position.set(x, .02, z);
    bot.rotation.y = a+1.57;
    roll.position.set(x-.2*sin(a), .56, z-.2*cos(a));
    roll.rotation.set(PI/2, a, 0, "YXZ");
    roll.rotateY(t*9);
    paper(a);
    pet.position.y += .68*arc(unit(cycle(t*1.43)*1.65));
    pet.rotation.y = 1.1*sin(a);
    pots.forEach((o, i) => {
      const phase = i*2+.92, k = smooth((a-phase+.3)*2.6);
      o.position.set((2.19+.41*k)*sin(phase), .21*k, .14+(1.57+.54*k)*cos(phase));
      o.rotation.set(1.38*k, phase, 0, "YXZ");
    });
    tumble(decor, t);
  };
}

function plumes(prop) {
  const pillows = Array.from({ length: 4 }, () => prop("Cushion"));
  const feathers = Array.from({ length: 52 }, (_, i) => prop("Feather", .62+(i%6)*.18));
  return (t, { pet, decor }) => {
    const burst = cycle(t*.75);
    pet.rotation.x = .28*abs(sin(t*4));
    pet.position.x = .72*sin(t*3);
    pillows.forEach((o, i) => {
      const u = cycle(t*.29+i*.25), side = i%2 ? -1 : 1;
      o.position.set(side*(2.5-unit(u*2.8)), .22+2.35*arc(unit(u*1.54)), .8-i*.8);
      o.rotation.set(4*u, i, 5*u);
      o.scale.setScalar(u<.36 ? 1+.17*sin(8*u) : .65);
    });
    feathers.forEach((o,i) => {
      const u = cycle(t*.29+(i%4)*.25-.36+i*.002), side = i%2 ? -1 : 1;
      const drift = Math.min(1, u*5);
      o.position.set(side*1.5+drift*(3*sin(i*7)+.42*cos(8*t+i)),
        .07+2.45*(1-u)+(1.25+.94*sin(i))*arc(unit(u*2.1)), 1.2-(i%4)*.8+1.4*sin(9*i)*drift);
      o.rotation.set(i+t*2, sin(t*3+i), i+u*7.5);
    });
    pet.rotation.z += .18*sin(burst*tau);
    tumble(decor, t);
  };
}

function cartons(prop) {
  const boxes = Array.from({ length: 31 }, (_, i) => prop("Box", .86+(i%3)*.17));
  const raft = [prop("Box", 1.24), prop("Box", 1.13)];
  return (t, { pet, floorY, decor }) => {
    const lift = smooth(t*1.3);
    const x = lift*(.61*sin(t*2.4) + .12*sin(t*7)), roll = .19*sin(4*t);
    raft.forEach((o, i) => {
      o.position.set(x*.78-i*.11, .96*i*lift, .74);
      o.rotation.set(0, .45*sin(t+i), roll*(i+.58));
      o.scale.y = lift*(1.24-i*.11);
    });
    pet.position.set(x-.12, floorY+1.88*lift+.09*abs(sin(10*t)), .78);
    pet.rotation.z = roll*1.7;
    boxes.forEach((o,i) => {
      const col = i%9, row = Math.floor(i/9);
      const falling = i>=27;
      const u = falling ? cycle(t*.56+i*.25) : unit((t-.064*i)*1.37);
      const bounce = .31*arc(unit((u-.76)/.24));
      const y = 5*(1-unit(u/.76)**2) + bounce;
      const side = col%2 ? -1 : 1;
      o.position.set(side*(1.49+(col%5)*.49+.18*sin(i)), y+(falling ? 0 : row*.71), -3.2+(col%4)*1.37+.24*cos(i));
      o.rotation.set(.22*sin(i)+y*.3, i, .28*cos(i)+side*(y*.6+.09*sin(t*5+i)));
    });
    tumble(decor, t);
  };
}
