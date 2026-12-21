import * as T from "three";
import {knitTexture} from "./knit-texture";
import type { StoreProduct } from "@/modules/storefront/domain/catalog";

type Piece = { id: string; label: string; swatch: string };
export type Outfit = { product: StoreProduct; bottom: Piece; shoe: Piece };
type Ring = [height: number, width: number, depth: number, offset?: number];
type Shape = (point: T.Vector3, angle: number, color: T.Color) => void;
const tau = Math.PI * 2;

// Dimensions in cm. Cross sections run from sole to upper thigh, toes along +Z.
function loft(parent: T.Group, rings: Ring[], color: string, shape?: Shape, roughness = .88, steps = 80) {
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],uv:number[]=[];
  const base = new T.Color(color);
  for (const [i, [y, rx, rz, z = 0]] of rings.entries()) {
    for (let j = 0; j <= steps; j++) {
      uv.push(j/steps,i/(rings.length-1));
      const a = j * tau / steps;
      const point = new T.Vector3(rx * Math.sin(a), y, z + rz * Math.cos(a));
      const tint = base.clone();
      shape?.(point, a, tint);
      positions.push(...point.toArray());
      colors.push(...tint.toArray());
      const stride=steps+1,k=i*stride+j;
      if(i&&j<steps)indices.push(k-stride,k+1-stride,k,k,k+1-stride,k+1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness,side:T.DoubleSide}));
  parent.add(mesh);
  return mesh;
}

function cord(parent:T.Group, points:number[][], radius:number, color:string) {
  const curve = new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
  const geometry = new T.TubeGeometry(curve,24,radius,7,false);
  parent.add(new T.Mesh(geometry,new T.MeshStandardMaterial({color})));
}

const bell=(x:number,width:number)=>Math.exp(-((x/width)**2));

function ringsBetween(from:number,to:number,steps:number,section:(height:number)=>Ring){
  return Array.from({length:steps+1},(_,i)=>section(from+(to-from)*i/steps));
}

// Shin, paired calf muscles, ankle bones and Achilles tendon share one continuous profile.
function calf(parent:T.Group, product:StoreProduct,side:number) {
  const top=product.kategori==="wudhu"?40:30.5;
  const section=(y:number):Ring=>{
    const muscle=bell(y-32,11.6);
    const radius=3.03+2.18*muscle+.43*bell(y-9,2.25)+.84*bell(y-46,6);
    return [y,radius,radius*1.14+.35*muscle,-.86*muscle+.12*bell(y-13,4)];
  };
  const anatomy=(p:T.Vector3,a:number)=>{
    const inner=side*Math.sin(a),front=Math.cos(a);
    p.x+=side*(.42*bell(p.y-33,6)-.32*bell(p.y-26,5));
    p.x+=Math.sin(a)*.32*bell(p.y-9+inner*.7,1.45)*Math.abs(inner)**5;
    p.z+=.26*Math.max(front,0)**14*bell(p.y-22,11);
    p.z-=.38*Math.max(-front,0)**12*bell(p.y-14,5);
  };
  const sock=loft(parent,ringsBetween(5,top,150,section),"white",(p,a,c)=>{
    anatomy(p,a);
    const d=top-p.y, rib=Math.cos(48*a);
    const cuff=d<4.2;
    const crease=bell(p.y-11,2.6)*Math.sin(p.y*4+Math.sin(a)*2);
    const scale=1.023+(cuff ? .029 : 0)+rib*(cuff ? .009 : .003)+.012*crease-.09*bell(d,.15);
    p.x*=scale;p.z*=scale;
    p.y+=.15*Math.sin(a+side)+.075*Math.sin(3*a);
    const occlusion=.74+.26*Math.min(1,Math.max(0,p.y-9)/3);
    c.multiplyScalar(occlusion*(.93+.08*rib+.045*crease+.035*Math.sin(d*10+Math.sin(48*a))));
  },.96,192);
  const uv=sock.geometry.getAttribute("uv");
  for(let i=0;i<uv.count;i++)uv.setY(i,Math.min(1,(1-uv.getY(i))*(top-5)/(top-10.1)));
  if(top<39)loft(parent,ringsBetween(top-.65,45,55,section),"#c08a6b",(p,a,c)=>{
    anatomy(p,a);
    c.multiplyScalar((1-.25*bell(p.y-top,.52))*(1-.19*Math.max(0,Math.cos(a+Math.PI))));
  });
  return sock.material;
}

