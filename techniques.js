'use strict';
// Anime Arts are fixed techniques. The element supplies damage affinity,
// while the form supplies base rig timing only. No fusion recipe is involved.
const TECHNIQUES = {
  ...Mythic.arts,
  ...Celestial.arts,
  moon_sever: {name:'Moon Sever', icon:'☾', el:'space', form:'bolt', color:'#75baff', glow:'#eeeaff',
    mana:15, cd:.82, damage:47, radius:3, life:.64, cue:.16, desc:'Send a piercing crescent through an entire line of enemies.',
    path:'M36 5A20 20 0 1 0 43 34Q21 42 15 26Q13 12 36 5Z M4 39L43 11'},
  petal_blades: {name:'Petal Blades', icon:'❀', el:'wind', form:'spiral', color:'#ff74b1', glow:'#ffe8fa',
    mana:23, cd:2.4, damage:72, radius:6, life:1.25, cue:.22, desc:'Orbit yourself with three waves of cutting petals.',
    path:'M24 24Q6 3 24 4Q42 3 24 24Q45 6 44 24Q45 42 24 24Q42 45 24 44Q6 45 24 24Q3 42 4 24Q3 6 24 24Z'},
  sky_lances: {name:'Sky Lances', icon:'♢', el:'light', form:'meteor', color:'#ffcc54', glow:'#fff8d7',
    mana:26, cd:2.8, damage:93, radius:4, life:1.16, cue:.27, desc:'Mark a target for three falling spears of sunlight.',
    path:'M24 4L20 31L24 44L28 31Z M4 12L13 36L14 24Z M44 12L35 36L34 24Z'},
  still_hour: {name:'Still Hour', icon:'◷', el:'frost', form:'orb', color:'#53ebd4', glow:'#cbfff8',
    mana:28, cd:4, damage:62, radius:6, life:1.85, cue:.23, desc:'Stop nearby mobs inside a distant clock, then shatter it.',
    path:'M24 4A20 20 0 1 0 24.01 4M24 11V24L36 30M7 24H12M36 24H41M24 36V41'},
  phoenix: {name:'Phoenix Wake', icon:'♨', el:'ember', form:'nova', color:'#ff7752', glow:'#ffdf74',
    mana:32, cd:6, damage:58, radius:7, life:.96, cue:.25, desc:'Unfurl fire wings, blast enemies back and recover 18 HP.',
    path:'M24 43L18 27L7 23L3 6L19 15L24 23L29 15L45 6L41 23L30 27ZM8 16L18 22M40 16L30 22'},
  thunder_thread: {name:'Thunder Thread', icon:'ϟ', el:'tempest', form:'beam', color:'#b797ff', glow:'#fdf0ff',
    mana:20, cd:1.9, damage:42, radius:3, life:.92, cue:.13, desc:'Arc to the nearest foe ahead and chain to three more.',
    path:'M29 3L8 27H22L17 45L40 19H26ZM6 17L15 7M33 41L42 31'},
  night_cross: {name:'Night Cross', icon:'✧', el:'darkness', form:'bolt', color:'#ef59e1', glow:'#d2b1ff',
    mana:18, cd:1.45, damage:76, radius:4, life:.85, cue:.18, desc:'Carve two delayed diagonal cuts into the same target.',
    path:'M4 4L28 20L44 44L20 28ZM4 44L20 20L44 4L28 28Z'},
  wyrm: {name:'Jade Wyrm', icon:'♆', el:'water', form:'beam', color:'#46ef97', glow:'#d5ff85',
    mana:24, cd:2.45, damage:62, radius:3.6, life:1.02, cue:.24, desc:'Launch a serpentine spirit that lifts foes along its path.',
    path:'M6 42Q44 39 22 25T32 9L42 5L39 17L28 19L32 13Q9 11 28 24T6 42Z'}
};
function techniqueFor(id) {
  return Object.prototype.hasOwnProperty.call(TECHNIQUES,id) ? TECHNIQUES[id] : null;
}
function techniqueRecipe(id) {
  const a=techniqueFor(id);
  return {technique:id, name:a.name, element:a.el, form:a.form, color1:a.color, color2:a.glow,
    element2:'none', modifier:'none', catalyst:'balanced', movement:'default', impact:'default',
    amount:1, speed:1, size:1, density:1, duration:1, runePts:null};
}

