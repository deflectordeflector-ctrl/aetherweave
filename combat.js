'use strict';
// Each beat defines a pose, its contact time, base damage and follow-through.
// The same angle drives the weapon and the trail. Only connected blows chain.
const bladeStyles={
  tide:[
    ['Skim','skim',.13,15,.285],
    ['Twin current','wheel',.11,10,.335,.239],
    ['High tide','lift',.165,20,.335],
    ['Sky weave','weave',.105,11,.32,.224],
    ['Moonfall','fall',.285,43,.705]],
  vanguard:[
    ['Wildfire','cut',.135,20,.31],['Flare lift','rise',.16,24,.35],['Caldera','slam',.26,49,.60]],
  spellblade:[
    ['Flash','jab',.09,14,.23],['Scissor','cross',.095,12,.33,.215],['Thunder X','cross',.13,22,.51,.285]],
  archon:[
    ['Sun palm','jab',.13,17,.30],['Ascend','rise',.155,23,.33],['Starfall','dive',.25,47,.56]],
  frost:[
    ['Low sweep','sweep',.145,20,.31],['Ice fang','jab',.14,20,.31],['Glacier','pierce',.21,43,.52]],
  reaver:[
    ['Half moon','back',.12,18,.28],['Undertow','sweep',.15,22,.31],['Eclipse','spin',.145,25,.59,.405]]
};
const blade={active:false,power:0,next:0,step:0,stage:-1,held:false,buffer:false,age:0,focus:0,kick:0,bursts:[]};
function resetBlade(){
  Reprise.clear();endScene();blade.rift=blade.dashPointer=null;blade.dashHold=false;
  blade.bursts.length=0;
  blade.riposte=blade.scar=null;stopPhase();
  if(blade.canParry){blade.canParry=false;const btn=document.getElementById('btn-strike');btn.classList.remove('guard');btn.textContent='STRIKE';}
  blade.wave=null;blade.loft=0;blade.targeted=blade.last=null;
  Object.assign(blade,{active:false,held:false,buffer:false,power:0,next:0,confirmed:0,stage:-1,focus:0,kick:0});
}
function queueStrike(){
  if(started&&!charStudioOpen&&!grimoireOpen&&!AW_CINEMA.isActive()&&!AW_ZENITH.isSkillModalOpen()){tryClash();blade.buffer=true;}
}
function startStrike(b){
  const cs=AW_MASTERY.getStyle(),chain=bladeStyles[cs.id];
  const parry=canPhase(b.riposte);
  b.riposte=null;
  const stage=b.next>0?Math.min(b.confirmed,chain.length-1):0;
  const plunge=!player.grounded&&(player.y-groundUnderHero()>.32||player.vy>5)&&!(b.loft>0);
  const rush=!parry&&!plunge&&AW_MASTERY.getDebugStats().dashAttackReady&&!b.usedRush;
  const [name,move,contact,dmg,duration,echo]=plunge
    ? ['Sky break','fall',.25,38,.61]
    :parry?['Sun cross','riposte',.15,52,.38]:rush?['Slipstream','wheel',.12,14,.365,.25]:chain[stage];
  if(rush)b.usedRush=true;
  let yaw=player.yaw,target=null,best=Infinity;
  const fx=Math.sin(yaw),fz=Math.cos(yaw);
  for(const e of enemies.concat(AW_ULTRA.getBosses())){
    const x=e.x-player.x,z=e.z-player.z,d=Math.hypot(x,z);
    if(e.dead||e.state==='dying'||e.spawnAnim>.39||d>6.1+e.rad||Math.abs(e.y-player.y)>3+e.rad)continue;
    const align=(x*fx+z*fz)/(d||1);
    if(align<-.08&&e!==lockedEnemy)continue;
    const score=e===lockedEnemy?-100:d-e.rad-align-(stage&&e===b.last?1.6:0);
    if(score<best){best=score;target=e;if(d>.01)yaw=Math.atan2(x,z)}
  }
  const gap=target?Math.hypot(target.x-player.x,target.z-player.z)-target.rad:0;
  const tide=cs.id==='tide';
  const step=clamp(gap-1.56,0,tide||rush?3.45:cs.id==='spellblade'?2.55:2.12);
  const special=plunge||rush||(!parry&&(tide||move==='fall'));
  const final=plunge||stage===chain.length-1;
  if(b.loft>0&&!special)b.loft=0;
  if(move==='fall')b.loft=0;
  Object.assign(b,{cs,stage,tide,special,plunge,rush,final,prevStep:0,name,move,contact,dmg,duration,echo,step,yaw,age:0,active:true,targeted:target,
    st:computeSpellStats(spellSlots[player.activeSlot]),landed:false,second:false,
    buffer:false,parried:false,connected:false,link:stage>0&&cs.id!==b.previous});
  player.castAnim=0;
  if(stage===2&&b.confirmed===2&&!plunge&&!rush&&canPhase(b.last)){
    beginPhase(b,b.last);
  }else{
    b.infused=null;
    audio.combatCue('slice',player,'reaver');
  }
}
function strikeImpact(b){
  const end=b.final&&(!b.echo||b.second),cs=b.cs,fx=Math.sin(b.yaw),fz=Math.cos(b.yaw);
  const side=(b.move==='back'||b.move==='sweep'||b.second)?-1:1;
  const radial=b.move==='spin'||b.move==='fall'||['wheel','pole','heel'].includes(b.move),pierce=['pierce','poke','drill'].includes(b.move);
  const rise=b.move==='lift'||b.move==='vault',air=b.move==='weave',fall=b.move==='fall';
  if(fall)breakWave(b);
  const element=b.tide?byId(ELEMENTS,'water'):b.st.el;
  const dmg=Math.round(b.dmg*AW_MASTERY.getDmgMul()*(b.link?1.2:1));
  let count=0,mark;
  for(const e of enemies.concat(AW_ULTRA.getBosses())){
    if(e.dead||e.state==='dying'||e.spawnAnim>.39)continue;
    const x=e.x-player.x,z=e.z-player.z,d=Math.hypot(x,z);
    if(d>e.rad+(fall?5.65:pierce?5.8:end?4.3:3.25)||Math.abs(e.y-player.y)>3+e.rad)continue;
    if(!radial&&(x*fx+z*fz<d*(end?.12:.4)||pierce&&Math.abs(x*fz-z*fx)>1.15+e.rad))continue;
    const nx=d?x/d:fx,nz=d?z/d:fz;
    const reach=Math.min(e.rad*.85,d*.6);
    const m={x:e.x-nx*reach,z:e.z-nz*reach,y:e.y+(e.def?1.68:.27),cs,side,end,age:0};
    if(!count||e===lockedEnemy){mark=m;b.last=e}
    if(count++<3){
      if(b.bursts.length>=6)b.bursts.shift();
      b.bursts.push(m);
      spawnGPUBurst(m.x,m.y,m.z,cs.col,end?30:13,end?15:9,21,.29,7,1,{kind:4,c2:cs.col2});
    }
    Reprise.react(e,side,end?1:.58,fall||b.move==="slam");
    if(e.def){
      AW_ULTRA.damageBoss(e,dmg,element.id);
    }else{
      applyDamage(e,dmg,element,{id:'none'},{id:'balanced'},player,false);
      if(!e.dead&&e.type!=='dummy'){
        // Replace generic spell knockback. Keep a launched target in reach.
        const force=end?(pierce?2:16):(radial||cs.id==='reaver')?clamp((2.7-d)*4,-6,2):1.35;
        e.vx=nx*force;e.vz=nz*force;
        e.atkTelegraph=e.strikeTime=0;
        e.stunTimer=Math.max(e.stunTimer,pierce?1.15:end?.53:.19);
        if(rise||air||fall){
          e.airY=Math.max(.08,e.airY||0);
          e.vy=rise?11.6:air?2.2:-18;
          e.stunTimer=Math.max(e.stunTimer,fall?.63:.49);
          if(!fall){e.vx=nx*.3;e.vz=nz*.3}
        }else if(b.move==='rise'||end&&!pierce){
          e.airY=Math.max(.09,e.airY||0);
          e.vy=end?(b.move==='dive'||b.move==='slam'?-16:6):cs.id==='archon'?9.7:7.3;
        }
        if(cs.id==='frost')e.slowTimer=2;
      }
    }
  }
  if(!count)return;
  const {x,y,z}=mark;
  const fresh=!b.connected;
  if(b.move==='riposte'){
    for(const side of [-1,1])AW_ULTRA.spawnRibbonTrail({pts:[{x:x-side*2,y:y-1.6,z},{x,y,z},{x:x+side*2,y:y+1.6,z}],width:.38,col:[1,.88,.31],life:.36});
  }
  if(rise&&player.grounded){
    b.loft=.77;player.vy=11.5;player.grounded=false;
  }
  if(air&&b.loft>0)player.vy=1.5;
  b.connected=true;b.previous=cs.id;b.confirmed=b.final?0:b.stage+1;
  b.next=1.16;b.power=1.65;b.focus=.62;b.kick=end?1:.56;
  b.label=(b.link?'LINK · ':'')+b.name;
  const badge=document.getElementById('aw-combo-badge');
  if(!reduceCastMotion.matches){
    badge.animate?.([{transform:'scale(1.16) skewX(-7deg)',borderColor:rgbToHex(cs.col)},{transform:'scale(1)'}],{duration:185});
  }
  AW_MASTERY.updateDockUI();
  if(fresh){
    player.mp=Math.min(player.maxMp,player.mp+(b.final?9:4));
    AW_MASTERY.addUltCharge(b.final?7:3);
  }
  audio.combatCue(end?'smash':'contact',mark,cs.id);
  const motion=!reduceCastMotion.matches;
  triggerHitStop(end?.084:b.echo?.027:.043,motion?(end?.38:.13):0,motion?.30:0,0,motion?(end?.29:.09):0);
  if(cs.id==='spellblade')spawnLightning(player.x,player.y+1.3,player.z,x,y,z,cs.col,.14,.34);
  if(!end)return;
  const h=getTerrainHeight(x,z)+.15;
  spawnShockwave(x,h,z,cs.col,5.4,.38);
  AW_ULTRA.damageRuinsInRadius(x,h,z,4,45,17,b.st.el.id);
  if(fall)return;
  if(cs.id==='solar'){
    spawnFireVFX(x,h,z,cs.col,cs.col2,1.38,true);
    AW_ULTRA.spawnTerrainRing(x,z,5,cs.col2,.36,2,1);
  }else if(pierce)spawnIceSpikes(x,h,z,2.8,cs.col,7,.85);
  else if(radial)AW_ULTRA.spawnTerrainRing(player.x,player.z,5,cs.col,.45,2,1);
  else if(cs.id==='spellblade')spawnLightning(x+.65,y+11,z,x,y,z,cs.col,.32,1.35);
  else if(cs.id==='archon'){
    for(let i=-1;i<=1;i++)spawnLightning(x+3*i,y+8,z+1,x,h,z,cs.col,.26,.12);
  }else spawnFireVFX(x,h,z,cs.col,cs.col2,1.32,true);
}
function updateBlade(dt){
  const b=blade;
  if(!started||charStudioOpen||grimoireOpen||AW_CINEMA.isActive()||AW_ZENITH.isSkillModalOpen()){
    resetBlade();return;
  }
  if(b.rift&&(b.rift.age+=dt)>.67)b.rift=null;
  if(b.wave&&(b.wave.age+=dt)>.73)b.wave=null;
  if(b.scar&&(b.scar.age+=dt)>.52)b.scar=null;
  if(!AW_MASTERY.getDebugStats().dashAttackReady)b.usedRush=false;
  b.loft=Math.max(0,(b.loft||0)-dt);
  if(player.grounded)b.loft=0;
  for(let i=b.bursts.length-1;i>=0;i--)if((b.bursts[i].age+=dt)>.31)b.bursts.splice(i,1);
  Reprise.update(dt);
  const prev=b.next;
  b.power=Math.max(0,b.power-dt);b.next=Math.max(0,b.next-dt);
  if(prev&&!b.next)AW_MASTERY.updateDockUI();
  b.focus=Math.max(0,b.focus-dt);b.kick=Math.max(0,b.kick-4.5*dt);
  if(player.dashTimer>0||charging||pendingCasts.length){
    stopPhase();b.active=false;b.riposte=null;b.loft=0;return;
  }
  if(!b.active&&(b.buffer||b.held||b.dashHold)&&(player.castAnim<.18||Reprise.ready())){
    const counter=!b.riposte&&counterTarget();
    if(counter){
      if(AW_MASTERY.getDodgePose())return;
      beginScene(counter,false);
    }else if(!b.riposte&&Reprise.ready()){
      Reprise.begin();
    }else if(!Reprise.buffering())startStrike(b);
  }
  if(b.scene)return tickScene(b,dt);
  if(!b.active)return;
  if(b.phase&&tickPhase(b,dt))return;
  // Show exact contact during hit-stop even if a slow frame crossed the beat.
  b.age+=dt;b.frame=b.age;
  if(b.move==='fall'&&!b.landed&&!player.grounded&&(!b.plunge||b.age>.105)){
    // Dive at a bounded speed. Hit only after collision with the floor.
    player.vy=-Math.min(32,Math.max(4,(player.y-groundUnderHero())/Math.max(.012,b.contact-b.age)));
    if(b.age>=b.contact)b.age=b.frame=b.contact-.001;
  }
  if(!b.landed&&b.age>=b.contact){b.landed=true;b.frame=b.contact;strikeImpact(b)}
  if(b.echo&&!b.second&&b.age>=b.echo){b.second=true;b.frame=b.echo;strikeImpact(b)}
  if(b.age>=b.duration){b.active=false;if(!b.connected){b.next=0;AW_MASTERY.updateDockUI()}}
}
// The blade crosses the aim axis at contact, then follows through.
function bladeArc(b,time){
  const span=Math.min(.112,b.contact*.83);
  const first=smoothStep01(.5+(time-b.contact)/(b.echo?Math.min(span*2,b.echo-b.contact):span*2));
  const second=b.echo?smoothStep01(.5+(time-b.echo)/Math.min(.20,b.echo-b.contact)):0;
  return first-second;
}
function spinAngle(b,t){
  if(t<b.contact)return .8*Math.sin(Math.PI*clamp(t/b.contact,0,1));
  if(t>=b.echo)return -2*Math.PI-.67*Math.sin(Math.PI*clamp((t-b.echo)/(b.duration-b.echo),0,1));
  return -2*Math.PI*(t-b.contact)/(b.echo-b.contact);
}
function poseBlade(p,arms){
  if(blade.scene)return scenePose(p,arms);
  if(blade.phase)return phasePose(p,arms);
  if(blade.special)return poseTide(p,arms);
  if(duelArt(blade))return martialPose(p,arms,blade);
  const b=blade,t=b.frame/b.duration,a=bladeArc(b,b.frame);
  const w=smoothStep01(b.frame/(b.contact*.64))*smoothStep01((1-t)/.27);
  const plunge=b.move==='slam'||b.move==='dive',jab=b.move==='jab'||b.move==='pierce';
  const turn=b.move==='spin',low=b.move==='sweep';
  const swing=(1-2*a)*(low||b.move==='back'?-1:1);
  const thrust=Math.sin(Math.PI*a);
  let pitch=1.55+.48*swing,roll=swing*1.03;
  if(b.move==='cross')pitch=1.55+.81*swing*Math.cos(Math.PI*clamp((b.frame-b.contact)/(b.echo-b.contact),0,1));
  if(turn){
    p.turn+=spinAngle(b,b.frame);
    roll=0;pitch=1.58;
    p.bank+=.26*w*Math.cos(t*6.28);
  }else if(plunge||b.move==='rise'){
    const up=plunge?1-a:a;
    pitch=2.53-up*2.5;roll=.12*swing;
    const leap=plunge?Math.sin(Math.PI*smoothStep01(b.frame/b.contact)):a;
    if(!reduceCastMotion.matches)p.lift+=w*leap*(b.move==='dive'?1.65:b.cs.id==='archon'?.76:.72);
    p.knee+=leap*w;p.lean+=w*(.59-.93*up);p.crouch+=.29*w*(1-up);
  }else if(jab){
    pitch=1.55;roll=(1-thrust)*.64;
    p.lean+=w*(.61*thrust-.18);p.turn+=w*(.61-.89*thrust);
    p.crouch+=w*(b.move==='pierce'?.24:.12);
  }else{
    p.turn+=w*swing*.96;p.bank+=w*swing*(low?.39:.23);p.bodyTwist+=w*swing*.24;
    p.crouch+=w*(low?.31:.12);p.side+=swing*w*.24;
  }
  const height=plunge||b.move==='rise'?1.46+.56*Math.cos(pitch):low?.91:1.37;
  arms(w,.28+.46*roll,height,jab?-.18+1.25*thrust:.83-.42*Math.abs(roll),
    plunge?-.06:-.68,plunge?height-.15:1.1+.38*swing,plunge?.54:jab?.65-thrust:-.4*swing,pitch,roll);
  p.step+=w*(jab?.44:.28);p.clothLift+=w*.69;p.hairWhip+=w*.36;
}

