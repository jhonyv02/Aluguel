import React from 'react';
import { ArrowRight, BookOpen, MessageCircle, SquareCheck, Table2, House } from 'lucide-react';
import { BASE_PRICE, money } from './offer';
import './kit-anfitriao.css';
import ProductPreview from './ProductPreview';

const root = '/assets/kit-anfitriao/';
const problems = [
  ['mensagens', 'Mensagens repetitivas', 'Tenha modelos prontos para se comunicar com o hóspede em todas as etapas.'],
  ['preparacao', 'Preparação do imóvel', 'Siga checklists práticos e prepare uma experiência melhor para o seu hóspede.'],
  ['reservas', 'Organização de reservas', 'Use materiais simples para organizar entradas, saídas e conferências.'],
];
const materials = [
  {image: 'guia', icon: BookOpen, title: 'Guia do Anfitrião', description: 'Orientações práticas para organizar o seu aluguel por temporada.'},
  {image: 'celular', icon: MessageCircle, title: 'Modelos de Mensagens', description: 'Textos prontos para adaptar às instruções de chegada e saída.'},
  {image: 'checklists', icon: SquareCheck, title: 'Checklists', description: 'Listas práticas para preparar, conferir e manter o imóvel em ordem.'},
  {image: 'organizacao', icon: Table2, title: 'Materiais de Organização', description: 'Modelos de fichas e conferência para organizar a troca de hóspedes.'},
];
export default function SalesPage({onBuy}: {onBuy: () => void}) {
  const cta = (extra = '') => <button type="button" className={'ka-cta '+extra} onClick={onBuy}>QUERO MEU KIT POR {money(BASE_PRICE)} <ArrowRight aria-hidden="true" size={27}/></button>;
  return <main className="ka-page">
    <section className="ka-hero" aria-labelledby="ka-title">
      <div className="ka-hero-inner">
        <h1 className="ka-sr-only" id="ka-title">Alugue por temporada com mais organização e menos dor de cabeça.</h1>
        <div className="ka-desktop-heading"><img src={root+'hero-desktop.webp'} alt="Kit do Anfitrião: mockup dos materiais de aluguel por temporada" fetchPriority="high" width="1024" height="536"/></div>
        <div className="ka-mobile-heading"><div className="ka-brand"><House size={38} strokeWidth={1.7} aria-hidden="true"/><div><strong>Kit do Anfitrião</strong><small>ALUGUEL POR TEMPORADA</small></div></div><p className="ka-mobile-title" aria-hidden="true">Alugue por temporada com mais organização e menos dor de cabeça.</p><img src={root+'hero-mobile.webp'} alt="Mockup dos materiais do kit" width="1024" height="300" fetchPriority="high"/></div>
        <div className="ka-hero-copy"><p>Materiais prontos para facilitar a rotina de quem aluga pelo <strong>Airbnb, Booking ou WhatsApp.</strong></p>{cta()}<p className="ka-payment">Pagamento único · Acesso digital</p></div>
      </div>
    </section>
    <section className="ka-problems"><div className="ka-inner"><h2>Chega de improvisar a cada reserva.</h2><div className="ka-problem-grid">{problems.map(([image,title,description]) => <article className="ka-problem" key={image}><img src={root+image+'.webp'} alt="" loading="lazy"/><div><h3>{title}</h3><p>{description}</p></div></article>)}</div></div></section>
    <section className="ka-materials ka-inner"><h2>Veja o que você vai receber.</h2><div className="ka-material-grid">{materials.map(({image,icon:Icon,title,description}) => <article className="ka-material" key={image}><img src={root+image+'.webp'} alt="" loading="lazy"/><h3><Icon size={25} strokeWidth={2} aria-hidden="true"/>{title}</h3><p>{description}</p></article>)}</div><p className="ka-note">Imagens ilustrativas dos materiais. Planilha de lucro e outros adicionais são opcionais, vendidos separadamente.</p></section>
    <ProductPreview />
    <section className="ka-offer-wrap"><div className="ka-offer"><img src={root+'quarto.webp'} alt="Quarto de hospedagem preparado para receber hóspedes" loading="lazy"/><div className="ka-offer-copy"><h2>Kit completo — <span>{money(BASE_PRICE)}</span></h2><p>Tudo o que você precisa para organizar seu aluguel por temporada com mais praticidade.</p>{cta('ka-cta-light')}<p className="ka-payment">Pagamento único · Acesso digital</p></div></div></section>
    <footer className="ka-footer"><a href="/login">Já comprou? Acesse seus materiais.</a><span>Kit do Anfitrião · Produto digital</span></footer>
  </main>;
}