function bottoms(parent:T.Group,bottom:Piece) {
  if(bottom.id!=="pleated-skirt")return;
  const skirt=ringsBetween(35,86,76,y=>{
    const flare=(86-y)/51;
    return [y,18.3+3.4*flare**1.7,14.8+2.7*flare**2];
  });
  loft(parent,skirt,bottom.swatch,(p,a,c)=>{
    const t=(86-p.y)/51;
    const phase=24*a+.36*Math.sin(5*a+2*t)+.42*Math.sin(a*3)*t;
    const fold=Math.sin(phase)+.42*Math.sin(2*phase)+.16*Math.sin(3*phase);
    const factor=1+fold*(.023+.041*t)+.019*Math.sin(7*a+t);
    p.x*=factor;p.z*=factor;
    c.multiplyScalar((.93+.2*fold)*(p.y<35.8 ? .82 : 1));
    p.y+=.48*Math.sin(5*a)+.18*Math.sin(11*a)+.18*fold;
  },.94,384);
}

function trousers(parent:T.Group,bottom:Piece,side:number) {
  if(bottom.id==="pleated-skirt")return;
  const denim=bottom.id==="denim-blue", formal=bottom.id==="trouser-black";
  const hem=denim?38:formal?33:35;
  const fabric=(y:number):Ring=>{
    const rise=(y-hem)/(86-hem);
    const r=(formal?7.55:6.85)+1.6*rise+.4*bell(y-47,4)+.55*bell(y-68,10);
    return [y,r,r*1.16,.66*bell(y-47,5)];
  };
  const cloth=(p:T.Vector3,a:number,c:T.Color)=>{
    const y=p.y, sin=Math.sin(a), cos=Math.cos(a);
    const seam=Math.max(0,side*sin)**120;
    const knee=y-46+side*1.25;
    const diagonal=knee+2.4*sin*side+1.5*cos;
    const compression=(.55-.35*cos)*(.64+.36*Math.sin(3*a+.1*y));
    const fold=bell(diagonal-1,1.3)-.75*bell(diagonal-2.7,.82)
      +.63*bell(knee-2.4*sin+3,1.35)-.45*bell(knee-2.4*sin+4.7,.78);
    const drape=.26*Math.cos(6*a+.085*y)+.12*Math.sin(9*a+y*.085);
    const twist=bell(y-hem-5,2.1)*Math.sin(1.1*y+2.5*sin);
    const relief=(formal ? .55 : 1)*(compression*fold*.94+drape+.17*twist)+seam*.11;
    p.x+=sin*relief;p.z+=cos*relief;
    p.x-=side*(y-hem)*.036;
    if(formal)p.z+=cos**31*.49;
    p.y+=.38*sin*side+.23*Math.sin(3*a);
    c.multiplyScalar((1+.14*relief-.14*seam)*(y<hem+.55 ? .73 : 1));
  };
  loft(parent,ringsBetween(hem,86,124,fabric),bottom.swatch,cloth,.93,128);
  if(!formal){
    const cuffHeight=denim?3.35:1.85;
    const rolls=ringsBetween(hem-.18,hem+cuffHeight,18,y=>{
      const [,x,z]=fabric(y);
      const bulge=.33+.085*Math.cos((y-hem)*tau/cuffHeight);
      return [y,x+bulge,z+bulge];
    });
    loft(parent,rolls,denim?"#486592":bottom.swatch,(p,a,c)=>{
      const edge=p.y-hem;
      cloth(p,a,c);
      if(edge>cuffHeight-.2)c.multiplyScalar(.63);
      if(denim&&Math.sin(a)*side>.978)c.set(Math.sin(a)*side>.998?"#912f31":"#e3d9bf");
    },.95,128);
  }
}

