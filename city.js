/* Coastal neighbourhood models. x and z are map coordinates; y is height. */
const CoastalCity = (() => {
  const size=Landscape.size;
  const roadTypes=new Set(['road','raised','permeable']);
  const ground=Landscape.bands.map(b=>b.face);
  const lawns=[['#ecc58c','#e8bf88','#f0cb93'],['#bacc91','#b7c88a','#bed097'],['#75a88a','#7aaf94','#71a58a']];
  const groundHeight=Landscape.ground;
  const seed=(n)=>{const x=Math.sin(n*237.7+.82)*43758.5453;return x-Math.floor(x);};
  const worldCache=[];
  function crown(m,x,y,z,r,seedN=0){
    const leaf=['#44875b','#396e59','#66954d','#80a548'][seedN%4],top=['#82b861','#639b70','#9abb64','#b7c96d'][seedN%4];
    m.ring(x,y,z,r*.16,r*.15,.7,r*1.45,'#795f49','#927253',6);
    if(r>=.18){
      const ox=x-r*.47,oz=z+r*.12;
      m.ring(ox,y+r*1.17,oz,r*.58,r*.59,1.12,r*.59,leaf,leaf,8,.41);
      m.ring(ox,y+r*1.76,oz,r*.65,r*.66,.32,r*.51,leaf,top,8,.41);
    }
    m.ring(x,y+r*.94,z,r*.54,r*.52,1.75,r*.52,leaf,leaf,8,.22);
    m.ring(x,y+r*1.46,z,r*.945,r*.91,.81,r*.87,leaf,top,8,.22);
    m.ring(x,y+r*2.33,z,r*.77,r*.74,.36,r*.47,top,top,8,.22);
  }
  function pine(m,x,y,z,r){
    m.ring(x,y,z,r*.18,r*.18,.85,r*.8,'#745d44');
    for(let i=0;i<3;i++)m.ring(x,y+r*(.48+i*.55),z,r*(1-i*.20),r*(1-i*.20),0,r*(1.7-i*.19),['#466f5c','#548464','#65936e'][i],undefined,7,.1);
  }
  function pillar(m,x,y,z,h,r,col){m.ring(x,y,z,r,r,.96,h,col,col,8);}
  function ledge(m,x,y,z,w,d,col='#d9d1bb',t=.032){m.box(x-.014,y,z-.014,w+.028,t,d+.028,col);}
  function roof(m,x,y,z,w,d,h,col){
    const a=[x,y,z],b=[x+w,y,z],c=[x+w,y,z+d],e=[x,y,z+d],f=[x+.13*w,y+h,z+d/2],g=[x+w*.87,y+h,z+d/2];
    m.quad(a,f,g,b,col);m.quad(e,c,g,f,col);m.tri(a,e,f,col);m.tri(b,g,c,col);
  }
  // Rods keep their thickness when the parasol is seen edge-on.
  function rod(m,a,b,r,color,finish=0){
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
    const horizontal=Math.hypot(dx,dz), length=Math.hypot(horizontal,dy);
    const side=horizontal?[dz/horizontal,0,-dx/horizontal]:[1,0,0];
    const up=[(dy*side[2])/length,(dz*side[0]-dx*side[2])/length,-dy*side[0]/length];
    const edge=(pt,i)=>pt.map((v,k)=>v+r*(Math.cos(i*Math.PI/2)*side[k]+Math.sin(i*Math.PI/2)*up[k]));
    for(let i=0;i<4;i++)m.quad(edge(a,i),edge(b,i),edge(b,i+1),edge(a,i+1),color,finish);
  }
  function person(m,x,y,z,shirt){
    for(const off of [-.024,.009])m.box(x+off,y,z-.016,.018,.097,.034,'#344c5a');
    for(const off of [-.055,.041]){
      m.box(x+off,y+.102,z-.014,.015,.053,.027,shirt);
      m.box(x+off,y+.083,z-.010,.014,.022,.020,'#dfad87');
    }
    m.ring(x,y+.089,z,.053,.037,.75,.087,shirt,shirt,6);
    m.ring(x,y+.176,z,.034,.031,.86,.056,'#dfad87',undefined,8);
    m.ring(x,y+.215,z-.003,.036,.032,.72,.026,'#50443e',undefined,8);
  }
  function yardLine(m,x,y,z,w,d,col='#fff1cc'){
    m.quad([x,y,z],[x,y,z+d],[x+w,y,z+d],[x+w,y,z],col);
  }
  function terrace(m,x,y,z,w,d){
    m.box(x,y,z,w,.038,d,'#d7cfb8','#9fa6a0');
    const Y=y+.038;
    m.box(x,Y,z,w,.035,.018,'#dbd6bf');m.box(x,Y,z+d-.018,w,.035,.018,'#dbd6bf');
    m.box(x,Y,z,.018,.035,d,'#dbd6bf');m.box(x+w-.018,Y,z,.018,.035,d,'#dbd6bf');
  }
  function ac(m,x,y,z,s=.13){m.box(x,y,z,s,.07,s*.77,'#8d9994','#b9c2b7');m.box(x+.02,y+.071,z+.012,s*.67,.004,s*.43,'#647979');}
  function facePanel(m,x,y,z,w,d,side,offset,height,width,tall,col,pr=.007,finish=0){
    if(pr<=.015){
      const Y=y+height,T=Y+tall;
      if(side===0){const l=x+offset,r=l+width,f=z+d+pr;m.quad([l,Y,f],[r,Y,f],[r,T,f],[l,T,f],col,finish);}
      else if(side===1){const r=x+w-offset,l=r-width,f=z-pr;m.quad([r,Y,f],[l,Y,f],[l,T,f],[r,T,f],col,finish);}
      else if(side===2){const l=z+offset,r=l+width,f=x-pr;m.quad([f,Y,l],[f,Y,r],[f,T,r],[f,T,l],col,finish);}
      else {const r=z+d-offset,l=r-width,f=x+w+pr;m.quad([f,Y,r],[f,Y,l],[f,T,l],[f,T,r],col,finish);}
      return;
    }
    if(side===0)m.box(x+offset,y+height,z+d,width,tall,pr,col);
    if(side===1)m.box(x+w-offset-width,y+height,z-pr,width,tall,pr,col);
    if(side===2)m.box(x-pr,y+height,z+offset,pr,tall,width,col);
    if(side===3)m.box(x+w,y+height,z+d-offset-width,pr,tall,width,col);
  }
  function windows(m,x,y,z,w,d,levels,cols,stepY,style){
    for(let side=0;side<4;side++){
      const span=side<2?w:d,count=side<2?cols:Math.max(2,Math.round(cols*d/w));
      for(let row=0;row<levels;row++)for(let c=0;c<count;c++){
        const unit=span/count,ww=unit*(style==='glass'?.84:.59),off=unit*(c+.5)-ww/2,h=.091+row*stepY;
        const glass=['#387681','#85bac3','#386981','#a1ced0','#5894a5'][(row*5+c*7+side*3+row*c)%5];
        facePanel(m,x,y,z,w,d,side,off,h,ww,stepY*.57,glass,.007,3);
        if(style==='framed'){
          facePanel(m,x,y,z,w,d,side,off-.008,h-.012,ww+.016,.014,'#fcdfa9',.022);
          facePanel(m,x,y,z,w,d,side,off+ww*.47,h,.007,stepY*.57,'#e4c9a8',.010);
        }
        if(style==='balcony'&&(c+row+side)%3!==1){
          facePanel(m,x,y,z,w,d,side,off-.018,h-.016,ww+.035,.021,'#e5d7bb',.045);
          facePanel(m,x,y,z,w,d,side,off-.01,h+.008,ww+.02,.036,'#a8b8ac',.047);
        }
      }
    }
  }
  function entry(m,x,y,z,w,d){
    m.box(x+w*.38,y,z+d,.24*w,.20,.012,'#375963');
    m.box(x+w*.28,y+.215,z+d-.005,w*.45,.028,.095,'#ddd9c4');
    m.box(x+w*.3,y,z+d+.02,w*.42,.025,.10,'#d6cbb0');
  }
  function school(m,x,y,z){
    m.box(x+.025,y,z+.03,.95,.029,.94,'#b3a68b','#e5c795');
    y+=.029;
    // A long classroom wing and a shorter return frame a court facing the entrance.
    const wall='#ebc794', brick='#bf8264', tile='#318179', eave='#f8e3b6';
    m.box(x+.085,y,z+.09,.80,.45,.35,wall);
    windows(m,x+.085,y,z+.09,.80,.35,2,5,.194,'framed');
    ledge(m,x+.085,y+.218,z+.09,.80,.35,brick,.026);
    ledge(m,x+.07,y+.45,z+.075,.83,.38,eave,.032);
    roof(m,x+.046,y+.482,z+.053,.88,.423,.15,tile);
    m.box(x+.635,y,z+.402,.25,.348,.30,brick);
    windows(m,x+.635,y,z+.402,.25,.30,1,2,.23,'framed');
    roof(m,x+.607,y+.348,z+.38,.305,.35,.096,'#43948a');
    const tx=x+.42,tz=z+.395;
    m.box(tx,y,tz,.235,.655,.23,'#f4d39a');
    ledge(m,tx,y+.65,tz,.235,.23,eave,.031);
    roof(m,tx-.033,y+.681,tz-.035,.301,.30,.13,'#264e57');
    // Clock disks on both broad faces read from the harbour and the hill.
    for(const face of [0,1]){
      const fz=face===0?tz+.232:tz-.003,sign=face===0?1:-1,cx=tx+.117,cy=y+.553;
      for(let k=0;k<12;k++){
        const circle=(j)=>[cx+.067*Math.cos(j*Math.PI/6),cy+.067*Math.sin(j*Math.PI/6),fz];
        m.tri([cx,cy,fz],circle(k),circle(k+1),'#fff2cb');
      }
      m.box(cx-.005,cy-.005,fz+(sign<0?-.006:.001),.010,.047,.005,'#304d52');
      m.box(cx-.007,cy-.006,fz+(sign<0?-.007:.002),.041,.011,.005,'#304d52');
    }
    m.box(tx+.054,y,tz+.231,.128,.19,.012,'#345e64');
    m.box(tx+.024,y+.193,tz+.222,.19,.024,.108,tile);
    for(const dx of [.038,.189])m.box(tx+dx,y,tz+.307,.015,.195,.015,brick);
    m.box(tx+.037,y,tz+.239,.16,.019,.106,'#c2ac90');
    m.box(x+.06,y,z+.665,.445,.014,.25,'#bc7054','#d68e68');
    const lx=x+.079,lz=z+.685,ly=y+.0155;
    for(const oz of [0,.199])yardLine(m,lx,ly,lz+oz,.409,.009);
    for(const ox of [0,.20,.40])yardLine(m,lx+ox,ly,lz,.009,.208);
    for(const gx of [.11,.429]){
      m.box(x+gx,y+.014,z+.743,.012,.060,.014,'#f4e7bd');m.box(x+gx,y+.014,z+.816,.012,.060,.014,'#f4e7bd');
      m.box(x+gx,y+.073,z+.743,.012,.010,.087,'#f4e7bd');
    }
    pillar(m,x+.814,y,z+.80,.46,.012,'#7e8581');
    m.tri([x+.814,y+.452,z+.80],[x+.949,y+.416,z+.81],[x+.814,y+.376,z+.80],'#e7774f');
  }
  function clinic(m,x,y,z){
    const xx=x+.17,zz=z+.23,w=.66,d=.55,floors=3,step=.215,ht=floors*step+.06;
    m.box(x+.06,y,z+.10,.88,.025,.80,'#bdc1b2','#d5d3bb');y+=.025;
    m.box(xx,y,zz,w,ht,d,'#dde2d7');windows(m,xx,y,zz,w,d,floors,4,step,'regular');
    for(let i=1;i<floors;i++)ledge(m,xx,y+i*step,zz,w,d,'#61a6ab',.022);
    terrace(m,xx-.015,y+ht,zz-.015,w+.03,d+.03);ac(m,x+.30,y+ht+.039,z+.36);
    m.box(x+.56,y+ht+.038,z+.40,.16,.06,.14,'#8ba2a0');
    for(const side of [0,1,2,3]){
      const span=side<2?w:d,off=span/2-.082;
      facePanel(m,xx,y,zz,w,d,side,off,ht-.16,.164,.068,'#e17861',.014);
      facePanel(m,xx,y,zz,w,d,side,off+.049,ht-.21,.066,.17,'#e17861',.015);
    }
    entry(m,xx,y,zz,w,d);
  }
  function house(m,x,y,z,n){
    const w=.52,d=.41,xx=x+.23,zz=z+.24,variant=n%3;
    m.box(x+.055,y,z+.065,.89,.022,.86,'#9fa878','#adc187');y+=.022;
    const tiles=['#c56646','#56818b','#bd784a'],walls=['#f1d6aa','#f5debd','#e8c0a4'];
    m.box(xx-.012,y,zz-.012,w+.024,.047,d+.024,'#b8a18d');
    m.box(xx,y+.047,zz,w,.266,d,walls[variant]);windows(m,xx,y+.028,zz,w,d,1,3,.19,'framed');
    ledge(m,xx-.02,y+.312,zz-.016,w+.04,d+.032,'#684f46',.026);
    roof(m,xx-.056,y+.338,zz-.045,w+.112,d+.09,.222,tiles[variant]);
    rod(m,[xx+.03,y+.562,zz+d/2],[xx+w-.03,y+.562,zz+d/2],.014,'#805e50');
    for(const ox of [.126,.257,.388]){
      rod(m,[xx+ox,y+.555,zz+d/2+.006],[xx+ox,y+.342,zz+d+.041],.007,'#ae896e');
      rod(m,[xx+ox,y+.555,zz+d/2-.006],[xx+ox,y+.342,zz-.041],.007,'#ae896e');
    }
    m.box(xx+.365,y+.40,zz+.142,.072,.188,.072,'#ac7762');
    m.box(xx+.356,y+.582,zz+.133,.09,.025,.09,'#714f49');
    const px=xx+.027,pz=zz+d;
    m.box(px+.02,y,pz,.102,.179,.014,'#39736b');
    m.box(px-.016,y,pz+.01,.20,.027,.134,'#c4ae91');
    for(const off of [0,.151])m.box(px+off,y+.027,pz+.103,.019,.166,.019,'#fff0ce');
    roof(m,px-.032,y+.193,pz-.022,.226,.175,.061,tiles[variant]);
    for(let j=0;j<3;j++)yardLine(m,px+.042,y+.003,z+.80+.041*j,.082,.031,'#e0c8a5');
    // A kitchen garden at the rear and a break in the fence at the front door.
    m.box(x+.56,y,z+.103,.221,.021,.083,'#996e50');
    for(let j=0;j<4;j++)m.ring(x+.583+j*.049,y+.019,z+.146,.018,.023,.4,.033,'#568059',undefined,5);
    for(const dx of [.065,.43,.58,.73,.88])m.box(x+dx,y,z+.89,.026,.089,.023,'#f7e6bc');
    m.box(x+.43,y+.043,z+.892,.47,.021,.014,'#e8d6a9');
    crown(m,x+.138,y,z+.42,.103,variant);
  }
  // Three office silhouettes share a glazed street-level lobby and the same lot size.
  function office(m,x,y,z,n){
    const style=n%3,base=y+.055;
    m.box(x+.04,y,z+.055,.92,.055,.89,'#b5b6a8','#ede1c5');
    m.box(x+.14,base,z+.16,.73,.23,.62,'#36747e');
    windows(m,x+.14,base,z+.16,.73,.62,1,5,.21,'glass');
    entry(m,x+.14,base,z+.16,.73,.62);
    ledge(m,x+.10,base+.23,z+.13,.80,.70,'#fbdfaa',.045);
    let Y=base+.275;
    if(style===0){
      // Each setback opens toward the water and offers a planted roof deck.
      for(let tier=0;tier<3;tier++){
        const xx=x+.125+tier*.107,zz=z+.15+tier*.054;
        const w=.72-tier*.117,d=.63-tier*.096,ht=.36+tier*.045;
        m.box(xx,Y,zz,w,ht,d,'#26758b','#87bbc2',3);
        windows(m,xx,Y,zz,w,d,2,4,.16,'glass');
        ledge(m,xx,Y+.16,zz,w,d,'#b6d6cb',.014);
        terrace(m,xx-.019,Y+ht,zz-.019,w+.038,d+.038);
        m.box(xx+.012,Y+ht+.044,zz+.013,.064,.044,d*.72,'#829a54','#9ec057');
        for(let k=0;k<3;k++)m.ring(xx+.047,Y+ht+.085,zz+.059+k*d*.19,.043,.052,.74,.052,'#537e52','#75a958',7);
        Y+=ht+.043;
      }
      m.box(x+.59,Y,z+.37,.15,.11,.17,'#517c83');
      roof(m,x+.51,Y+.11,z+.34,.30,.23,.09,'#d57a4d');
    }else if(style===1){
      // The glass roof and diagonal brace are visible from opposite faces.
      const xx=x+.24,zz=z+.22,w=.48,d=.47,ht=1.49;
      m.box(xx,Y,zz,w,ht,d,'#317a94','#78bdc4',3);
      windows(m,xx,Y,zz,w,d,8,4,.169,'glass');
      for(let row=1;row<9;row++)ledge(m,xx,Y+row*.165,zz,w,d,'#a9c7c6',.014);
      const lo=Y+ht+.025,hi=lo+.31;
      for(const dz of [0,d]){
        m.tri([xx,lo,zz+dz],[xx+w,lo,zz+dz],[xx+w,hi,zz+dz],'#80c2cb',3);
        rod(m,[xx-.004,lo,zz+dz],[xx+w,hi,zz+dz],.020,'#fff2c9');
        rod(m,[xx+.01,Y+.02,zz+dz+(dz?.013:-.013)],[xx+w-.013,Y+ht,zz+dz+(dz?.013:-.013)],.014,'#f0d5a7');
      }
      m.quad([xx,lo,zz],[xx,lo,zz+d],[xx+w,hi,zz+d],[xx+w,hi,zz],'#95d8d8',3);
      m.quad([xx+w,lo,zz],[xx+w,hi,zz],[xx+w,hi,zz+d],[xx+w,lo,zz+d],'#408298',3);
      for(const dz of [0,d-.025])m.box(xx+w-.004,Y,zz+dz,.029,hi-Y,.026,'#fff0ce');
    }else{
      const facade='#c57653',trim='#ffe0a6';
      for(const [ox,oz,w,d,ht,rows] of [[.16,.18,.42,.49,1.13,6],[.55,.28,.28,.37,.82,4]]){
        m.box(x+ox,Y,z+oz,w,ht,d,facade);
        windows(m,x+ox,Y,z+oz,w,d,rows,3,.172,'regular');
        for(const dx of [.004,w-.036])for(const dz of [.005,d-.03])m.box(x+ox+dx,Y,z+oz+dz,.029,ht,.028,trim);
        ledge(m,x+ox-.015,Y+ht,z+oz-.01,w+.03,d+.02,trim,.045);
        roof(m,x+ox-.025,Y+ht+.046,z+oz-.025,w+.05,d+.05,.16,'#3b7480');
      }
      pillar(m,x+.37,Y+1.34,z+.424,.17,.009,'#d8b78b');
    }
    crown(m,x+.10,base,z+.80,.095,n%4);
  }
  function apartment(m,x,y,z,n){
    const variant=Math.floor(seed(n+126)*4),w=.61,d=.49,xx=x+.20,zz=z+.22,step=.173;
    const floors=4+variant,ht=step*floors+.045,body=['#ddad8b','#e2c19d','#ce896b','#ecd3a1'][variant];
    m.box(x+.06,y,z+.08,.88,.035,.86,'#b6b8a2','#dcd8bd');y+=.035;
    m.box(xx-.052,y,zz-.04,w+.104,.21,d+.08,'#b88767');
    windows(m,xx-.052,y,zz-.04,w+.104,d+.08,1,4,.20,'glass');
    entry(m,xx-.052,y,zz-.04,w+.104,d+.08);
    const Y=y+.215;
    m.box(xx,Y,zz,w,ht,d,body);windows(m,xx,Y,zz,w,d,floors,3,step,'balcony');
    for(let i=1;i<=floors;i++)ledge(m,xx,Y+i*step,zz,w,d,'#f5d8b3',.02);
    for(const dx of [0,w-.028])for(const dz of [0,d-.028])m.box(xx+dx,Y,zz+dz,.032,ht,.032,'#b27958');
    terrace(m,xx-.018,Y+ht,zz-.018,w+.036,d+.036);
    const top=Y+ht+.038;
    if(variant%2===0)roof(m,xx-.017,top,zz-.015,w+.034,d+.03,.16,'#4c7980');
    else{m.box(xx+.12,top,zz+.12,.21,.13,.22,body);ac(m,xx+.40,top,zz+.31,.12);}
    crown(m,x+.122,y,z+.74,.108,n%4);
  }
  function shop(m,x,y,z,n){
    m.box(x+.035,y,z+.04,.93,.03,.92,'#b7a88c','#e8d6ae');y+=.03;
    const pair=n%2===0, colors=pair?['#e8ad75','#89bab3']:['#efd2a7','#da9671'];
    for(let k=0;k<2;k++){
      const xx=x+.11+k*.396,zz=z+.21,w=.38,d=.47,ht=k===0?.53:.43;
      m.box(xx,y,zz,w,ht,d,colors[k]);
      windows(m,xx,y+.23,zz,w,d,1,2,.19,'regular');
      facePanel(m,xx,y,zz,w,d,0,.027,.053,.204,.179,'#377784',.008,3);
      facePanel(m,xx,y,zz,w,d,0,.255,.011,.088,.22,'#295864',.009,3);
      if(k===0)roof(m,xx-.025,y+ht,zz-.025,w+.05,d+.05,.15,pair?'#a75442':'#537a84');
      else{terrace(m,xx-.01,y+ht,zz-.01,w+.02,d+.02);ac(m,xx+.13,y+ht+.039,zz+.15,.10);}
      for(let stripe=0;stripe<5;stripe++){
        const X=xx+stripe*w/5,front=zz+d;
        const color=stripe%2?'#fff1c8':k===0?'#e07451':'#198682';
        m.quad([X,y+.276,front],[X+w/5,y+.276,front],[X+w/5,y+.232,front+.143],[X,y+.232,front+.143],color);
        m.box(X,y+.204,front+.138,w/5,.028,.013,color);
      }
    }
    bench(m,x+.18,y,z+.844);crown(m,x+.841,y,z+.804,.09,n%4);
  }
  function garden(m,x,y,z){
    m.box(x+.07,y,z+.07,.86,.055,.86,'#b5ab8e','#d7ccac');m.box(x+.11,y+.055,z+.11,.78,.011,.78,'#779675');
    m.ring(x+.42,y+.068,z+.55,.22,.19,.95,.009,'#82b6b1','#82b6b1',10);
    for(let k=0;k<15;k++){
      const dx=.17+seed(k+4)*.66,dz=.14+seed(k+43)*.69;
      if(Math.hypot(dx-.42,dz-.55)<.20)continue;
      m.ring(x+dx,y+.065,z+dz,.047,.044,.3,.10+seed(k)*.09,k%3?'#7e9a59':'#9ca860',undefined,5);
      if(k%3===0)m.ring(x+dx,y+.183,z+dz,.028,.028,.65,.028,'#d88a70',undefined,5);
    }
  }
  function bench(m,x,y,z){
    m.box(x,y+.055,z,.28,.033,.082,'#aa7e55');m.box(x,y+.075,z+.074,.28,.076,.017,'#bc9365');
    for(const a of [.035,.215])m.box(x+a,y,z+.016,.025,.058,.048,'#506568');
  }
  function shelter(m,x,y,z){
    m.box(x+.035,y,z+.055,.93,.035,.89,'#b3aea0','#d5cbb4');
    y+=.035;
    const cx=x+.48,cz=z+.51;
    const foot=y+.003;
    // An understated contact shade keeps the waiting spot legible at icon size.
    m.ring(cx+.062,foot,cz-.044,.284,.205,1,.002,'#aea997','#aea997',10,.13);
    pillar(m,cx,y,cz,.58,.019,'#61736e');
    const hub=[cx,y+.645,cz], color=['#36978b','#ffdd99','#287d79','#baddb0'];
    const at=(j,r,h)=>[cx+r*Math.cos(j*Math.PI/4+.12),y+h,cz+r*Math.sin(j*Math.PI/4+.12)];
    for(let j=0;j<8;j++){
      const inner=at(j,.167,.617),next=at(j+1,.167,.617);
      const lip=at(j,.375,.498),end=at(j+1,.375,.498);
      m.tri(hub,next,inner,color[j%4]);
      m.quad(inner,next,end,lip,color[j%4]);
      m.quad(lip,end,at(j+1,.375,.468),at(j,.375,.468),j%2?'#ddb979':'#28736e');
      rod(m,[cx,y+.392,cz],at(j,.353,.499),.008,'#645846',3);
    }
    m.ring(cx,y+.641,cz,.023,.023,.67,.022,'#b68f53');
    person(m,x+.616,y+.006,z+.40,'#df7753');
    person(m,x+.338,y+.006,z+.525,'#507bb0');
    // Tactile blocks beside the signal identify the pedestrian waiting area.
    yardLine(m,x+.736,y+.002,z+.70,.172,.133,'#e6b852');
    for(let j=0;j<3;j++)yardLine(m,x+.75+.046*j,y+.003,z+.715,.013,.100,'#bd8b33');
    pillar(m,x+.858,y,z+.656,.45,.014,'#576665');
    m.box(x+.813,y+.382,z+.638,.085,.137,.051,'#34514f');
    m.box(x+.840,y+.462,z+.691,.032,.031,.005,'#f8a170');
    m.box(x+.840,y+.408,z+.691,.032,.031,.005,'#91ba99');
  }
  function lamp(m,x,y,z){
    pillar(m,x,y,z,.27,.012,'#667373');m.box(x-.009,y+.26,z-.012,.074,.015,.025,'#677579');m.box(x+.045,y+.253,z-.02,.038,.016,.038,'#ecd9a3');
  }
  function car(m,x,y,z,along,col){
    const part=(dx,h,dz,w,H,d,color)=>along?m.box(x+dx,y+h,z+dz,w,H,d,color):m.box(x+dz,y+h,z+dx,d,H,w,color);
    for(const dx of [.04,.18])for(const dz of [-.006,.095])part(dx,.005,dz,.04,.042,.019,'#344348');
    part(0,.028,0,.25,.046,.11,col);part(.045,.074,.012,.153,.039,.086,'#55737c');part(.067,.113,.013,.103,.010,.084,col);
    part(.231,.046,.015,.021,.018,.024,'#e9d9ab');
  }
  function street(m,x,y,z,type,links,n){
    const pave=type==='permeable',Y=y+.045;
    const asphalt=pave?'#84a299':'#435760',curb='#d6cfb7';
    const {N,S,W,E}=links;
    const start=y;
    m.box(x+.09,start,z+.09,.82,Y-start,.82,curb);
    const strip=(dx,dz,w,d)=>m.box(x+dx,Y,z+dz,w,.009,d,asphalt);
    strip(.20,.20,.60,.60);
    if(N){m.box(x+.09,start,z,.82,Y-start,.21,curb);strip(.20,0,.60,.21);}
    if(S){m.box(x+.09,start,z+.79,.82,Y-start,.21,curb);strip(.20,.79,.60,.21);}
    if(W){m.box(x,start,z+.09,.21,Y-start,.82,curb);strip(0,.20,.21,.60);}
    if(E){m.box(x+.79,start,z+.09,.21,Y-start,.82,curb);strip(.79,.20,.21,.60);}
    const thin=(dx,dz,w,d,col)=>m.box(x+dx,Y+.011,z+dz,w,.004,d,col);
    for(const [on,dx,dz,w,d] of [[N,.493,0,.014,.17],[S,.493,.83,.014,.17],[W,0,.493,.17,.014],[E,.83,.493,.17,.014]])
      if(on)thin(dx,dz,w,d,pave?'#c0ceb3':'#dfc786');
    const count=[N,S,E,W].filter(Boolean).length;
    if(count>2){
      for(let k=0;k<6;k++){if(W)thin(.146,.24+k*.09,.075,.053,'#e1ded0');if(N)thin(.24+k*.09,.146,.053,.075,'#e1ded0');}
    }else if(!pave)thin(.46,.46,.073,.035,'#e5ca87');
    if(links.crossX||links.crossZ){
      for(let k=0;k<6;k++){
        if(links.crossX)thin(.23+k*.095,.43,.050,.13,'#fff3d6');
        if(links.crossZ)thin(.43,.23+k*.095,.13,.050,'#fff3d6');
      }
    }
    if(pave)for(let k=0;k<4;k++)thin(.24,.25+k*.13,.50,.009,'#b3c4b4');
    if(n%2===0)lamp(m,x+.13,Y,z+.14);
    if(count===2 && n%3===1){crown(m,x+.14,Y,z+.17,.076,n%4);crown(m,x+.84,Y,z+.82,.083,(n+1)%4);}
    if(n%5===0){
      pillar(m,x+.83,Y,z+.15,.072,.016,'#52757d');m.ring(x+.83,Y+.067,z+.15,.019,.019,.87,.031,'#d3ad85',undefined,6);
    }
    if(count===2&&!pave&&n%3!==1)car(m,x+.32,Y+.015,z+.32,!!(E||W),['#df9d55','#cf705e','#d7d8c2','#5e91a7'][n%4]);
  }
  function basin(m,x,y,z,stored){
    m.ring(x+.5,y,z+.5,.45,.42,.98,.035,'#a28b63','#cbbd94',12);
    m.ring(x+.5,y+.035,z+.5,.39,.36,.98,.014,'#7d9767','#a5ad78',12);
    const rx=stored?.35:.20,rz=stored?.31:.16;
    m.ring(x+.50,y+.049,z+.49,rx,rz,.99,stored?.038:.012,'#548f9b',stored?'#66bac8':'#8bb9b0',12);
    if(stored)m.box(x+.39,y+.088,z+.46,.17,.004,.014,'#c1e6df');
    for(let k=0;k<6;k++){
      const a=k*.35+.14,px=x+.5+.36*Math.cos(a),pz=z+.5+.34*Math.sin(a);
      m.ring(px,y+.04,pz,.025,.025,.24,.11,'#729244',undefined,5);
    }
    m.box(x+.12,y+.035,z+.25,.16,.045,.09,'#9b9b8b');
  }
  function seaWall(m,x,y,z,side){
    const along=side==='north'||side==='south';
    const px=x+(side==='east'?.88:0),pz=z+(side==='south'?.88:0);
    const w=along?1:.12,d=along?.12:1;
    m.box(px,y,pz,w,Landscape.wallHeight-.06,d,'#738483');
    m.box(px-.01,y+Landscape.wallHeight-.06,pz-.01,w+.02,.06,d+.02,'#cbb887','#dfc897');
    if((x+z)%3===0){
      const scaleX=px+(along?.36:-.011),scaleZ=pz+(along?-.011:.36);
      m.box(scaleX,y+.03,scaleZ,along?.092:.142,Landscape.wallHeight-.053,along?.142:.092,'#f8e9bd');
      for(let j=0;j<4;j++)m.box(scaleX-.003,y+.071+j*.151,scaleZ-.003,along?.098:.148,.051,along?.148:.098,'#c76744');
    }
    for(const at of [.12,.62]){
      m.box(px+(along?at:.01),y+.005,pz+(along?.01:at),along?.08:.13,Landscape.wallHeight-.10,along?.13:.08,'#a1a799');
    }
  }
  function fillSample(m,x,y,z){
    // Cutaway sample of the added earth, shown in the tool palette and inspector.
    m.box(x+.075,y,z+.075,.85,.13,.85,'#b48661','#cca47a');
    m.box(x+.085,y+.13,z+.085,.83,.047,.83,'#e4c697');
    m.box(x+.090,y+.177,z+.090,.82,.166,.82,'#b79772');
    m.box(x+.094,y+.343,z+.094,.812,.055,.812,'#91a674','#b4c98b');
    crown(m,x+.74,y+.398,z+.25,.11,1);
  }

  function drainMouth(m,cx,baseY,cz,side,installed,closed,markerTop){
    // Cross-section of a culvert seen from the sea. The hinge sits above the flap.
    const normal={west:[-1,0],east:[1,0],north:[0,-1],south:[0,1]}[side];
    const point=(across,high,out)=>[cx+across*normal[1]+out*normal[0],baseY+high,cz-across*normal[0]+out*normal[1]];
    const slab=(left,low,back,width,height,depth,color,cap=color)=>{
      const a=point(left,low,back),b=point(left+width,low,back+depth);
      m.box(Math.min(a[0],b[0]),a[1],Math.min(a[2],b[2]),Math.abs(b[0]-a[0]),height,Math.abs(b[2]-a[2]),color,cap);
    };
    slab(-.33,0,0,.66,.42,.14,'#869a97','#b8c8bf');
    slab(-.228,.052,.14,.456,.294,.055,'#324e55','#617773');
    slab(-.186,.08,.195,.372,.236,.012,'#263e49');
    slab(-.33,.395,-.015,.66,.044,.18,'#647f80','#d8dfbf');
    if(!installed)return;
    const hinge=.32,lip=closed?.070:.192,reach=closed?.219:.435;
    const plate=[point(-.191,hinge,.219),point(.191,hinge,.219),point(.191,lip,reach),point(-.191,lip,reach)];
    m.quad(...plate,'#188a87');rod(m,plate[2],plate[3],.013,'#eed59b');
    for(const u of [-.131,.131])rod(m,point(u,hinge,.226),point(u,lip,reach+.009),.012,'#82bfaa');
    rod(m,point(-.229,hinge+.005,.219),point(.229,hinge+.005,.219),.021,'#d4aa60');
    // A striped marker makes the position visible even above the model's highest tide.
    const top=Math.max(baseY+.56,markerTop),[px,py,pz]=point(.269,.44,.081);
    pillar(m,px,py,pz,top-py,.022,'#566c70');
    m.ring(px,top-.095,pz,.034,.034,1,.055,'#f4d89d',undefined,8);
    m.ring(px,top-.04,pz,.046,.046,.77,.063,closed?'#d78d41':'#4ba799',undefined,8);
  }

  function drainGrate(m,x,y,z){
    m.box(x+.12,y,z+.22,.135,.018,.24,'#797e73','#d4c795');
    m.box(x+.134,y+.018,z+.234,.107,.009,.212,'#374e55');
    for(let j=0;j<4;j++)m.box(x+.134,y+.027,z+.256+j*.05,.107,.006,.014,'#aebbb1');
  }
  function models(m,type,x,y,z,n,links,stored=false){
    const invention=Inventions.catalog.get(type);
    if(invention)Inventions.draw(m,invention,x,y,z,stored,links);
    else if(type==='home')house(m,x,y,z,n);
    else if(type==='school')school(m,x,y,z);
    else if(type==='clinic')clinic(m,x,y,z);
    else if(type==='tower')office(m,x,y,z,n);
    else if(type==='apartment')apartment(m,x,y,z,n);
    else if(type==='shop')shop(m,x,y,z,n);
    else if(type==='tree'){
      m.ring(x+.50,y,z+.50,.33,.28,.94,.032,'#88a777','#91ad78',10);
      crown(m,x+.47,y+.032,z+.49,.235,n%4);crown(m,x+.76,y+.03,z+.28,.125,(n+1)%4);
    }
    else if(type==='shelter')shelter(m,x,y,z);
    else if(type==='garden')garden(m,x,y,z);
    else if(type==='basin')basin(m,x,y,z,stored);
    else if(type==='raisedLand')fillSample(m,x,y,z);
    else if(type==='tideGate')drainMouth(m,x+.5,y,z+.51,'south',true,true,y+.59);
    else if(type==='seawall')seaWall(m,x,y,z,'west');
    else if(type==='road'||type==='permeable')street(m,x,y,z,type,links||{N:false,S:false,E:true,W:true},n);
  }
  function ferry(m,x,y,z){
    const pts=[[-.18,-.44],[0,-.57],[.18,-.44],[.18,.38],[.10,.49],[-.10,.49],[-.18,.38]];
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length];
      m.quad([x+a[0]*.74,y,z+a[1]*.86],[x+b[0]*.74,y,z+b[1]*.86],[x+b[0],y+.13,z+b[1]],[x+a[0],y+.13,z+a[1]],'#315c70');
      m.tri([x,y+.13,z],[x+b[0],y+.13,z+b[1]],[x+a[0],y+.13,z+a[1]],'#d1c7a8');
    }
    m.box(x-.135,y+.13,z-.29,.27,.13,.59,'#e8dfc5');
    m.box(x-.139,y+.18,z-.25,.278,.06,.50,'#5a8a96');m.box(x-.14,y+.25,z-.30,.28,.026,.60,'#f0e2c7');
    m.box(x-.09,y+.278,z-.13,.18,.086,.30,'#d9decf');m.box(x-.052,y+.36,z+.03,.10,.08,.09,'#bd6e52');
  }
  function sailboat(m,x,y,z,accent){
    const bow=[x,y+.067,z-.33],stern=[x,y+.067,z+.23],keel=[x,y+.005,z+.04];
    for(const sign of [-1,1]){
      const rail=[x+sign*.109,y+.08,z+.09];
      m.tri(bow,rail,keel,'#f5e4bb');m.tri(rail,stern,keel,'#d46b50');
      m.tri(bow,stern,rail,'#c48d56');
    }
    pillar(m,x,y+.065,z-.012,.56,.009,'#786e58');
    m.tri([x+.007,y+.596,z-.012],[x+.007,y+.178,z+.237],[x+.007,y+.158,z-.012],accent);
    m.tri([x-.008,y+.537,z-.026],[x-.008,y+.12,z-.263],[x-.008,y+.148,z-.036],'#fff0c4');
  }

  function promenade(m,sea){
    const y=sea+.23,start=2.04,end=11.92;
    // A pile-supported walk meets the existing shoreline; water can pass beneath it.
    m.box(.62,y-.052,start,.38,.052,end-start,'#957d68','#e5c491');
    for(let j=0;j<21;j++){
      const zz=start+j*.479;
      m.box(.622,y+.001,zz,.37,.003,.010,'#c09c72');
      if(j%2!==0)continue;
      m.box(.653,sea-.06,zz,.048,.29,.051,'#786f60');
      if((zz>2.85&&zz<4.38)||(zz>8.18&&zz<9.95)||j===20)continue;
      m.box(.65,y,zz,.024,.168,.023,'#3e6566');
      m.box(.653,y+.146,zz,.021,.020,.475,'#ecdfb2');
    }
    for(const zz of [2.50,5.13,7.41,10.49,11.48]){
      lamp(m,.69,y,zz);
      m.box(.81,y,zz+.12,.13,.065,.20,'#b38762','#647850');
      crown(m,.873,y+.065,zz+.23,.109,Math.floor(zz)%4);
    }
    // The port square projects out over the water at the end of the market street.
    m.box(-.50,y-.080,8.24,1.12,.080,1.64,'#998771','#edd4a6');
    for(const xx of [-.46,.4])for(const zz of [8.29,9.73])m.box(xx,sea-.06,zz,.09,.28,.09,'#6c756d');
    for(let i=0;i<9;i++)yardLine(m,-.48,y+.002,8.27+i*.19,1.08,.009,'#d2b48f');
    m.ring(.05,y+.004,9.08,.408,.426,1,.026,'#d8a275','#e3bb8b',16);
    m.ring(.05,y+.030,9.08,.325,.336,1,.020,'#fff1cd','#f4dfb2',16);
    // Two wind-filled sails form the square's landmark. Separate faces read from the rear.
    for(const [xx,zz,h,dir,col] of [[-.01,9.08,.81,1,'#fdf0cd'],[.108,9.03,.58,-1,'#3db2b5']]){
      pillar(m,xx,y+.05,zz,h,.013,'#8a6c50');
      const tip=[xx,y+h+.047,zz],foot=[xx,y+.134,zz],end=[xx+.035,y+.253,zz+dir*.30],fold=[xx-.108,y+.329,zz+dir*.144];
      m.tri(tip,end,fold,col);m.tri(tip,fold,foot,col);m.tri(foot,fold,end,col);
    }
    for(const zz of [8.38,9.56]){bench(m,.25,y,zz);lamp(m,-.38,y,zz);}
    for(const zz of [8.37,9.62])crown(m,.51,y,zz,.129,0);
    for(const [xx,zz,color] of [[-.20,8.68,'#398999'],[.23,9.39,'#d67350']])person(m,xx,y+.005,zz,color);
  }
  function islandPark(m,sea){
    const x=-1.66,z=7.55,top=sea+.32;
    m.ring(x,sea-.06,z,1.17,.88,.93,.22,'#ad9978','#cbb790',14,.12);
    m.ring(x,sea+.16,z,1.085,.82,.95,.16,'#96895f','#84ad68',14,.12);
    const path=[[x-.66,z+.33],[x-.17,z+.03],[x+.34,z-.08],[x+.74,z-.17],[x+.99,z-.23]];
    for(let i=0;i<path.length-1;i++){
      const [ax,az]=path[i],[bx,bz]=path[i+1];
      m.quad([ax,top+.004,az-.083],[ax,top+.004,az+.083],[bx,top+.004,bz+.083],[bx,top+.004,bz-.083],'#ead5aa');
    }
    const bx=x+.91,bz=z-.22;
    for(let i=0;i<8;i++){
      const ax=bx+i*.18,ay=top+.013+.084*Math.sin(i*Math.PI/7)-.092*i/7;
      m.box(ax,ay-.045,bz-.10,.181,.045,.20,'#8f7351','#d4aa78');
      for(const side of [-.106,.106]){
        m.box(ax,ay,bz+side,.015,.115,.015,'#427e79');
        const by=top+.013+.084*Math.sin(Math.min(7,i+1)*Math.PI/7)-.092*Math.min(7,i+1)/7;
        rod(m,[ax,ay+.113,bz+side],[ax+.18,by+.113,bz+side],.008,'#73aca1');
      }
    }
    for(const [ox,oz,r,k] of [[-.53,-.24,.25,0],[-.20,-.44,.28,1],[.37,-.39,.20,2],[.40,.33,.20,0],[-.66,.03,.12,2]]){
      crown(m,x+ox,top,z+oz,r,k);
      if(r>.21)crown(m,x+ox+r*.49,top+.12,z+oz+.031,r*.61,(k+1)%4);
    }
    for(let i=0;i<15;i++){
      const a=i*2*Math.PI/15;
      m.ring(x-.17+.24*Math.cos(a),top+.005,z+.36+.09*Math.sin(a),.034,.030,.67,.044,i%2?'#bf705e':'#ebbb67',undefined,6);
    }
    bench(m,x+.20,top,z+.10);lamp(m,x+.67,top,z-.03);
  }
  function sandCove(m,sea){
    const coast=[[1.01,10.17],[.48,10.25],[.14,10.57],[-.12,11.05],[-.32,11.89],[-.21,12.49],[.26,12.94],[1.01,13.10],[1.46,13.12]];
    for(let i=0;i<coast.length-1;i++){
      const [x,z]=coast[i],[nx,nz]=coast[i+1],front=sea+.045;
      m.quad([x,front,z],[nx,front,nz],[Math.max(1,nx),sea+.13,nz],[Math.max(1,x),sea+.13,z],'#e5c789');
      m.quad([x-.17,sea+.006,z],[nx-.17,sea+.006,nz],[nx,front,nz],[x,front,z],'#bacba2');
    }
    for(const [x,z,r] of [[.31,11.44,.15],[.52,12.26,.20],[.48,11.11,.13]]){
      m.ring(x,sea+.093,z,r,r*.6,.64,.13,'#b5a577','#bec290',7,.2);
      m.ring(x,sea+.20,z,r*.53,r*.36,.32,.14,'#779251','#9bb453',6,.1);
    }
  }
  function harbor(m,waterline,scenic){
    const sea=Landscape.seaLevels[0];
    m.owner=-1;
    const surface=(x0,z0,x1,z1)=>m.quad([x0,waterline,z0],[x0,waterline,z1],[x1,waterline,z1],[x1,waterline,z0],'#008ca4',1);
    if(waterline===sea)surface(-180,-180,180,180);
    else {
      // Keep the open sea outside the coastline, including when land behind a dike stays dry.
      surface(-180,-180,180,0);surface(-180,size,180,180);
      surface(-180,0,0,size);surface(size,0,180,size);
      Landscape.heights.forEach((level,i)=>{
        if(level<0){const x=i%size,z=Math.floor(i/size);surface(x,z,x+1,z+1);}
      });
    }
    if(!scenic)return;
    // Outlying rocky islets and anchored buoys add depth around the editable coastline.
    for(const [x,z,r] of [[1.0,size+1.15,.28],[size+.97,1.39,.38],[1.15,-1.25,.43],[-1.19,8.70,.14]]){
      m.ring(x,sea-.02,z,r,r*.65,.81,.18,'#a5a38c','#a3ad85',8,.24);
      if(r>.35){m.ring(x,sea+.16,z,r*.78,r*.50,.66,.06,'#94a77e','#9aad82',8,.24);pine(m,x+.09,sea+.21,z,r*.27);}
    }
    sandCove(m,sea);islandPark(m,sea);
    promenade(m,sea);
    sailboat(m,-.79,waterline,8.72,'#e89351');sailboat(m,-.49,waterline,10.25,'#47b1bc');
    const x=-.30,z=5.8;
    m.ring(x,sea-.04,z,.28,.27,.85,.22,'#919383','#c2c0a8',10);
    for(let i=0;i<4;i++)m.ring(x,sea+.18+i*.14,z,.13-i*.009,.13-i*.009,.94,.14,i%2?'#bb6954':'#f1e0bc',undefined,10);
    m.ring(x,sea+.74,z,.15,.15,.98,.044,'#435d64');m.ring(x,sea+.784,z,.099,.099,1,.13,'#d3c08e',undefined,8);
    m.ring(x,sea+.91,z,.14,.14,.16,.10,'#98564d',undefined,10);
    for(const [px,pz] of [[.99,3.07],[.99,3.6],[.99,4.13]]){
      m.box(px-.80,sea+.18,pz,.80,.052,.16,'#927b5d','#c4a77c');
      for(const dx of [-.72,-.25])m.box(px+dx,sea,pz+.05,.035,.255,.035,'#756a53');
    }
    ferry(m,-.09,waterline,3.67);ferry(m,-1.22,waterline,1.9);
    for(const [bx,bz] of [[-.7,6.9],[-1.5,4.7],[.1,.9]]){m.ring(bx,waterline,bz,.05,.05,.55,.10,'#e1a459');pillar(m,bx,waterline+.10,bz,.08,.011,'#e4d9ae');}
    // Short glints are fixed to the water and also appear in software rendering.
    for(let i=0;i<260;i++){
      const px=seed(i+90)*(size+11)-5,pz=seed(i+490)*(size+9)-4;
      if(px>.82&&px<size+.1&&pz>-.05&&pz<size+.05)continue;
      const w=.025+seed(i+870)*.15;
      m.quad([px,waterline+.005,pz],[px+w*.34,waterline+.005,pz+.009],[px+w,waterline+.005,pz+.013],[px+w*.71,waterline+.005,pz+.003],'#9ccbd0');
    }
  }
  function border(m,x,y,z,color){
    for(const off of [.02,.954]){
      m.box(x+.02,y,z+off,.955,.014,.025,color);
      m.box(x+off,y,z+.02,.025,.014,.955,color);
    }
  }
  // Draw the exposed earth from the same heights that determine flooding.
  function relief(m,x,z,level,terrain,heightOnly,filled){
    const top=groundHeight(level);
    const sides=[[0,-1],[1,0],[0,1],[-1,0]];
    for(const [dx,dz] of sides){
      const nx=x+dx,nz=z+dz;
      const near=(nx<0||nz<0||nx>=size||nz>=size)?-1:terrain[nz*size+nx];
      if(near>=level)continue;
      const bottom=near<0?-.27:groundHeight(near);
      const sx=x+(dx===1?1:0)+dx*.002,sz=z+(dz===1?1:0)+dz*.002;
      const point=(u,h)=>[sx+(dx===0?u:0),h,sz+(dz===0?u:0)];
      const stripe=(lo,hi,col)=>{
        const a=Math.max(lo,bottom),b=Math.min(hi,top);
        if(b>a)m.quad(point(0,a),point(1,a),point(1,b),point(0,b),col);
      };
      stripe(-.27,-.13,'#a9856b');stripe(-.13,-.047,'#c79d74');stripe(-.047,.021,'#e2bb86');
      stripe(.02,.145,'#b49d79');stripe(.145,.18,'#e1cba0');stripe(.18,.39,'#b6a889');stripe(.39,.451,'#92a679');
      stripe(.45,.60,'#8e9b90');stripe(.60,.635,'#c5c8ac');stripe(.635,.815,'#8b9c94');stripe(.815,.881,'#608b77');
      if(filled){
        // Distinguish the new fill from natural terraces at an exposed cut face.
        stripe(top-.37,top-.17,'#b88c65');
        stripe(top-.17,top-.13,'#dfc398');
        stripe(top-.13,top-.044,'#b69675');
      }
      if(near<0)continue;
      const inset=level===2?.086:.066;
      const lx=x+(dx===1?1-inset:0),lz=z+(dz===1?1-inset:0);
      yardLine(m,lx,top+.003,lz,dx?inset:1,dz?inset:1,level===2?'#47795f':'#879861');
      const width=heightOnly?.029:.017;
      yardLine(m,lx+(dx<0?inset-width:0),top+.004,lz+(dz<0?inset-width:0),dx?width:1,dz?width:1,'#f3e4b4');
    }
  }
  // The simulation samples water at plot centres. The renderer preserves those
  // samples, sharing the edges of wet plots and tapering the perimeter to land.
  function floodSurface(m,board,terrain,result){
    const water=result.groundWater;
    if(!water.size)return;
    const tide=Landscape.seaLevels[result.strength];
    const dirs=[[0,-1],[1,0],[0,1],[-1,0]],sideNames=['north','east','south','west'];
    const index=(x,z)=>x<0||z<0||x>=size||z>=size?-1:z*size+x;
    const bed=i=>groundHeight(terrain[i]);
    const sample=new Map();
    const edgeInfo=new Map();
    for(const [i,height] of water){
      const x=i%size,z=Math.floor(i/size),ground=bed(i);
      sample.set(i,[x+.5,height,z+.5,Math.max(.06,.52-(height-ground)*.70)]);
      edgeInfo.set(i,dirs.map(([dx,dz],side)=>{
        const j=index(x+dx,z+dz);
        if(water.has(j))return 'joined';
        if(j<0||terrain[j]<0){
          const boundary=Landscape.edges[i].find(e=>e.side===sideNames[side]);
          if(board.walls?.includes(boundary?.area))return 'wall';
          if(result.mode==='sea'&&ground<tide)return 'ocean';
          return 'shore';
        }
        return bed(j)>=height?'bank':'shore';
      }));
    }

    function midpoint(i,side){
      const [x,height,z,tint]=sample.get(i),[dx,dz]=dirs[side],kind=edgeInfo.get(i)[side];
      let reach=.5,y=height,color=tint;
      if(kind==='joined'){
        const j=index(Math.floor(x)+dx,Math.floor(z)+dz);
        y=Math.max((height+water.get(j))*.5,Math.max(bed(i),bed(j))+.003);
        color=(tint+sample.get(j)[3])*.5;
      }else if(kind==='shore'){
        reach=.44-.035*seed(i*7+side);y=bed(i)+.004;color=.94;
      }else if(kind==='ocean'){y=tide;color=0;}
      return [x+dx*reach,y,z+dz*reach,color];
    }

    // Only edge-connected plots around this corner exchange samples. Two pools
    // touching diagonally keep independent shorelines.
    const cornerCache=new Map();
    function corner(i,x,z){
      const key=x+','+z+','+i;
      if(cornerCache.has(key))return cornerCache.get(key);
      const nearby=[index(x-1,z-1),index(x,z-1),index(x-1,z),index(x,z)].filter(j=>water.has(j));
      const group=[i];
      for(let k=0;k<group.length;k++){
        const cx=group[k]%size,cz=Math.floor(group[k]/size);
        for(const j of nearby)if(!group.includes(j)&&Math.abs(j%size-cx)+Math.abs(Math.floor(j/size)-cz)===1)group.push(j);
      }
      let sum=0,colorSum=0,highestBed=-Infinity,shore=false,ocean=false,offsetX=0,offsetZ=0;
      for(const j of group){
        const cx=j%size,cz=Math.floor(j/size);
        sum+=water.get(j);colorSum+=sample.get(j)[3];highestBed=Math.max(highestBed,bed(j));
        for(const side of [x===cx?3:1,z===cz?0:2]){
          const kind=edgeInfo.get(j)[side];
          if(kind==='ocean')ocean=true;
          if(kind!=='shore')continue;
          shore=true;
          if(group.length===1){
            offsetX-=dirs[side][0]*.17;offsetZ-=dirs[side][1]*.17;
          }
        }
      }
      // Keep the exact tide line on an open coast, even at a plot junction.
      let point;
      if(ocean)point=[x,tide,z,0];
      else if(shore)point=[x+offsetX,highestBed+.004,z+offsetZ,.94];
      else point=[x,Math.max(sum/group.length,highestBed+.003),z,colorSum/group.length];
      for(const j of group)cornerCache.set(x+','+z+','+j,point);
      return point;
    }

    // Cubic interpolation of height has a horizontal tangent at plot centres
    // and seams. Position is bilinear so neighbouring patches meet exactly.
    const mix=(a,b,t)=>a+(b-a)*t;
    function patch(a,b,c,d){
      const rows=[];
      for(let row=0;row<=3;row++){
        const v=row/3,sv=v*v*(3-2*v),points=[];
        for(let col=0;col<=3;col++){
          const u=col/3,su=u*u*(3-2*u);
          points.push([0,1,2,3].map(k=>{
            const t=k===1||k===3?su:u,r=k===1||k===3?sv:v;
            return mix(mix(a[k],b[k],t),mix(c[k],d[k],t),r);
          }));
        }
        rows.push(points);
      }
      for(let row=0;row<3;row++)for(let col=0;col<3;col++){
        const p=rows[row][col],q=rows[row+1][col],r=rows[row+1][col+1],s=rows[row][col+1];
        m.waterTriangle(p,q,r);m.waterTriangle(p,r,s);
      }
    }
    for(const [i,center] of sample){
      const x=i%size,z=Math.floor(i/size),[n,e,s,w]=dirs.map((_,side)=>midpoint(i,side));
      m.owner=i;
      patch(corner(i,x,z),n,w,center);
      patch(n,corner(i,x+1,z),center,e);
      patch(w,center,corner(i,x,z+1),s);
      patch(center,e,s,corner(i,x+1,z+1));
    }
  }
  function scene(board,terrain,result,selected=-1,heightOnly=false){
    const mode=result?result.mode+'-'+result.strength:'clear',key=mode+':'+selected+':'+heightOnly;
    const cached=worldCache.find(entry=>entry.board===board&&entry.key===key);
    if(cached)return cached.mesh;
    const m=new CityEngine.Mesh();harbor(m,Landscape.seaLevels[result?.mode==='sea'?result.strength:0],!heightOnly);
    const fill=new Set(board.terrainRaised||[]),gates=new Set(board.valves||[]);
    const roadAt=(x,z)=> x>=0&&z>=0&&x<size&&z<size&&roadTypes.has(Inventions.role(board[z*size+x]));
    for(let i=0;i<terrain.length;i++){
      const x=i%size,z=Math.floor(i/size),level=terrain[i],type=board[i],Y=groundHeight(level),role=Inventions.role(type);
      if(level<0)continue;
      m.owner=i; const lawn=lawns[level][Math.floor(seed(i+31)*3)];
      const surface=result?.groundWater.get(i),wet=surface!==undefined,hot=result?.hot.has(i);
      m.box(x,-.27,z,1,Y+.231,1,ground[level],ground[level]);
      m.box(x,Y-.041,z,1,.041,1,ground[level],lawn,2);
      relief(m,x,z,level,terrain,heightOnly,fill.has(i));
      if(fill.has(i)){
        // A few survey marks remain visible on level ground where the cut face is hidden.
        for(const [dx,dz] of [[.04,.04],[.87,.87]])yardLine(m,x+dx,Y+.004,z+dz,.09,.048,'#e3c492');
      }
      if(heightOnly){
        m.box(x+.01,Y+.003,z+.01,.98,.005,.014,ground[level]);
        m.box(x+.01,Y+.003,z+.01,.014,.005,.98,ground[level]);
        continue;
      }
      if(!type){
        for(let k=0;k<3;k++){
          const px=x+.12+.72*seed(i*7+k),pz=z+.12+.71*seed(i*13+k+82);
          m.ring(px,Y+.001,pz,.028,.014,.35,.020,'#9db77b',undefined,4);
        }
        const rim=['#c49a65','#9faf75','#59896e'][level], y=Y+.002;
        m.quad([x,y,z],[x,y,z+1],[x+.016,y,z+1],[x+.016,y,z],rim);
        m.quad([x,y,z],[x,y,z+.016],[x+1,y,z+.016],[x+1,y,z],rim);
      }
      if(hot)m.box(x+.014,Y+.006,z+.014,.972,.008,.972,'#e3a167');
      const links={N:roadAt(x,z-1),S:roadAt(x,z+1),W:roadAt(x-1,z),E:roadAt(x+1,z)};
      if(roadTypes.has(role)){
        links.crossX=(x>0&&board[i-1]==='shelter')||(x<size-1&&board[i+1]==='shelter');
        links.crossZ=(z>0&&board[i-size]==='shelter')||(z<size-1&&board[i+size]==='shelter');
      }
      models(m,type,x,Y+.012,z,i,links,result?.held.has(i));
      if(['clinic','shop','apartment','tower'].includes(type)){
        if(i%2){bench(m,x+.13,Y+.04,z+.14);crown(m,x+.81,Y+.025,z+.17,.09,i%4);}
        else {m.box(x+.105,Y+.028,z+.73,.08,.03,.13,'#b4a88b');crown(m,x+.145,Y+.058,z+.79,.087,i%4);}
      }
      for(const edge of Landscape.edges[i]){
        if(board.walls?.includes(edge.area))seaWall(m,x,Y,z,edge.side);
      }
      if(x===1||(x===2&&z<2)){
        m.box(x,Y+.003,z,.065,.012,1,'#d1c4a7');
        for(const zz of [.12,.58]){m.box(x+.016,Y+.01,z+zz,.024,.10,.024,'#7e8276');}
        m.box(x+.017,Y+.093,z,.017,.018,1,'#a7a798');
      }
      // Join neighbouring road surfaces across the small terrain terraces.
      if(roadTypes.has(role)){
        for(const [dx,dz] of [[1,0],[0,1]]){
          if(!roadAt(x+dx,z+dz))continue;
          const other=i+dx+dz*size,level2=groundHeight(terrain[other])+(Inventions.role(board[other])==='raised'?Landscape.deck:.045);
          const level1=Y+(role==='raised'?Landscape.deck:.045);
          if(Math.abs(level2-level1)<.01)continue;
          const a=level1+.023,b=level2+.023;
          const from=level1<level2?.52:.98,to=level1<level2?1.02:1.48;
          const point=(at,across,h)=>dx?[x+at,h,z+across]:[x+across,h,z+at];
          const ramp=(l,r,color,lift=0)=>m.quad(point(from,l,a+lift),point(from,r,a+lift),point(to,r,b+lift),point(to,l,b+lift),color);
          ramp(.09,.91,'#d2c8ac');ramp(.20,.80,'#4a5b61',.006);
          ramp(.49,.505,'#e6c875',.009);
        }
      }
      if(!wet&&hot&&roadTypes.has(role))border(m,x,Y+.012+(role==='raised'?Landscape.deck:.045),z,'#ea9955');
      if(i===selected)border(m,x,wet?surface+.025:Y+.08,z,'#ffe597');
    }
    if(!heightOnly){
      for(const outlet of Landscape.outlets){
        const coastCell=outlet.coastCell??outlet.cell,x=coastCell%size,z=Math.floor(coastCell/size);
        const side=Landscape.edges[coastCell].find(edge=>edge.area===outlet.coast)?.side;
        if(!side)continue;
        const cx=x+(side==='west'?0:side==='east'?1:.5),cz=z+(side==='north'?0:side==='south'?1:.5);
        m.owner=coastCell;
        const installed=gates.has(outlet.id),closed=installed&&result?.closedValves?.has(outlet.id);
        const bottom=groundHeight(Landscape.heights[coastCell])-.18,base=outlet.mouth-.08;
        if(side==='west')m.box(cx-.14,bottom,cz-.33,.20,base-bottom,.66,'#87938b');
        if(side==='south')m.box(cx-.33,bottom,cz-.06,.66,base-bottom,.20,'#87938b');
        drainMouth(m,cx,base,cz,side,installed,closed,
          Math.max(groundHeight(terrain[coastCell])+.39,Landscape.seaLevels[3]+.14));
        m.owner=outlet.cell;
        drainGrate(m,outlet.cell%size,groundHeight(terrain[outlet.cell])+.058,Math.floor(outlet.cell/size));
      }
      if(result?.groundWater.size)floodSurface(m,board,terrain,result);
    }
    const out=m.finish();worldCache.unshift({board,key,mesh:out});worldCache.length=Math.min(worldCache.length,4);return out;
  }
  const icons=new Map();
  function icon(type){
    if(icons.has(type))return icons.get(type);
    const design=Inventions.catalog.get(type);
    if(design){
      const canvas=document.createElement('canvas');canvas.width=120;canvas.height=86;
      Inventions.preview(canvas,design);
      const url=canvas.toDataURL();icons.set(type,url);return url;
    }
    const m=new CityEngine.Mesh();
    m.box(.025,-.078,.025,.95,.078,.95,'#b6baa3','#a8ba8e');
    models(m,type==='move'?'school':type,0,.003,0,2);
    const out=document.createElement('canvas');out.width=120;out.height=86;
    const tall=type==='tower'||type==='apartment';
    const civicIcon=['clinic','school','move','seawall'].includes(type);
    CityEngine.draw(out,m.finish(),{yaw:-.53,pitch:.54,center:[.5,tall?(type==='tower'?.99:.64):(civicIcon?.43:.23),.5],span:tall?2.15:1.47,vertical:tall?(type==='tower'?2.55:1.67):(civicIcon?1.34:1.1)},true);
    const url=out.toDataURL();icons.set(type,url);return url;
  }
  return {scene,icon,groundHeight,addModel:models};
})();
