import React from 'react';
import { ArrowRight, House, BookOpen, MessageCircle, ClipboardCheck, CheckCircle2, ShieldCheck, KeyRound, Clock, Lock } from 'lucide-react';
import { BASE_PRICE, money } from './offer';
import './kit-anfitriao.css';

const problems = [
  { icon: MessageCircle, title: 'Mensagens repetitivas', text: 'Pare de escrever as mesmas instruções a cada chegada e saída. Tenha modelos prontos para adaptar.' },
  { icon: KeyRound, title: 'Preparação do imóvel', text: 'Confira limpeza, enxoval, reposição e acesso antes de entregar as chaves.' },
  { icon: Clock, title: 'Correria entre reservas', text: 'Organize entradas, saídas e conferências sem depender apenas da memória.' },
];
const materials = [
  { image: 'kit-completo', icon: BookOpen, title: 'Guia do Anfitrião', description: 'Guia completo em PDF com orientações para organizar a rotina da troca de hóspedes.' },
  { image: 'whatsapp', icon: MessageCircle, title: 'Modelos de mensagens', description: 'Textos prontos para adaptar às instruções de chegada e saída do hóspede.' },
  { image: 'checklist', icon: ClipboardCheck, title: 'Checklists e fichas', description: 'Listas de conferência e modelos editáveis no navegador para preparar o imóvel.' },
  { image: 'guia-5-estrelas', icon: ShieldCheck, title: 'Guia da Hospedagem 5 Estrelas', description: 'Orientações para revisar conforto, informações e detalhes da hospedagem.' },
];
const faq = [
  ['Tem mensalidade?', 'Não. O Kit do Anfitrião custa R$ 29,90 em pagamento único, sem renovação automática.'],
  ['Como recebo o kit?', 'Após a confirmação do pagamento, os materiais do pedido ficam disponíveis na área de acesso.'],
  ['Preciso instalar um aplicativo?', 'Não. Os guias em PDF e os modelos editáveis podem ser acessados pelo navegador.'],
  ['Como posso pagar?', 'Por Pix ou cartão no formulário integrado do Mercado Pago.'],
  ['Os adicionais são obrigatórios?', 'Não. Os adicionais do checkout são opcionais e vendidos separadamente.'],
];

export default function SalesPage({onBuy}: {onBuy: () => void}) {
  const cta = (light = false) => <button type="button" className={'ka-cta'+(light?' ka-cta-light':'')} onClick={onBuy}>QUERO MEU KIT POR {money(BASE_PRICE)} <ArrowRight aria-hidden="true" size={24}/></button>;
  return <div className="ka-page">
    <header className="ka-header ka-inner">
      <a className="ka-brand" href="/oferta" aria-label="Kit do Anfitrião"><House aria-hidden="true" size={40} strokeWidth={1.8}/><span><strong>Kit do Anfitrião</strong><small>ALUGUEL POR TEMPORADA</small></span></a>
      <a className="ka-login" href="/login">Já comprei</a>
    </header>
    <main>
      <section className="ka-hero" aria-labelledby="ka-title">
        <div className="ka-inner ka-hero-inner">
          <h1 id="ka-title">Alugue por temporada com mais organização e <span>menos dor de cabeça.</span></h1>
          <img className="ka-hero-img" src="/assets/kit-completo.webp" alt="Apresentação dos materiais do Kit do Anfitrião" fetchPriority="high" decoding="async"/>
          <p className="ka-hero-copy">Materiais prontos para facilitar a rotina de quem aluga pelo <strong>Airbnb, Booking ou WhatsApp.</strong></p>
          {cta()}
          <p className="ka-payment"><ShieldCheck size={17} aria-hidden="true"/> Pagamento único · Acesso digital</p>
        </div>
      </section>
      <section className="ka-problems">
        <div className="ka-inner">
          <h2>Chega de improvisar a cada reserva.</h2>
          <div className="ka-problem-grid">{problems.map(({icon:Icon,title,text})=><article className="ka-problem" key={title}><span className="ka-problem-icon"><Icon size={32} aria-hidden="true"/></span><div><h3>{title}</h3><p>{text}</p></div></article>)}</div>
        </div>
      </section>
      <section className="ka-inner ka-materials">
        <h2>Veja o que você vai receber.</h2>
        <p className="ka-section-intro">Materiais práticos para consultar, preencher e usar na sua próxima hospedagem.</p>
        <div className="ka-material-grid">{materials.map(({image,icon:Icon,title,description})=><article className="ka-material" key={image}><img src={'/assets/'+image+'.webp'} alt={'Apresentação: '+title} loading="lazy" decoding="async"/><h3><Icon size={24} aria-hidden="true"/>{title}</h3><p>{description}</p></article>)}</div>
        <p className="ka-note">Imagens de apresentação dos materiais. Planilha de lucro, manual do hóspede, registro de ocorrências e guia de fotos são adicionais opcionais.</p>
      </section>
      <section className="ka-inner ka-offer-wrap" id="oferta">
        <div className="ka-offer">
          <div className="ka-offer-visual"><img src="/assets/kit-completo.webp" alt="Kit completo de aluguel por temporada" loading="lazy" decoding="async"/></div>
          <div className="ka-offer-copy">
            <p className="ka-eyebrow">KIT DO ANFITRIÃO</p>
            <h2>Kit completo — <span>{money(BASE_PRICE)}</span></h2>
            <p>Organize seu aluguel por temporada com mais praticidade.</p>
            <ul>{['Guia completo em PDF','Modelos editáveis e checklists','Guia da Hospedagem 5 Estrelas'].map(item=><li key={item}><CheckCircle2 size={19} aria-hidden="true"/>{item}</li>)}</ul>
            {cta(true)}
            <p className="ka-payment"><Lock size={15} aria-hidden="true"/> Pagamento único · Mercado Pago</p>
          </div>
        </div>
      </section>
      <section className="ka-inner ka-faq">
        <h2>Perguntas frequentes</h2>
        {faq.map(([q,a])=><details key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}
      </section>
    </main>
    <footer className="ka-footer"><strong>Kit do Anfitrião</strong><span>Aluguel por temporada · Produto digital</span><a href="/login">Já comprou? Acesse seus materiais.</a></footer>
  </div>;
}
