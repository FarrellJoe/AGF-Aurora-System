import * as T from "three";
import type { StoreProduct } from "@/modules/storefront/domain/catalog";

// Calibration on a 180 x 330 reference grid inside the 933 x 1400 catalogue shots.
// Each landmark is [shaft centre, row, visible half-width]. Trace cuff to ankle.
type Mark = [number, number, number];
type Profile = [Mark,Mark,Mark,Mark];
const backs:Record<string,Profile>={
 A01:[[90,69,56],[90,98,54],[90,212,42],[96,294,43]],
 A02:[[94,65,56],[94,113,51],[98,211,39],[100,298,43]],
 A03:[[93,66,54],[93,95,52],[92,214,39],[98,297,43]],
 A04:[[86,22,60],[86,68,56],[89,189,39],[92,297,44]],
 A05:[[88,79,54],[88,118,50],[91,218,39],[91,292,40]],
 A06:[[94,58,56],[94,115,50],[96,219,38],[98,306,41]],
 A07:[[83,94,51],[83,141,47],[84,226,39],[86,325,43]],
 A08:[[89,44,58],[89,95,53],[90,209,40],[93,313,43]],
 A09:[[99,74,54],[99,115,50],[101,221,38],[104,290,40]],
 A10:[[90,65,55],[90,104,51],[93,223,39],[96,292,41]],
 A11:[[97,49,57],[98,90,54],[100,207,39],[101,292,42]],
 A12:[[94,23,60],[95,66,55],[98,210,39],[100,287,42]],
 A13:[[94,19,61],[94,71,55],[95,205,40],[98,275,43]]
};
const sides:Profile[]=[
 [[116,49,60],[108,99,54],[89,205,42],[62,303,55]],
 [[134,62,55],[120,110,50],[93,209,43],[62,304,56]]
];

async function photograph(url:string){
  const image=new Image();
  image.src=url;
  await image.decode();
  const surface=document.createElement("canvas");
  surface.width=420; surface.height=770;
  const ctx=surface.getContext("2d")!;
  ctx.drawImage(image,245,245,420,770,0,0,420,770);
  return ctx.getImageData(0,0,420,770).data;
}

function landmark(profile:Profile,t:number){
  const y=T.MathUtils.lerp(profile[0][1],profile[3][1],t);
  const i=y<profile[1][1]?0:y<profile[2][1]?1:2;
  const a=profile[i]!,b=profile[i+1]!,f=(y-a[1])/(b[1]-a[1]);
  return {x:T.MathUtils.lerp(a[0],b[0],f),r:T.MathUtils.lerp(a[2],b[2],f),y};
}

// Build an unlit cylindrical texture. The back logo is sampled only once.
// The front continues the weave where there is no straight-on product shot.
export async function knitTexture(product:StoreProduct){
  const profile=backs[product.id];
  const rear=product.images.find(photo=>photo.src.includes("belakang"));
  if(!profile||!rear)throw new Error("Foto belakang tidak tersedia");
  const play=product.id==="A08";
  const sources=await Promise.all([rear,...(play?product.images.slice(0,2):[])].map(p=>photograph(p.src)));
  const profiles=[profile,...sides];
  const size=512, pixels=new Uint8Array(size*size*4);
  const branded=["A01","A05","A09","A10"].includes(product.id);
  for(let row=0;row<size;row++){
    const t=Math.min(1,row/(size-1));
    const marks=profiles.map(p=>landmark(p,t));
    for(let col=0;col<size;col++){
      const theta=(col/size-.5)*Math.PI*2;
      let panel=0, u=Math.sin(theta);
      if(play){
        const quarter=Math.round(theta/(Math.PI/2));
        panel=Math.abs(quarter)===1?(quarter===1?1:2):0;
        u=Math.sin(theta-quarter*Math.PI/2);
      }else if(branded){
        // Plain yarn outside the central embroidered panel.
        u=Math.abs(theta)<.85 ? Math.sin(theta) : Math.sign(theta)*(.75+.045*Math.cos(6*theta));
      }else if(product.id==="A06"||product.id==="A07"){
        // Match the horizontal repeat to the photographed cross or diamond pitch.
        const repeats=product.id==="A06"?12:6;
        const phase=theta/(2*Math.PI)*repeats;
        u=(phase-Math.round(phase))*(product.id==="A06" ? .5 : .99);
      }else{
        u=.32*Math.sin(theta*4);
      }
      const {x,r,y}=marks[panel]!;
      const slope=panel===1 ? .22 : panel===2 ? .27 : 0;
      const sx=Math.round((x+r*u)*7/3);
      const curve=product.id==="A11" ? .13+.45*t*t : .13;
      const sy=Math.round((y+r*(curve*u*u+slope*u)*(1-t*.65))*7/3);
      const source=sources[panel]!;
      const idx=4*(Math.min(769,sy)*420+Math.min(419,Math.max(0,sx)));
      const dst=4*(row*size+col);
      for(let ch=0;ch<3;ch++)pixels[dst+ch]=source[idx+ch]!;
      pixels[dst+3]=255;
    }
  }
  const map=new T.DataTexture(pixels,size,size);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}
