/* The Three.js view, hit testing, and CPU fallback share one orthographic camera basis. */
const CityEngine = (() => {
  const mapCenter=Landscape.size/2, shadowExtent=Landscape.size+1;
  const shadowWidth=2*shadowExtent;
  const rgbCache = new Map();
  function rgb(hex){
    if (!rgbCache.has(hex)) {
      const n=parseInt(hex.slice(1),16);
      rgbCache.set(hex,[n>>16,(n>>8)&255,n&255].map(v=>v/255));
    }
    return rgbCache.get(hex);
  }
  const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
  const sun=unit([-.65,1.45,.65]);
  class Mesh {
    constructor(){this.coords=[];this.color=[];this.light=[];this.surface=[];this.ids=[];this.owner=-1;}
    tri(a,b,c,color,mat=0){
      const u=b.map((v,j)=>v-a[j]),v=c.map((n,j)=>n-a[j]);
      const n=unit([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]);
      const dot=Math.max(0,n.reduce((s,d,i)=>s+d*sun[i],0));
      const shade= .76+.11*Math.max(0,n[1])+.16*dot+.035*n[0];
      const col=rgb(color);
      this.coords.push(...a,...b,...c);this.ids.push(this.owner);
      for(let i=0;i<3;i++){this.color.push(...col);this.light.push(shade);this.surface.push(mat);}
    }
    quad(a,b,c,d,col,m=0){this.tri(a,b,c,col,m);this.tri(a,c,d,col,m);}
    box(x,y,z,w,h,d,col,top=col,mat=0){
      const X=x+w,Y=y+h,Z=z+d;
      this.quad([x,Y,z],[x,Y,Z],[X,Y,Z],[X,Y,z],top,mat);
      this.quad([x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z],col,mat);
      this.quad([X,y,z],[x,y,z],[x,Y,z],[X,Y,z],col,mat);
      this.quad([x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z],col,mat);
      this.quad([X,y,Z],[X,y,z],[X,Y,z],[X,Y,Z],col,mat);
    }
    ring(x,y,z,rx,rz,topRadius,ht,color,cap=color,sides=8,turn=0){
      const a=[],b=[];
      for(let i=0;i<sides;i++){
        const t=i*2*Math.PI/sides+turn,dx=rx*Math.cos(t),dz=rz*Math.sin(t);
        a.push([x+dx,y,z+dz]);b.push([x+dx*topRadius,y+ht,z+dz*topRadius]);
      }
      for(let i=0;i<sides;i++){
        const j=(i+1)%sides;this.quad(a[j],a[i],b[i],b[j],color);
        if(topRadius)this.tri(b[j],b[i],[x,y+ht,z],cap);
      }
    }
    finish(){this.coords=new Float32Array(this.coords);this.color=new Float32Array(this.color);this.light=new Float32Array(this.light);this.surface=new Float32Array(this.surface);this.ids=new Int16Array(this.ids);return this;}
  }
  function basis(camera,w,h){
    const {yaw,pitch}=camera, cs=Math.cos(yaw),sn=Math.sin(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
    const scale=Math.min(w/(camera.span||13.1), h/(camera.vertical||9.45))*(camera.zoom||1);
    return {r:[cs,0,-sn],u:[-sn*sp,cp,-cs*sp],v:[sn*cp,sp,cs*cp],c:camera.center||[mapCenter,.45,mapCenter],sx:2*scale/w,sy:2*scale/h,scale,w,h};
  }
  function project(x,y,z,b) {
    x-=b.c[0];y-=b.c[1];z-=b.c[2];
    return [b.w/2+b.scale*(x*b.r[0]+z*b.r[2]),b.h/2-b.scale*(x*b.u[0]+y*b.u[1]+z*b.u[2]),x*b.v[0]+y*b.v[1]+z*b.v[2]];
  }
  const scratch=document.createElement('canvas'), mapSize=384;
  function shadowsFor(mesh,center,width){
    if(mesh.shadowPixels)return mesh.shadowPixels;
    const depths=new Float32Array(mapSize*mapSize).fill(-1000),p=mesh.coords;
    const lx=[],ly=[],lz=[];
    for(let t=0;t<mesh.ids.length;t++){
      for(let k=0;k<3;k++){
        const j=t*9+k*3,x=p[j]-center,y=p[j+1]-.65,z=p[j+2]-center;
        lx[k]=(.5+(x+z)*.707107/width)*mapSize;
        ly[k]=(.5+(x*.596+y*.535-z*.596)/width)*mapSize;
        lz[k]=-x*.378+y*.845+z*.378;
      }
      const ux=lx[1]-lx[0],uy=ly[1]-ly[0],vx=lx[2]-lx[0],vy=ly[2]-ly[0],det=ux*vy-uy*vx;
      if(Math.abs(det)<.0001)continue;
      const x0=Math.max(0,Math.floor(Math.min(...lx))),x1=Math.min(mapSize-1,Math.ceil(Math.max(...lx)));
      const y0=Math.max(0,Math.floor(Math.min(...ly))),y1=Math.min(mapSize-1,Math.ceil(Math.max(...ly)));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const dx=x+.5-lx[0],dy=y+.5-ly[0],u=(dx*vy-dy*vx)/det,v=(ux*dy-uy*dx)/det;
        if(u<0||v<0||u+v>1)continue;
        const d=lz[0]+u*(lz[1]-lz[0])+v*(lz[2]-lz[0]),i=y*mapSize+x;
        if(d>depths[i])depths[i]=d;
      }
    }
    mesh.shadowPixels=depths;return depths;
  }
  function software(mesh,camera,target,icon){
    const ratio=Math.min(1,1120/target.width),w=Math.round(target.width*ratio),h=Math.round(target.height*ratio);
    if(scratch.width!==w)scratch.width=w;if(scratch.height!==h)scratch.height=h;
    const ctx=scratch.getContext('2d'),img=ctx.createImageData(w,h),pixels=new Uint32Array(img.data.buffer),depths=new Float32Array(w*h).fill(-Infinity);
    pixels.fill(icon?0xffecf1ed:0xffab9766);
    const inspect=icon==='inspect',center=inspect?.5:mapCenter,width=inspect?3.5:shadowWidth,bias=inspect?.014:.075;
    const b=basis(camera,w,h),p=mesh.coords,shadows=icon===true?null:shadowsFor(mesh,center,width);
    const pack=(r,g,b)=> (255<<24)|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|Math.min(255,r);
    const waters=Array.from({length:64},(_,i)=>{const t=i/63;return pack(47+63*t,126+59*t,156+35*t);});
    const X=new Float64Array(3),Y=new Float64Array(3),Z=new Float64Array(3);
    for(let t=0;t<mesh.ids.length;t++){
      const j=t*9;
      for(let k=0;k<3;k++){
        const at=j+k*3,x=p[at]-b.c[0],y=p[at+1]-b.c[1],z=p[at+2]-b.c[2];
        X[k]=w/2+b.scale*(x*b.r[0]+z*b.r[2]);Y[k]=h/2-b.scale*(x*b.u[0]+y*b.u[1]+z*b.u[2]);Z[k]=x*b.v[0]+y*b.v[1]+z*b.v[2];
      }
      const ux=X[1]-X[0],uy=Y[1]-Y[0],vx=X[2]-X[0],vy=Y[2]-Y[0],det=ux*vy-uy*vx;
      if(Math.abs(det)<.001)continue;
      const minX=Math.max(0,Math.floor(Math.min(X[0],X[1],X[2]))),maxX=Math.min(w-1,Math.ceil(Math.max(X[0],X[1],X[2]))),minY=Math.max(0,Math.floor(Math.min(Y[0],Y[1],Y[2]))),maxY=Math.min(h-1,Math.ceil(Math.max(Y[0],Y[1],Y[2])));
      const mul=mesh.light[t*3]*255,col=mesh.color,red=col[j]*mul,green=col[j+1]*mul,blue=col[j+2]*mul;
      const lit=pack(red,green,blue),shade=pack(red*.69,green*.75,blue*.80);
      const ax=p[j],ay=p[j+1],az=p[j+2],dx1=p[j+3]-ax,dy1=p[j+4]-ay,dz1=p[j+5]-az,dx2=p[j+6]-ax,dy2=p[j+7]-ay,dz2=p[j+8]-az;
      const water=mesh.surface[t*3]===1,invu=vy/det,invv=-uy/det;
      for(let y=minY;y<=maxY;y++){
        const dy=y+.5-Y[0],dx=minX+.5-X[0];
        let u=(dx*vy-dy*vx)/det,v=(ux*dy-uy*dx)/det;
        for(let x=minX;x<=maxX;x++,u+=invu,v+=invv){
          if(u<0||v<0||u+v>1)continue;
          const i=y*w+x,d=Z[0]+u*(Z[1]-Z[0])+v*(Z[2]-Z[0]);
          if(d<depths[i])continue;
          const wx=ax+u*dx1+v*dx2,wy=ay+u*dy1+v*dy2,wz=az+u*dz1+v*dz2;
          let pixel=lit;
          if(water){
            const coast=Math.max(0,Math.min(1,1.12-Math.sqrt(((wx-mapCenter)*(wx-mapCenter)+(wz-mapCenter)*(wz-mapCenter))/(Landscape.size*Landscape.size))+.10));
            pixel=waters[Math.min(63,Math.floor((coast*.96+.03)*63))];
          }
          if(shadows){
            const sx=((.5+(wx+wz-2*center)*.707107/width)*mapSize)|0;
            const sy=((.5+((wx-wz)*.596+(wy-.65)*.535)/width)*mapSize)|0;
            const sd=(-wx+wz)*.378+(wy-.65)*.845;
            if(sx>=0&&sx<mapSize&&sy>=0&&sy<mapSize&&shadows[sy*mapSize+sx]>sd+bias){
              pixel=water?pack((pixel&255)*.75,((pixel>>8)&255)*.8,((pixel>>16)&255)*.83):shade;
            }
          }
          depths[i]=d;pixels[i]=pixel;
        }
      }
    }
    ctx.putImageData(img,0,0);return scratch;
  }
  function draw(target,mesh,cam,icon=false){
    const b=basis(cam,target.width,target.height);
    const src=VillageView.render(mesh,b,icon) || software(mesh,cam,target,icon);
    target.getContext('2d').drawImage(src,0,0,target.width,target.height);return b;
  }
  function pick(mesh,b,x,y){
    let answer=-1,nearest=-Infinity;const p=mesh.coords;
    for(let i=0;i<mesh.ids.length;i++){
      const j=i*9, A=project(p[j],p[j+1],p[j+2],b),B=project(p[j+3],p[j+4],p[j+5],b),C=project(p[j+6],p[j+7],p[j+8],b);
      const ux=B[0]-A[0],uy=B[1]-A[1],vx=C[0]-A[0],vy=C[1]-A[1],det=ux*vy-uy*vx;
      if(Math.abs(det)<.0001)continue;
      const dx=x-A[0],dy=y-A[1],u=(dx*vy-dy*vx)/det,v=(ux*dy-uy*dx)/det;
      if(u<0||v<0||u+v>1)continue;
      const d=A[2]+u*(B[2]-A[2])+v*(C[2]-A[2]);
      if(d>=nearest){nearest=d;answer=mesh.ids[i];}
    }
    return answer;
  }
  return {Mesh, draw, pick, project};
})();