const liveTechniques=[];
function releaseTechnique(st,aim,dmg,radius,special=false) {
  const id=st.technique, def=TECHNIQUES[id];
  const yaw=Math.atan2(aim.x,aim.z), dx=Math.sin(yaw), dz=Math.cos(yaw);
  const ox=player.x, oz=player.z;
  let target=aim.target && !aim.target.dead ? aim.target : null;
  const foes=enemies.concat(AW_ULTRA.getBosses());
  if(!target) {
    let score=Infinity;
    for(const e of foes){
      const x=e.x-ox,z=e.z-oz,d=x*dx+z*dz,side=Math.abs(x*dz-z*dx);
      if(e.dead || e.state==='dying' || d<0 || d>28 || side>2+d*.32)continue;
      if(side*3+d<score){target=e; score=side*3+d}
    }
  }
  const self=id==='phoenix'||id==='petal_blades';
  const lane=id==='moon_sever'||id==='wyrm';
  const dist=self||lane ? 0 : target ? Math.min(32,Math.hypot(target.x-ox,target.z-oz)) : 12;
  const angle=target && !lane ? Math.atan2(target.x-ox,target.z-oz) : yaw;
  const x=ox+Math.sin(angle)*dist,z=oz+Math.cos(angle)*dist;
  const y=Math.max(getTerrainHeight(x,z),WATER_LEVEL)+1;
  liveTechniques.push({id,st,dmg,radius,dx,dz,yaw,x,y,z,ox,oz,age:0,beat:0,life:def.life,
    struck:new Set(),lastX:ox,lastY:player.y+1.4,lastZ:oz});
  if(Mythic.has(id))Mythic.launch(liveTechniques.at(-1),target,special);
  else if(Celestial.has(id))Celestial.launch(liveTechniques[liveTechniques.length-1],target);
  audio.playCast(st.el.id,st.form.id,ox,player.y,oz,.6);
  AW_ULTRA.onSpellCast(st,ox,player.y+1.3,oz,aim);
  spawnMuzzleFlash(ox,player.y+1.3,oz,2,st.rgb,st.rgb2,.19);
  if(!self && !lane) AW_ULTRA.spawnTerrainRing(x,z,radius,st.rgb,def.life,2,.8);
  if(id==='phoenix'){
    const heal=Math.min(18,player.maxHp-player.hp);
    player.hp+=heal;
    if(heal>=1)spawnFloat(ox,player.y+2.6,oz,'+'+Math.floor(heal)+' HP','#97ffbc',16);
  }
}
function techniqueHit(a,e,amount) {
  if(e.def) AW_ULTRA.damageBoss(e,amount,a.st.el.id,a.ox,a.oz);
  else applyDamage(e,amount,a.st.el,a.st.mod,a.st.cat,null,false);
  spawnGPUBurst(e.x,e.y+1,e.z,a.st.rgb,9,6,24,.24,2,1,{c2:a.st.rgb2});
}
function techniquePulse(a,scale,push=0) {
  const {x,y,z,radius,st}=a;
  AW_MASTERY.masteryBlast(x,y,z,radius,push,Math.round(a.dmg*scale),st.el.id,push*.28);
  spawnShockwave(x,y-.58,z,st.rgb,radius,.32);
  spawnGPUBurst(x,y,z,st.rgb,18,9,32,.35,3,1,{c2:st.rgb2});
  screenShake=Math.max(screenShake,reduceCastMotion.matches ? 0 : .11);
}
function updateTechniques(dt) {
  for(let i=liveTechniques.length-1;i>=0;i--){
    const a=liveTechniques[i], {id,dx,dz,ox,oz,radius,st}=a;
    const prev=a.age;
    a.age=Math.min(a.life,a.age+dt);
    const u=a.age/a.life;
    if(a.q)Mythic.tick(a,dt);
    else if(Celestial.has(id))Celestial.tick(a,dt);
    else if(id==='moon_sever'||id==='wyrm') {
      // Sweep the full path between simulation ticks, even on slow phones.
      const reach=id==='wyrm'?27:34, dist=reach*u;
      a.x=ox+dx*dist; a.z=oz+dz*dist;
      a.y=Math.max(getTerrainHeight(a.x,a.z),WATER_LEVEL)+1.24;
      for(const e of enemies.concat(AW_ULTRA.getBosses())){
        if(e.dead||a.struck.has(e))continue;
        const x=e.x-ox,z=e.z-oz,d=x*dx+z*dz;
        if(d<Math.max(0,prev/a.life*reach-1)||d>dist+1||Math.abs(x*dz-z*dx)>radius+(e.rad||1))continue;
        if(Math.abs(e.y-a.y)>5+(e.def?.scale||0))continue;
        a.struck.add(e);techniqueHit(a,e,a.dmg);
        if(id==='wyrm'&&!e.def&&e.type!=='dummy'){e.airY=.1;e.vy=10}
      }
    } else if(id==='still_hour'){
      if(u<.83){
        for(const e of enemies)if(!e.dead&&Math.hypot(e.x-a.x,e.z-a.z)<=radius){
          e.stunTimer=Math.max(e.stunTimer,.14);e.vx=e.vz=0;
        }
      } else if(!a.beat){a.beat++;techniquePulse(a,1,15);AW_ULTRA.emitIceShatter(a.x,a.y,a.z,1,st.rgb,st.rgb2)}
    } else if(id==='thunder_thread'){
      while(a.beat<4 && a.age>=a.beat*.18){
        let next=null,best=a.beat===0 ? radius+1 : 10;
        for(const e of enemies.concat(AW_ULTRA.getBosses())){
          if(e.dead||e.state==='dying'||a.struck.has(e))continue;
          const d=Math.hypot(e.x-a.x,e.y+1-a.y,e.z-a.z);
          if(d<best){next=e;best=d}
        }
        if(!next && a.beat){a.beat=4;break}
        if(next){a.x=next.x;a.y=next.y+1;a.z=next.z;a.struck.add(next);techniqueHit(a,next,a.dmg)}
        spawnLightning(a.lastX,a.lastY,a.lastZ,a.x,a.y,a.z,st.rgb,.32,.69);
        a.lastX=a.x;a.lastY=a.y;a.lastZ=a.z;a.beat++;
        if(!next)a.beat=4;
      }
    } else {
      if(id==='petal_blades'){a.x=player.x;a.y=player.y+1;a.z=player.z}
      const count=id==='phoenix'?1:id==='night_cross'?2:3;
      while(a.beat<count && u>=.15+a.beat*(.75/count)){
        if(id==='sky_lances'){
          const side=(a.beat-1)*radius*.38,x=a.x+dz*side,z=a.z-dx*side;
          spawnLightning(x,a.y+17,z,x,a.y,z,st.rgb2,.26,.04);
        }
        a.beat++;
        techniquePulse(a,1/count,a.beat<count?0:id==='phoenix'?29:9);
      }
    }
    if(a.age>=a.life)liveTechniques.splice(i,1);
  }
}