function footwear(parent:T.Group,shoe:Piece,side:number){
  const sneaker=shoe.id==="sneaker-white", derby=shoe.id==="derby-black", flat=shoe.id==="flat-neutral";
  const rubber=sneaker?"#e4e1da":"#211e20", h=sneaker?3:flat?1.2:2.1;
  const outline:Shape=(p,a)=>{
    const t=Math.cos(a);
    p.x*=1+.13*t-.14*Math.exp(-((t+.22)**2)*10);
    p.x-=side*Math.max(t,0)**3*.85;
  };
  loft(parent,[[0,0,0,7],[0,5.25,13.85,7],[.35,5.5,14.1,7],[h-.24,5.54,14.1,7],[h,5.36,14,7]],rubber,(p,a,c)=>{
    outline(p,a,c);
    if(p.y<h-.25){
      p.y+=.62*bell(p.z-21,3)+(!sneaker&&!flat ? .65*bell(p.z-3.5,3):0);
      if(p.y<.5)c.multiplyScalar(.7+.22*Math.sin(76*a));
    }
  },.82,192);
  loft(parent,[[h-.49,5.59,14.15,7],[h-.26,5.59,14.15,7]],sneaker?"#97968f":"#654531",outline);
  if(sneaker)loft(parent,[[.46,5.57,14.17,7],[1.25,5.57,14.17,7]],"#dad7cc",(p,a,c)=>{
    outline(p,a,c);p.y+=.48*bell(p.z-21,3);
    c.multiplyScalar(.91+.09*Math.cos(a*108));
  },.9,324);
  // The upper narrows around the instep, leaving a collar around the sock.
  const upper=loft(parent,[[h,5.35,14,7],[h+1.6,5.37,13.94,7],[h+2.55,5.23,13.45,6.65],
    [h+3.2,5.05,12.3,5.8],[h+3.55,4.86,10.3,4.1],[h+4.1,4.62,8,2.15],
    [h+5.1,4.45,6.2,.38],[h+5.6,4.1,5.75,.12],[h+5.7,3.25,4.1,0],[h+4.8,2.7,3.7,0]],shoe.swatch,(p,a,c)=>{
      const ox=p.x;
      outline(p,a,c);
      p.x=T.MathUtils.lerp(p.x,ox,T.MathUtils.smoothstep(p.y-h,2,5.1));
      const heel=Math.max(0,Math.min(1,(7-p.z)/7));
      p.y+=Math.min(1,(p.y-h)/4)*heel*(sneaker?3:flat ? .45 : 1.55);
      const arch=Math.min(1,Math.max(0,(p.y-h)/4));
      p.y+=arch*(sneaker?1.5:derby?1.05:.38)*bell(p.z-6.5,4.7)*bell(p.x,3.9);
      p.y+=.34*bell(p.z-21,2.8);
      if(p.y<h+.35)c.multiplyScalar(.72);
    },sneaker ? .88 : .45);
  // Project the trim onto this shoe's upper before applying the leg's world transform.
  const ray=new T.Raycaster();
  function trimPath(points:number[][],radius:number,tone:string){
    const path=new T.CatmullRomCurve3(points.map(([x,,z])=>new T.Vector3(x,0,z)));
    const samples=path.getPoints(24).map(p=>{
      ray.set(new T.Vector3(p.x,25,p.z),new T.Vector3(0,-1,0));
      const hit=ray.intersectObject(upper,false)[0];
      return [p.x,(hit?.point.y??h)+radius*.36,p.z];
    });
    cord(parent,samples,radius,tone);
  }
  // Eyelets and crossed laces sit on the instep, following the actual upper.
  if(sneaker||derby){
    const lace=sneaker?"#f0ede2":"#352e2b";
    const welt=sneaker?"#bebbb0":"#51463f";
    const spacing=sneaker?1.35:1.12;
    const eyelet=(x:number,z:number)=>{
      ray.set(new T.Vector3(x,24,z),new T.Vector3(0,-1,0));
      const hit=ray.intersectObject(upper,false)[0];
      if(!hit?.face)return;
      const metal=new T.Mesh(new T.TorusGeometry(.29,.073,6,16),new T.MeshStandardMaterial({color:welt,metalness:.32,roughness:.35}));
      metal.position.copy(hit.point);
      metal.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),hit.face.normal);
      parent.add(metal);
    };
    for(const direction of [-1,1]){
      const x=direction*(sneaker?2.18:1.8);
      trimPath([[x*1.33,0,5],[x*1.42,0,9],[x*1.37,0,13]],.085,welt);
      for(let i=0;i<5;i++){
        const z=6.55+i*spacing;
        eyelet(x,z);
        if(i<4)trimPath([[x,0,z],[0,0,z+spacing/2],[-x,0,z+spacing]],sneaker ? .225 : .15,lace);
      }
    }
    const end=6.55+4*spacing;
    trimPath([[-2,0,end],[0,0,end+.17],[2,0,end]],.18,lace);
    trimPath([[-4,0,14],[0,0,15],[4,0,14]],.092,welt);
    trimPath([[-4,0,14.38],[0,0,15.38],[4,0,14.38]],.052,welt);
  }else{
    const trim=flat?"#484448":"#b47d54";
    trimPath([[-4,0,9],[-3.6,0,15],[0,0,18.7],[3.6,0,15],[4,0,9]],.14,trim);
    for(let i=-2;i<=2;i++){
      trimPath([[-4,0,10+i*.34],[0,0,10+i*.34],[4,0,10+i*.34]],.24,shoe.swatch);
    }
    if(flat){
      cord(parent,[[-1.35,h+4.84,10],[0,h+4.95,10],[1.35,h+4.84,10]],.14,"#c29757");
      for(const direction of [-1,1]){
        const loop=new T.Mesh(new T.TorusGeometry(.39,.105,8,20),new T.MeshStandardMaterial({color:"#c29757",metalness:.44,roughness:.32}));
        loop.rotation.x=Math.PI*.39;
        loop.position.set(direction*1.45,h+4.79,10);
        parent.add(loop);
      }
    }else{
      trimPath([[-1.1,0,10],[0,0,10],[1.1,0,10]],.3,"#3c2119");
    }
  }
  // Wrap the heel counter in one continuous seam from welt to welt.
  const panel:number[][]=[];
  for(let i=-48;i<=48;i++){
    const a=i*Math.PI/96;
    const y=h+.06+(sneaker?4.55:2.75)*Math.cos(a)**.67;
    const outward=new T.Vector3(Math.sin(a),0,-Math.cos(a));
    ray.set(new T.Vector3(0,y,1.25).addScaledVector(outward,24),outward.negate());
    const hit=ray.intersectObject(upper,false)[0];
    if(hit)panel.push(hit.point.toArray());
  }
  cord(parent,panel,.085,sneaker?"#b5b2ac":shoe.swatch);
  if(sneaker){
    const tab:number[][]=[];
    for(let i=0;i<=16;i++){
      ray.set(new T.Vector3(0,h+.1+i*.48,-18),new T.Vector3(0,0,1));
      const hit=ray.intersectObject(upper,false)[0];
      if(hit)tab.push(hit.point.toArray());
    }
    for(const offset of [-.52,.52]){
      cord(parent,tab.map(([x,y,z])=>[x!+offset,y!,z!+.04]),.095,"#c6c2bc");
    }
  }
}

