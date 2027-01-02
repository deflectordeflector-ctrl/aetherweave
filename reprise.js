'use strict';
// One close-range follow-up per confirmed cast. No timers outside the simulation.
const Reprise=(()=>{
  const {sin,cos,atan2,hypot,PI}=Math,TAU=2*PI;
  const finishers={
    arsenal:{name:'Crown Splitter',hits:[.344,.563],damage:[15,32],duration:.92,cue:'draw'},
    titan_fist:{name:'Sky Anvil',hits:[.473],damage:[53],duration:.908,cue:'cleave'},
    twin_koi:{name:'Riptide Waltz',hits:[.326,.526,.768],damage:[11,13,23],duration:1.092,cue:'vanish'},
    red_sun:{name:'Dusk Divide',hits:[.407,.736],damage:[12,41],duration:1.096,cue:'draw'}
  };
  const interval=1.28;
  let offer=null;
  function clear(){
    if(!offer)return;
    offer=null;
    document.body.classList.remove('link-open');
  }
  function eligible(e,range=8.6){
    // The player can follow a launched enemy through the apex. Measure
    // elevation against its feet, retaining the ledge and range limits.
    return !!e&&!e.dead&&e.state!=='dying'&&!(e.spawnAnim>.39)&&
      Math.abs(e.y-(e.airY||0)-player.y)<4+e.rad&&
      Math.abs(e.y-player.y)<6.5+e.rad&&
      hypot(e.x-player.x,e.z-player.z)<=range+e.rad&&
      (e.def?AW_ULTRA.getBosses():enemies).includes(e);
  }
  function arm(a,e){
    if(a.cut||a.sequence!==player.castSequence||blade.active||charging||
       !player.grounded||player.dashTimer>0||AW_CINEMA.isActive())return;
    const spec=finishers[a.id];
    offer={a,e,left:interval};
    const title=document.getElementById('scene-title');
    title.textContent=(isTouchDevice?'STRIKE':'J')+'  ·  '+spec.name;
    title.style.setProperty('--left','1');
    document.body.style.setProperty('--link',Celestial.arts[a.id].color);
    document.body.classList.add('link-open');
  }
  function update(dt){
    if(!offer)return;
    const {a,e}=offer;
    offer.left-=dt;
    if(offer.left<=0||!eligible(e)||player.castSequence!==a.sequence||
       !player.grounded||blade.active||charging||player.dashTimer>0)return clear();
    document.getElementById('scene-title').style.setProperty('--left',String(offer.left/interval));
  }
  // Keep a tap just before the last impact. A miss still plays the ordinary attack.
  function buffering(){
    const a=liveTechniques.at(-1);
    return !!a&&!a.cut&&a.sequence===player.castSequence&&a.age<a.lastHit&&a.lastHit-a.age<.19;
  }
  function begin(){
    const {a,e}=offer;
    a.cut=true;a.cine=0;
    const spec=finishers[a.id];
    beginScene(e,false,{...spec,art:a.id,col:a.st.rgb,edge:a.st.rgb2,el:a.st.el,
      approach:clamp(hypot(e.x-player.x,e.z-player.z)-e.rad-1.08,0,7.6),
      traveled:0,drift:0,view:1,level:0,marks:[],ghostAt:.085,
      shot:simTime-a.shotTime<.09?a.shot:null});
  }
  const ease=(t,a,b)=>smoothStep01((t-a)/(b-a));
  const pulse=(t,hit,d)=>1-smoothStep01(Math.abs(t-hit)/d);
  // Called just before the world collision pass. Never cross a target, even
  // if it runs toward the player. Drift on a tangent only during the waltz.
  function advance(b,dt){
    const p=b.scene,e=p.e;
    if(e.dead||e.state==='dying')return;
    const dx=e.x-player.x,dz=e.z-player.z,d=hypot(dx,dz);
    if(d<.02)return;
    const reach=p.approach*ease(b.age,.019,b.contact-.035);
    const step=Math.max(0,Math.min(dt*27,reach-p.traveled,d-e.rad-1.05));
    const orbit=p.art==='twin_koi'?1.48*ease(b.age,.215,.823):0;
    const angle=clamp(orbit-p.drift,0,dt*9/d);
    p.drift+=angle;p.traveled+=step;
    b.yaw=atan2(dx,dz)+angle;
    player.x=e.x-sin(b.yaw)*(d-step);
    player.z=e.z-cos(b.yaw)*(d-step);
  }
  function react(e,side,strength,down){
    e.recoilSide=e.impactSide=side;
    e.impactStart=simTime;e.impactPower=strength;e.impactDown=down;
  }
  // Fast compression with a softer rebound. Does not move the hurtbox.
  function flinch(e){
    if(e.impactStart==null||reduceCastMotion.matches)return 0;
    const t=simTime-e.impactStart;
    if(t<0||t>.41)return 0;
    return e.impactPower*(pulse(t,.066,.145)-.28*pulse(t,.25,.16));
  }
  function impact(b,p,i){
    const {e,art,col,edge,el,x,y,z}=p,last=i===p.hits.length-1;
    const crush=art==='titan_fist',draw=art==='red_sun',koi=art==='twin_koi';
    const side=i%2?-1:1,damage=Math.round(p.damage[i]*b.cs.dmgMul);
    react(e,side,last?1.14:.55,crush);
    if(e.def)AW_ULTRA.damageBoss(e,damage,el.id);
    else{
      applyDamage(e,damage,el,{id:'none'},{id:'balanced'},player,false);
      if(e.type!=='dummy'&&!e.dead){
        const force=last?(crush?1.3:koi?4.5:9):0;
        e.vx=sin(b.yaw)*force;e.vz=cos(b.yaw)*force;
        e.atkTelegraph=e.strikeTime=0;e.stunTimer=Math.max(e.stunTimer,last?.54:.39);
        e.vy=crush?-23:last?(koi?10:5):1.1;
        e.airY=Math.max(.06,e.airY||0);
      }
    }
    p.marks.push({x,y,z,yaw:b.yaw,time:b.frame,side,last});
    b.last=e;b.connected=true;b.previous=b.cs.id;b.kick=last?1:.46;
    spawnGPUBurst(x,y,z,col,last?32:13,last?15:10,27,.36,6,3,{kind:4,c2:edge});
    spawnMuzzleFlash(x,y,z,last?1.99:.93,edge,col,.094);
    if(last){
      const ground=getTerrainHeight(x,z)+.17;
      spawnShockwave(x,ground,z,col,crush?5.7:3.93,.43);
      if(crush){
        AW_ULTRA.emitStoneCollapseDust?.(x,ground,z,1.3);
        AW_ULTRA.damageRuinsInRadius(x,ground,z,4,40,16,el.id);
      }
      if(koi)audio.playSplash(.77,x,y,z);
      b.power=1.65;b.next=1.27;b.confirmed=1;
      AW_MASTERY.addUltCharge(5);AW_MASTERY.updateDockUI();
    }
    audio.combatCue(last?(draw||art==='arsenal'?'rend':'smash'):'contact',e,crush?'solar':koi?'tide':'lance');
    const k=reduceCastMotion.matches?0:last?.26:.084;
    triggerHitStop(last?(crush?.085:.062):.026,k,k*.69,0,k*.63);
  }
  function tick(b,dt){
    const p=b.scene,{e,hits}=p;
    if(dragPtrId!==null)p.view=Math.max(0,p.view-dt*7);
    b.age+=dt;b.frame=b.age;
    if(b.age>p.ghostAt&&b.age<b.contact-.02&&!reduceCastMotion.matches){
      if(p.traveled>.3||p.art==='titan_fist')AW_ULTRA.spawnDashGhost(p.col,.19);
      p.ghostAt=b.age+(qualityLevel==='low'?.13:.077);
    }
    if(p.index<hits.length){
      if(!eligible(e))return endScene();
      p.x=e.x;p.y=e.y+(e.def?1.72:.34);p.z=e.z;
      b.yaw=atan2(e.x-player.x,e.z-player.z);
      p.level=clamp(p.y-player.y-1.41,0,3.8);
      if(b.age>=hits[p.index]){
        // A collision that blocked the approach can turn a swing into a miss.
        if(!eligible(e,3.28))return endScene();
        b.frame=hits[p.index];
        impact(b,p,p.index);
        p.index++;
      }
    }
    if(b.age>=b.duration)endScene();
  }
  // Pose, weapon and trails sample the same simulation frame, including hit-stop.
  function pose(p,arms){
    const b=blade,s=b.scene,t=b.frame,u=t/b.duration;
    const w=ease(t,0,.092)*(1-ease(u,.76,1));
    const motion=reduceCastMotion.matches?.21:1;
    const run=pulse(t,.22,.21);
    p.hairWhip+=motion*w*(.46+.53*run);
    p.clothLift+=motion*w*(.68+.57*run);
    if(s.art==='arsenal'){
      const open=ease(t,.235,.43),cross=ease(t,.465,.654);
      const sweep=1-2*open+2*cross,spread=sin(PI*open)+sin(PI*cross);
      p.turn+=w*(.78*sweep-.13);p.bank+=motion*w*.28*sweep;
      p.lean+=w*(.41-.59*open+.63*cross);
      p.lift+=motion*w*(.45+s.level)*pulse(t,.438,.28);
      p.step+=.42*w;p.knee+=motion*w*.76*open;
      const reach=.45+.63*spread,arm=.91-1.37*sweep;
      arms(w,arm,1.43+.58*sweep,reach,-arm,1.34-.55*sweep,reach-.18,1.51+.37*sweep,-1.26*sweep);
    }else if(s.art==='titan_fist'){
      const jump=ease(t,.058,.337),land=ease(t,.419,.594),slam=ease(t,.325,.532);
      const apex=jump*(1-land),up=jump*(1-slam);
      p.lift+=motion*w*(1.04+s.level*.84)*apex;
      p.knee+=w*(1.27*apex);p.step+=w*.33;
      p.turn+=w*(.46-.67*slam);p.bank+=w*.15*jump;
      p.crouch+=w*(.32*(1-jump)+.31*land);
      p.lean+=w*(.47-.97*jump+1.32*slam);
      const h=1.22+1.01*up-.37*slam,f=.34+.64*slam;
      arms(w,.14,h,f,-.19,h-.13,f-.08,.51-1.16*jump+2.77*slam,.12-.13*jump);
    }else if(s.art==='twin_koi'){
      const cycle=ease(t,.144,.892),angle=TAU*1.5*cycle;
      // Two full rotations, with a planted step on each contact.
      const turn=TAU*(ease(t,.165,.514)+ease(t,.514,.958));
      p.turn+=reduceCastMotion.matches?.44*w*cos(angle):turn;
      p.bank+=motion*w*.42*sin(angle);p.knee+=.79*w;
      p.lift+=motion*w*(.61+s.level*.8)*sin(PI*cycle);
      p.lean+=w*(.26+.19*cos(angle));p.step+=.29*w;
      const h=.71*cos(angle);
      arms(w,.96,1.43+h,.54,-.98,1.46-h,.48,1.59+.61*cos(angle),1.09);
    }else{
      const draw=ease(t,.326,.466),sheathe=ease(t,.602,.766);
      p.turn+=w*(.99-2.06*draw+1.42*sheathe);
      p.lean+=w*(.47-.38*draw+.28*sheathe);
      p.crouch+=w*(.3-.25*draw+.16*sheathe);
      p.bank+=w*motion*(.26-.54*draw+.29*sheathe);p.step+=.49*w;
      const edge=draw-sheathe;
      arms(w,-.48+1.58*edge,1.05+.43*edge,.39+.56*edge,-.61,1,.26,
        1.59+.28*edge,-1.5+2.85*edge);
    }
  }
  // Store short world-space paths of the physical weapon tips. Repeated
  // rendering of one frozen contact frame must not erase the trail.
  function trace(s,i,hand,len){
    const paths=s.paths||(s.paths=[[],[]]),path=paths[i],t=blade.frame;
    if(path.length&&path.at(-1).t===t)return;
    const x=hand[0]+modelMat[4]*len,y=hand[1]+modelMat[5]*len,z=hand[2]+modelMat[6]*len;
    path.push({x,y,z,t});
    while(path.length>16||t-path[0].t>.164)path.shift();
  }
  function weapons(b,right,left,yaw,pitch,roll){
    if(!MESH.tideEdge)forgeSaber();
    const s=b.scene,{col,edge,art}=s,t=b.frame;
    const w=.25+.75*ease(t,0,.115)*(1-ease(t,b.duration-.17,b.duration));
    const ink=[.085,.052,.14];
    function put(mesh,at,rot,sc,c,em){
      m4.trs(modelMat,...at,...rot,...sc);
      drawMesh(mesh,modelMat,c,em);
    }
    if(art==='titan_fist'){
      // The head, cheeks and spikes stay rigidly attached to the long haft.
      const grip=right.map((x,i)=>(x+left[i])*.5);
      const rot=[pitch,b.yaw,-roll],len=2.14*w;
      put(MESH.box,grip,rot,[.15,1,.15],edge,.71);
      trace(s,0,grip,len);
      const axes=Array.from(modelMat);
      function mount(m,x,y,z,sc,c,light){
        const at=grip.map((v,i)=>v+w*(axes[i]*x/.15+axes[i+4]*y+axes[i+8]*z/.15));
        put(m,at,rot,sc.map(n=>w*n),c,light);
      }
      mount(MESH.box,0,.93,0,[.146,2.74,.15],ink,.25);
      mount(MESH.box,0,2.14,0,[1.13,1.12,2.05],ink,.19);
      for(const dir of [-1,1]){
        mount(MESH.box,0,2.14,dir*.79,[1.22,1.24,.17],col,.79);
        mount(MESH.box,0,2.14,dir*1.13,[1.35,1.31,.26],ink,.2);
        mount(MESH.box,0,2.14,dir*1.29,[1.19,1.15,.12],edge,.93);
        mount(MESH.crystal,dir*.59,2.14,0,[.36,1.24,.78],col,.86);
        mount(MESH.crystal,dir*.69,2.14,0,[.32,.71,.48],edge,.98);
      }
      return;
    }
    const draw=art==='red_sun',koi=art==='twin_koi';
    if(draw){
      const exposed=ease(t,.304,.387)-ease(t,.679,.751);
      put(MESH.box,left,[1.62,yaw-.23,1.43],[.18,1.73,.19],ink,.15);
      put(MESH.ring,left,[1.62,yaw-.23,1.43],[.19,.32,.19],edge,.89);
      put(MESH.tideGrip,right,[pitch,yaw,-roll],[1,1,1],edge,.31);
      if(exposed>.01){
        put(MESH.tideEdge,right,[pitch,yaw,-roll],[1.82,1.68*exposed,1.26],col,1);
        trace(s,0,right,2.34);
        put(MESH.tideEdge,right,[pitch,yaw,-roll],[.93,1.71*exposed,1.41],edge,1.16);
      }
      return;
    }
    for(const dir of [-1,1]){
      const hand=dir>0?right:left,rot=[dir>0?pitch:PI-pitch,yaw,-dir*roll];
      put(MESH.tideGrip,hand,rot,[1,1,1],edge,.45);
      put(MESH.tideEdge,hand,rot,[1.47,w*1.28,1.42],dir>0?col:edge,1);
      trace(s,dir>0?0:1,hand,2.36);
      put(MESH.tideEdge,hand,rot,[.89,w*1.31,1.53],dir>0?edge:col,.91);
      if(koi)continue;
      // A fan of six blades opens behind the shoulders, then folds inward.
      const fold=ease(t,.4,.64),fan=w*(1-fold);
      if(fan<.02)continue;
      for(let j=0;j<3;j++){
        const x=dir*(.31+.13*j),z=-.44-.17*j;
        const fanYaw=b.yaw+.67;
        const point=[player.x+x*cos(fanYaw)+z*sin(fanYaw),player.y+1.56+.09*j,player.z+z*cos(fanYaw)-x*sin(fanYaw)];
        put(MESH.tideEdge,point,[-.18+fold*1.94,fanYaw,-dir*(.33+j*.45)],
          [fan*1.49,fan*(1.28-.17*j),fan],j===1?col:edge,.94);
      }
    }
  }
  function trails(anchor,point,low){
    const b=blade,p=b.scene,t=b.frame,{art,col,edge,x,y,z}=p;
    const n=low?15:27,white=[1,.98,.91];
    const fade=1-ease(t,b.duration-.22,b.duration);
    const set=(px,py,pz,yaw,k)=>anchor(px,py,pz,yaw,1,k*fade,col,edge);
    function line(fn,width,tint){
      if(width<.002||artCount+(n+2)*16>=artVerts.length)return;
      for(let j=0;j<=n;j++)point(j,n,...fn(j/n),width,tint);
    }
    const titan=art==='titan_fist',koi=art==='twin_koi',sun=art==='red_sun';
    for(const [j,path] of (p.paths||[]).entries()){
      if(path.length<2||t-path.at(-1).t>.14)continue;
      const m=path.length-1;
      set(0,0,0,0,1-ease(t-path[m].t,0,.14));
      for(let k=0;k<2;k++)line(v=>{
        const u=v*m,i=Math.min(m-1,Math.floor(u)),a=path[i],b=path[i+1];
        return [lerp(a.x,b.x,u-i),lerp(a.y,b.y,u-i),lerp(a.z,b.z,u-i)];
      },k?.068:titan?.58:koi?.16:.22,k?white:j?edge:col);
    }
    const ground=getTerrainHeight(x,z)+.13;
    if(titan){
      // Compression seal pulls inward as the hammer rises, then fractures.
      const u=ease(t,0,.47),shock=ease(t,.473,.804);
      set(x,ground,z,b.yaw,u);
      for(let j=0;j<6;j++)line(v=>{
        const a=(j+v*.91)*TAU/6,r=3.18-2.25*u+shock*4.46+.58*sin(PI*v);
        return [r*cos(a),.09+.38*(1-u)*sin(PI*v),r*sin(a)];
      },.135*(1-shock),edge);
      if(shock>0)for(let j=0;j<(low?7:14);j++)line(v=>{
        const a=j*2.4+.09*sin(v*21+j),r=v*shock*(4.26+sin(j));
        return [r*cos(a),.06+sin(v*PI)*(1-shock)*(2.7+sin(j)),r*sin(a)];
      },j%3?.119:.24,j%2?col:edge);
    }else if(koi){
      const spin=ease(t,.04,.946);
      set(player.x,player.y+1.23+p.level*.54,player.z,b.yaw,sin(PI*spin));
      for(const side of [-1,1])for(let j=0;j<(low?3:6);j++)line(v=>{
        const theta=(spin*1.87-.81*v)*TAU+.09*j;
        const r=1.63+1.52*sin(v*PI)+.12*j;
        return [side*r*cos(theta),side*(1.08*cos(theta+.25)+v*.85)+.12*j,r*sin(theta)*side];
      },j===0?.28:j===1?.079:.037,j===1?white:side===1?col:edge);
    }else if(sun){
      // Two halves of a solar seal hang still until the blade clicks home.
      const split=ease(t,.722,.949),lit=ease(t,.084,.369);
      set(x,y,z,b.yaw+.66,lit);
      for(const dir of [-1,1])for(let j=0;j<(low?2:5);j++)line(v=>{
        const h=v*PI,r=(1.74+.14*j+.22*sin(PI*v*3))*lit;
        return [dir*(r*cos(h)+split*1.16),dir*(r*sin(h)+.81*split),dir*.23*j];
      },j===0?.31:.069,j%3?col:edge);
      const cut=ease(t,.357,.418)*(1-ease(t,.744,.94));
      line(v=>[(v-.5)*12*cut,.09*(v-.5),0],.19*cut,white);
      if(split>0)for(let j=0;j<(low?6:12);j++)line(v=>{
        const h=TAU*j/12,r=split*(.76+v*4.31);
        return [r*cos(h),r*sin(h),.53*sin(j)*v];
      },.24*(1-split),j%2?edge:col);
    }else{
      set(x,y,z,b.yaw+.57,ease(t,0,.25));
      for(const side of [-1,1]){
        const hit=p.hits[side===1?0:1],u=ease(t,hit-.1,hit+.046);
        for(let k=0;k<3;k++)line(v=>{
          const a=(v*u-.5)*6.73;
          return [a,side*a*.77+.08*k,.48*sin(PI*v)];
        },u*(k===0?.38:.09)*(1-ease(t,hit+.17,hit+.39)),k?white:col);
      }
    }
    for(const m of p.marks){
      const age=t-m.time,u=ease(age,0,.247);
      if(u>=1)continue;
      set(m.x,m.y,m.z,m.yaw+.63,1-u);
      const count=low?6:m.last?15:9;
      for(let i=0;i<count;i++)line(v=>{
        const a=i*TAU/count+.26*m.side,r=(.26+u+.94*v)*(.92+.56*sin(i*17));
        return [r*cos(a),r*sin(a),r*cos(i*3)*.54];
      },i%3?.082:.18,i%2?edge:white);
    }
  }
  function camera(ex,ey,ez,tx,ty,tz,aspect){
    const b=blade,p=b.scene,t=b.frame;
    if(reduceCastMotion.matches||charStudioOpen||grimoireOpen||AW_CINEMA.isActive())return null;
    const approach=ease(t,0,.253);
    const k=p.view*approach*(1-ease(t,b.duration-.295,b.duration));
    if(p.shot&&approach<1){
      // Start at the outgoing spell camera, even if the spell is now gone.
      [ex,ey,ez,tx,ty,tz]=[ex,ey,ez,tx,ty,tz].map((v,i)=>lerp(v,p.shot[i],p.view));
    }
    if(k<=0)return null;
    const titan=p.art==='titan_fist',sun=p.art==='red_sun';
    const d=hypot(player.x-p.x,player.z-p.z),wide=aspect>1.15;
    const arc=p.art==='twin_koi'?.97-.26*ease(t,.32,.81):1.19+.14*ease(t,.22,.75);
    const theta=b.yaw+PI+(wide?arc:.42);
    const r=(wide?(titan?7.96:6.7):9.65)+.49*d+.31*p.level-.48*b.kick;
    const x=lerp(player.x,p.x,.48),z=lerp(player.z,p.z,.48);
    const y=player.y+1.43+.56*p.level+(titan?.91*pulse(t,.287,.276):0);
    const h=titan?1.09+3.79*ease(t,.372,.737):sun?1.41:3.18+.87*sin(t*5.87);
    const ox=lerp(ex,x+r*sin(theta),k),oz=lerp(ez,z+r*cos(theta),k);
    return [ox,Math.max(getTerrainHeight(ox,oz)+1,lerp(ey,player.y+h,k)),oz,
      lerp(tx,x,k),lerp(ty,y,k),lerp(tz,z,k)];
  }
  return {arm,clear,update,ready:()=>!!offer,eligible,buffering,begin,tick,advance,
          pose,weapons,trails,camera,react,flinch};
})();
