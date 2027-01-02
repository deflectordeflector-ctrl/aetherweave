'use strict';
// Keep a single clock for rig, summoned geometry, trajectories and hit tests.
const Celestial=(()=>{
  const {sin,cos,PI,hypot,atan2}=Math,TAU=2*PI;
  const arts={
    arsenal:{name:'Sevenfold Arsenal',icon:'⚔',el:'light',form:'bolt',color:'#fac24d',glow:'#fff6bd',
      mana:27,cd:3.1,damage:91,radius:3,life:1.48,cue:.24,desc:'Summon a fan of seven blades. Hit, then STRIKE for Crown Splitter.',
      path:'M24 3L20 25L24 32L28 25ZM24 32V45M15 32H33M14 28L4 10L6 24ZM34 28L44 10L42 24Z'},
    titan_fist:{name:'Titan Knuckle',icon:'✊',el:'earth',form:'meteor',color:'#ff7434',glow:'#ffed82',
      mana:21,cd:2.15,damage:78,radius:4.35,life:1.16,cue:.265,desc:'Launch enemies. STRIKE to smash them back down with Sky Anvil.',
      path:'M12 42L9 32L4 21L8 17L16 23V8H22V19V4H28V19V7H34V20V12H40V29L35 42ZM13 34H35M16 23H28L22 30'},
    twin_koi:{name:'Twin Koi',icon:'☯',el:'water',form:'spiral',color:'#16b7ff',glow:'#ffae55',
      mana:24,cd:3.3,damage:74,radius:6.2,life:1.77,cue:.23,desc:'Pull enemies into a geyser. STRIKE for the three cuts of Riptide Waltz.',
      path:'M24 4C48 4 41 26 27 24C8 21 12 44 24 44C0 44 7 22 21 24C40 27 36 4 24 4ZM17 9L9 6L11 15M31 39L39 42L37 33M24 13H26M22 35H24'},
    red_sun:{name:'Crimson Sun',icon:'◉',el:'ember',form:'orb',color:'#fd315e',glow:'#ffcb61',
      mana:34,cd:5.1,damage:116,radius:5.25,life:1.87,cue:.28,desc:'Hang a burning sun above the target. After the third pulse, STRIKE for Dusk Divide.',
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
      // Curl into a low guard and draw back the leading hand.
      p.crouch=.38*rest*w+.19*spring;p.turn=w*(.37+.8*d);
      p.staffPitch=.18*w;p.gripR=.86*w;p.gripU=1.25-.47*rest*w;
      p.leftU=lerp(p.leftU,1.27-.68*d,w);p.leftR=lerp(p.leftR,-.41,w);
      p.leftF=lerp(p.leftF,-.21+.71*d,w);p.lean=w*(.47+.19*d);
      p.knee=release;p.step=.4*w;p.lift+=.39*move*spring;p.headPitch-=.27*release;
    }else if(p.art==='twin_koi'){
      const a=TAU*(.48*d+.52*ease(t,0,.81));
      p.turn=move*.35*swing;p.bank+=.33*w*cos(a);p.lift+=move*w*(.36+.27*spring);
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
    a.lastHit=times[a.id].at(-1);
    a.sequence=player.castSequence;a.cine=1;a.cut=false;
    a.mark=target;a.oy=player.y+1.36;
    a.yaw=atan2(a.x-a.ox,a.z-a.oz);a.dx=sin(a.yaw);a.dz=cos(a.yaw);
    a.d=hypot(a.x-a.ox,a.z-a.oz);a.cy=a.y;
    audio.combatCue(a.id==='titan_fist'?'cleave':'draw',player,'lance');
  }
  function pulse(a,i){
    const {id,x,y,z,st,radius:r}=a,final=i===times[id].length-1;
    const scale=id==='arsenal'?1/7:id==='twin_koi'?i?.72:.28:id==='red_sun'?final?.5:.25:1;
    const force=id==='titan_fist';
    let struck=0,mark=null;
    for(const e of enemies.concat(AW_ULTRA.getBosses())){
      if(!alive(e)||hypot(e.x-x,e.z-z)>r+e.rad||Math.abs(e.y-y)>5+e.rad)continue;
      if(id==='arsenal'&&alive(a.mark)&&e!==a.mark)continue;
      techniqueHit(a,e,Math.round(a.dmg*scale));struck++;
      Reprise.react(e,i%2?-1:1,final?.92:.4,id==='red_sun'||id==='arsenal'&&final);
      if(final&&Reprise.eligible(e)&&(!mark||e===a.mark||e===lockedEnemy))mark=e;
      if(!alive(e)||e.def||e.type==='dummy')continue;
      if(force||id==='twin_koi'&&final){
        e.vx*=.17;e.vz*=.17;e.airY=Math.max(.1,e.airY||0);
        e.vy=force?14.7:8.1;e.stunTimer=Math.max(e.stunTimer,force?.85:.42);e.atkTelegraph=0;
      }else if(id==='arsenal'){e.vx*=.3;e.vz*=.3}
      else if(id==='red_sun'){e.hitStagger=1;e.hitDirX=a.dx;e.hitDirZ=a.dz}
    }
    if(mark)Reprise.arm(a,mark);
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
    if(blade.active||player.dashTimer>0||a.sequence!==player.castSequence||charging||!player.grounded||AW_CINEMA.isActive())a.cut=true;
    if(a.cut||dragPtrId!==null||hypot(player.vx,player.vz)>1.5)a.cine=Math.max(0,a.cine-dt*6);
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
  // The first six blades dive in mirrored pairs. The last one climbs,
  // turns point-down and lands on the final damage beat.
  const ranks=[-3,3,-2,2,-1,1,0];
  function sword(a,j,t){
    const rank=ranks[j],hit=times.arsenal[j],s=rank<0?-1:1;
    const fan=sin(rank*.43),start=a.oy-a.y;
    if(j===6){
      const climb=ease(t,.38,.94),drop=ease(t,1.025,hit);
      return [0,lerp(start+2.84+climb*2.67,a.cy-a.y-.09,drop),lerp(-a.d-.73,0,climb)];
    }
    const u=ease(t,hit-.353,hit),arch=sin(PI*u);
    return [fan*(3.12+.44*ease(t,0,.29))*(1-u)+s*arch*1.66,
      lerp(start+2.72-.54*Math.abs(rank),a.cy-a.y,u)+arch*(3.1-.98*Math.abs(rank)),
      lerp(-a.d-1.02,.11,u)];
  }
  function fish(a,j,t){
    const s=j?-1:1,race=ease(t,.023,.79),rise=ease(t,.62,1.11);
    const dive=ease(t,1.105,1.28),theta=TAU*(.05+.7*t+.28*rise);
    const r=(1.17+2.11*race)*(1-.32*rise)*(1-dive);
    return [s*r*cos(theta),lerp(a.oy-a.y,.44,race)+s*.78*sin(theta)*(1-dive)+4.15*rise*(1-dive),
      -a.d*(1-race)+s*r*sin(theta)*(.39+.64*race)];
  }
  const impulse=(t,at,span)=>1-ease(Math.abs(t-at),0,span);
  function flare(t){
    return .58*impulse(t,.895,.119)+.77*impulse(t,1.115,.12)+impulse(t,1.335,.185);
  }
  function sun(t){return 3.26+2.63*ease(t,.07,.69)-.45*flare(t)-3.52*ease(t,1.33,1.63)}
  function sunRadius(t){
    return ease(t,0,.18)*(.59+1.42*ease(t,.09,.66)-.56*ease(t,.68,.86)+.4*flare(t))*(1-ease(t,1.33,1.63));
  }
  function gauntlet(t){
    const up=ease(t,.257,.488),fall=ease(t,.57,1.106);
    return {h:-4.39+7.75*up-5.76*fall,z:1.8-2.47*up+.8*fall,
      spin:-1.16+1.68*up-.67*fall,pitch:-.62+.83*up-.42*fall,
      grip:ease(t,.235,.397),w:1+.16*impulse(t,.386,.1)};
  }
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
          const hit=times.arsenal[j],rank=ranks[j],last=j===6;
          const w=ease(t,.013*j,.14+.013*j)*(1-ease(t,hit+.02,hit+(last?.191:.102)));
          if(w<.01)continue;
          const p=sword(a,j,t),u=ease(t,hit-.427,hit-.237);
          const scale=last?1+.85*ease(t,.69,.986):1;
          const ang=last?PI*ease(t,.41,.83):lerp(-.28,1.62+.57*(1-Math.abs(rank)/3),u);
          const yaw=last?ease(t,.3,.9)*TAU:-Math.sign(rank)*.49*u;
          const roll=-rank*.36*(1-u);
          const len=w*scale;
          // The hilt follows the tip. Offset it back as contact approaches.
          const back=2.29*len*ease(t,hit-(last?.23:.31),hit);
          p[0]-=back*sin(yaw)*sin(ang);
          p[1]-=back*cos(ang);p[2]-=back*cos(yaw)*sin(ang);
          part(MESH.tideGrip,p,len,len,len,gold,.37,ang,yaw,roll);
          part(MESH.tideEdge,p,1.92*len,len,1.44*len,g,.97,ang,yaw,roll);
          if(last)part(MESH.tideEdge,p,1.02*len,len*1.05,1.61*len,c,1,ang,yaw,roll);
        }
      }else if(a.id==='titan_fist'){
        const {h,z,spin,pitch,grip,w}=gauntlet(t);
        function piece(m,x,y,f,sx,sy,sz,tint,glow,angle=0,bank=0){
          const q=y*cos(pitch)-f*sin(pitch),l=f*cos(pitch)+y*sin(pitch);
          part(m,[w*(x*cos(spin)+l*sin(spin)),h+q,z+w*(l*cos(spin)-x*sin(spin))],
            w*sx,sy,w*sz,tint,glow,pitch+angle,spin,bank);
        }
        piece(MESH.box,0,-1.79,.11,1.9,3.76,1.81,dark,.13);
        for(let j=0;j<3;j++)piece(MESH.ring,0,-.91-j*.71,.11,1.63,.71,1.63,j===1?gold:c,.91);
        piece(MESH.box,0,0,0,2.63,1.94,1.9,[.24,.09,.14],.21);
        for(let j=0;j<4;j++){
          const x=(j-1.5)*.72,y=1.06-.135*Math.abs(j-1);
          piece(MESH.box,x,y,-.16,.67,1.18,1.63,[.64,.21,.065],.19);
          piece(MESH.box,x,y-.71*grip,-.92,.61,.96,.71,[.42,.15,.06],.22,.22+1.2*grip);
          piece(MESH.crystal,x,y+.13,-1.02,.51,.75,.45,g,1);
        }
        piece(MESH.box,-1.13+.39*grip,.09,-1.19,1.75,.68,.75,c,.61,0,-1.13+.75*grip);
        piece(MESH.crystal,0,0,.99,1.3,1.59,.34,g,.97,0,.19);
        for(let j=0;j<(qualityLevel==='low'?6:15);j++){
          const v=clamp((t-.29)/.87,0,1),r=1.21+5.1*v,b=j*2.4,s=(.19+.26*sin(j*17)**2)*sin(PI*v);
          part(MESH.boulder,[r*cos(b),-1+v*(13+5*sin(j*7)-15*v),r*sin(b)],s,s*1.58,s,j%4?dark:c,.21,b+v*8,b,v*5);
        }
      }else if(a.id==='twin_koi'){
        for(let j=0;j<2;j++){
          const w=k*(1-ease(t,1.24,1.38)),tint=j?g:c;
          if(w<.02)continue;
          const pos=fish(a,j,t),next=fish(a,j,t+.013);
          const angle=atan2(next[0]-pos[0],next[2]-pos[2]),pitch=atan2(hypot(next[0]-pos[0],next[2]-pos[2]),next[1]-pos[1]);
          const stride=.017+.023*(1-ease(t,.19,.6));
          for(let m=0;m<6;m++){
            const size=w*(.55-.078*m),pt=fish(a,j,t-m*stride);
            part(MESH.sphere,pt,size,size*1.56,size*.89,m===2||m===4?white:tint,.53,pitch,angle);
          }
          const end=fish(a,j,t-5.6*stride);
          for(const side of [-1,1]){
            const x=side*cos(angle),z=-side*sin(angle);
            part(MESH.sphere,[pos[0]+x*.43*w,pos[1]+.13*w,pos[2]+z*.43*w],w*.11,w*.11,w*.11,dark,0);
            part(MESH.crystal,[pos[0]+x*.64*w,pos[1]-.1*w,pos[2]+z*.64*w],w*.26,w*1.03,w*.12,white,.76,pitch,angle+side*1.12);
            part(MESH.crystal,[end[0]+x*.33*w,end[1],end[2]+z*.33*w],w*.53,w*1.44,w*.12,tint,.86,pitch,angle+side*(.65+.31*sin(t*18)));
          }
        }
      }else{
        const r=sunRadius(t),y=sun(t),pulse=flare(t);
        part(MESH.sphere,[0,y,0],r,r,r,[.17,.006,.04],.04);
        for(let j=0;j<3;j++)part(MESH.halo,[0,y,0],r*1.18,r*1.18,r*1.18,j?c:g,.9,.32+j*.87,t*1.74+j,.32);
        // A white-hot solid core keeps the ray legible against bright terrain.
        const beam=ease(t,.78,.895)*(1-ease(t,1.35,1.59));
        if(beam>.01){
          const length=(y+.96)*Math.min(1,beam*1.52),width=beam*(.28+1.13*pulse);
          part(MESH.box,[0,y-length/2,0],width,length,width,[1,.92,.58],1.3,0,t*3.7);
          part(MESH.crystal,[0,y-length*.79,0],width*1.59,length*.71,width*1.59,g,1.08,.03,t*7.4);
        }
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
            const r=(j===6?1.39:.78)*ease(t,.01*j,.16+.01*j);
            line(v=>[center[0]+r*cos(v*TAU),center[1]+r*sin(v*TAU),center[2]],.092,g);
            if(!low||j===6)line(v=>{
              const theta=v*TAU+2.8*t,rad=r*(.89+.35*cos(v*TAU*5));
              return [center[0]+rad*cos(theta),center[1]+rad*sin(theta),center[2]-.04];
            },.074,c);
          }else{
            const life=1-ease(t,hit,hit+.22);
            if(j===6&&t>=1.025){
              for(const sign of [-1,1])line(v=>{
                const h=v*6.5,d=sign*(.26+1.3*sin(PI*v));
                return [d*cos(h),center[1]+v*6,d*sin(h)];
              },.31*life,c);
            }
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
        const u=ease(t,.17,.59),fist=gauntlet(t);
        if(t>.29&&t<.93)for(let j=0;j<3;j++){
          const pop=impulse(t,.46+j*.067,.26);
          line(v=>{
            const b=TAU*v+j*2.11,r=1.45+1.28*pop;
            return [r*cos(b),fist.h+1.26-j*1.27+.52*sin(b),fist.z+r*sin(b)];
          },.26*pop,j===1?c:g);
        }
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
        // Split the geyser into two curling crests after the spirits dive.
        const spout=ease(t,1.22,1.46);
        if(t>1.27)for(const s of [-1,1])for(let j=0;j<(low?3:7);j++){
          const reach=ease(t,1.27,1.52+j*.022);
          line(v=>{
            const u=v*reach,h=u*3.79+j*.08;
            return [s*(1.98*(1-cos(h))+.19*j),-.64+u*4.27+2.88*sin(h),.43*j-1.24+.42*cos(h)];
          },(j===0?.49:.14)*reach,j%3?s>0?g:c:white);
        }
        for(let j=0;j<(low?6:13);j++)line(v=>{
          const r=(1-v)*(a.radius*.83)+v*v*spout*1.63,h=v*5.91+2.4*j+t*6.37;
          return [r*sin(h),-.59+v*spout*5.1+.24*sin(h),r*cos(h)];
        },j%2?.08:.29,j%3?c:g);
      }else{
        const r=sunRadius(t),h=sun(t),pulse=flare(t);
        at(h);
        for(let j=0;j<(low?8:16);j++){
          line(v=>{
            const b=2.4*j+v*2.89+t*1.68,d=r*(1.13+.19*sin(v*16+t*7+j)+.45*v*v);
            return [d*cos(b),d*sin(b),.63*sin(b*2+j)];
          },j%3?.088:.264,j%3?c:g);
        }
        const beam=ease(t,.758,.895)*(1-ease(t,1.34,1.58));
        if(beam>.01){
          for(const hit of times.red_sun){
            const u=ease(t,hit-.115,hit+.116);
            if(u<=0||u>=1)continue;
            const r=.57+3.66*u*u;
            line(v=>[r*sin(v*TAU),-(h+.85)*Math.min(1,u*1.91),r*cos(v*TAU)],.39*sin(PI*u),g);
          }
          for(let j=0;j<(low?9:19);j++){
            line(v=>{
              const b=j*2.4-v*4.9+t*6.5,d=j===0?0:beam*(.34+v*v*.56+.68*pulse+.17*sin(t*17+j));
              return [d*cos(b),-v*(h+.94)*Math.min(1,beam*1.67),d*sin(b)];
            },beam*(.63+.78*pulse)*(j===0?1.36:j%2?.19:.44),j===0?white:j%3?c:g);
          }
        }
      }
      const after=t-times[a.id].at(-1);
      if(after>=0){
        const span=Math.min(1,after/.42),r=a.radius*(1-.79*(1-span)**3);
        if(!reduceCastMotion.matches&&after<.21){
          const punch=ease(after,0,.21);
          at(.38,1-punch);
          for(let j=0;j<(low?6:12);j++)line(v=>{
            const b=j*2.4,d=(.38+v+1.46*punch)*(1.7+.98*sin(j*5));
            return [d*cos(b),d*sin(b),.21*d*sin(j)];
          },j%2?.1:.23,j%3?g:white);
        }
        at(-.74,1-span);
        for(let j=0;j<(low?7:15);j++)line(v=>{
          const theta=j*2.4+.19*v,d=r*(.3+.72*v);
          return [d*sin(theta),.18+(1.3+.83*sin(j))*sin(PI*v)*(1-span),d*cos(theta)];
        },j%3?.11:.34,j%2?c:g);
      }
    }
  }
  // Secondary animation is additive. No lockout, change of aim or root teleport.
  function direct(p,arms,dodge){
    const a=liveTechniques[liveTechniques.length-1];
    if(!a||!has(a.id)||a.sequence!==player.castSequence||charging||dodge||blade.active||a.cut)return;
    const t=a.age,w=ease(t,0,.105)*(1-ease(t,a.life-.31,a.life-.03));
    const v=reduceCastMotion.matches?0:w;
    if(w<=.001)return;
    p.relic=a.id;p.relicStrength=w;
    if(a.id==='titan_fist'){
      const drive=ease(t,.244,.414),knee=impulse(t,.456,.305);
      p.turn=lerp(p.turn,1.17-2.36*drive,w);
      p.lean=lerp(p.lean,.66-.98*drive,w);p.crouch=lerp(p.crouch,.38*(1-drive),w);
      p.lift=lerp(p.lift,.86*knee,v);p.step=.42*w;
      p.bank=lerp(p.bank,.31-.65*drive,w);p.knee+=.91*knee*v;
      arms(w,.68,1.51,-.46,-.31,.59+1.62*drive,.49+.41*sin(PI*drive),.3,.14);
    }else if(a.id==='arsenal'){
      const snap=ease(t,.89,1.21),flick=sin(t*28)*.58*(1-snap);
      p.turn=lerp(p.turn,-.81+.81*snap+.41*flick,w);
      p.step=.34*w;p.bank+=.2*flick*v;p.lean+=.33*snap*v;
      p.lift+=.36*impulse(t,.66,.52)*v;
      arms(w,.39+flick,1.56+.36*flick,.88,-.68,1.93-1.17*snap,-.16+.78*snap,1.49,.25+flick);
    }else if(a.id==='twin_koi'){
      const a1=TAU*ease(t,.024,1.18),pull=ease(t,.99,1.29);
      p.turn=lerp(p.turn,a1>PI?a1-TAU:a1,v);p.knee+=.68*v;p.bank+=.33*v*sin(a1);
      p.lift=lerp(p.lift,.91*sin(a1*.5),v);
      const span=1.08-.89*pull;
      arms(w,span,1.38+.61*cos(a1),.32+.63*pull,-span,1.38-.61*cos(a1),.32+.63*pull,1.1,1.39);
    }else{
      const plunge=ease(t,.705,.927),brace=flare(t);
      const up=ease(t,0,.57)*(1-plunge);
      p.lift=lerp(p.lift,.89*(1-plunge)+1.08*up,v);
      p.turn=lerp(p.turn,.3-.62*plunge,w);
      p.lean=lerp(p.lean,-.31+.93*plunge-.18*brace,w);
      p.knee=lerp(p.knee,.96*up,v);p.crouch=lerp(p.crouch,.31*plunge,w);
      p.headPitch=lerp(p.headPitch,-.36+.51*plunge,w);
      const h=2.25-1.37*plunge+.16*brace,r=.67-.46*plunge;
      arms(w,r,h,.39+.53*plunge,-r,h,.39+.53*plunge,.23,1.46);
    }
    p.clothLift+=.38*v;p.hairWhip+=.39*v;
  }
  // Replace the idle staff with conjured weapons attached to solved wrists.
  function hands(p,right,left,yaw){
    const id=p.relic||p.art;
    if(!has(id)||applyingRoll||blade.active||(!p.relic&&!p.active))return false;
    const strength=Math.max(p.weight,p.relicStrength||0);
    if(strength<.08)return false;
    const q=arts[id],c=hexToRgb(q.color),g=hexToRgb(q.glow);
    for(const side of [-1,1]){
      const pos=side>0?right:left;
      const r=(id==='titan_fist'?.28:.18)*strength;
      m4.trs(modelMat,...pos,.62,yaw,side*.42,r,r,r);
      drawMesh(id==='titan_fist'?MESH.boulder:MESH.sphere,modelMat,side===1?c:g,.91);
      const size=id==='twin_koi'?.51:.34;
      m4.trs(modelMat,...pos,1.29,yaw+side*.37,simTime*side*4,size*strength,.22*strength,size*strength);
      drawMesh(MESH.ring,modelMat,side===1?g:c,.96);
      if(id==='twin_koi'||id==='arsenal'){
        for(let j=-2;j<=2;j++){
          m4.trs(modelMat,...pos,.63,yaw,side*(.56+j*.32),.13*strength,(1.26-.13*Math.abs(j))*strength,.09*strength);
          drawMesh(MESH.crystal,modelMat,j%2?white:side>0?c:g,.7);
        }
      }
    }
    sampleCastRig(p,left,...right);
    return true;
  }
  function camera(ex,ey,ez,tx,ty,tz,aspect){
    if(blade.scene?.art)return Reprise.camera(ex,ey,ez,tx,ty,tz,aspect);
    const a=liveTechniques[liveTechniques.length-1];
    if(!a||!has(a.id)||reduceCastMotion.matches||charStudioOpen||grimoireOpen||AW_CINEMA.isActive()||a.cine<=0)return null;
    const t=a.age,solar=a.id==='red_sun',koi=a.id==='twin_koi',titan=a.id==='titan_fist';
    const pulse=solar?flare(t):impulse(t,times[a.id].at(-1),.2);
    const wide=aspect>1.23;
    const w=a.cine*ease(t,0,.315)*(1-ease(t,a.life-.35,a.life));
    const dist=hypot(a.x-player.x,a.z-player.z);
    if(w<=0||dist<.1||dist>17)return null;
    const yaw=atan2(player.x-a.x,player.z-a.z);
    const alignment=cos(yaw-cam.yaw);
    const weight=w*ease(alignment,.45,.89)*(1-ease(dist,12,17));
    if(weight<.001)return null;
    const theta=yaw+(wide?(titan?.91:koi?.66+.61*t/a.life:solar?.8:1.02):.31);
    const r=(wide?10.5:14.8)+.32*dist+(solar?1.64:0)-.86*pulse;
    const x=lerp(player.x,a.x,.49),z=lerp(player.z,a.z,.49);
    const base=(player.y+a.y-1)*.5;
    const y=base+(solar?3.51:titan?2.24+1.21*ease(t,.25,.57):koi?2.27:3.26);
    const height=titan?1.1+3.7*ease(t,.32,.67):koi?3.9+3.4*sin(PI*t/a.life):solar?1.83+2.62*ease(t,.85,1.49):4.1;
    const ox=lerp(ex,x+sin(theta)*r,weight),oz=lerp(ez,z+cos(theta)*r,weight);
    a.shotTime=simTime;
    a.shot=[ox,Math.max(getTerrainHeight(ox,oz)+1.05,lerp(ey,base+height,weight)),oz,
      lerp(tx,x,weight),lerp(ty,y,weight),lerp(tz,z,weight)];
    return a.shot;
  }
  function lights(){
    for(const a of liveTechniques){
      if(!has(a.id))continue;
      const t=a.age,solar=a.id==='red_sun';
      const e=solar?flare(t):impulse(t,times[a.id].at(-1),.31);
      const w=ease(t,0,.24)*(1-ease(t,a.life-.25,a.life));
      _pushDynLight(a.x,a.y+(solar?sun(t):1.12),a.z,w*(2.4+4*e),a.st.rgb,13);
    }
  }
  return {arts,has,pose,launch,tick,bodies,stroke,direct,hands,camera,lights};
})();
