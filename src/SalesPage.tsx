import React from 'react';
import { ArrowRight, Check, CheckCircle2, ClipboardCheck, Clock, KeyRound, Lock, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { BASE_PRICE, money } from './offer';

type Props = { onBuy: () => void };
const problems = [
  { icon: Clock, title: 'O hóspede já está chegando.', text: 'A limpeza ainda não terminou e ninguém sabe o que falta conferir.' },
  { icon: ClipboardCheck, title: 'O banheiro parece pronto.', text: 'Só depois você percebe que faltou repor o papel higiênico.' },
  { icon: KeyRound, title: 'O acesso não ficou claro.', text: 'O hóspede chega sem saber o código da fechadura ou onde pegar a chave.' },
];
const steps = [
  { title: 'Antes da saída', text: 'Confirme o horário de checkout, combine quem fará a limpeza e deixe a ficha da troca preparada.' },
  { title: 'Durante a conferência', text: 'Passe por cada cômodo. Marque o que foi limpo, confira o enxoval e reponha o que estiver faltando.' },
  { title: 'Antes da próxima chegada', text: 'Revise a última conferência e envie endereço, horário, instruções de acesso e informações essenciais.' },
];
const faq = [
  { q: 'Tem mensalidade?', a: 'Não. O kit principal custa R$ 29,90 em pagamento único, sem renovação automática.' },
  { q: 'Em quais formatos recebo os materiais?', a: 'O guia completo e o Guia da Hospedagem 5 Estrelas estão em PDF. Os modelos editáveis estão em HTML para abrir no navegador, preencher e salvar como PDF pela função de impressão.' },
  { q: 'Como recebo meu kit?', a: 'Depois que o pagamento for confirmado, os materiais do pedido ficam disponíveis para download na área de acesso. Guarde os dados da compra e acesse pelo link da confirmação.' },
  { q: 'Como posso pagar?', a: 'Você pode escolher Pix ou cartão no formulário integrado do Mercado Pago, sem precisar sair do site.' },
  { q: 'Os adicionais são obrigatórios?', a: 'Não. Os adicionais do checkout são vendidos separadamente. Você pode comprar somente o kit principal por R$ 29,90.' },
];

export default function SalesPage({ onBuy }: Props) {
  const cta = (extra = '') => (
    <button type="button" onClick={onBuy} className={'w-full max-w-md mx-auto min-h-[54px] px-5 py-3.5 rounded-xl bg-[#07584f] hover:bg-[#064940] active:bg-[#043d35] text-white font-extrabold text-[16px] leading-snug shadow-md shadow-[#073d35]/15 flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#07584f] ' + extra}>
      Quero meu kit por {money(BASE_PRICE)} <ArrowRight aria-hidden="true" className="w-5 h-5 shrink-0" />
    </button>
  );
  return (
    <div className="min-h-screen bg-white text-[#183b36] font-sans">
      <header className="bg-[#063e39] text-white">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3 px-4 py-2.5">
          <a href="/?oferta=1" className="font-bold text-xs sm:text-sm tracking-wide">MISSÃO IMÓVEL PRONTO</a>
          <a href="/login" className="text-xs text-white/85 hover:text-white underline underline-offset-2">Já comprei</a>
        </div>
      </header>
      <main>
        <section aria-labelledby="hero-title" className="bg-[#f6f8f4] px-4 pt-5 pb-6 sm:pt-9 sm:pb-10">
          <div className="mx-auto max-w-3xl text-center">
            <h1 id="hero-title" className="max-w-2xl mx-auto font-black text-[clamp(1.55rem,5.8vw,2.85rem)] tracking-[-0.035em] leading-[1.12] text-[#063e39]">Sai um hóspede de manhã e entra outro à tarde? <span className="text-[#07584f]">Deixe o imóvel pronto sem depender da memória.</span></h1>
            <img src="/assets/kit-completo.webp" alt="Apresentação do Kit Aluguel por Temporada Ágil" fetchPriority="high" decoding="async" className="mx-auto w-full max-w-[540px] h-[clamp(180px,53vw,330px)] object-contain my-3 sm:my-5" />
            <p className="text-[15px] sm:text-lg text-[#37534e] max-w-xl mx-auto leading-relaxed mb-4">Tenha em mãos guias, checklists e modelos editáveis para organizar a limpeza, conferir o imóvel e preparar a chegada do próximo hóspede.</p>
            {cta()}
            <p className="mt-2.5 text-xs text-[#49635f] flex flex-wrap justify-center items-center gap-x-2 gap-y-1"><ShieldCheck className="w-4 h-4" aria-hidden="true"/> Pagamento único · Sem mensalidade · Pix e cartão</p>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 py-10 sm:py-14">
          <h2 className="text-[25px] sm:text-3xl font-black leading-tight tracking-tight text-[#063e39] max-w-xl">O problema não é só limpar. É saber se está tudo pronto.</h2>
          <p className="mt-3 text-[#49635f] leading-relaxed max-w-2xl">Na troca de hóspedes, o relógio não espera. Quando tudo fica na cabeça ou em mensagens soltas, pequenos detalhes passam batido.</p>
          <div className="grid sm:grid-cols-3 gap-3 mt-5">
            {problems.map(({icon: Icon, title, text}) => <article key={title} className="flex sm:flex-col gap-3 p-4 rounded-xl border border-[#dce7e2] bg-[#fafbf9]"><span className="w-10 h-10 shrink-0 rounded-lg bg-[#e3efea] flex items-center justify-center text-[#07584f]"><Icon className="w-5 h-5" aria-hidden="true"/></span><div><h3 className="font-bold text-[#063e39]">{title}</h3><p className="text-sm leading-relaxed text-[#49635f] mt-1">{text}</p></div></article>)}
          </div>
          <p className="mt-5 font-semibold text-[#07584f]">Com um padrão de conferência, você sabe o que está feito e o que ainda precisa de atenção.</p>
        </section>

        <section className="bg-[#f3f7f4] px-4 py-10 sm:py-14" aria-labelledby="materials-title">
          <div className="max-w-4xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[.13em] text-[#795b23]">Conheça o material</p>
            <h2 id="materials-title" className="mt-2 text-[25px] sm:text-3xl font-black text-[#063e39] leading-tight tracking-tight">Abra o kit. Veja o que você vai usar.</h2>
            <div className="grid sm:grid-cols-3 gap-4 mt-6">
              <article className="rounded-2xl border border-[#dce7e2] bg-white p-4 flex flex-col">
                <img src="/assets/kit-completo.webp" loading="lazy" decoding="async" alt="Mockup existente do kit, que inclui o guia completo" className="w-full h-44 object-contain mb-3"/>
                <span className="text-xs uppercase font-bold text-[#795b23]">Guia em PDF</span>
                <h3 className="mt-1 text-lg font-extrabold text-[#063e39]">Guia completo</h3>
                <p className="text-sm leading-relaxed text-[#49635f] mt-2">Use para organizar a rotina da troca, dividir tarefas e conferir o que precisa estar pronto antes do check-in.</p>
              </article>
              <article className="rounded-2xl border border-[#dce7e2] bg-white p-4 flex flex-col">
                <div className="h-44 rounded-lg bg-[#eef5ef] p-3 mb-3 flex items-center justify-center">
                  <div className="bg-white border border-[#cfdfd7] rounded-md w-full max-w-[260px] p-3 shadow-sm text-left">
                    <p className="text-[10px] font-bold uppercase text-[#795b23]">Modelos editáveis · Ficha</p>
                    <p className="font-extrabold text-sm mt-1 text-[#063e39]">Dados da troca</p>
                    {['Nome do imóvel','Responsável pela limpeza','Data','Horário de início / término'].map(label => <div key={label} className="mt-1.5 pb-0.5 border-b border-[#dce7e2] text-[11px] text-[#49635f]">{label}</div>)}
                  </div>
                </div>
                <span className="text-xs uppercase font-bold text-[#795b23]">Prévia de campos reais</span>
                <h3 className="mt-1 text-lg font-extrabold text-[#063e39]">Modelos editáveis</h3>
                <p className="text-sm leading-relaxed text-[#49635f] mt-2">Preencha as fichas no navegador para combinar tarefas com quem limpa, registrar a conferência e salvar em PDF.</p>
              </article>
              <article className="rounded-2xl border border-[#dce7e2] bg-white p-4 flex flex-col">
                <img src="/assets/guia-5-estrelas.webp" loading="lazy" decoding="async" alt="Capa do Guia da Hospedagem 5 Estrelas" className="w-full h-44 object-contain mb-3"/>
                <span className="text-xs uppercase font-bold text-[#795b23]">Incluído no kit · PDF</span>
                <h3 className="mt-1 text-lg font-extrabold text-[#063e39]">Guia da Hospedagem 5 Estrelas</h3>
                <p className="text-sm leading-relaxed text-[#49635f] mt-2">Consulte antes da chegada para revisar conforto, instruções e pequenos detalhes que melhoram a experiência de hospedagem.</p>
              </article>
            </div>
            <p className="text-xs text-[#49635f] mt-3">Imagens de apresentação do kit e prévia dos campos dos modelos editáveis.</p>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-4 py-10 sm:py-14">
          <h2 className="text-[25px] sm:text-3xl font-black leading-tight tracking-tight text-[#063e39]">Como usar na próxima reserva</h2>
          <p className="mt-2 text-[#49635f]">Três momentos. Uma rotina clara, mesmo quando a troca acontece no mesmo dia.</p>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {steps.map((step,i)=><li key={step.title} className="flex sm:flex-col gap-3 border-b sm:border sm:rounded-xl border-[#dce7e2] pb-4 sm:p-4"><span className="flex w-10 h-10 rounded-full bg-[#063e39] text-white font-extrabold shrink-0 items-center justify-center">{i+1}</span><div><h3 className="font-extrabold text-[#063e39]">{step.title}</h3><p className="mt-1 text-sm leading-relaxed text-[#49635f]">{step.text}</p></div></li>)}
          </ol>
          <div className="mt-5 bg-[#f5f1e6] rounded-xl p-4 flex items-start gap-3"><MessageCircle aria-hidden="true" className="w-5 h-5 shrink-0 text-[#795b23]"/><p className="text-sm leading-relaxed">O objetivo é simples: não precisar mandar cinco mensagens perguntando se a limpeza terminou, se o banheiro foi conferido e se a chave está no lugar.</p></div>
        </section>

        <section id="oferta" className="bg-[#063e39] text-white px-4 py-10 sm:py-14">
          <div className="max-w-xl mx-auto text-center">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-[#e6c887]">Kit Aluguel por Temporada Ágil</p>
            <h2 className="mt-2 text-[26px] sm:text-3xl font-black leading-tight">Organize a próxima troca antes que a correria comece.</h2>
            <div className="mt-5 bg-white rounded-2xl text-[#183b36] text-left p-5 sm:p-7">
              <p className="font-bold text-[#063e39]">Seu kit inclui:</p>
              <ul className="mt-3 space-y-2.5 text-sm sm:text-base">
                {['Guia completo de Aluguel por Temporada Ágil (PDF)','Modelos editáveis para usar no navegador','Guia da Hospedagem 5 Estrelas (PDF)'].map(item=><li key={item} className="flex gap-2 items-start"><CheckCircle2 aria-hidden="true" className="w-5 h-5 shrink-0 text-[#07584f]"/><span>{item}</span></li>)}
              </ul>
              <div className="border-t border-[#dce7e2] pt-5 mt-5 text-center">
                <p className="text-sm font-semibold text-[#49635f]">Pagamento único</p>
                <p className="text-[44px] font-black tracking-tight leading-none mt-1 text-[#063e39]">{money(BASE_PRICE)}</p>
                <p className="text-sm text-[#49635f] mt-2 mb-4">Sem mensalidade. Acesso liberado após confirmação do pagamento.</p>
                {cta()}
                <p className="mt-3 text-xs text-[#49635f] flex justify-center items-center gap-1"><Lock aria-hidden="true" className="w-4 h-4"/> Pagamento processado pelo Mercado Pago</p>
                <p className="text-xs text-[#49635f] mt-3">Os adicionais do checkout são opcionais, vendidos separadamente e não vêm selecionados.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-2xl mx-auto px-4 py-10 sm:py-14">
          <h2 className="text-[25px] sm:text-3xl font-black leading-tight tracking-tight text-[#063e39]">Perguntas frequentes</h2>
          <div className="mt-5 divide-y divide-[#dce7e2] border-y border-[#dce7e2]">
            {faq.map(item=><details key={item.q} className="group py-4"><summary className="font-bold text-[#063e39] cursor-pointer flex items-center justify-between gap-3 list-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#07584f]">{item.q}<span className="text-[#07584f] text-xl group-open:rotate-45" aria-hidden="true">+</span></summary><p className="mt-2 text-sm leading-relaxed text-[#49635f]">{item.a}</p></details>)}
          </div>
          <div className="text-center mt-6">{cta()}</div>
        </section>
      </main>
      <footer className="bg-[#f3f7f4] border-t border-[#dce7e2] py-5 px-4 text-center text-xs text-[#49635f]"><p className="font-bold text-[#063e39]">Missão Imóvel Pronto</p><p className="mt-1">Aluguel por Temporada Ágil · Produto digital</p><a className="inline-block mt-2 underline" href="/login">Área de acesso</a></footer>
    </div>
  );
}