// Local movement is integrated before the game's world and prop collision pass.
function groundUnderHero(){
  return Math.max(getTerrainHeight(player.x,player.z),WATER_LEVEL-.85);
}
function stepAroundTarget(b,dt){
  const e=b.targeted;
  if(!e||e.dead||e.state==='dying')return;
  const x=e.x-player.x,z=e.z-player.z,d=Math.hypot(x,z);
  if(d<.08||d>9)return;
  let turn=Math.atan2(x,z)-b.yaw;
  turn=Math.atan2(Math.sin(turn),Math.cos(turn));
  if(Math.abs(turn)<1.32)b.yaw+=clamp(turn,-dt*9,dt*9);
  if(duelArt(b)&&!b.special){
    const u=smoothStep01(b.age/b.duration);
    const drift={box:.16,hook:-.51,knee:.31,heel:-.68,poke:.12,pole:.66,drill:-.43,vault:.16,riposte:-.32}[b.move]||0;
    const a=clamp(drift*(u-b.prevStep),-dt*12/d,dt*12/d);
    b.prevStep=u;
    player.x=e.x-x*Math.cos(a)-z*Math.sin(a);
    player.z=e.z-z*Math.cos(a)+x*Math.sin(a);
    b.yaw+=a;
  }else if(b.special){
    const phase=smoothStep01(b.age/b.duration);
    const side={skim:.40,wheel:-.81,lift:.23,weave:.47,fall:-.20}[b.move];
    const a=clamp(side*(phase-b.prevStep),-dt*13/d,dt*13/d);
    b.prevStep=phase;
    player.x=e.x-x*Math.cos(a)-z*Math.sin(a);
    player.z=e.z-z*Math.cos(a)+x*Math.sin(a);
    b.yaw+=a;
  }
  player.yaw=b.yaw;
}
function breakWave(b){
  const {x,z}=player,y=groundUnderHero()+.15;
  b.wave={x,y,z,cs:b.cs,age:0,yaw:b.yaw};
  spawnShockwave(x,y,z,b.cs.col2,6.35,.49);
  spawnGPUBurst(x,y,z,b.cs.col,36,13,28,.63,13,5,{kind:4,c2:b.cs.col2});
  AW_ULTRA.spawnTerrainRing(x,z,5.68,b.cs.col,.54,2,1);
  if(b.tide)audio.playSplash(.86,x,y,z);
}
// Choreography is sampled at the animation clock and again along both blade paths.
function tideAngle(b,t){
  const spin=b.move==='wheel'||b.move==='weave';
  if(spin){
    if(t<b.contact)return 1.84*(1-smoothStep01(t/b.contact));
    if(t>b.echo)return -Math.PI-1.6*smoothStep01((t-b.echo)/(b.duration-b.echo));
    return -Math.PI*(t-b.contact)/(b.echo-b.contact);
  }
  return (1-2*bladeArc(b,t))*1.76;
}
function poseTide(p,arms){
  const b=blade,t=b.frame/b.duration,u=bladeArc(b,b.frame);
  const s=tideAngle(b,b.frame),load=smoothStep01(b.frame/(b.contact*.52)),w=load*smoothStep01((1-t)/.31);
  const swing=Math.sin(Math.PI*t);
  let pitch=1.54,roll=0;
  if(b.move==='skim'){
    p.turn+=s*.78*w;p.lean+=w*.50;p.crouch+=.30*w;
    p.bank+=.38*w*Math.sin(s);p.side+=.29*w*Math.sin(s);
    roll=.51*s;pitch=1.68-.33*s;
    arms(w,.42+.34*roll,.92,.74,-.71,1.22,-.42,pitch,roll);
  }else if(b.move==='wheel'||b.move==='weave'){
    const fly=b.move==='weave';
    const phi=s-1.57;
    p.turn+=phi*load-(Math.PI*2+phi)*(smoothStep01((t-.86)/.14));
    p.bank+=w*(fly?.58:.3)*Math.sin(phi+.66);
    p.knee+=w*(fly?1.34:.52);p.lean+=w*(fly?.30:.16);
    if(!fly)p.lift+=.22*swing;
    pitch=1.57+.44*Math.sin(s);
    arms(w,.93,1.48,.13,-.93,1.29,-.12,pitch,1.49);
  }else if(b.move==='lift'){
    p.turn-=w*s*.54;p.crouch+=w*.32*(1-u);
    p.lean+=w*(.51-.99*u);p.knee+=u*w;p.bank-=w*.32;
    arms(w,.51,.81+1.14*u,.66,-.48,1.65-.77*u,-.39,2.84-2.6*u,-.21);
  }else{
    const down=smoothStep01((b.frame-b.contact+.145)/.19);
    p.turn+=w*1.32*(1-down);p.crouch+=w*.32*down;
    p.lean+=w*(1.05*down-.28);p.knee+=w*(1-down);
    arms(w,.44,1.97-1.18*down,.52,-.43,1.97-1.18*down,.52,.24+2.28*down,.19);
  }
  p.step+=.41*w;p.clothLift+=.87*swing;p.hairWhip+=.62*swing;
}
// Two reusable meshes. Sweep a faceted blade profile along a shallow curve.
function forgeSaber(){
  const edge=new MeshBuilder(),hilt=new MeshBuilder();
  const gold=[1,.71,.25],ink=[.06,.08,.18],ivory=[.97,1,1];
  hilt.addBox(0,-.06,0,.083,.67,.084,ink);
  hilt.addBox(0,.245,0,.53,.057,.15,gold);
  for(let i=0;i<5;i++)hilt.addBox(0,-.37+i*.132,0,.095,.028,.092,gold);
  const ring=(t,w)=>{
    const y=.26+2.17*t,x=.41*t*t*t;
    return [[x-w,y,0],[x,y,.057],[x+w,y,0],[x,y,-.057]];
  };
  let lo=ring(0,.094);
  for(let i=1;i<=14;i++){
    const hi=ring(i/14,i===14?.001:i===13?.067:.108+.045*Math.sin(Math.PI*i/14));
    for(let k=0;k<4;k++){
      const a=lo[k],b=lo[(k+1)%4],c=hi[(k+1)%4],d=hi[k];
      edge.pushQuad(a,b,c,d,faceNormal(a,b,c),k===0||k===3?ivory:[.28,.44,.85]);
    }
    lo=hi;
  }
  MESH.tideEdge=edge.build();MESH.tideGrip=hilt.build();
}
function drawSabers(b,right,left,yaw,pitch,roll){
  if(b.scene)return sceneBlades(b,right,left,yaw,pitch,roll);
  if(!b.phase&&duelArt(b)&&b.move!=='riposte')return duelWeapon(b,right,left,yaw,pitch,roll);
  if(!MESH.tideEdge)forgeSaber();
  const dual=b.special||b.cs.id==='spellblade'||b.cs.id==='reaver';
  const spin=b.move==='wheel'||b.move==='weave';
  const length=b.final?1.21:dual?.96:1.08;
  function draw(hand,p,r,scale){
    m4.trs(modelMat,...hand,p,yaw,-r,1,1,1);
    drawMesh(MESH.tideGrip,modelMat,[1,1,1],.23);
    m4.trs(modelMat,...hand,p,yaw,-r,1,scale,1);
    drawMesh(MESH.tideEdge,modelMat,b.cs.col2,.86,0,1,0,0,.32,.019);
  }
  draw(right,pitch,roll,length);
  if(dual){
    if(spin||b.move==='fall')draw(left,pitch,-roll,length);
    else draw(left,b.move==='skim'?-1.5:Math.PI-pitch,-1.04-roll*.28,length*.83);
  }
}
// Layer translucent sweeps, a sharp rim, separated crests and orbiting droplets.
// Each curve uses the existing bounded GPU strip, without a draw call per strand.
function drawSurge(anchor,point,low){
  const b=blade,{sin,cos,PI}=Math;
  const n=low?16:30;
  const room=()=>artCount+(n+2)*16<artVerts.length;
  if(b.active&&!b.phase&&b.special){
    const t=b.frame/b.duration,roll=b.move==='wheel'||b.move==='weave';
    const fly=b.move==='weave',rise=b.move==='lift',fall=b.move==='fall';
    const strength=smoothStep01(t/.24)*smoothStep01((1-t)/.34);
    const count=roll||fall||rise?2:1;
    const p=player;
    for(let arm=0;arm<count;arm++){
      for(let j=0;j<(low?4:7)&&room();j++){
        const rim=j===1||j===3,foam=j>3;
        anchor(p.x,p.y+(b.move==='skim'?.93:1.34),p.z,b.yaw,1,strength*(rim?.94:foam?.56:.74),b.cs.col,b.cs.col2);
        for(let i=0;i<=n;i++){
          const f=i/n,time=Math.max(0,b.frame-(1-f)*(roll?.19:fall?.21:.175));
          const a=tideAngle(b,time)+arm*PI;
          const v=bladeArc(b,time);
          const r=3.59+.23*sin(PI*f)-j*.13+(foam?.28*sin(11*f+j):0);
          const w=j===0?.88:j===2?.43:j===1?.13:foam?.056:.093;
          let x=r*sin(a),z=r*cos(a),h=.13*cos(a*3)+.11*j;
          if(fall||rise){
            const q=1.36*(1-2*v)*(fall?1:-1);
            h=r*sin(q)+.24;
            x=(arm?-1:1)*(.23+1.22*Math.abs(sin(q)))+.09*j;
            z=r*cos(q);
          }else if(roll)h+=(fly?1.48:.79)*sin(a+arm*.7);
          else h+=.42*sin(a);
          point(i,n,x,h,z,w,rim?b.cs.col2:b.cs.col);
        }
      }
    }
  }
  if(!b.wave)return;
  const {x,y,z,yaw,cs,age}=b.wave,u=age/.73;
  const radius=.9+5.1*(1-(1-u)**3),lift=Math.sin(PI*u);
  for(let k=0;k<3;k++){
    for(let j=0;j<(low?4:8)&&room();j++){
      anchor(x,y,z,yaw,1,(1-u*u)*(j<2?.94:.67),cs.col,cs.col2);
      for(let i=0;i<=n;i++){
        const f=i/n,theta=k*2*PI/3+5.7*u-f*2.95;
        const r=radius*(1-.34*f)-j*.088;
        const crest=lift*(1-f)**2;
        const h=.19+.28*j*lift+crest*(2.35*sin(f*5.5)+.32*sin(15*f+j*.42));
        point(i,n,r*sin(theta),h,r*cos(theta),j===0?.65:j===1?.21:j===3?.47:.07,j===1||j===6?cs.col2:cs.col);
      }
    }
  }
  // Two opposing curls form over the impact, crest and then break apart.
  if(cs.id==='tide'){
    for(let side=0;side<2;side++)for(let j=0;j<(low?3:6)&&room();j++){
      const sign=side*2-1;
      anchor(x,y,z,yaw,Math.min(1,.22+3.6*u),.86*(1-u*u),cs.col,cs.col2);
      for(let i=0;i<=n;i++){
        const f=i/n,a=f*(3.9+1.92*u)-.78,rad=2.18-1.5*f+.088*j;
        const rx=sign*(1.66+rad*cos(a));
        const ry=.24+lift*(1.41+rad*sin(a)+.103*j);
        point(i,n,rx,ry,1.65+sign*(2*f-1)*1.87,j===0?.71:j===1?.21:j===3?.52:.064,j%2?cs.col2:cs.col);
      }
    }
  }
  anchor(x,y,z,yaw,1,1-u,cs.col,cs.col2);
  for(let j=0;j<(low?12:28)&&room();j++){
    const a=j*2.4+u*.48,r=radius*(.72+.41*sin(j*7.2));
    for(let i=0;i<=3;i++){
      const d=i*.11;
      point(i,3,(r+d)*sin(a),.22+(1.86+sin(j*7))*lift+d*(1-2*u),(r+d)*cos(a),.064,cs.col2);
    }
  }
}

