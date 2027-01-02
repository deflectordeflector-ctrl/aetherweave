'use strict';
// All timing is in simulation seconds after release. Group, pose and shape
// are independent of the affinity supplied to the elemental damage system.
const Mythic=(()=>{
  const {sin,cos,hypot,atan2,PI}=Math,T=2*PI;
  const names=['Spirits','Weapons','Storms','Cosmos','Curses','Shrines'];
  const crests=['✧','⚔','ϟ','✦','◉','✿'];
  const paths=[
    'M5 7L17 16L24 13L31 16L43 7L39 31L24 43L9 31ZM12 23L20 27M36 23L28 27',
    'M5 36L34 7L43 5L41 14L12 43ZM9 23L26 40M5 43L12 36',
    'M26 3L6 28H22L17 45L42 17H27ZM7 17L16 8M41 31L32 40',
    'M24 4L29 19L44 24L29 29L24 44L19 29L4 24L19 19ZM9 9L15 15M33 33L39 39',
    'M3 24Q24 0 45 24Q24 48 3 24ZM24 14A10 10 0 1 1 23.99 14M24 20V28',
    'M5 12Q24 18 43 12M9 21H39M15 14L12 42M33 14L36 42M24 14V5'
  ];
  // id, title, special title, element, palette, hit beats, power, radius,
  // reaction, summary, and right/left arm targets for wind-up and release.
  const rows=[
    ['fox','Ninefold Fox','Spirit Hunt','ember','ff6334 fff183',[.55,.83,1.12],86,4,'burn','A nine-tailed fox pounces through a pack.',[.8,1.8,-.3,-.4,.8,.4,-.2,1.5,1,-.8,1.1,-.3]],
    ['roc','Thunder Roc','Heaven Roar','tempest','8c62ff 7dffff',[.57,.98],89,5,'shock','A thunderbird folds its wings into a lightning dive.',[1,2,.1,-1,2,.1,.4,.8,1,-.4,.8,1]],
    ['whale','Moonwhale','Ocean of Stars','water','28cbff f9f0ff',[.48,1.16],93,5.8,'launch','A breaching whale carries enemies skyward.',[.35,.7,.6,-.35,.7,.6,.76,2.3,.5,-.76,2.3,.5]],
    ['stag','Emerald Stag','Wild Crown','wind','45edaa fff78e',[.61,.96],73,4.8,'bind','Branching antlers pin enemies in place.',[.46,2.2,.3,-.46,2.2,.3,.89,1.5,.6,-.89,1.5,.6]],
    ['shears','Rift Shears','Sever the Veil','space','fb5be9 96ffff',[.47,.8,1.1],81,3.8,'cut','Giant blades snap shut three times.',[1,1.7,.3,-1,.9,.3,-.51,.99,.83,.51,1.7,.83]],
    ['wheel','Sun Chakram','Halo Break','light','ffaa21 fffeb0',[.5,.72,.94,1.16],84,4,'pull','A spinning saw of sunlight draws enemies in.',[-.54,1.6,.2,-.81,1,-.1,1.01,1.2,.58,-.63,1.7,-.3]],
    ['bow','Starstring','Thousand Arrows','frost','5ebfff ffffff',[.58,.74,.9,1.06],87,3.5,'freeze','Draw a bow and release a fan of frost arrows.',[.77,1.61,-.58,-.28,1.46,1,.83,1.8,-.87,-.34,1.48,1.1]],
    ['cleaver','Mountain Splitter','Ruin Fault','earth','ff773c ffea8a',[.86],107,5.5,'crush','A falling greatsword tears open the ground.',[.16,2.4,-.33,-.16,2.34,-.33,.11,.72,1,-.11,.8,.93]],
    ['lotus','Glacier Lotus','Winter Throne','frost','70eeff b4a0ff',[.42,.86,1.22],81,5,'freeze','Petals of ice bloom and shatter.',[.18,1.13,.31,-.18,1.18,.31,.9,1.99,.4,-.9,1.99,.4]],
    ['cage','Volt Prison','Sky Circuit','tempest','be89ff ffff64',[.51,.69,.87,1.05],79,4.1,'shock','A hexagonal lightning cage stuns its captives.',[.72,1.58,.41,-.72,1.58,.41,.08,1.36,.92,-.08,1.36,.92]],
    ['cyclone','Gale Scythe','Storm Guillotine','wind','85ffab e8feff',[.4,.62,.84,1.06,1.28],84,5.6,'pull','A twisting funnel pulls foes into its blades.',[.83,.91,-.42,-.4,1.8,.64,-.69,2,.51,-.7,.74,-.5]],
    ['wave','Tidal Wall','Deep Impact','water','168bff 79ffec',[.76,1.04],94,6,'launch','A cresting wall of water crashes down twice.',[.6,2.1,-.21,-.6,1.5,-.79,.58,1.31,.92,-.57,1.32,.92]],
    ['orrery','Orbit Breaker','Planetfall','gravity','ad75ff ffd783',[.51,.78,1.05],90,5.4,'pull','Three orbiting worlds collapse towards one point.',[.89,1.3,.1,-.82,1.78,.2,.17,1.7,.59,-.14,1.01,.65]],
    ['meteor_rain','Ruby Comets','Extinction Rain','ember','ff334b ffc84d',[.52,.71,.9,1.09,1.28],98,5.2,'burn','Five comets streak down from different angles.',[.42,2.38,.03,-.57,1.03,-.44,-.1,.68,.88,-.74,1.62,.12]],
    ['gate','Mirror Rail','Endless Horizon','space','3acfff ff79ec',[.54,.85,1.16],88,4,'cut','Opposing portals fire crossing rays.',[.41,1.42,.92,-.78,1.33,-.53,.96,1.64,.3,-1,1.14,.14]],
    ['ursa','Astral Compass','North Star','light','ffe177 90caff',[.47,.79,1.19],82,5,'bind','Constellation points connect and strike the center.',[.43,1.62,.35,-.18,1.56,.37,-.34,2.28,.41,-.77,.82,.26]],
    ['iris','Void Iris','Final Gaze','darkness','cd3bff ff928e',[.66,1.14],97,4.9,'shock','A giant eye opens and fires two pulses.',[.18,1.86,.36,-.19,1.73,.36,.76,1.77,.6,-.7,1.89,.51]],
    ['chains','Grave Chains','Iron Oath','darkness','fa3968 be9aff',[.54,.96],80,5.1,'bind','Four spectral chains bind the target.',[.13,1.27,.72,-.13,1.3,.71,.79,.84,-.48,-.85,.9,-.31]],
    ['pendulum','Doom Pendulum','Last Second','gravity','787eff ffcf60',[.46,.86,1.26],92,4.6,'crush','A massive pendulum sweeps back and forth.',[.91,2,.19,-.56,1.24,.7,-.67,1.24,.71,-.57,.98,-.37]],
    ['lantern','Soul Lanterns','Ghost Parade','darkness','40ffde da7dff',[.58,.76,.94,1.12],76,5.2,'drain','Spirit lanterns burst and heal you on contact.',[-.39,1.1,.44,-.69,1.06,.45,.48,2.3,.31,-.19,1.53,.73]],
    ['torii','Vermilion Gate','Sacred Passage','ember','ff4a22 ffe598',[.62,1.09],96,5.2,'burn','A shrine gate drops and unleashes a wave of fire.',[.93,1.88,.16,-.93,1.88,.16,.76,.65,.72,-.76,.65,.72]],
    ['spire','Crystal Choir','Glass Cathedral','earth','9f8aff 95ffdc',[.45,.72,1.02],89,5.6,'launch','Pillars rise around the target, then erupt.',[.53,1.13,-.35,-.47,1.11,-.35,.11,2.35,.19,-.12,2.25,.13]],
    ['drums','Thunder Drums','Divine Rhythm','tempest','ff8732 a47dff',[.39,.61,.83,1.12],83,5,'shock','Each swing of the drumsticks triggers a thunderclap.',[.73,2.03,.28,-.69,.9,.74,.54,.96,.84,-.51,2.24,.11]],
    ['sakura','Sakura Shrine','Spring Eternal','wind','ff71b5 fff1d8',[.52,.9,1.28],77,6,'drain','A cherry tree flowers, shedding healing razor petals.',[.31,.76,.48,-.31,.78,.48,1.08,1.73,.18,-1.08,1.74,.18]]
  ];
  const arts={};
  rows.forEach(([id,name,ultimate,el,palette,hits,damage,radius,effect,desc,arms],i)=>{
    const group=i>>2,[color,glow]=palette.split(' ').map(x=>'#'+x);
    const dots=Array.from({length:i%4+1},(_,j)=>'M'+(5+j*5)+' 46h2').join('');
    arts[id]={name,ultimate,el,color,glow,hits,damage,radius,effect,desc,arms,group,i,
      mana:18+Math.round((damage-70)*.37)+Math.round(radius*.6),cd:+(2.1+(damage-72)*.057+hits.length*.12).toFixed(2),
      life:hits.at(-1)+.49,cue:.21+.025*(i%4),form:['bolt','meteor','spiral','orb'][i%4],
      icon:crests[group],path:paths[group]+dots};
  });
  const has=id=>Object.hasOwn(arts,id);
  const ease=(t,a,b)=>smoothStep01((t-a)/(b-a));
  const beat=(t,h,w)=>1-smoothStep01(Math.abs(t-h)/w);
  const alive=e=>e&&!e.dead&&e.state!=='dying'&&!(e.spawnAnim>.39);
  function launch(a,target,special){
    const q=arts[a.id];
    a.q=q;a.special=special;a.target=target;a.seq=player.castSequence;
    a.hits=special?[...q.hits,q.hits.at(-1)+.54]:q.hits;
    a.life=a.hits.at(-1)+.49;
    a.view=1;a.cy=a.y;a.d=hypot(a.x-a.ox,a.z-a.oz);a.yaw=atan2(a.x-a.ox,a.z-a.oz);
    audio.combatCue(q.group===1?'slice':'draw',player,'lance');
  }
  function tick(a,dt){
    const {q,age:t,target,st}=a;
    if(a.seq!==player.castSequence||charging||blade.active||player.dashTimer>0)a.cut=true;
    if(a.cut||dragPtrId!==null||hypot(player.vx,player.vz)>2)a.view=Math.max(0,a.view-7*dt);
    if(t<=q.hits[0]&&alive(target)&&hypot(target.x-a.ox,target.z-a.oz)<32){
      a.x=target.x;a.z=target.z;a.y=Math.max(getTerrainHeight(a.x,a.z),WATER_LEVEL)+1;
    }
    a.d=hypot(a.x-a.ox,a.z-a.oz);a.yaw=atan2(a.x-a.ox,a.z-a.oz);
    a.cy=a.y+(alive(target)&&target.def?.scale?1.1:0);
    const pull=q.effect==='pull';
    if(pull&&t<q.hits.at(-1))for(const e of enemies){
      if(!alive(e)||e.type==='dummy'||hypot(e.x-a.x,e.z-a.z)>a.radius+e.rad||Math.abs(e.y-a.y)>5)continue;
      e.vx=4*(a.x-e.x);e.vz=4*(a.z-e.z);e.stunTimer=Math.max(.13,e.stunTimer);
    }
    while(a.beat<a.hits.length&&t>=a.hits[a.beat])hit(a,a.beat++);
  }
  function hit(a,j){
    const {x,y,z,radius:r,q,st}=a,last=j===a.hits.length-1;
    const portion=a.special?(last?.36:.64/q.hits.length):1/q.hits.length;
    let landed=false;
    for(const e of enemies.concat(AW_ULTRA.getBosses())){
      if(!alive(e)||hypot(e.x-x,e.z-z)>r+e.rad||Math.abs(e.y-y)>6+e.rad)continue;
      techniqueHit(a,e,Math.round(a.dmg*portion));landed=true;
      Reprise.react(e,j%2?-1:1,last?1:.47,q.effect==='crush');
      if(!alive(e)||e.def||e.type==='dummy')continue;
      const stun={shock:.47,bind:1.05,freeze:.77,crush:.48}[q.effect]||.16;
      e.stunTimer=Math.max(e.stunTimer,stun);e.atkTelegraph=0;
      if(q.effect==='freeze')e.slowTimer=2.3;
      if(q.effect==='bind'||q.effect==='freeze')e.vx=e.vz=0;
      if(last&&(q.effect==='launch'||q.effect==='crush')){
        e.airY=Math.max(.06,e.airY||0);e.vy=q.effect==='launch'?12:-17;
      }
    }
    if(landed&&q.effect==='drain'){
      const hp=last?7:2;player.hp=Math.min(player.maxHp,player.hp+hp);
      spawnFloat(player.x,player.y+2,player.z,'+'+hp,'#8affc5',14);
    }
    const big=last&&a.special;
    spawnMuzzleFlash(x,a.cy,z,big?3.2:last?2:.98,st.rgb2,st.rgb,.122);
    spawnGPUBurst(x,y,z,st.rgb,big?43:last?27:10,last?15:9,25,.45,6,3,{kind:4,c2:st.rgb2});
    spawnShockwave(x,y-.76,z,st.rgb,r*(big?1.41:last?1:.62),.39);
    if(last){
      AW_ULTRA.spawnTerrainRing(x,z,r,st.rgb2,.51,2,1);
      if(big||q.effect==='crush')AW_ULTRA.damageRuinsInRadius(x,y,z,r,44,16,q.el);
      if(q.el==='water')audio.playSplash(.9,x,y,z);
      if(landed&&!reduceCastMotion.matches)triggerHitStop(big?.081:.039,big?.32:.15,.16,0,.11);
    }
    audio.combatCue(last?(q.effect==='cut'?'rend':'smash'):'contact',a,['solar','lance','tide','archon','reaver','frost'][q.group]);
  }
  const white=[1,.97,.88],ink=[.075,.025,.15],sides=[-1,1];
  // Work in the vertical plane facing the target. The same coordinates
  // feed solid geometry and the camera-facing ribbon batch.
  function summon(a){
    const {q,age:t,st:{rgb:c,rgb2:g},hits}=a;
    const low=qualityLevel==='low',D=a.d,H=q.hits.at(-1),lift=a.cy-a.y;
    const w=ease(t,0,.17)*(1-ease(t,H+.06,H+.4)),sy=sin(a.yaw),cy=cos(a.yaw);
    const scale=a.special?1.16:1,clock=reduceCastMotion.matches?t*.32:t;
    const flash=Math.max(...q.hits.map(h=>beat(t,h,.15)));
    const lines=a.lines||(a.lines=[]);lines.length=0;
    const line=(fn,width,col=c)=>{if(width>.002)lines.push({fn,width,col})};
    function mesh(m,x,y,z,sx,sz,depth,tint=c,rx=0,rz=0,ry=0,em=.8){
      if(Math.min(sx,sz,depth)<.004)return;
      m4.trs(modelMat,a.x+x*cy+z*sy,a.y+y,a.z+z*cy-x*sy,rx,a.yaw+ry,rz,sx,sz,depth);
      drawMesh(m,modelMat,tint,tint===ink?.09:em);
    }
    const gem=(x,y,z,r,h,col,rz=0,rx=0,ry=0)=>mesh(MESH.crystal,x,y,z,r,h,r,col,rx,rz,ry);
    const orb=(x,y,z,r,col)=>mesh(MESH.sphere,x,y,z,r,r,r,col);
    const box=(x,y,z,l,h,d,col,rz=0,rx=0,ry=0)=>mesh(MESH.box,x,y,z,l,h,d,col,rx,rz,ry);
    const ring=(x,y,z,r,col,rx=0,rz=0,ry=0)=>mesh(MESH.halo,x,y,z,r,r,r,col,rx,rz,ry);
    const arc=(x,y,z,r,h,col,width,phase=0)=>line(v=>{
      const b=phase+T*v;return [x+r*cos(b),y+h*sin(b),z+r*sin(b)];
    },width,col);
    const ray=(from,to,width,col,twist=0)=>line(v=>from.map((x,i)=>lerp(x,to[i],v)+twist*sin(v*PI)*sin(v*28+7*i)),width,col);
    const count=(n)=>low?Math.ceil(n*.6):n;
    const s=w*scale;
    if(w>.003)switch(a.id){
      case 'fox':{
        const u=ease(t,.05,.62),z=-D*(1-u)+1.26*ease(t,.87,1.27),y=.53+1.91*sin(PI*u)+lift*u+.36*flash;
        mesh(MESH.sphere,0,y,z,s*.83,s*.72,s*1.57,c);
        gem(0,y+.26,z+1.2,1.28*s,1.06*s,g,0,1.26);
        for(const k of sides){
          gem(k*.49,y+1.07,z+1.05,.41*s,.79*s,c,-k*.29);
          gem(k*.32,y+.56,z+1.68,.16*s,.25*s,ink,k*.74);
          for(const h of sides)gem(k*.47,y-.43,z+h*.9,.41*s,.94*s,g,0,h*(.51+flash*.78));
        }
        for(let j=-4;j<=4;j++){
          const tip=v=>[j*v*.87,y+v*(3.7-.65*Math.abs(j))+.56*sin(v*6+clock*7+j)*v,z-1-v*(3+.22*j)];
          line(tip,.45*s,c);line(tip,.12*s,g);gem(...tip(1),.36*s,.74*s,g,-j*.26);
        }break;
      }
      case 'roc':{
        const u=ease(t,.12,.63),y=1+3.64*(1-u)+1.86*ease(t,.68,.98),z=-D*(1-u);
        gem(0,y,z,1.34*s,1.87*s,c,0,1.86);gem(0,y,z+1.31,.64*s,.87*s,g,0,1.98);
        for(const k of sides){
          for(let j=0;j<count(8);j++){
            const v=j/count(8),h=(.74+.72*cos(clock*11))*(1-v);
            gem(k*(1+2.4*v),y+h,z-v*1.71,.58*s,(2.29-v)*s,j%2?c:g,-k*(.65+v*.8+.47*sin(clock*11)),.36);
          }
          ray([k*3,y,z],[0,0,0],.26*flash,g,.53);
        }break;
      }
      case 'whale':{
        const u=ease(t,.11,1.16),y=-1.67+5.96*sin(PI*u),z=5*u-2.5,b=PI*u;
        function body(h,r,l,col,x=0,dy=0){mesh(MESH.sphere,x,y+h*cos(b)-dy*sin(b),z+h*sin(b)+dy*cos(b),r*s,l*s,r*s*.83,col,b)}
        body(0,1.58,2.62,c);body(.54,1.32,1.88,g,0,-.39);
        body(-2, .86,1.62,c);
        for(const k of sides){
          body(1.36,.18,.18,ink,k*1.09);
          gem(k*1.12,y-3.1*cos(b),z-3.1*sin(b),.83*s,1.55*s,g,-k*1.13,b);
          gem(k*1.61,y,z,.68*s,1.61*s,c,k*1.06,b);
          line(v=>[k*(.6+v*3.7),-.89+sin(v*PI)*4.75*s,v*3-2],.26*s,g);
        }break;
      }
      case 'stag':{
        const u=ease(t,0,.64),z=-D*(1-u),y=1.74+.46*sin(t*14)+lift;
        gem(0,y,z,1.44*s,1.34*s,c,0,2.69);
        for(const k of sides){
          gem(.38*k,y+.23,z+.44,.16*s,.38*s,ink,-k*.86);
          for(let i=0;i<4;i++){
            const x=k*(.52+i*.71),h=y+.78+i*.47;
            gem(x,h,z,.25*s,1.07*s,g,-k*.99);
            gem(x+.33*k,h+.61,z,.19*s,.87*s,c,-k*.16);
            gem(x,-.84+u*.91,1,.41*s,1.82*u*s,g,k*.31);
          }
        }break;
      }
      case 'shears':{
        const theta=.12+(1-flash)*.98;
        for(const k of sides){
          const h=k*theta+clock*.66;
          const l=3.42;
          gem(l*sin(h)*.25,1-l*cos(h)*.25,0,.83*s,l*s,k<0?c:g,h);
          ring(-2.79*sin(h),1+2.79*cos(h),0,.55*s,g,PI/2);
          ray([-3*sin(h),1+3*cos(h),0],[4*sin(h),1-4*cos(h),0],.23*s,white);
        }
        orb(0,1,0,.53*s,ink);break;
      }
      case 'wheel':{
        const z=-D*(1-ease(t,0,.5)),b=clock*10;
        ring(0,.9,z,2.44*s,c,.36);ring(0,.9,z,1.94*s,g,.36);
        for(let j=0;j<12;j++){
          const h=b+T*j/12;
          gem(2.57*sin(h),.9-.83*cos(h),z+2.57*cos(h),.57*s,1.34*s,j%3?c:g,0,PI/2,h+.77);
        }break;
      }
      case 'bow':{
        const z=-D+.91;
        line(v=>[.79*sin(v*PI),v*5-1.6,z+1.1*sin(PI*v)],.23*s,c);
        for(const k of sides)ray([0,.9,z-.76*(1-ease(t,.12,.48))],[0,.9+2.5*k,z],.07*s,g);
        q.hits.forEach((h,j)=>{
          const v=ease(t,h-.53,h),r=s*(1-ease(t,h,h+.17)),x=(j-1.5)*1.29*(1-v),l=(z+1)*(1-v);
          const y=1+sin(PI*v)*(1+j*.71);
          gem(x,y,l,.36*r,1.84*r,g,0,1.25+.89*v);
          ray([x,y,l],[x,y+v*2,l-3],.17*r,c);
        });break;
      }
      case 'cleaver':{
        const u=ease(t,.45,H),y=9.2-7.73*u,x=1.78*(1-u);
        gem(x,y,0,1.28*s,3.69*s,g,.36*(1-u));box(x,y+3,0,3.35*s,.34*s,.57*s,c);box(x,y+4,0,.39*s,1.89*s,.37*s,ink);
        for(const k of sides)for(let j=0;j<5;j++){
          const v=ease(t,.72+j*.044,1.04+j*.047);
          gem(k*(j+.61),v-.94,j*.64,.88*s,2.49*s*v,c,-k*.56);
        }break;
      }
      case 'lotus':{
        for(let j=0;j<count(18);j++){
          const h=j*2.4+clock*.57,open=ease(t,.09,.88),d=(.46+(j%3)*.58)*open+ease(t,.99,1.32)*3;
          gem(d*cos(h),.81+.39*sin(j)+flash*.31,d*sin(h),1.13*s,(2.4+j%3*.48)*s,j%2?g:c,0,open*(.39+j%3*.41),PI/2-h);
        }orb(0,1,0,s*.93,white);break;
      }
      case 'cage':{
        for(const y of [-.6,4.63])ring(0,y,0,2.5*s,c);
        for(let j=0;j<6;j++){
          const h=T*j/6+clock,r=2.5*s,x=r*cos(h),z=r*sin(h);
          gem(x,1.9,z,.26*s,3.21*s,g);
          ray([x,4,z],[0,0,0],.2*flash+.04,c,.6);
          ray([x,-.5,z],[r*cos(h+PI/3),4,r*sin(h+PI/3)],.08*s,g,.34);
        }break;
      }
      case 'cyclone':{
        for(let j=0;j<count(11);j++)line(v=>{
          const h=clock*11+j*2.4+v*13,r=(.79+v*v*3.74)*s;
          return [cos(h)*r+.51*v,-.89+v*6.65,sin(h)*r];
        },(j%2?.11:.31)*s,j%3?c:g);
        for(let j=0;j<9;j++){
          const h=j*2.4+clock*9,r=1+j*.29;
          gem(r*cos(h),j*.57,r*sin(h),.34*s,1.67*s,g,0,1.27,-h);
        }break;
      }
      case 'wave':{
        const u=ease(t,.04,.79),z=-D*(1-u),curl=ease(t,.51,1.08);
        for(let j=0;j<13;j++){
          const x=(j-6)*.74,h=(4.89+sin(2*j+clock*6))*(1-.68*curl);
          line(v=>[x,-.91+h*sin(v*(1.56+curl*1.44)),z+v*v*(1+3*curl)],.58*s,c);
          orb(x,h-.84,z+.91+curl*.82,.52*s,g);
          gem(x,h-.52,z+.96+curl,.41*s,.97*s,white,0,1.19+curl);
        }break;
      }
      case 'orrery':{
        orb(0,1.27,0,1.36*s,ink);ring(0,1.27,0,1.62*s,g,.39,.32);
        q.hits.forEach((h,j)=>{
          const u=ease(t,h-.34,h),r=(4.2-.43*j)*(1-u),b=clock*4+j*T/3;
          const x=r*cos(b),z=r*sin(b),y=1+1.94*sin(b*2)*(1-u);
          orb(x,y,z,.91*s,j%2?g:c);ring(x,y,z,1.33*s,white,b);
          line(v=>[r*cos(b-v*2),1+1.94*sin(2*b-v*4)*(1-u),r*sin(b-v*2)],.14*s,c);
        });break;
      }
      case 'meteor_rain':{
        q.hits.forEach((h,j)=>{
          const u=ease(t,h-.52,h),r=s*ease(t,h-.55,h-.33)*(1-ease(t,h,h+.22));
          const x=(j-2)*2.78,z=-3+1.64*j;
          orb(x*(1-u),8*(1-u),z*(1-u),1.08*r,c);
          for(let i=0;i<4;i++)line(v=>{
            const a=v*8+i*PI*.5,f=1-u+.6*v;
            return [x*f+.54*cos(a),8*f,z*f+.55*sin(a)];
          },(i?.18:.61)*r,i?c:g);
        });break;
      }
      case 'gate':{
        for(const k of sides){
          const y=1.74+k*sin(t*6),x=4*k*s;
          ring(x,y,0,2*s,k===1?c:g,PI/2,.25,1.54);
          for(let i=0;i<8;i++){
            const b=i*T/8+k*clock*5;
            gem(x,y+2.29*cos(b),2.29*sin(b),.37*s,.77*s,k===1?g:c,0,b);
          }
          ray([x,y,0],[-x,1.74-k*sin(t*6),0],(.07+.57*flash)*s,k===1?c:g);
        }break;
      }
      case 'ursa':{
        const nodes=[];
        for(let j=0;j<7;j++){
          const h=j*T/7+clock*.72,x=3.81*cos(h),y=3.21+2.58*sin(h);
          nodes.push([x,y,0]);gem(x,y,0,.54*s,1.16*s,g);gem(x,y,0,.34*s,.99*s,c,1.57);
          if(j%3===a.beat%3)ray([x,y,0],[0,0,0],s*(.08+.31*flash),white);
        }
        nodes.forEach((p,i)=>ray(p,nodes[(i+3)%7],.087*s,c));break;
      }
      case 'iris':{
        const open=ease(t,0,.4),y=3.96;
        for(const k of sides)line(v=>[(v-.5)*9,y+k*2.1*open*sin(v*PI),.47*sin(v*PI)],.29*s,c);
        orb(0,y,0,1.74*s,ink);
        ring(0,y,-1.31,1.23*s,g,PI/2);
        gem(0,y,-1.77,.59*s,1.52*s,c,.32*sin(clock*4));
        for(let j=-2;j<=2;j++)ray([j*.27,y,-1.66],[j*.52,-.67,0],(.08+.6*flash)*s,j?c:white);
        break;
      }
      case 'chains':{
        const close=ease(t,0,.56);
        for(let j=0;j<4;j++){
          const h=j*PI/2+.72,r=5.9;
          const end=[r*cos(h),j%2?4.87:-.76,r*sin(h)];
          const pos=v=>end.map((x,i)=>lerp(x,i===1?1:0,v*close));
          ray(end,pos(1),.12*s,g);
          const n=count(9);
          for(let k=0;k<n;k++){
            const [x,y,z]=pos((k+.5)/n);
            mesh(MESH.halo,x,y,z,.28*s,.29*s,4.1*s/n,k%2?g:c,k%2?.42:-.42,k%2?1.42:.1,PI/2-h);
          }
        }break;
      }
      case 'pendulum':{
        const b=sin((t-.46)*PI/.4)*.94,x=5.41*sin(b),y=6.32-5.41*cos(b);
        box(x*.5,6.32-2.71*cos(b),0,.21*s,5.54,.22*s,g,b);
        orb(x,y,0,1.48*s,ink);ring(x,y,0,1.86*s,c,PI/2);gem(x,y,-1.17,.81*s,1.83*s,g,b);
        line(v=>[5.41*sin(2*v-1),6.32-5.41*cos(2*v-1),0],.09*s,g);break;
      }
      case 'lantern':{
        q.hits.forEach((h,j)=>{
          const b=j*PI/2+clock*3,u=ease(t,h-.35,h),r=(1-u)*3.81,x=r*cos(b),y=1+(1-u)*(1.6+sin(t*5+j)),z=r*sin(b);
          const l=s*(1-ease(t,h,h+.21));
          mesh(MESH.sphere,x,y,z,.7*l,1.08*l,.7*l,c);
          for(const k of sides)box(x,y+k*.81,z,1.32*l,.21*l,1.32*l,ink,0,0,b);
          gem(x,y-1.12,z,.33*l,.76*l,g);
          if(t>h)line(v=>[sin(v*9+j),1+sin(PI*v)*2,-D*v*ease(t,h,h+.47)],.15*w,g);
        });break;
      }
      case 'torii':{
        const y=5.76+6*(1-ease(t,.12,.62));
        for(const k of sides){
          box(k*2.43,y-3.46,0,.55*s,7*s,.52*s,c,k*.055);
          box(k*2.59,y-6.13,0,.84*s,1.36*s,.8*s,ink);
          gem(k*3.44,y+.37,0,.53*s,1.49*s,g,-k*1.26);
        }
        box(0,y,0,9*s,.56*s,.88*s,ink);box(0,y-.41,0,8.46*s,.34*s,.74*s,c);
        box(0,y-1.61,0,7.33*s,.36*s,.5*s,c);box(0,y-.94,0,.82*s,1.39*s,.84*s,g);
        for(let j=0;j<7;j++)line(v=>[j*.76-2.28+.35*sin(v*9+j),-.8+v*(2+flash*3),-v*.63],.27*s,j%2?g:c);
        break;
      }
      case 'spire':{
        for(let j=0;j<count(16);j++){
          const b=j*2.4,h=(2.3+1.43*cos(j*8))*ease(t,j*.034,j*.034+.4);
          gem(3*cos(b),h*.53-.94,3*sin(b),.94*s,h*1.61*s,j%2?c:g,0,.26,PI/2-b);
        }
        gem(0,1,0,2.1*s,5.16*s*ease(t,.72,1.03),g,0,.05,t*3);break;
      }
      case 'drums':{
        for(let j=0;j<6;j++){
          const b=j*T/6+clock*.71,x=cos(b)*3.49,y=3+2.45*sin(b),hit=beat(t,q.hits[j%4],.14);
          mesh(MESH.ring,x,y,0,s,6.71*s,s,ink,PI/2);
          ring(x,y,-.49,s*(1+hit*.3),g,PI/2);
          gem(x,y,-.61,.43*s,.77*s,c,b);
          ray([x,y,-.6],[0,0,0],.44*hit,c,.56);
        }break;
      }
      case 'sakura':{
        const bloom=ease(t,.04,.55);
        box(0,1,.8,.67*s,4.32*bloom,.71*s,ink,.11);
        for(let j=0;j<7;j++){
          const x=(j-3)*1.08*bloom,y=4.93-.24*x*x;
          ray([0,1.27,.8],[x,y,.31],.23*s,g,.19);
          mesh(MESH.sphere,x,y,.46,1.53*s*bloom,1.23*s*bloom,1.28*s,j%2?c:g);
        }
        for(let j=0;j<count(24);j++){
          const b=2.4*j+clock*3;
          gem(3.86*cos(b),4.8-5*((j*.73+t)%1),3*sin(b),.27*s,.58*s,j%3?c:g,b,.42,b);
        }break;
      }
    }
    // The special has its own last beat and a separate school-specific attack.
    if(a.special&&t>H-.15){
      const u=ease(t,H-.15,H+.42),slam=ease(t,H+.29,H+.54),fade=1-ease(t,H+.61,H+.98);
      const n=low?8:14,force=beat(t,H+.54,.2),k=u*fade;
      for(let i=0;i<n;i++){
        const b=T*i/n+clock*.62,r=(5-4.65*slam),x=r*cos(b),z=r*sin(b);
        switch(q.group){
          case 0: // A flock of converging spirit fangs.
            gem(x,1+sin(u*PI)*2,z,.82*k,2.6*k,i%2?c:g,0,1.86,PI*1.5-b);break;
          case 1: // Sword rain.
            gem(3.77*cos(b),7.21-6.22*slam,3.77*sin(b),.56*k,3.2*k,i%2?c:g,.08);
            ray([x,8,z],[0,1,0],force*.26,g);break;
          case 2: // Double helix rising from the ground.
            line(v=>[r*sin(b+v*5),-.93+v*u*7.51,r*cos(b+v*5)],.26*k,i%2?c:g);break;
          case 3: // A stellar disc collapsing edge-on.
            gem(x,2.1+z,0,.67*k,2.17*k,i%2?c:g,b-PI/2);
            ray([0,2,0],[x*1.68,2.1+z*1.68,0],.27*force,white);break;
          case 4: // Barbed spokes draw shut.
            ray([x,6,z],[-x,-.76,-z],.27*k,i%2?g:c,.21);
            gem(x,4,z,.69*k,1.27*k,g,b);break;
          case 5: // Ascending pillar garden.
            gem(4*cos(b),-.83+slam*1.52,4*sin(b),.78*k,(1.06+4.62*slam)*k,i%2?g:c,.35*sin(b));break;
        }
      }
      arc(0,.19,0,5*k,.12,g,.21*k);
      const burst=beat(t,H+.565,.274),release=ease(t,H+.48,H+.93);
      // A second silhouette at contact persists into the follow-through.
      const variant=q.i%4,extent=2.67+.33*variant;
      const swell=k*(.3+.7*burst);
      switch(q.group){
        case 0:
          for(const dir of sides)for(let j=0;j<7;j++){
            const angle=(.25+j*.36)*(.64+.46*slam);
            gem(dir*(.45+extent*.76*sin(angle)),2.21+extent*.69*cos(angle),-.38*j,
              .74*swell,(2.36-.17*j)*swell,j%2?g:c,-dir*angle);
          }
          break;
        case 1:
          for(const dir of sides){
            const angle=dir*(.41+slam*.56),offset=dir*(1-slam)*4.1;
            gem(offset,1.34,0,1.04*swell,6.1*swell,g,angle);
            ray([offset+dir*4.86,4.93,0],[offset-dir*4.86,-2.13,0],.38*burst,c);
          }break;
        case 2:
          for(let j=0;j<10;j++){
            const h=T*j/10+t,r=extent*release;
            line(v=>[(r+v*3)*cos(h+v),-.67+sin(v*PI)*(2.62+variant*.66)*swell,(r+v*3)*sin(h+v)],.39*swell,j%2?c:g);
          }
          for(const sign of sides)ray([sign*2,8,0],[0,0,0],.45*burst,white,.75);
          break;
        case 3:
          orb(0,1.77,0,2.34*swell,ink);
          for(let j=0;j<3;j++)ring(0,1.77,0,(3.21+j*.63)*k,j?g:c,.34+j*.63,j*.56,t);
          break;
        case 4:
          for(const dir of sides)line(v=>[(v-.5)*11,3+dir*(2.2+.28*variant)*sin(v*PI)*swell,.24],.3*k,g);
          orb(0,3,0,1.76*swell,ink);gem(0,3,-1.78,.84*swell,1.63*swell,c,.38);
          ray([0,3,-1.84],[0,-.81,0],.74*burst,g,.32);break;
        case 5:
          for(let j=0;j<9;j++){
            const h=j*T/9;
            gem(2.41*sin(h),2.36,2.41*cos(h),.93*swell,3.71*swell,j%2?c:g,0,.86,h);
          }
          ring(0,5.71*slam,0,extent*k,g);
          break;
      }
      for(let j=0;j<count(16);j++){
        const h=2.4*j,d=(2+release*4.61)*(.71+.31*sin(j*13));
        ray([.53*d*cos(h),1.45+.49*d*sin(h),0],[d*cos(h),1.45+d*sin(h),.54*d*sin(j)],.174*burst,j%3?g:white);
      }

    }
    for(const h of hits){
      const u=ease(t,h,h+.36);
      if(u<=0||u>=1)continue;
      for(let i=0;i<count(9);i++){
        const b=i*2.4,r=u*(3.31+sin(i*13));
        ray([r*.35*cos(b),.38,r*.35*sin(b)],[r*cos(b),.61+1.86*sin(u*PI)*sin(i*4),r*sin(b)],.21*(1-u),i%2?g:white);
      }
    }
  }
  function pose(p,pre){
    if(!has(p.art))return;
    const q=arts[p.art],i=q.i,w=p.weight,arm=q.arms;
    const swing=ease(pre,.52+.062*(i%4),1),charge=sin(pre*PI),d=p.held?0:swing;
    const motion=reduceCastMotion.matches?0:1;
    const side=i%2?-1:1,arc=sin(PI*d),u=AW_CINEMA.getCastProgress();
    const seal=u==null?0:ease(u,.16,.37)*(1-ease(u,.41,.56));
    const targets=['gripR','gripU','gripF','leftR','leftU','leftF'];
    for(let j=0;j<6;j++){
      const sign=j<3?1:-1;
      const v=lerp(arm[j],arm[j+6],d)+motion*(j%3===1?.47*arc*sign:.15*charge*side);
      const sealPose=[.14,1.64,.65,-.14,1.42,.65][j]+.17*sin(i*2.4+j*.81);
      p[targets[j]]=lerp(v,lerp(sealPose,arm[j],.49),seal);
    }
    const flip=[5,10,12,18,23].includes(i);
    p.turn=w*side*((.36+.21*(i%4))*(1-1.69*d)+.41*arc)*(1-seal);
    if(flip&&motion)p.turn+=T*side*(d>.5?d-1:d);
    p.lean=w*([.48,-.24,.59,-.19][i%4]*(1-d)+(.32+.16*(i%3))*d-.28*seal);
    p.lift=w*motion*((.19+.22*(i%5))*arc+.32*seal+.29*pulseRecovery(p.post));
    p.bank=w*motion*side*(.29-.52*d);p.knee=w*arc;p.step=w*d*.43;
    p.crouch=w*(1-arc)*(i%2?.26*d:.22*(1-d));
    p.headPitch=w*(-.29*charge+.16*d);
    p.hairWhip+=w*motion*(.39+.51*arc);p.clothLift+=w*motion*(.42+.47*arc);
  }
  const pulseRecovery=t=>sin(PI*ease(t,0,.72));
  function direct(p,arms,dodge){
    const a=liveTechniques.at(-1);
    if(!a?.q||a.cut||dodge||blade.active||charging||a.seq!==player.castSequence)return;
    const {q,age:t,hits}=a,last=hits.at(-1);
    const w=ease(t,0,.174)*(1-ease(t,last+.04,last+.42));
    const h=Math.max(...hits.map(x=>beat(t,x,.174)));
    const turn=sin(t*(6+q.i%4)+q.i);
    const close=a.special?ease(t,last-.43,last-.21)*(1-ease(t,last-.15,last+.04)):0;
    const m=reduceCastMotion.matches?0:w;
    p.turn=lerp(p.turn,.38*turn,w);
    p.lean=lerp(p.lean,.16+.38*h-.49*close,w);
    p.lift=lerp(p.lift,.32+.34*turn+.91*close,m);
    p.crouch=lerp(p.crouch,.23*h,w);p.bank+=m*.19*turn;
    p.hairWhip+=.42*m;p.clothLift+=m*(.46+.25*h);
    const r=q.arms.slice(6);
    for(let j=0;j<6;j++){
      const side=j<3?1:-1;
      if(j%3===1)r[j]+=.33*turn*side;
      if(j%3===2)r[j]+=.36*h;
      r[j]=lerp(r[j],[.49,2.34,.21,-.49,2.34,.21][j],close);
    }
    arms(w,...r,1.4,.51*turn);
    p.myth=q;p.mythWeight=w;
  }
  function hands(p,right,left,yaw){
    const q=p.myth||(has(p.art)&&arts[p.art]);
    if(!q||applyingRoll||blade.active)return false;
    const w=Math.max(p.mythWeight||0,p.weight);
    if(w<.041)return false;
    const c=hexToRgb(q.color),g=hexToRgb(q.glow);
    for(const dir of sides){
      const point=dir===1?right:left,tint=dir===1?c:g;
      const part=(mesh,x,y,z,rx,rz,col)=>{
        m4.trs(modelMat,...point,rx,yaw,rz,x*w,y*w,z*w);drawMesh(mesh,modelMat,col,.93);
      };
      part(MESH.sphere,.18,.18,.18,0,0,tint);
      if(q.group===1||q.i===22){
        if(!MESH.tideEdge)forgeSaber();
        part(q.i===22?MESH.staff:MESH.tideEdge,.81,.68,.83,.82+1.33*(p.drive??.5),dir*.61,tint);
      }else{
        const b=reduceCastMotion.matches?0:simTime*3*dir;
        part(MESH.halo,.39,.39,.39,1.29,b,tint);
        for(let j=-1;j<=1;j++)part(MESH.crystal,.12,.67-.16*Math.abs(j),.12,.29,b+j*.69,g);
      }
    }
    sampleCastRig(p,left,...right);
    return true;
  }
  function bodies(){
    for(const a of liveTechniques)if(a.q)summon(a);
    // A crest assembles behind the caster during the close-up.
    const p=castRig.pose,u=AW_CINEMA.getCastProgress();
    if(u==null||u>.76||!p?.active||!techniqueFor(p.art))return;
    const q=arts[p.art],group=q?.group??0,b=player.yaw,sy=sin(b),cy=cos(b);
    const w=ease(u,0,.32)*(1-ease(u,.56,.76));
    const y=player.y+1.47+p.lift+AW_CINEMA.getHeroCastFloat();
    if(w<.01)return;
    const variant=q?q.i%4:0,clock=reduceCastMotion.matches?0:u*T*(variant%2?1:-1);
    const spread=ease(u,.11,.46);
    function jewel(m,x,h,z,sx,sz,depth,rx,rz,color,ry=0){
      m4.trs(modelMat,player.x+cy*x+sy*z,y+h,player.z-sy*x+cy*z,
        rx,b+ry,rz,sx*w,sz*w,depth*w);
      drawMesh(m,modelMat,color,color===ink?.08:.91);
    }
    const c=p.rgb,g=p.rgb2;
    switch(group){
      case 0:
        for(const dir of sides)for(let j=0;j<7;j++){
          const fan=(j/6)*1.9+.36*spread+.083*variant;
          const x=dir*(.51+1.36*sin(fan)),h=.26+1.21*cos(fan)+.24*sin(clock*2);
          jewel(MESH.crystal,x,h,-.46-j*.15,.41,1.21-.073*j,.31,.29,-dir*fan,j%3?c:g);
          jewel(MESH.crystal,x*.76,h*.61,-.39-j*.12,.24,.73,.21,.11,-dir*fan,j%3?g:c);
        }break;
      case 1:
        if(!MESH.tideEdge)forgeSaber();
        for(let j=0;j<7+variant;j++){
          const a=j*T/(7+variant)+clock*.83;
          jewel(MESH.tideEdge,1.78*sin(a),-.91+.43*cos(a),1.84*cos(a),1.47,1.04,1.28,.34,-.27*sin(a),j%2?g:c,a);
          jewel(MESH.tideGrip,1.78*sin(a),-.91+.43*cos(a),1.84*cos(a),1,1,1,.34,-.27*sin(a),g,a);
        }break;
      case 2:
        for(let j=0;j<3;j++){
          const radius=1.54+.29*j;
          jewel(MESH.halo,0,j*1.16-1.19,0,radius,.61,radius,.26*cos(clock+j),.29*sin(clock+j),j%2?c:g);
        }
        for(let j=0;j<12;j++){
          const a=j*2.4+clock*1.2;
          jewel(MESH.crystal,1.94*sin(a),1.37*cos(2*a+j),1.94*cos(a),.17,.52+.1*variant,.19,.57,a,g);
        }break;
      case 3:
        for(let j=0;j<3+variant;j++){
          const a=clock*1.29+j*2.4,h=1.63*sin(a),x=1.93*cos(a),z=-.47+sin(a)*.88;
          jewel(MESH.sphere,x,h,z,.46,.46,.46,0,0,j%2?c:ink);
          jewel(MESH.halo,x,h,z,.71,.52,.71,j+.47,.28,g);
        }
        jewel(MESH.halo,0,0,-.71,2.21,.42,2.21,1.07,.05,c);break;
      case 4:
        jewel(MESH.sphere,0,.72,-1.19,1.48,.82,.49,0,0,ink);
        jewel(MESH.halo,0,.72,-.79,1.78,1,.87,PI/2,0,c);
        jewel(MESH.crystal,0,.72,-.53,.42,.76,.23,0,0,g);
        for(let j=0;j<12;j++){
          const a=T*j/12+clock;
          jewel(MESH.crystal,2.1*cos(a),.7+1.16*sin(a),-.95,.18,.57+.28*cos(a*variant),.18,0,a+PI/2,c);
        }break;
      case 5:
        for(const dir of sides){
          jewel(MESH.box,dir*1.79,.01,-1.27,.21,4.64,.24,0,.068*dir,c);
          for(let j=0;j<3;j++){
            const h=.39*sin(clock+j)+j*.94-.96;
            jewel(MESH.sphere,dir*(1.31+j*.46),h,-.71,.26,.36,.26,0,0,j%2?c:g);
          }
        }
        for(let j=0;j<2;j++)jewel(MESH.box,0,1.58+.64*j,-1.27,4.66+j*.77,.15,.49,0,0,j?c:g);
    }
  }
  function stroke(anchor,point,low){
    const n=low?12:24;
    for(const a of liveTechniques){
      if(!a.q||!a.lines)continue;
      anchor(a.x,a.y,a.z,a.yaw,1,1-ease(a.age,a.life-.24,a.life),a.st.rgb,a.st.rgb2);
      for(const {fn,width,col} of a.lines){
        if(artCount+16*(n+2)>=artVerts.length)return;
        for(let j=0;j<=n;j++)point(j,n,...fn(j/n),width,col);
      }
      a.lines.length=0;
    }
  }
  function lights(){
    for(const a of liveTechniques)if(a.q){
      const v=Math.max(...a.hits.map(h=>beat(a.age,h,.24)));
      _pushDynLight(a.x,a.y+1.62,a.z,(a.special?4:2)+v*5,a.st.rgb,14);
    }
  }
  function camera(ex,ey,ez,tx,ty,tz,aspect){
    const a=liveTechniques.at(-1);
    if(!a?.q||!a.view||reduceCastMotion.matches||grimoireOpen||charStudioOpen)return null;
    const {q,age:t,d,life}=a;
    const blend=a.view*ease(t,0,.315)*(1-ease(t,life-.37,life))*(1-ease(d,14,23));
    const side=q.i%2?-1:1,wide=aspect>1.19;
    const sweep=sin(PI*t/life),pulse=beat(t,a.hits.at(-1),.18);
    const angle=a.yaw+PI+side*(wide?.57+.39*sweep:.23);
    const r=(wide?9.21:14.6)+.39*d+(a.special?1.46:0)-.93*pulse;
    const x=lerp(player.x,a.x,.64),z=lerp(player.z,a.z,.64),y=a.y+1.54;
    const h=[1.7,3.34,6.6,1.3,3.14,2.27][q.group]+sweep*(a.special?3.2:1.46);
    const ox=lerp(ex,x+sin(angle)*r,blend),oz=lerp(ez,z+cos(angle)*r,blend);
    return [ox,Math.max(getTerrainHeight(ox,oz)+1,lerp(ey,player.y+h,blend)),oz,
      lerp(tx,x,blend),lerp(ty,y,blend),lerp(tz,z,blend)];
  }
  function closeUp(st,u,ex,ey,ez,tx,ty,tz,fov){
    if(reduceCastMotion.matches)return null;
    const q=arts[st.technique],group=q?.group??0;
    const dir=q?.i%2?-1:1,px=player.x,pz=player.z,py=player.y;
    const hold=ease(u,0,.35)*(1-ease(u,.54,.83));
    const angle=atan2(ex-px,ez-pz)+dir*hold*(2.19+.34*ease(u,.28,.52));
    const radius=lerp(hypot(ex-px,ez-pz),4.62+.17*(group%3),hold);
    const x=px+sin(angle)*radius,z=pz+cos(angle)*radius;
    const y=py+1.46+st.heroFloat;
    return {ex:x,ey:Math.max(getTerrainHeight(x,z)+.87,lerp(ey,y+[.14,-.61,.89,-.28,.42,.72][group],hold)),ez:z,
      tx:lerp(tx,px,hold),ty:lerp(ty,y+.21,hold),tz:lerp(tz,pz,hold),
      fov:lerp(fov,47,hold)+7*beat(u,.68,.18)};
  }
  return {arts,names,has,launch,tick,pose,direct,hands,bodies,stroke,lights,camera,closeUp};
})();