function release(group:T.Group){
  group.traverse(obj=>{
    if(obj instanceof T.Mesh){
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });
  group.clear();
}

export function studio(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setSize(720,960,false);
  const scene=new T.Scene(),model=new T.Group();
  const camera=new T.OrthographicCamera(-30,30,40,-40,.1,500);
  camera.position.set(0,76,185);camera.lookAt(0,32,0);
  const key=new T.DirectionalLight(0xfff5ea,2.05),rim=new T.DirectionalLight(0xddeeff,2.25);
  key.position.set(-4,6,5);rim.position.set(3,2,-4);
  scene.add(model,key,rim,new T.HemisphereLight(0xffffff,0xb9bfd0,1.65));
  const shadow=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 v;void main(){vec2 d=v-.5;gl_FragColor=vec4(.07,.09,.14,.42*exp(-13.*dot(d,d)));}"});
  const maps=new Map<string,Promise<T.DataTexture>>();
  let previous:Outfit|undefined,disposed=false;
  let version=0;
  function update(outfit:Outfit,angle:number,detail:boolean){
    const {shoe,bottom,product}=outfit;
    if(previous?.product!==product||previous.shoe!==shoe||previous.bottom!==bottom){
      const request=++version;
      release(model);
      bottoms(model,bottom);
      const socks:T.MeshStandardMaterial[]=[];
      for(const side of [-1,1]){
        const leg=new T.Group();
        leg.position.set(side*8.8,0,side*3.4-2);
        leg.rotation.y=side*.22;
        model.add(leg);
        const yarn=calf(leg,product,side);
        yarn.color.set(product.swatchPrimary);
        socks.push(yarn);
        trousers(leg,bottom,side);
        footwear(leg,shoe,side);
        const contact=new T.Mesh(new T.PlaneGeometry(23,43),shadow.clone());
        contact.rotation.x=-Math.PI/2;contact.position.set(0,-.05,7);leg.add(contact);
      }
      delete canvas.dataset.motif;
      const ready=maps.get(product.id)??knitTexture(product);
      maps.set(product.id,ready);
      void ready.then(texture=>{
        if(disposed||request!==version)return;
        for(const yarn of socks){
          yarn.map=texture;
          yarn.color.set("white");
          yarn.needsUpdate=true;
        }
        renderer.render(scene,camera);
        canvas.dataset.motif=product.sku;
      }).catch(()=>{
        maps.delete(product.id);
        if(!disposed&&request===version)canvas.dataset.motif="unavailable";
      });
      previous=outfit;
    }
    camera.zoom=detail?1.81:1;
    camera.position.y=detail?39:76;
    camera.lookAt(0,detail?20:32,0);
    camera.updateProjectionMatrix();
    model.rotation.y=((angle%360)-32)*Math.PI/180;
    renderer.render(scene,camera);
  }
  return {update,dispose(){
    disposed=true;
    for(const map of maps.values())void map.then(texture=>texture.dispose(),()=>{});
    maps.clear();
    release(model);shadow.dispose();renderer.dispose();
  }};
}