// Phantom Break bridges the second and third melee moves. Its power is
// independent of spell casting and has one optional input per chain.
const shade={ink:[.58,.18,1],edge:[.42,1,1],wind:.096,exit:.308,life:.405};
function canPhase(e){
  return e&&!e.dead&&e.state!=='dying'&&!(e.spawnAnim>.39)&&
    Math.hypot(e.x-player.x,e.z-player.z)<e.rad+3.8&&Math.abs(e.y-player.y)<3+e.rad;
}
function burstReady(){
  if(blade.scene)return false;
  if(breakTarget())return true;
  const b=blade;
  return !b.infused&&!!(b.phase?!b.phase.fired:
    b.next>0&&b.confirmed===2&&b.stage===1&&canPhase(b.last)&&!b.rush);
}
function queueBurst(){
  if(!burstReady()||charging||charStudioOpen||grimoireOpen||AW_CINEMA.isActive()||AW_ZENITH.isSkillModalOpen())return;
  const foe=breakTarget();
  if(foe){beginScene(foe,true);return;}
  blade.infused=computeSpellStats(spellSlots[player.activeSlot]);
  if(!blade.phase)blade.buffer=true;
  audio.combatCue('draw',player,'tide');
  showBurstPrompt();
}
function showBurstPrompt(){
  const active=burstReady();
  const mode=active?(breakTarget()?'FINISH':'BURST'):'';
  if(blade.prompt===mode)return;
  blade.prompt=mode;
  document.body.classList.toggle('execute-ready',mode==='FINISH');
  const button=document.getElementById('btn-burst');
  button.textContent=mode||'BURST';
  button.setAttribute('aria-label',mode==='FINISH'?'Eclipse Verdict':'Element Burst');
  document.getElementById('burst-key').textContent=mode==='FINISH'?'H · ECLIPSE VERDICT':'H · ELEMENT BURST';
  document.body.classList.toggle('burst-ready',active);
}
function stopPhase(){
  Reprise.clear();endScene();
  if(blade.infused&&!blade.phase)blade.buffer=false;
  blade.phase=blade.infused=null;
  if(blade.confirmed===2)blade.next=0;
  showBurstPrompt();
}
function beginPhase(b,e){
  const x=player.x,z=player.z;
  b.phase={age:0,progress:0,dir:cam.reverse?-1:1,target:e,
    path:[{x,y:player.y+1,z}],fired:false};
  b.frame=0;b.step=0;b.focus=.81;b.targeted=e;
  b.yaw=Math.atan2(e.x-x,e.z-z);
  audio.combatCue('vanish',player,b.cs.id);
}
function vanished(){
  const p=blade.phase;
  return !!p&&p.age>=shade.wind&&p.age<shade.exit;
}
function phantomHit(b,p){
  const foe=p.target;
  p.fired=true;
  if(!canPhase(foe))return;
  const inf=b.infused;
  const x=foe.x,z=foe.z,y=foe.y+(foe.def?1.72:.18);
  const col=inf?inf.rgb:shade.ink,rim=inf?inf.rgb2:shade.edge;
  b.scar={x,y,z,age:0,col,rim,powered:!!inf,yaw:cam.yaw,path:p.path};
  const el=inf?inf.el:byId(ELEMENTS,'darkness');
  const dmg=Math.round((inf?36:14)*AW_MASTERY.getDmgMul());
  for(const e of enemies.concat(AW_ULTRA.getBosses())){
    if(e.dead||e.state==='dying'||e.spawnAnim>.39)continue;
    if(e!==foe&&(!inf||Math.hypot(e.x-x,e.y-foe.y,e.z-z)>3.35+e.rad))continue;
    if(e.def)AW_ULTRA.damageBoss(e,dmg,el.id);
    else{
      applyDamage(e,dmg,el,{id:'none'},{id:'balanced'},null,false);
      if(!e.dead&&e.type!=='dummy'){
        e.stunTimer=Math.max(e.stunTimer,.31);e.atkTelegraph=0;
        e.vx*=.15;e.vz*=.15;
      }
    }
  }
  b.label=inf?inf.el.name+' Burst':'Phantom Break';
  b.kick=inf?1:.63;b.power=1.65;b.focus=.72;
  spawnGPUBurst(x,y,z,col,inf?27:14,12,31,.37,4,2,{kind:4,c2:rim});
  spawnMuzzleFlash(x,y,z,1.85,col,rim,.145);
  if(inf){
    spawnElementalVFX(el.id,x,y,z,col,rim,1.22,true);
    spawnShockwave(x,getTerrainHeight(x,z)+.22,z,col,4.25,.36);
    AW_ULTRA.spawnTerrainRing(x,z,4.6,rim,.49,2,1);
  }
  audio.combatCue('rend',foe,b.cs.id);
  const motion=!reduceCastMotion.matches;
  triggerHitStop(inf?.069:.036,motion?.18:0,motion?.31:0,0,motion?.14:0);
}
function tickPhase(b,dt){
  const p=b.phase,e=p.target;
  if(!p.fired&&!canPhase(e)){
    b.phase=b.infused=null;b.active=false;b.next=0;
    return true;
  }
  const before=p.age;
  p.age+=dt;
  if(before<shade.wind&&p.age>=shade.wind){
    AW_ULTRA.spawnDashGhost(shade.ink,.42);
    spawnGPUBurst(player.x,player.y+1,player.z,shade.ink,17,8,29,.36,1,2,{kind:4,c2:shade.edge});
  }
  // Follow a short arc around the opponent. The usual world collision pass
  // still runs on every step. Never assign a destination through a wall.
  if(before<shade.exit){
    const u=smoothStep01((p.age-shade.wind)/(shade.exit-shade.wind));
    const dx=player.x-e.x,dz=player.z-e.z,d=Math.hypot(dx,dz);
    // Keep both sides of a surrounding group within Reaver's spinning arc.
    const sweep=b.move==='spin'?.64:2.13;
    const turn=p.dir*Math.min((u-p.progress)*sweep,dt*35/Math.max(1,d));
    p.progress=u;
    const x=e.x+dx*Math.cos(turn)+dz*Math.sin(turn);
    const z=e.z+dz*Math.cos(turn)-dx*Math.sin(turn);
    if(Math.abs(getTerrainHeight(x,z)-groundUnderHero())<.94){
      player.x=x;player.z=z;b.yaw=Math.atan2(e.x-x,e.z-z);
    }
    if(turn&&p.path.length<44)p.path.push({x:player.x,y:player.y+1+.4*Math.sin(Math.PI*u),z:player.z});
  }
  if(!p.fired&&p.age>=shade.exit){
    cam.reverse=!cam.reverse;
    phantomHit(b,p);
    showBurstPrompt();
  }
  if(p.age<shade.life)return true;
  b.phase=b.infused=null;
  audio.combatCue('slice',player,'reaver');
  return false;
}
function phasePose(p,arms){
  const t=blade.phase.age,exit=t>=shade.exit;
  const w=exit?smoothStep01((shade.life-t)/.097):smoothStep01(t/.08);
  p.lean+=w*(exit?.55:.33);p.crouch+=w*.32;p.bank+=w*(exit?-.26:.23);
  p.turn+=w*(exit?-.96:.67);p.step+=.36*w;p.clothLift+=w*.83;
  if(exit)arms(w,.93,1.43,.25,-.84,.89,-.24,1.15,1.24);
  else arms(w,-.11,1.41,.52,.11,1.06,.49,-.75,-.83);
}
function phaseArt(anchor,point,low){
  const b=blade,p=b.phase,m=b.scar;
  const {sin,cos,PI}=Math;
  const room=n=>artCount+16*(n+2)<artVerts.length;
  const n=low?12:24;
  // Climbing aura flames and loose embers build on the first connected cut.
  if((b.next>0||p||m)&&!charging&&!vanished()){
    const k=p?1:m?Math.max(0,1-m.age*1.5):clamp(b.next*1.6,0,1)*.64;
    const time=simTime*(reduceCastMotion.matches?1:6);
    anchor(player.x,player.y,player.z,player.yaw,1,k,shade.ink,shade.edge);
    for(let j=0;j<(low?7:14)&&room(n);j++){
      const a=j*2.4+time*.52,base=.56+.24*sin(j*4+time*.85);
      const h=1.45+.88*cos(time+j*7)+.57*k;
      for(let i=0;i<=n;i++){
        const f=i/n,angle=a+.73*f+.14*sin(time+9*f+j);
        const r=base*(1-.54*f)+.39*f*f+.077*sin(11*f+time*1.8);
        point(i,n,r*cos(angle),.08+h*f,r*sin(angle),j%3?.145:.052,j%3?shade.ink:shade.edge);
      }
    }
  }
  const path=p?.path||m?.path;
  if(path?.length>1){
    const tail=p&&!p.fired?1:clamp(1-(m?.age||0)*3.7,0,1);
    const last=path.length-1;
    anchor(0,0,0,0,1,tail,shade.ink,shade.edge);
    for(let j=0;j<(low?5:9)&&room(last);j++){
      for(let i=0;i<=last;i++){
        const t=i/last,pt=path[i],a=6*t+j*2.4;
        point(i,last,pt.x+.27*cos(a),pt.y+.54*sin(a)+.09*j-.46,pt.z+.27*sin(a),j===0?.85:j%2?.17:.05,j%2?shade.edge:shade.ink);
      }
    }
  }
  if(p&&!p.fired){
    const e=p.target,t=p.age/shade.exit;
    anchor(e.x,e.y+(e.def?1.83:.14),e.z,cam.yaw,1,t,shade.ink,shade.edge);
    for(let j=0;j<3&&room(n);j++)for(let i=0;i<=n;i++){
      const f=i/n,a=2*PI*j/3+t*4+f*1.73,r=3.7-2.21*t-.42*f;
      point(i,n,r*cos(a),r*sin(a),.64*cos(a*2),.23,j===1?shade.edge:shade.ink);
    }
  }
  if(!m)return;
  const u=clamp(m.age/.47,0,1);
  anchor(m.x,m.y,m.z,m.yaw,1,(1-u)**1.4,m.col,m.rim);
  for(let j=0;j<(m.powered?6:3)&&room(n);j++){
    const a=.62+j*PI/(m.powered?6:3),r=(j%3===0?5:3.55)*(.74+.9*u);
    for(let i=0;i<=n;i++){
      const f=2*i/n-1;
      point(i,n,r*f*cos(a),r*f*sin(a),.88+.33*sin(j+4*f),j%2?.21:.49,j%2?m.rim:m.col);
    }
  }
  if(m.powered){
    for(let j=0;j<(low?3:6)&&room(n);j++){
      for(let i=0;i<=n;i++){
        const f=i/n,a=j*PI/3+f*PI*1.43+u*3.8,r=(.91+u*2.9)*(1-.41*f);
        point(i,n,r*sin(a),f*5-1.4,r*cos(a),j%2?.12:.31,j%2?m.rim:m.col);
      }
    }
  }
}

