'use strict';
// Keep a single clock for rig, summoned geometry, trajectories and hit tests.
const Celestial=(()=>{
  const {sin,cos,PI,hypot,atan2}=Math,TAU=2*PI;
  const arts={
    arsenal:{name:'Sevenfold Arsenal',icon:'⚔',el:'light',form:'bolt',color:'#fac24d',glow:'#fff6bd',
      mana:27,cd:3.1,damage:91,radius:3,life:1.48,cue:.24,desc:'Summon a fan of seven blades. Each tracks your marked foe.',
      path:'M24 3L20 25L24 32L28 25ZM24 32V45M15 32H33M14 28L4 10L6 24ZM34 28L44 10L42 24Z'},
    titan_fist:{name:'Titan Knuckle',icon:'✊',el:'earth',form:'meteor',color:'#ff7434',glow:'#ffed82',
      mana:21,cd:2.15,damage:78,radius:4.35,life:1.16,cue:.265,desc:'Punch through the ground and launch nearby enemies for an aerial follow-up.',
      path:'M12 42L9 32L4 21L8 17L16 23V8H22V19V4H28V19V7H34V20V12H40V29L35 42ZM13 34H35M16 23H28L22 30'},
    twin_koi:{name:'Twin Koi',icon:'☯',el:'water',form:'spiral',color:'#16b7ff',glow:'#ffae55',
      mana:24,cd:3.3,damage:74,radius:6.2,life:1.77,cue:.23,desc:'Two spirits spiral around a target, draw enemies together and erupt in a geyser.',
      path:'M24 4C48 4 41 26 27 24C8 21 12 44 24 44C0 44 7 22 21 24C40 27 36 4 24 4ZM17 9L9 6L11 15M31 39L39 42L37 33M24 13H26M22 35H24'},
    red_sun:{name:'Crimson Sun',icon:'◉',el:'ember',form:'orb',color:'#fd315e',glow:'#ffcb61',
      mana:34,cd:5.1,damage:116,radius:5.25,life:1.87,cue:.28,desc:'Hang a burning sun above the target. A pillar of fire strikes three times.',
      path:'M5 22A19 19 0 0 1 43 22ZM11 18A13 13 0 0 1 37 18ZM20 25L24 44L28 25M4 31L16 29M44 31L32 29'}
  };
  const times={arsenal:[.56,.67,.78,.89,1,1.11,1.22],titan_fist:[.386],twin_koi:[.77,1.28],red_sun:[.895,1.115,1.335]};
  const has=id=>Object.prototype.hasOwnProperty.call(arts,id);
  const ease=(x,start,end)=>smoothStep01((x-start)/(end-start));
  const alive=e=>e&&!e.dead&&e.state!=='dying'&&!(e.spawnAnim>.39);
  function pose(p){
    const w=p.weight,d=p.drive,t=p.post,rest=1-d,release=w*d;
    const spring=sin(PI*ease(t,0,.49)),swing=sin(PI*d);
    const move=reduceCastMotion.matches?0:1;
    if(p.art==='arsenal'){
      // A conductor's backhand flick from an overhead guard.
      p.turn=w*(1.07-1.85*d+.57*spring);
      p.gripU=lerp(p.gripU,2.04-.63*d,w);p.gripR=lerp(p.gripR,.62-1.2*d,w);
      p.leftF=lerp(p.leftF,1.01*d-.39,w);p.leftU+=.33*w;
      p.staffRoll=w*(1.64-2.69*d);p.staffPitch+=.53*release;
      p.step=.39*release;p.bank-=.24*release;p.lean+=.17*release;
    }else if(p.art==='titan_fist'){
      // Brace low, plant the staff, then throw the empty hand upward.
      p.crouch=.38*rest*w+.19*spring;p.turn=w*(-1.03+1.63*d);
      p.staffPitch=.18*w;p.gripR=.86*w;p.gripU=1.25-.47*rest*w;
      p.leftU=lerp(p.leftU,.75+1.58*d,w);p.leftR=lerp(p.leftR,-.41,w);
      p.leftF=lerp(p.leftF,-.21+.71*d,w);p.lean=w*(.47-.79*d);
      p.knee=release;p.step=.4*w;p.lift+=.39*move*spring;p.headPitch-=.27*release;
    }else if(p.art==='twin_koi'){
      const a=TAU*(.48*d+.52*ease(t,0,.81));
      p.turn+=move*a;p.bank+=.33*w*cos(a);p.lift+=move*w*(.36+.27*spring);
      p.gripU=1.44+.61*w*sin(a);p.leftU=1.48-.61*w*sin(a);
      p.leftR=-.95*w;p.gripR=.95*w;p.staffRoll=1.56*w;
      p.knee=.91*w;p.side=.21*w*cos(a);
    }else if(p.art==='red_sun'){
      // Float with raised palms, hold at the apex, drive both hands down.
      const down=ease(t,.26,.69);
      p.turn*=.24;p.lift=move*w*(.58+1.05*d)*(1-down);
      p.knee=.77*w;p.headPitch=w*(-.39+.75*down);p.staffRoll=w*1.49;
      p.gripR=.73*w;p.leftR=-.74*w;p.leftU=p.gripU=lerp(1.31,2.26-1.41*down,w);
      p.lean=w*(-.24+.96*down);p.crouch=.32*down*w;
    }else return;
    p.hairWhip+=w*(.29+.53*swing);p.clothLift+=.41*release+.31*w*swing;
  }
  function launch(a,target){
    a.mark=target;a.oy=player.y+1.36;
    a.yaw=atan2(a.x-a.ox,a.z-a.oz);a.dx=sin(a.yaw);a.dz=cos(a.yaw);
    a.d=hypot(a.x-a.ox,a.z-a.oz);a.cy=a.y;
    audio.combatCue(a.id==='titan_fist'?'cleave':'draw',player,'lance');
  }
  function pulse(a,i){
    const {id,x,y,z,st,radius:r}=a,final=i===times[id].length-1;
    const scale=id==='arsenal'?1/7:id==='twin_koi'?i?.72:.28:id==='red_sun'?final?.5:.25:1;
    const force=id==='titan_fist';
    let struck=0;
    for(const e of enemies.concat(AW_ULTRA.getBosses())){
      if(!alive(e)||hypot(e.x-x,e.z-z)>r+e.rad||Math.abs(e.y-y)>5+e.rad)continue;
      if(id==='arsenal'&&alive(a.mark)&&e!==a.mark)continue;
      techniqueHit(a,e,Math.round(a.dmg*scale));struck++;
      if(!alive(e)||e.def||e.type==='dummy')continue;
      if(force||id==='twin_koi'&&final){
        e.vx*=.17;e.vz*=.17;e.airY=Math.max(.1,e.airY||0);
        e.vy=force?14.7:8.1;e.stunTimer=Math.max(e.stunTimer,force?.85:.42);e.atkTelegraph=0;
      }else if(id==='arsenal'){e.vx*=.3;e.vz*=.3}
      else if(id==='red_sun'){e.hitStagger=1;e.hitDirX=a.dx;e.hitDirZ=a.dz}
    }
    spawnMuzzleFlash(x,a.cy,z,final?2.21:.91,st.rgb2,st.rgb,.119);
    if(id!=='arsenal'||final)spawnShockwave(x,y-.73,z,st.rgb,r*(final?1.18:.68),.42);
    if(final){
      AW_ULTRA.spawnTerrainRing(x,z,r,st.rgb2,.56,2,1);
      spawnGPUBurst(x,y,z,st.rgb,30,14,36,.56,8,4,{kind:4,c2:st.rgb2});
      if(force){
        AW_ULTRA.emitStoneCollapseDust?.(x,y-.78,z,1.41);
        AW_ULTRA.damageRuinsInRadius(x,y,z,r,42,18,st.el.id);
      }
      if(id==='twin_koi')audio.playSplash(.87,x,y,z);
      if(struck&&!reduceCastMotion.matches)triggerHitStop(force?.069:.043,.25,.17,0,.12);
    }
    audio.combatCue(final?'smash':id==='arsenal'?'slice':'contact',a,force?'solar':id==='twin_koi'?'tide':'lance');
  }
  function tick(a,dt){
    const hits=times[a.id],e=a.mark;
    if(a.id==='arsenal'&&a.beat<hits.length&&alive(e)&&hypot(e.x-a.ox,e.z-a.oz)<33){
      a.x=e.x;a.z=e.z;a.y=getTerrainHeight(e.x,e.z)+1;
      a.cy=e.y+(e.def?1.96:.28);a.d=hypot(a.x-a.ox,a.z-a.oz);
      a.yaw=atan2(a.x-a.ox,a.z-a.oz);a.dx=sin(a.yaw);a.dz=cos(a.yaw);
    }
    if(a.id==='twin_koi'&&a.age>.31&&a.age<1.28){
      for(const mob of enemies){
        if(!alive(mob)||mob.type==='dummy'||hypot(mob.x-a.x,mob.z-a.z)>a.radius+mob.rad||Math.abs(mob.y-a.y)>5)continue;
        const drag=1-Math.exp(-13*dt);
        mob.vx=lerp(mob.vx,(a.x-mob.x)*4.9,drag);mob.vz=lerp(mob.vz,(a.z-mob.z)*4.9,drag);
        mob.stunTimer=Math.max(mob.stunTimer,.14);
      }
    }
    while(a.beat<hits.length&&a.age>=hits[a.beat])pulse(a,a.beat++);
  }
  // Local coordinates use the line from the launch point to the target.
  function sword(a,j,t){
    const theta=(j-3)*.457,delay=times.arsenal[j]-.36;
    const u=ease(t,delay,delay+.36),h=sin(PI*u);
    const spread=2.84+.39*h;
    return [sin(theta)*spread*(1-u),lerp(a.oy-a.y+.48+cos(theta)*2.29,a.cy-a.y,u)+1.46*h,
      (-a.d-.61)*(1-u)+.44*u];
  }
  function fish(a,j,t){
    const race=ease(t,.04,.76),rise=ease(t,.94,1.29),theta=TAU*t*.98+PI*j;
    const r=(1.16+1.95*race)*(1-.97*rise);
    return [r*cos(theta),lerp(a.oy-a.y,.45,race)+.81*sin(theta)+3.35*rise,
      -a.d*(1-race)+r*sin(theta)*race];
  }
  function sun(t){return 3.53+1.05*ease(t,.1,.65)-.71*ease(t,.77,.94)}
  const dark=[.08,.025,.13],gold=[1,.71,.22],white=[.99,.95,.94];
  function bodies(){
    for(const a of liveTechniques){
      const t=a.age,k=ease(t,0,.19)*(1-ease(t,a.life-.24,a.life));
      if(k<.008)continue;
      const {rgb:c,rgb2:g}=a.st;
      const dx=sin(a.yaw),dz=cos(a.yaw);
      function part(mesh,pos,sx,sy,sz,color,em=.5,pitch=0,yaw=0,roll=0){
        if(Math.min(sx,sy,sz)<.003)return;
        const [x,y,z]=pos;
        m4.trs(modelMat,a.x+x*dz+z*dx,a.y+y,a.z+z*dz-x*dx,pitch,a.yaw+yaw,roll,sx,sy,sz);
        drawMesh(mesh,modelMat,color,em);
      }
      if(!has(a.id)){accents(a,part,k);continue}
      if(a.id==='arsenal'){
        if(!MESH.tideEdge)forgeSaber();
        for(let j=0;j<7;j++){
          const hit=times.arsenal[j],w=ease(t,.022*j,.18+.022*j)*(1-ease(t,hit,hit+.096));
          if(w<.01)continue;
          const p=sword(a,j,t),u=ease(t,hit-.46,hit-.24);
          const angle=lerp(-.22,1.92,u),tilt=-(j-3)*.39*(1-u);
          part(MESH.tideGrip,p,w,w,w,gold,.47,angle,0,tilt);
          part(MESH.tideEdge,p,1.53*w,w,1.4*w,g,.91,angle,0,tilt);
        }
      }else if(a.id==='titan_fist'){
        const up=ease(t,.2,.49),back=ease(t,.57,1.1),h=-3.5+6.43*up-5.13*back;
        const z=.54-1.2*up+.51*back;
        part(MESH.box,[0,h-1.72,z+.38],1.94,3.34,1.9,dark,.18,-.19);
        for(let j=0;j<3;j++)part(MESH.ring,[0,h-.82-j*.59,z+.16+j*.1],1.61,.53,1.63,j===1?gold:c,.97,-.19);
        part(MESH.box,[0,h,z],2.63,1.92,1.91,[.28,.12,.14],.12,-.23);
        for(let j=0;j<4;j++){
          const x=(j-1.5)*.73,y=h+1.01-.14*Math.abs(j-1);
          part(MESH.box,[x,y,z-.23],.68,1.13,1.66,[.59,.23,.09],.31,-.23);
          part(MESH.crystal,[x,y+.04,z-.97],.58,.72,.44,g,.98);
        }
        part(MESH.box,[-.92,h+.06,z-1.04],1.73,.73,.71,c,.59,0,0,-.49);
        for(let j=0;j<(qualityLevel==='low'?5:11);j++){
          const v=clamp((t-.27)/.86,0,1),r=1.15+3.9*v,b=j*2.4,s=.32*sin(PI*v);
          part(MESH.boulder,[r*cos(b),-1+v*(11+5*sin(j*7)-13*v),r*sin(b)],s,s*1.37,s,dark,.15,b+v*8,b,v*5);
        }
      }else if(a.id==='twin_koi'){
        for(let j=0;j<2;j++){
          const w=k*(1-ease(t,1.15,1.31)),tint=j?g:c;
          if(w<.02)continue;
          const pos=fish(a,j,t),next=fish(a,j,t+.013);
          const angle=atan2(next[0]-pos[0],next[2]-pos[2]),pitch=atan2(hypot(next[0]-pos[0],next[2]-pos[2]),next[1]-pos[1]);
          for(let m=0;m<5;m++){
            const s=w*(.47-.075*m),pt=fish(a,j,t-m*.029);
            part(MESH.sphere,pt,s,s*1.57,s*.88,m===2?white:tint,.57,pitch,angle);
          }
          const end=fish(a,j,t-.153);
          for(const side of [-1,1]){
            const x=side*cos(angle),z=-side*sin(angle);
            part(MESH.sphere,[pos[0]+x*.36*w,pos[1]+.14*w,pos[2]+z*.36*w],w*.094,w*.094,w*.094,dark,0);
            part(MESH.crystal,[end[0]+x*.3*w,end[1],end[2]+z*.3*w],w*.41,w*1.08,w*.12,tint,.79,pitch,angle+side*.65);
          }
        }
      }else{
        const r=k*(.56+1.18*ease(t,.06,.73))*(1-ease(t,1.33,1.74)),y=sun(t);
        part(MESH.sphere,[0,y,0],r,r,r,[.105,.007,.042],.06);
        for(let j=0;j<3;j++)part(MESH.halo,[0,y,0],r*1.33,r*1.33,r*1.33,j?c:g,.96,1.35+j*.92,t*1.93+j,.33);
      }
    }
  }
  // Align the solid silhouettes with the existing procedural ribbon paths.
  function accents(a,part,k){
    const {id,radius:r,age:t,life,st}=a,u=t/life,c=st.rgb,g=st.rgb2;
    const low=qualityLevel==='low',clock=simTime*(reduceCastMotion.matches?.22:1);
    const sides=[-1,1];
    const crystal=(x,y,z,width,len,tint,rx,rz,ry=0)=>
      part(MESH.crystal,[x,y,z],k*width,k*len,k*width,tint,.71,rx,ry,rz);
    if(id==='phoenix'){
      const lift=sin(PI*u),flap=sin(2*PI*u);
      const reach=r*(.24+.62*ease(u,0,.47))*(1-.32*ease(u,.58,1));
      for(const sign of sides){
        const count=low?4:7;
        for(let j=0;j<count;j++){
          const f=j/(count-1),x=reach*(.32+.56*f);
          const y=.35+lift*(1.21+.57*sin(f*PI))+.65*f*flap;
          crystal(sign*x,y,-.38*x,.2+.12*f,1.55+f*2.13,j%3?c:g,
            -.22,-sign*(1.81-.98*f+.47*flap),.23*sign);
        }
      }
    }else if(id==='wyrm'){
      const x=r*.30*sin(clock*5),y=r*(.28+.16*sin(clock*6));
      part(MESH.boulder,[x,y,.71],.87*k,.67*k,1.06*k,c,.28);
      part(MESH.box,[x,y-.09,1.52],1.12*k,.59*k,1.07*k,c,.35);
      for(const sign of sides){
        part(MESH.sphere,[x+sign*.48,y+.17,1.25],.16*k,.09*k,.14*k,g,.98);
        crystal(x+sign*.75,y+.77,.39,.24,1.79,g,-.77,-sign*.5);
        crystal(x+sign*.46,y-.43,1.78,.13,.59,white,.15,sign*.16);
      }
    }else if(id==='moon_sever'){
      const count=low?5:9;
      for(let j=0;j<count;j++){
        const v=j*1.92/(count-1)-.96;
        crystal(v*r,(.39*v+.14*(1-v*v))*r,(.77-v*v)*r,.19,1.03,g,-.26,-1.25,atan2(2*v,1));
      }
    }else if(id==='petal_blades'){
      const count=low?4:8;
      for(let j=0;j<count;j++){
        const b=TAU*j/count+clock*5;
        const h=r*(.34*sin(2*b)+.19*sin(j*7+clock*4));
        crystal(r*cos(b),h,r*sin(b),.28,1.44,j%2?c:g,1.39,sin(b*2),-b);
      }
    }else if(id==='still_hour'){
      const y=r*.42;
      for(let i=0;i<12;i+=low?3:1){
        const h=TAU*i/12;
        part(MESH.box,[r*.91*sin(h),y+r*.91*cos(h),0],.125*k,(i%3?.43:.91)*k,.13*k,g,.93,0,0,-h);
      }
      crystal(0,y,.11,.43,1.18,c,0,-u*TAU);
    }else if(id==='sky_lances'){
      for(let j=0;j<3;j++){
        const v=u-.15-j*.25;
        if(v<-.19||v>.23)continue;
        const h=1-ease(v,.02,.23);
        const x=(j-1)*r*.38,y=1.31+8.31*(1-ease(v,-.19,0));
        crystal(x,y,0,.31*h,4.57*h,g,0,0);
        crystal(x,y+1.32,0,.16*h,1.67*h,c,0,1.57);
      }
    }else if(id==='night_cross'){
      for(const sign of sides){
        const cut=ease(u,sign<0?.31:0,sign<0?.68:.32);
        if(cut<=0||cut>=1)continue;
        const x=r*(2*cut-1);
        crystal(x,sign*x,0,.3,3.36,g,0,-sign*.79);
      }
    }else if(id==='thunder_thread'){
      for(let j=0;j<(low?3:6);j++){
        const b=j*PI/3+clock*8;
        crystal(1.47*cos(b),.74*sin(2*b)+.37,1.47*sin(b),.15,1.5,c,.52,b);
      }
    }
  }
  function stroke(anchor,point,low){
    const n=low?14:26,room=()=>artCount+16*(n+2)<artVerts.length;
    function line(fn,width,color){
      if(!room())return;
      for(let i=0;i<=n;i++){
        const v=i/n,[x,y,z]=fn(v);
        point(i,n,x,y,z,width,color);
      }
    }
    const p=castRig.pose;
    // Charge seals are tied to the arm motion, including during a held cast.
    if(p?.active&&has(p.art)&&p.energy>.03){
      const r=.93+.61*p.boost+.31*p.drive,h=p.art==='red_sun'?2.82:1.43;
      anchor(player.x,player.y+p.lift+h,player.z,player.yaw,r,p.energy,p.rgb,p.rgb2);
      const flat=p.art==='titan_fist'||p.art==='red_sun';
      for(let j=0;j<6;j++){
        const phase=j*PI/3+simTime*(reduceCastMotion.matches?.39:2.37);
        line(v=>{
          const angle=phase+v*.94,s=.89+.16*sin(PI*v);
          return [s*cos(angle),flat?-.09:s*sin(angle),flat?s*sin(angle):.93];
        },.096,p.rgb);
        line(v=>{
          const angle=phase+v*2.09,s=.83-.48*sin(PI*v);
          return [s*cos(angle),flat?.09:s*sin(angle),flat?s*sin(angle):.95];
        },.038,p.rgb2);
      }
    }
    for(const a of liveTechniques){
      if(!has(a.id)||!room())continue;
      const {rgb:c,rgb2:g}=a.st,t=a.age,fade=1-ease(t,a.life-.24,a.life);
      const at=(y,intensity=1)=>anchor(a.x,a.y+y,a.z,a.yaw,1,intensity*fade,c,g);
      at(0);
      if(a.id==='arsenal'){
        for(let j=0;j<7;j++){
          const hit=times.arsenal[j];
          if(t>hit+.22)continue;
          const center=sword(a,j,t);
          if(t<hit-.29){
            line(v=>[center[0]+.54*cos(v*TAU),center[1]+.54*sin(v*TAU),center[2]],.073,g);
          }else{
            const life=1-ease(t,hit,hit+.22);
            for(let k=0;k<(low?2:4);k++){
              line(v=>{
                const pos=sword(a,j,Math.min(hit,t-v*.25));
                const r=k>1?.27*sin(v*PI):0;
                return [pos[0]+r*cos(v*12+k*PI),pos[1]+r*sin(v*12+k*PI),pos[2]];
              },(k===0?.32:k===1?.099:.048)*life,k===0?c:g);
            }
          }
        }
      }else if(a.id==='titan_fist'){
        const u=ease(t,.17,.59);
        for(let j=0;j<(low?8:16);j++){
          const angle=j*2.4;
          line(v=>{
            const h=angle+.42*v+t*.68,r=1.56+.44*sin(PI*v)+.35*v;
            return [r*cos(h),-.91+v*u*(4.65+1.43*sin(j*31)),r*sin(h)];
          },j%3?.071:.32,j%2?g:c);
          line(v=>{
            const h=angle+.09*sin(v*21+j),r=v*u*5.51;
            return [r*cos(h),-.81,r*sin(h)];
          },.141,c);
        }
      }else if(a.id==='twin_koi'){
        for(let j=0;j<2;j++){
          const f=1-ease(t,1.2,1.53);
          if(f>.01)for(let k=0;k<(low?4:8);k++){
            line(v=>{
              const pos=fish(a,j,Math.max(0,Math.min(t,1.26)-.59*v));
              const h=v*14+k*2.4,r=k===0?0:.52*sin(PI*v);
              return [pos[0]+r*cos(h),pos[1]+r*sin(h),pos[2]];
            },(k===0?.64:k===1?.21:.063)*f,k===1?white:j?g:c);
          }
        }
        const spout=ease(t,1.13,1.45);
        for(let j=0;j<(low?6:13);j++)line(v=>{
          const r=(1-v)*(a.radius*.83)+v*v*spout*1.63,h=v*5.91+2.4*j+t*6.37;
          return [r*sin(h),-.59+v*spout*5.1+.24*sin(h),r*cos(h)];
        },j%2?.08:.29,j%3?c:g);
      }else{
        const r=(.63+1.29*ease(t,0,.73))*(1-ease(t,1.39,1.76)),h=sun(t);
        at(h);
        for(let j=0;j<(low?8:16);j++){
          line(v=>{
            const b=2.4*j+v*2.89+t*1.68,d=r*(1.13+.19*sin(v*16+t*7+j)+.45*v*v);
            return [d*cos(b),d*sin(b),.63*sin(b*2+j)];
          },j%3?.088:.264,j%3?c:g);
        }
        const beam=ease(t,.758,.895)*(1-ease(t,1.34,1.58));
        if(beam>.01){
          for(let j=0;j<(low?9:19);j++){
            line(v=>{
              const b=j*2.4-v*4.9+t*6.5,d=j===0?0:beam*(.43+v*v*.88+.24*sin(t*17+j));
              return [d*cos(b),-v*(h+.94)*Math.min(1,beam*1.67),d*sin(b)];
            },beam*(j===0?1.36:j%2?.19:.44),j===0?white:j%3?c:g);
          }
        }
      }
      const after=t-times[a.id].at(-1);
      if(after>=0){
        const span=Math.min(1,after/.42),r=a.radius*(1-.79*(1-span)**3);
        at(-.74,1-span);
        for(let j=0;j<(low?7:15);j++)line(v=>{
          const theta=j*2.4+.19*v,d=r*(.3+.72*v);
          return [d*sin(theta),.18+(1.3+.83*sin(j))*sin(PI*v)*(1-span),d*cos(theta)];
        },j%3?.11:.34,j%2?c:g);
      }
    }
  }
  return {arts,has,pose,launch,tick,bodies,stroke};
})();
