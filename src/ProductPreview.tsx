import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, MoveHorizontal } from 'lucide-react';
import './product-preview.css';

const slides=[
 {id:'guia-interno',title:'Guia completo',tag:'KIT PRINCIPAL',description:'Como usar os materiais na rotina de hospedagem.'},
 {id:'limpeza',title:'Checklist geral de limpeza',tag:'KIT PRINCIPAL',description:'Conferência dos ambientes antes da chegada.'},
 {id:'cozinha',title:'Checklist da cozinha',tag:'KIT PRINCIPAL',description:'Organização e conferência dos utensílios.'},
 {id:'bolso',title:'Checklist de bolso',tag:'PRESENTE GRATUITO',description:'A conferência essencial em mãos.'},
 {id:'mensagens',title:'Mensagens prontas',tag:'PRESENTE GRATUITO',description:'Instruções de check-in para personalizar.'},
 {id:'cinco-estrelas',title:'Guia da Hospedagem 5 Estrelas',tag:'BÔNUS DO KIT',description:'Cuidados com os primeiros minutos da estadia.'},
];
export default function ProductPreview(){
 const track=useRef<HTMLDivElement>(null);
 const [active,setActive]=useState(0);
 const [stops,setStops]=useState<number[]>([0]);
 function positions(){
   const el=track.current;if(!el)return [0];
   const max=Math.max(0,el.scrollWidth-el.clientWidth);
   return Array.from(el.children).map(child=>Math.min(max,(child as HTMLElement).offsetLeft)).filter((value,i,all)=>i===0||value-all[i-1]>2);
 }
 function sync(){
   const el=track.current;if(!el)return;
   const points=positions();let best=0,dist=Infinity;
   points.forEach((point,i)=>{const d=Math.abs(point-el.scrollLeft);if(d<dist){best=i;dist=d;}});
   setActive(best);
 }
 useEffect(()=>{
   const el=track.current;if(!el)return;
   const refresh=()=>{setStops(positions());sync();};
   refresh();
   const observer=new ResizeObserver(refresh);observer.observe(el);
   return ()=>observer.disconnect();
 },[]);
 function go(index:number){
   const el=track.current;if(!el)return;
   const points=positions();
   el.scrollTo({left:points[Math.max(0,Math.min(index,points.length-1))],behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 }

 return <section className="ka-preview" aria-labelledby="ka-preview-title">
   <div className="ka-preview-inner">
     <div className="ka-preview-head">
       <p className="ka-preview-kicker">POR DENTRO DO KIT DO ANFITRIÃO</p>
       <h2 id="ka-preview-title">Veja os materiais por dentro.</h2>
       <p className="ka-preview-intro">Conheça algumas das páginas reais do seu kit.</p>
     </div>
     <div className="ka-preview-stage">
       <div className="ka-preview-track" ref={track} onScroll={sync} tabIndex={0} aria-label="Galeria de páginas reais do kit" onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(active+(e.key==='ArrowRight'?1:-1));}}}>
         {slides.map(({id,title,tag,description},i)=><article className="ka-preview-card" key={id}>
           <div className="ka-preview-image"><img src={'/assets/kit-anfitriao/previas/'+id+'.webp'} width="760" height="818" loading="lazy" decoding="async" alt={'Trecho da página real: '+title}/><span className="ka-preview-number">{String(i+1).padStart(2,'0')}</span></div>
           <div className="ka-preview-copy"><span className="ka-preview-tag">{tag}</span><h3>{title}</h3><p>{description}</p></div>
         </article>)}
       </div>
       <div className="ka-preview-nav">
         <button type="button" onClick={()=>go(active-1)} aria-label="Material anterior" disabled={active===0}><ChevronLeft size={23}/></button>
         <div className="ka-preview-dots" aria-label="Navegação da galeria">{stops.map((_,i)=><button key={i} type="button" aria-label={'Ir para posição '+(i+1)} aria-current={active===i?'true':undefined} onClick={()=>go(i)}/>)}</div>
         <button type="button" onClick={()=>go(active+1)} aria-label="Próximo material" disabled={active===stops.length-1}><ChevronRight size={23}/></button>
       </div>
       <p className="ka-preview-hint"><MoveHorizontal size={17} aria-hidden="true"/> Deslize para ver mais</p>
     </div>
     <p className="ka-preview-note">Recortes das páginas originais. Os materiais completos ficam na área de acesso.</p>
   </div>
 </section>
}