// Duel choreography. Attack timing and the animated limb share a contact clock.
const duelStyles=[
  {id:'solar',name:'Solar',fullName:'Solar Fist',icon:'☀',col:[1,.18,.04],col2:[1,.89,.32],
    dmgMul:1.06,cdMul:1,radMul:1,spdMul:1.13,staggerMul:1.24,desc:'Boxing rush · Rising knee and spinning heel'},
  {id:'lance',name:'Lance',fullName:'Astral Lance',icon:'✦',col:[.53,.22,1],col2:[.68,1,1],
    dmgMul:1.08,cdMul:.9,radMul:1.1,spdMul:1.04,desc:'Spear thrusts · Vault and falling star'}
];
bladeStyles.solar=[
 ['One two','box',.092,11,.28,.194],['Sun hook','hook',.14,18,.29],
 ['Rising knee','knee',.135,19,.285],['Blitz','box',.085,12,.265,.187],
 ['Corona kick','heel',.246,46,.58]
];
bladeStyles.lance=[
 ['Stinger','poke',.126,18,.288],['Pole sweep','pole',.146,19,.317],
 ['Star drill','drill',.113,15,.371,.243],['Vault','vault',.193,22,.36],
 ['Comet drop','fall',.254,44,.62]
];
function duelLink(){
  const id=new URLSearchParams(location.search).get('boss');
  const c=FRONTIER.find(f=>f.id===id);
  if(!c)return false;
  player.x=c.x;player.z=c.z+8;player.y=getTerrainHeight(player.x,player.z);
  player.yaw=Math.PI;
  c.boss=AW_ULTRA.spawnBoss(id,c.x,c.z);
  c.boss.court=c;lockedEnemy=c.boss;
  c.boss.attackCd=.64;
  return true;
}
function duelArt(b){
  return b.move==='riposte'||(!b.plunge&&!b.rush&&(b.cs.id==='solar'||b.cs.id==='lance'));
}
function attackPulse(t,hit,width=.105){
  return smoothStep01(1-Math.abs(t-hit)/width);
}
function martialPose(p,arms,b){
  const t=b.frame,u=t/b.duration,a=bladeArc(b,t),s=1-2*a;
  const w=smoothStep01(u/.21)*smoothStep01((1-u)/.33);
  const hit=attackPulse(t,b.contact,.132),rise=b.move==='vault',kick=b.move==='heel';
  const echo=b.echo?attackPulse(t,b.echo,.096):0;
  const jump=Math.sin(Math.PI*smoothStep01(u/.93));
  const combo=b.move==='box',spear=b.cs.id==='lance',hook=b.move==='hook';
  let pitch=1.55,roll=.04;
  if(kick||b.move==='knee'){
    const rot=kick?2*Math.PI*smoothStep01((u-.042)/.76):0;
    p.turn+=rot;
    p.bank+=w*(kick?.57:-.24);p.lean+=w*(kick?-.46:-.21);
    p.lift+=jump*(kick?.68:.33);p.knee+=.8*w;
    p.side-=.22*w;
    arms(w,.82,1.69,-.25,-.61,1.18,.61,1.33,1.45);
  }else if(combo||hook){
    const r=combo?attackPulse(t,b.contact,.088):hit;
    p.turn+=w*(hook?-1.22*s:.94*(r-echo)-.17);
    p.lean+=w*(.47*(r+echo)-.08);p.bank+=w*(hook?.43*s:.27*(echo-r));
    p.crouch+=w*(hook?.28*(1-a):.19-.1*r);
    arms(w,hook?1.04*s:.32,1.57-.24*r,.46+.68*r,-.26,1.53,.45+.74*echo,1.56,0);
  }else if(b.move==='riposte'){
    p.turn+=w*1.36*s;p.bank+=w*.52*s;p.crouch+=.29*w;
    p.lean+=.51*w*a;
    arms(w,.61*s,.92+a,.84,-.68*s,1.85-a,.73,2.48-1.93*a,s*.62);
  }else if(spear){
    const sweep=b.move==='pole';
    const push=hit+echo;
    p.turn+=w*(sweep?s*1.73:.62-.92*push);
    p.lean+=w*(rise?.64-1.06*a:.65*push-.21);
    p.crouch+=w*(sweep?.29:rise?.42*(1-a):.23);
    p.bank+=w*(sweep?.36*s:rise?-.39:.16);
    pitch=rise?2.89-2.6*a:sweep?1.51+s*.29:1.53+.16*s;
    roll=sweep?.24*s:rise?-.23:.07;
    arms(w,.31,.99+.62*(rise?a:.19),-.65+.95*push,-.17,1.2+.49*(rise?a:0),.57+.42*push,pitch,roll);
  }
  p.clothLift+=.85*w;p.step+=w*(.27+.24*hit);p.hairWhip+=w*.62;
}
function kickFoot(ft,hip){
  if(!blade.active||blade.phase||ft.sgn<0||!['knee','heel'].includes(blade.move))return;
  const b=blade,kick=b.move==='heel',h=attackPulse(b.frame,b.contact,kick?.194:.13);
  const a=b.yaw+(kick?2.35*(1-2*bladeArc(b,b.frame)):0);
  const d=kick?.85:.47;
  ft.x=lerp(ft.x,hip[0]+Math.sin(a)*d,h);
  ft.z=lerp(ft.z,hip[2]+Math.cos(a)*d,h);
  ft.y=lerp(ft.y,hip[1]+(kick?.12:.31),h);
}
function duelWeapon(b,right,left,yaw,pitch,roll){
  const cs=b.cs;
  if(cs.id==='solar'){
    for(const hand of [right,left]){
      m4.trs(modelMat,...hand,pitch,yaw,roll,.19,.21,.19);
      drawMesh(MESH.boulder,modelMat,[.33,.06,.08],.21);
      m4.trs(modelMat,...hand,pitch,yaw,roll,.215,.17,.215);
      drawMesh(MESH.ring,modelMat,cs.col2,.95);
    }
  }else{
    const x=Math.sin(yaw)*Math.sin(pitch),z=Math.cos(yaw)*Math.sin(pitch),y=Math.cos(pitch);
    const at=d=>[right[0]+x*d,right[1]+y*d,right[2]+z*d];
    drawBoneSeg(at(-1.52),at(2.82),.083,.083,[.48,.31,.81],0,.012,.17);
    for(const [d,width,length] of [[2.98,.27,1.57],[-1.51,.14,.66],[2.33,.48,.19]]){
      m4.trs(modelMat,...at(d),pitch,yaw,0,width,length,width);
      drawMesh(MESH.crystal,modelMat,d===2.33?cs.col:cs.col2,.88);
    }
  }
}
function martialTrails(anchor,point,low){
  const b=blade;
  if(!b.active||b.phase||b.scene||!duelArt(b)||b.move==='fall')return;
  const t=b.frame,cs=b.cs,n=low?14:25;
  const spear=cs.id==='lance',riposte=b.move==='riposte';
  const round=['pole','hook','heel'].includes(b.move);
  const up=b.move==='knee'||b.move==='vault';
  const scale=b.targeted?clamp(Math.hypot(player.x-b.targeted.x,player.z-b.targeted.z)-b.targeted.rad*.54,1.2,4):2.3;
  const {sin,cos,PI}=Math;
  const u=t/b.duration,weight=smoothStep01(u/.29)*smoothStep01((1-u)/.4);
  const bright=riposte?[1,.94,.53]:cs.col2;
  const y=b.move==='heel'?1.62:1.23;
  anchor(player.x,player.y+y,player.z,b.yaw,1,weight,cs.col,bright);
  for(let j=0;j<(low?6:11)&&artCount+(n+2)*16<artVerts.length;j++){
    const f=j%3,dir=j%2?-1:1;
    for(let i=0;i<=n;i++){
      const v=i/n,tm=Math.max(0,t-(1-v)*.153),s=1-2*bladeArc(b,tm);
      const r=scale+.57-.07*j,ang=v*6.7+tm*19+j*2.4;
      let x,h,z;
      if(round){
        const a=s*(b.move==='heel'?2.54:1.93);
        x=sin(a)*r;z=cos(a)*r;h=(b.move==='hook'?.68:-.33)*sin(a)+.08*j-.19;
      }else if(up||riposte){
        const a=s*1.41;
        x=dir*(.16+(riposte?1.86:.34)*sin(a));h=-1.87*sin(a)+j*.052;z=cos(a)*r;
      }else{
        const d=spear?.16+.53*v:.49*(1-v)+.16;
        const next=b.echo&&t>(b.echo+b.contact)/2;
        x=(next?-.26:.26)+d*cos(ang);h=d*sin(ang)+.14;
        z=v*(scale+.59)*smoothStep01(t/b.contact);
      }
      point(i,n,x,h,z,j===0?.51:f?.059:.16,f?bright:cs.col);
    }
  }
}

