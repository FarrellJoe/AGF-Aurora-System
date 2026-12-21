"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Outfit, studio } from "./outfit-scene";

export function KnitModel({product,bottom,shoe,angle,detail}:Outfit & {angle:number;detail:boolean}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const scene=useRef<ReturnType<typeof studio>|null>(null);
  const latest=useRef({product,bottom,shoe,angle,detail});
  const [failed,setFailed]=useState(false);

  useEffect(()=>{
    latest.current={product,bottom,shoe,angle,detail};
    scene.current?.update(latest.current,angle,detail);
  },[product,bottom,shoe,angle,detail]);

  useEffect(()=>{
    let cancelled=false;
    void import("./outfit-scene").then(({studio})=>{
      if(cancelled||!ref.current)return;
      scene.current=studio(ref.current);
      scene.current.update(latest.current,latest.current.angle,latest.current.detail);
    }).catch(()=>{if(!cancelled)setFailed(true)});
    return ()=>{
      cancelled=true;
      scene.current?.dispose();
      scene.current=null;
    };
  },[]);

  if(failed)return <div className="relative h-72 w-2/3">
    <Image fill alt={product.nama} className="object-contain" src={product.images[0]!.src}/>
    <p className="absolute bottom-0 bg-white text-xs">WebGL tidak tersedia · Foto artikel</p>
  </div>;
  return <canvas ref={ref} width={720} height={960}
    aria-label={["Model 3D",product.nama,bottom.label,shoe.label].join(" · ")}
    className="w-[84%] max-w-[332px]"/>;
}
