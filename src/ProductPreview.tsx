import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, BookOpen, ClipboardCheck, MessageCircle, FileText, Star } from 'lucide-react';
import './product-preview.css';

const slides = [
 {id:'guia', icon:BookOpen, title:'Guia do Anfitrião', type:'Exemplo de conteúdo', subtitle:'Antes da próxima chegada', rows:['Organize a limpeza e a troca do enxoval.','Confira os itens essenciais por cômodo.','Revise horário, endereço e instruções de acesso.'], description:'Uma rotina organizada para preparar o imóvel.'},
 {id:'checklist', icon:ClipboardCheck, title:'Checklist de bolso', type:'Trecho da demonstração', subtitle:'Conferência antes do check-in', rows:['Separar o enxoval limpo.','Repor papel higiênico, sabonete e sacos de lixo.','Testar a chave ou o código de acesso.','Confirmar o horário e as instruções de chegada.'], description:'Confira os detalhes sem depender da memória.'},
 {id:'mensagem', icon:MessageCircle, title:'Mensagem para WhatsApp', type:'Trecho da demonstração', subtitle:'Instruções de chegada', rows:['Oi, [nome]! Sua chegada está marcada para [data], a partir das [horário]. O endereço é [endereço]. Para entrar, siga estas instruções: [instruções]. Se precisar de ajuda no caminho, me chama por aqui.'], description:'Personalize os dados antes de enviar ao hóspede.'},
 {id:'ficha', icon:FileText, title:'Ficha de conferência', type:'Exemplo de formulário', subtitle:'Dados da troca de hóspedes', rows:['Nome do imóvel','Responsável pela limpeza','Data','Horário de início / término'], description:'Organize as informações em um modelo editável.'},
 {id:'estrelas', icon:Star, title:'Guia da Hospedagem 5 Estrelas', type:'Trecho do guia', subtitle:'Antes da chegada', rows:['Verifique odores, ruídos, iluminação, temperatura, roupas de cama e banho.','Teste a conexão Wi-Fi, água quente, ar-condicionado e acesso.'], description:'Boas práticas para cuidar da experiência do hóspede.'},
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
 return <section className="ka-preview ka-inner" aria-labelledby="ka-preview-title">
   <p className="ka-preview-kicker">CONHEÇA O KIT POR DENTRO</p>
   <h2 id="ka-preview-title">Veja como são os materiais antes de comprar</h2>
   <p className="ka-preview-intro">Deslize para o lado e explore algumas páginas e modelos do Kit do Anfitrião.</p>
   <div className="ka-preview-nav"><button type="button" onClick={()=>go(active-1)} aria-label="Material anterior" disabled={active===0}><ChevronLeft size={23}/></button><span aria-live="polite">{active+1} de {stops.length}</span><button type="button" onClick={()=>go(active+1)} aria-label="Próximo material" disabled={active===stops.length-1}><ChevronRight size={23}/></button></div>
   <div className="ka-preview-track" ref={track} onScroll={sync} tabIndex={0} aria-label="Carrossel de prévias dos materiais" onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(active+(e.key==='ArrowRight'?1:-1));}}}>
     {slides.map(({id,icon:Icon,title,type,subtitle,rows,description})=><article className="ka-preview-card" key={id}>
       <div className={'ka-preview-sheet ka-preview-'+id}>
         <div className="ka-preview-sheet-brand"><Icon size={19}/><span>KIT DO ANFITRIÃO</span></div>
         <span className="ka-preview-type">{type}</span>
         <h3>{title}</h3><h4>{subtitle}</h4>
         {id==='mensagem'?<div className="ka-preview-bubble">{rows[0]}</div>:<div className="ka-preview-rows">{rows.map(row=><div key={row} className={id==='ficha'?'ka-preview-field':'ka-preview-row'}>{id==='checklist'&&<span className="ka-preview-square" aria-hidden="true"/>}<span>{row}</span></div>)}</div>}
         <span className="ka-preview-watermark">PRÉVIA DO MATERIAL</span>
       </div>
       <h3 className="ka-preview-caption">{title}</h3><p>{description}</p>
     </article>)}
   </div>
   <div className="ka-preview-dots" aria-label="Navegação do carrossel">{stops.map((_,i)=><button key={i} type="button" aria-label={'Ir para posição '+(i+1)} aria-current={active===i?'true':undefined} onClick={()=>go(i)} />)}</div>
   <p className="ka-preview-note">Prévias em formato demonstrativo, com trechos e exemplos de conteúdo. Os arquivos completos são disponibilizados na área de materiais.</p>
 </section>
}
