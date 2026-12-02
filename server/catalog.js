export const BASE = {id:'kit', title:'Aluguel por Temporada Ágil + Guia da Hospedagem 5 Estrelas', cents:2990};
export const EXTRAS = Object.freeze([
 {id:'lucro',title:'Planilha de Lucro por Reserva',cents:990},
 {id:'manual',title:'Manual do Hóspede Personalizável',cents:790},
 {id:'ocorrencias',title:'Kit de Registro de Danos e Ocorrências',cents:790},
 {id:'anuncio',title:'Guia de Fotos e Anúncio Atrativo',cents:690}
]);
export const FILES=Object.freeze({
 kit:['kit-completo.pdf','modelos-editaveis.html','05-guia-hospedagem-5-estrelas.md','guia-hospedagem-5-estrelas.pdf'],
 lucro:['01-planilha-lucro.csv','01-instrucoes-planilha.md','01-planilha-lucro.xlsx'],
 manual:['02-manual-do-hospede.html'],
 ocorrencias:['03-registro-ocorrencias.html'],
 anuncio:['04-guia-fotos-anuncio.md','guia-fotos-anuncio.pdf'],
 presentes:['presente-checklist-de-bolso.pdf','presente-mensagens-whatsapp.pdf','presente-mensagens-whatsapp.html']
});
export function buildOrder(ids){
 if(!Array.isArray(ids)||ids.length>EXTRAS.length||ids.some(id=>typeof id!=='string'||!EXTRAS.some(x=>x.id===id)))throw Error('Adicionais inválidos');
 const items=[BASE,...EXTRAS.filter(x=>ids.includes(x.id))];return {items,total:items.reduce((s,x)=>s+x.cents,0)};
}
