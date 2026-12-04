import React from 'react';
import { ArrowRight, ClipboardCheck, MessageCircle, Sparkles } from 'lucide-react';
import { BASE_PRICE, money } from './offer';
import ProductPreview from './ProductPreview';

const materials = [
  { Icon: ClipboardCheck, title: 'Checklist de limpeza e reposição', text: 'Passe de cômodo em cômodo e marque o que já foi limpo e o que precisa repor.' },
  { Icon: Sparkles, title: 'Ficha de conferência', text: 'Faça a última revisão do imóvel antes de liberar a entrada do próximo hóspede.' },
  { Icon: MessageCircle, title: 'Mensagens prontas para WhatsApp', text: 'Adapte as instruções de chegada e saída com os dados do seu imóvel.' },
];

export default function SalesPage({ onBuy }: { onBuy: () => void }) {
  const price = money(BASE_PRICE);
  const buyButton = (
    <button type="button" onClick={onBuy} className="inline-flex min-h-14 w-full max-w-sm cursor-pointer items-center justify-center gap-3 rounded-xl bg-[#eabc68] px-6 py-4 font-bold text-[#132d28] hover:bg-[#f8cf85] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
      Quero meu kit por {price} <ArrowRight size={20} aria-hidden="true" />
    </button>
  );

  return (
    <main className="bg-[#faf7ef] text-[#17382f]">
      <section className="bg-[#102e28] px-5 pb-14 pt-10 text-center text-white sm:px-8 sm:pb-20 sm:pt-14" aria-labelledby="offer-heading">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-semibold text-[#eabc68]">Kit do Anfitrião</p>
          <h1 id="offer-heading" className="mx-auto mt-4 max-w-[19ch] text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Um hóspede sai. O próximo já está chegando.
          </h1>
          <img src="/assets/kit-anfitriao/hero-mobile.webp" alt="Prévia do Kit do Anfitrião com guias, checklists e mensagens" width={1024} height={300} fetchPriority="high" className="mx-auto mt-8 h-auto w-full max-w-4xl rounded-2xl" />
          <p className="mx-auto mb-6 mt-8 max-w-xl text-base leading-relaxed text-[#e2ece5] sm:text-xl">
            Confira a limpeza, a reposição e as instruções de chegada com materiais prontos para a troca de hóspedes.
          </p>
          {buyButton}
          <p className="mt-3 text-sm text-[#d5e1d9]">Pagamento único · Acesso digital</p>
        </div>
      </section>

      <ProductPreview />

      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20" aria-labelledby="materials-heading">
        <h2 id="materials-heading" className="max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">O que você usa entre uma reserva e outra</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-3">
          {materials.map(({ Icon, title, text }) => (
            <li key={title} className="rounded-2xl border border-[#dbe2d8] bg-white p-6">
              <Icon size={26} aria-hidden="true" />
              <h3 className="mb-2 mt-4 text-lg font-bold">{title}</h3>
              <p className="leading-relaxed text-[#41574f]">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-14 sm:px-8 sm:pb-20" aria-labelledby="buy-heading">
        <div className="rounded-3xl bg-[#102e28] px-6 py-10 text-center text-white sm:p-14">
          <h2 id="buy-heading" className="text-3xl font-semibold">Kit do Anfitrião</h2>
          <p className="mx-auto mb-6 mt-4 max-w-md leading-relaxed text-[#e2ece5]">Materiais digitais para quem recebe hóspedes pelo Airbnb, Booking ou WhatsApp.</p>
          {buyButton}
          <p className="mt-3 text-sm text-[#d5e1d9]">Pagamento único · Adicionais opcionais no checkout</p>
        </div>
      </section>
      <footer className="border-t border-[#dbe2d8] px-5 py-6 text-center text-sm">
        <a href="/login" className="underline underline-offset-4">Já comprou? Acesse seus materiais.</a>
      </footer>
    </main>
  );
}