// A fresh press in the gold window can interrupt a blade, never a spell.
function parryTarget(){
  if(blade.scene||!started||charStudioOpen||grimoireOpen||player.dashTimer>0||charging||pendingCasts.length||blade.phase||
     !player.grounded||AW_CINEMA.isActive()||AW_ZENITH.isSkillModalOpen())return null;
  return AW_ULTRA.getBosses().find(b=>b.state==='cleave'&&b.stateTimer>.24&&b.stateTimer<=.49&&
    Math.hypot(b.targetX-player.x,b.targetZ-player.z)<4.2&&canPhase(b));
}
function showParry(){
  const available=!!parryTarget();
  if(available===blade.canParry)return;
  blade.canParry=available;
  const btn=document.getElementById('btn-strike');
  btn.classList.toggle('guard',available);
  btn.textContent=available?'PARRY':'STRIKE';
}
function tryClash(){
  const foe=parryTarget();
  if(!foe)return false;
  const hz=AW_ULTRA.getBossHazards();
  for(let i=hz.length-1;i>=0;i--)if(hz[i].bossId===foe.id&&hz[i].mode==='slash')hz.splice(i,1);
  foe.state='recover';foe.stateTimer=1.24;foe.guardBreak=.68;foe.chain=0;
  const b=blade;
  Reprise.clear();
  b.next=0;b.active=false;b.loft=0;b.riposte=foe;b.infused=null;
  showParry();showBurstPrompt();
  player.castAnim=0;lockedEnemy=foe;
  const col=[1,.85,.32];
  spawnGPUBurst(player.x,player.y+1.6,player.z,col,26,13,27,.4,5,2,{kind:4,c2:[1,1,1]});
  spawnFloat(foe.x,foe.y+3,foe.z,'PARRY!','#ffe582',20);
  audio.combatCue('break',player,'reaver');AW_MASTERY.addUltCharge(10);
  triggerHitStop(.092,reduceCastMotion.matches?0:.24,0,0,0);
  return true;
}
function cutRig(b){
  const s=b.def.scale,t=b.stateTimer;
  const cut=b.state==='cleave',dive=b.state==='dive';
  const sign=b.chain===1?-1:1;
  const draw=cut?smoothStep01((b.wind-t)/.31)*smoothStep01(t/.23):0;
  const slice=cut?smoothStep01((.388-t)/.296):0;
  const stab=dive?smoothStep01((1.22-t)/.3)*smoothStep01(t/.24):0;
  const down=smoothStep01((.59-t)/.3);
  const leap=stab*(1-down),bow=stab*down;
  const death=b.state==='dying'?smoothStep01((2.6-b.deathTimer)/1.68):0;
  const broken=smoothStep01(b.staggerBreakTimer/.43);
  const recoil=Math.sin(Math.PI*(b.guardBreak||0)/.68);
  const rage=Math.sin(Math.PI*(b.surge||0)/.8);
  const flinch=Reprise.flinch(b)*(1-draw)*(1-death);
  const twist=sign*draw*(.94-1.93*slice)+.56*recoil-.67*death+.37*flinch*(b.impactSide||0);
  const stride=draw*Math.sin(Math.PI*slice);
  const lean=bow*.71-.44*recoil+.41*death+.25*stride-.22*rage+flinch*(b.impactDown?.33:-.27);
  const height=(leap*2.41-.48*bow-.25*stride+.17*rage-.15*broken)*s;
  return {draw,slice,sign,stab,down,death,broken,recoil,rage,twist,stride,lean,height};
}
function bossMantle(b,s,by,rootY,q,descent,land){
  const {sin,cos,PI}=Math,def=b.def,a=b.yaw+q.twist*.44;
  const knight=b.typeId==='rose_knight',sky=b.typeId==='sky_reaper';
  const fly=sky||b.typeId==='storm_archon'||b.typeId==='umbra_sovereign';
  const at=(r,y,f)=>[b.x+(r*cos(a)+f*sin(a))*s,by+y*s,b.z+(f*cos(a)-r*sin(a))*s];
  const part=(mesh,pos,pitch,yaw,roll,x,y,z,col,e)=>{
    m4.trs(modelMat,...pos,pitch,yaw,roll,x*s,y*s,z*s);
    drawMesh(mesh,modelMat,col,e,b.hitFlash);
  };
  const spread=q.rage+.7*descent+q.stab+.4*q.draw;
  const stride=b.state==='stalk'&&Math.hypot(b.vx,b.vz)>.3?sin(b.walkCycle):0;
  for(const side of [-1,1]){
    if(!fly){
      const front=side*(stride*.41+.51*q.draw*q.sign+.45*q.broken+.42*q.death);
      const hip=at(.36*side,-.35,0);
      const foot=at(side*(.5+.12*q.draw),0,front);
      foot[1]=rootY+s*(.14+Math.max(0,-side*stride)*.19);
      const knee=at(side*.57,0,front*.68+.31+.3*(q.broken+land));
      knee[1]=Math.max(foot[1]+s*.18,(hip[1]+foot[1])*.5);
      drawBoneSeg(hip,knee,.42*s,.41*s,def.bodyCol,b.hitFlash);
      drawBoneSeg(knee,foot,.47*s,.46*s,def.armorCol,b.hitFlash);
      part(MESH.box,foot,.06,a,0,.49,.31,.75,def.bodyCol,.11);
      part(MESH.crystal,knee,.46,a,0,.39,.53,.43,def.armorCol,.23);
    }else{
      for(let i=0;i<3;i++){
        const wing=.65+i*.42+.31*spread+.17*sin(simTime*4-i*.61)-.49*q.death;
        const span=1.04+.16*i+.23*spread;
        part(MESH.crystal,at(side*(.83+sin(wing)*span),.34+cos(wing)*span,-.74),-.35,a,-side*wing,.27,span*1.96,.23,i===1?def.armorCol:def.glowCol,.61);
      }
    }
    if(knight||sky){
      // Offset the cloth roots so a trailing hem follows the shoulders.
      for(let i=0;i<3;i++){
        const flare=.21+.25*spread+.13*sin(simTime*3.5+i*.83+side);
        const x=side*(.41+i*.19+flare*.34);
        part(MESH.box,at(x,-.25+.08*i,-.61-flare),flare,a-q.twist*.42,side*(.13+i*.09),.32,1.95-i*.19,.066,i===2?def.coreCol:def.bodyCol,.18);
      }
    }
    if(b.phase>=2||descent){
      const orbit=simTime*1.9+side*1.57,rad=1.55+spread*.44;
      part(MESH.crystal,at(rad*sin(orbit),.61+sin(orbit*2)*.42,rad*cos(orbit)),.55,a+orbit,side*.62,.14,.97,.14,def.glowCol,.95);
    }
  }
  if(knight||sky){
    part(MESH.box,at(0,.88,.45),.18,a,0,.67,.33,.22,def.armorCol,.23);
    part(MESH.crystal,at(0,1.58,.16),.19,a,0,.21,.91,.21,def.coreCol,.81);
  }
}
function bossWeapon(b,hand,s,side,sweep,reach,smash,q){
  const active=side===q.sign,def=b.def;
  if(!active&&b.typeId!=='rose_knight'&&b.typeId!=='sky_reaper')return;
  const a=b.yaw+side*((1.29-2.58*sweep)*reach+.47*(1-reach));
  const pitch=.48+reach*(.45+1.35*sweep)+.65*smash+q.stab*(2.23*q.down-.41)+.64*q.broken;
  const dir=[Math.sin(a)*Math.sin(pitch),Math.cos(pitch),Math.cos(a)*Math.sin(pitch)];
  const pt=d=>hand.map((v,i)=>v+s*d*dir[i]);
  const edge=(m,d,x,y,z,col,l)=>{
    m4.trs(modelMat,...pt(d),pitch,a,0,x*s,y*s,z*s);
    drawMesh(m,modelMat,col,l,b.hitFlash);
  };
  const heavy=b.typeId==='cinder_titan'||b.typeId==='frost_colossus';
  drawBoneSeg(pt(-.31),pt(heavy?1.35:.43),.12*s,.12*s,def.armorCol,b.hitFlash);
  edge(MESH.box,.32,.83,.095,.23,def.armorCol,.25);
  if(heavy){
    edge(MESH.boulder,1.54,.77,.67,.68,def.armorCol,.2);
    edge(MESH.box,1.54,1.36,.38,1.16,def.coreCol,.84);
  }else{
    edge(MESH.crystal,1.39,.39,2.49,.18,def.coreCol,.69);
    edge(MESH.crystal,1.68,.13,2.15,.21,def.glowCol,.93);
  }
}

// Context attacks only consume an earned opening. Both follow the world clock.
const mirrorHits=[.132,.304],eclipseHits=[.228,.409,.754];
function inReach(e,r){
  return !!e&&!(e.spawnAnim>.39)&&!e.dead&&e.state!=='dying'&&Math.abs(e.y-player.y)<4+e.rad&&
    Math.hypot(e.x-player.x,e.z-player.z)<=r+e.rad;
}
function breakTarget(){
  if(blade.scene||blade.phase||blade.infused||player.dashTimer>0||charging||pendingCasts.length||
    !started||charStudioOpen||grimoireOpen||AW_CINEMA.isActive()||AW_ZENITH.isSkillModalOpen())return null;
  const ready=e=>e?.def&&e.staggerBreakTimer>.84&&!e.verdictUsed&&inReach(e,4.9);
  return ready(lockedEnemy)?lockedEnemy:AW_ULTRA.getBosses().find(ready);
}
function counterTarget(){
  if(!AW_MASTERY.getDebugStats().counterReady)return null;
  if(inReach(lockedEnemy,11))return lockedEnemy;
  let target=null,best=11;
  for(const e of enemies.concat(AW_ULTRA.getBosses())){
    if(!inReach(e,best))continue;
    const d=Math.hypot(e.x-player.x,e.z-player.z)-e.rad;
    if(d<best){best=d;target=e}
  }
  return target;
}
function endScene(){
  if(!blade.scene)return;
  blade.scene=null;blade.active=false;
  document.body.classList.remove('scene-live');
}
function beginScene(e,heavy,follow=null){
  Reprise.clear();
  const b=blade,cs=AW_MASTERY.getStyle();
  const col=heavy?[1,.29,.07]:[.14,.63,1],edge=heavy?[1,.93,.5]:[.56,1,1];
  if(heavy)e.verdictUsed=true;
  else if(!follow)AW_MASTERY.takeCounter();
  const name=follow?follow.name:heavy?'Eclipse Verdict':'Mirror Fang';
  const yaw=Math.atan2(e.x-player.x,e.z-player.z);
  Object.assign(b,{age:0,frame:0,contact:heavy?.754:.304,duration:heavy?1.07:.528,move:heavy?'verdict':'mirror',
     active:true,cs,stage:0,name,label:name,targeted:e,final:heavy,focus:heavy?1.37:.87,
     next:0,buffer:false,step:0,confirmed:0,loft:0,rush:false,connected:false,
     special:false,echo:0,second:false,parried:true,riposte:null,usedRush:true,
     yaw,scene:{heavy,e,col,edge,hits:heavy?eclipseHits:mirrorHits,index:0,
       x:e.x,y:e.y+(e.def?1.84:.3),z:e.z,el:computeSpellStats(spellSlots[player.activeSlot]).el}});
  if(follow){
    b.duration=follow.duration;b.contact=follow.hits[0];b.move='reprise';
    b.focus=b.duration+.26;b.plunge=false;b.tide=false;
    Object.assign(b.scene,follow);
  }
  if(e.def)lockedEnemy=e;
  player.castAnim=0;player.yaw=yaw;
  const title=document.getElementById('scene-title');
  title.textContent=name;
  document.body.classList.add('scene-live');
  title.animate?.(reduceCastMotion.matches?[{opacity:.9},{opacity:1}]:
    [{opacity:0,transform:'translateX(-22px)'},{opacity:1,transform:'translateX(0)'}],{duration:130});
  audio.combatCue(follow?follow.cue:heavy?'draw':'vanish',player,cs.id);
  if(heavy)AW_ULTRA.spawnTerrainRing(e.x,e.z,5.1,edge,.78,1,.14);
  showBurstPrompt();showParry();
}
function sceneHit(b,p,last){
  const {e,heavy,el,x,y,z,col,edge}=p;
  const slam=last&&heavy;
  const dmg=Math.round((heavy?(last?69:14):(last?36:23))*b.cs.dmgMul);
  Reprise.react(e,p.index%2?-1:1,last?1:.57,slam);
  if(e.def)AW_ULTRA.damageBoss(e,dmg,el.id);
  else{
    applyDamage(e,dmg,el,{id:'none'},{id:'balanced'},player,false);
    if(!e.dead&&e.type!=='dummy'){
      e.stunTimer=Math.max(e.stunTimer,.56);
      e.atkTelegraph=e.strikeTime=0;
      e.vx*=.09;e.vz*=.09;
      e.vy=last?5.9:2.8;e.airY=Math.max(.08,e.airY||0);
    }
  }
  b.connected=true;b.power=1.65;b.kick=last?1:.55;
  b.last=e;b.previous=b.cs.id;
  if(last){
    AW_MASTERY.addUltCharge(8);
    b.confirmed=heavy?0:1;
    b.next=heavy?0:1.2;
    AW_MASTERY.updateDockUI();
  }
  spawnGPUBurst(x,y,z,col,slam?41:13,slam?16:9,33,.43,5,3,{kind:4,c2:edge});
  spawnMuzzleFlash(x,y,z,slam?2.77:1.15,edge,col,.107);
  if(slam){
    const h=getTerrainHeight(x,z)+.18;
    spawnShockwave(x,h,z,edge,7.1,.5);
    AW_ULTRA.spawnTerrainRing(x,z,6.63,col,.55,2,1);
    AW_ULTRA.emitStoneCollapseDust?.(x,h,z,1.32);
    AW_ULTRA.damageRuinsInRadius(x,h,z,5,44,18,el.id);
    b.rift={x,y:h,z,col,edge,age:0};
  }
  audio.combatCue(slam?'smash':last?'rend':'contact',e,b.cs.id);
  const k=reduceCastMotion.matches?0:slam?.45:last?.21:.08;
  triggerHitStop(slam?.103:last?.055:.026,k,k,0,k*.6);
}
function tickScene(b,dt){
  if(b.scene.art)return Reprise.tick(b,dt);
  const p=b.scene,e=p.e;
  if(p.index<p.hits.length){
    if(!inReach(e,p.heavy?5.4:11.5)||e.def&&!AW_ULTRA.getBosses().includes(e)||!e.def&&!enemies.includes(e)){
      endScene();return;
    }
    p.x=e.x;p.z=e.z;p.y=e.y+(e.def?1.84:.3);
    b.yaw=Math.atan2(e.x-player.x,e.z-player.z);
  }
  b.age+=dt;b.frame=b.age;
  if(p.index<p.hits.length&&b.age>=p.hits[p.index]){
    b.frame=p.hits[p.index++];
    sceneHit(b,p,p.index===p.hits.length);
  }
  if(b.age>=b.duration)endScene();
}
function scenePose(p,arms){
  if(blade.scene.art)return Reprise.pose(p,arms);
  const b=blade,t=b.frame,u=t/b.duration;
  const w=smoothStep01(u/.128)*smoothStep01((1-u)/.22);
  if(b.scene.heavy){
    const raise=smoothStep01((t-.16)/.36),drop=smoothStep01((t-.59)/.178);
    const height=raise*(1-drop),coil=1-raise;
    p.turn+=w*(1.17*coil-.63*drop);
    p.bank+=w*(.42*coil-.26*height);p.lean+=w*(.51*coil-.36*height+.88*drop);
    p.lift+=height*(reduceCastMotion.matches?.42:1.85);p.knee+=w*height*1.28;
    p.crouch+=w*(.33*coil+.38*drop);p.step+=w*(.25+.25*drop);
    const y=.98+1.18*height,z=.36+.41*drop;
    arms(w,.17,y,z,-.19,y-.13,z+.13,2.22-2.64*height+.12*drop,.33*coil);
  }else{
    const a=smoothStep01((t-.043)/.156),c=smoothStep01((t-.213)/.18),f=1-2*a+2*c;
    p.turn+=w*1.17*f;p.lean+=w*(.48-.31*c);p.bank+=w*.42*f;
    p.crouch+=w*.22;p.step+=w*.44;
    arms(w,.74*f,1.28+.56*f,.71,-.75*f,1.33-.57*f,.66,1.49+.77*f,1.06*f);
  }
  p.hairWhip+=w*.87;p.clothLift+=w*.94;
}
function sceneBlades(b,right,left,yaw,pitch,roll){
  if(b.scene.art)return Reprise.weapons(b,right,left,yaw,pitch,roll);
  if(!MESH.tideEdge)forgeSaber();
  const {edge,col,heavy}=b.scene;
  const w=heavy?1+1.32*smoothStep01((b.frame-.1)/.49)*smoothStep01((b.duration-b.frame)/.27):1.09;
  for(const hand of heavy?[right]:[right,left]){
    const dir=hand===right?1:-1;
    m4.trs(modelMat,...hand,pitch,yaw,-dir*roll,1,1,1);
    drawMesh(MESH.tideGrip,modelMat,edge,.58);
    m4.trs(modelMat,...hand,pitch,yaw,-dir*roll,w,w,w);
    drawMesh(MESH.tideEdge,modelMat,edge,.92);
    m4.trs(modelMat,...hand,pitch,yaw,-dir*roll,1.75*w,w,1.43*w);
    drawMesh(MESH.tideEdge,modelMat,col,.81,0,.32);
  }
}
// Camera-facing cross cuts, falling lances, and a ring of angular ground cracks.
function sceneArt(anchor,point,low){
  if(blade.scene?.art)return Reprise.trails(anchor,point,low);
  const b=blade,p=b.scene,m=b.rift;
  if(!p&&!m)return;
  const {sin,cos,PI}=Math,n=low?12:23;
  const room=()=>artCount+(n+2)*16<artVerts.length;
  if(p){
    const {x,y,z,col,edge,heavy}=p,t=b.frame;
    const d=Math.hypot(player.x-x,player.z-z);
    for(let j=0;j<2;j++){
      const age=t-p.hits[j],sgn=j?1:-1;
      if(age<-.18||age>.285)continue;
      const a=smoothStep01((age+.18)/.18),fade=smoothStep01((.285-age)/.2);
      const h=heavy?(1-a)*5.8:0;
      anchor(x,y+h,z,b.yaw,1,fade*a,col,edge);
      for(let k=0;k<(low?4:8)&&room();k++){
        const f=k%2;
        for(let i=0;i<=n;i++){
          const u=i/n,r=(u-.5)*7.7;
          const side=sgn*(r*.78+.083*k+(1-a)*2.5);
          const depth=-(1-a)*d-sin(PI*u)*1.54-.09*k;
          point(i,n,side,r*(heavy?-.96:.74)+k*.045,depth,k===0?.71:k===1?.24:.059,f?edge:col);
        }
      }
    }
    if(heavy){
      const rise=smoothStep01(t/.49),fall=smoothStep01((t-.596)/.158),fade=smoothStep01((1.06-t)/.29);
      anchor(x,y,z,b.yaw,1,rise*fade,col,edge);
      for(let j=0;j<(low?7:13)&&room();j++){
        const angle=j*2.4+t*5.4;
        for(let i=0;i<=n;i++){
          const f=i/n,a=angle+f*1.54,r=(2.87-.66*f)*(1-.9*fall);
          point(i,n,r*cos(a),-1.27+rise*(4.5+2.27*f)*(1-fall)+.59*f,r*sin(a),j%3?.09:.28,j%3?col:edge);
        }
      }
      if(t>.51)for(let k=0;k<(low?5:10)&&room();k++)for(let i=0;i<=n;i++){
        const v=i/n,a=(1-v)*1.61+fall*1.23;
        point(i,n,.107*(k-4),5.38*cos(a),-d+5.63*sin(a),k===0?.79:k===1?.28:.072,k%2?edge:col);
      }
    }else{
      anchor(player.x,player.y+1.31,player.z,b.yaw,1,smoothStep01(t/.12)*smoothStep01((.49-t)/.19),col,edge);
      for(let j=0;j<(low?5:10)&&room();j++)for(let i=0;i<=n;i++){
        const f=i/n,a=PI*f+2.4*j+t*7,r=.52+1.06*sin(PI*f);
        point(i,n,cos(a)*r,sin(a)*r,f*d,j%3?.08:.24,j%2?col:edge);
      }
    }
  }
  if(!m)return;
  const u=m.age/.67,k=1-.54*(1-u)**4;
  anchor(m.x,m.y,m.z,0,1,1-u,m.col,m.edge);
  for(let j=0;j<(low?13:24)&&room();j++){
    const a=j*2.4;
    for(let i=0;i<=n;i++){
      const f=i/n,r=k*f*(4.9+1.65*sin(j*7)),ang=a+.055*sin(14*f+j*3);
      const h=j%2?.19+4.16*sin(PI*f)*(1-u):.13;
      point(i,n,r*cos(ang),h,r*sin(ang),j%2?.29:.49*(1-f),j%2?m.edge:m.col);
    }
  }
}
