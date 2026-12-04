/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import EmbeddedPayment, { type PaymentSession } from './EmbeddedPayment';
import SalesPage from './SalesPage';
import { BASE_PRICE, BUMPS, money, orderTotal } from './offer';
import { 
  CheckCircle2, 
  Gift, 
  Clock, 
  Users, 
  AlertTriangle, 
  Copy, 
  Check, 
  ArrowRight, 
  ArrowLeft, 
  Sparkles, 
  ShieldCheck, 
  FileText, 
  Download, 
  ExternalLink, 
  MapPin, 
  Share2, 
  Settings, 
  HelpCircle,
  Smartphone,
  Layers,
  Info, Lock, ShoppingCart
} from 'lucide-react';

type Step = 
  | 'sales'
  | 'welcome' 
  | 'q1' 
  | 'gift1_ready' 
  | 'gift1_open' 
  | 'q2' 
  | 'gift2_ready' 
  | 'gift2_open' 
  | 'q3' 
  | 'result'
  | 'checkout';

export default function App() {
  // Quiz State
  const isSalesEntry = /^\/oferta\/?$/.test(window.location.pathname) || new URLSearchParams(window.location.search).get('oferta') === '1';
  const [currentStep, setCurrentStep] = useState<Step>(() => isSalesEntry ? 'sales' : 'welcome');
  const [answers, setAnswers] = useState({
    q1: '',
    q2: '',
    q3: ''
  });
  
  // Interactive features state
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({
    0: false,
    1: false,
    2: false,
    3: false
  });
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [selectedBumps, setSelectedBumps] = useState<string[]>([]);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentSession, setPaymentSession] = useState<PaymentSession>();
  const [paymentLocked, setPaymentLocked] = useState(false);
  const paymentGate = useRef<{ orderId?: string; locked: boolean; opening: boolean }>({ locked: false, opening: false });
  const orderLocked = paymentBusy || paymentLocked;
  const [paymentError, setPaymentError] = useState('');
  const [giftPreview, setGiftPreview] = useState<1 | 2 | null>(null);
  const total = orderTotal(selectedBumps);
  const [showInleadMapModal, setShowInleadMapModal] = useState(false);
  const [viewMode, setViewMode] = useState<'app' | 'preview_mobile'>('app');
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (currentStep === 'result' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.5 }, disableForReducedMotion: true });
    }
  }, [currentStep]);

  // Web Audio API sound effects
  const playClickSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(450, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.04);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch (e) {
      // Audio context policy
    }
  };

  const playPopSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();

      // 1. Frequency sweep (pop sound)
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.18);
      
      gainNode.gain.setValueAtTime(0.35, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);

      // 2. Noise burst (confetti pop / crackle)
      const bufferSize = ctx.sampleRate * 0.12;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, ctx.currentTime);
      filter.Q.setValueAtTime(2.5, ctx.currentTime);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.3, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

      whiteNoise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);

      whiteNoise.start();
      whiteNoise.stop(ctx.currentTime + 0.12);
    } catch (e) {
      // Audio context policy
    }
  };

  // Count opened gifts
  const openedGiftsCount = 
    (currentStep === 'gift1_open' || currentStep === 'q2' || currentStep === 'gift2_ready' || currentStep === 'gift2_open' || currentStep === 'q3' || (currentStep === 'result' || currentStep === 'checkout') ? 1 : 0) +
    (currentStep === 'gift2_open' || currentStep === 'q3' || (currentStep === 'result' || currentStep === 'checkout') ? 1 : 0);

  // Toggle checklist item
  const toggleCheck = (idx: number) => {
    setCheckedItems(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Copy WhatsApp message
  const whatsappText = "Oi, [Nome]. Chegada: [Data/Hora]. Endereço: [Link]. Acesso: [Instruções]. Se travar, me chama aqui. Sem surpresas.";
  
  const handleCopyMessage = () => {
    navigator.clipboard.writeText(whatsappText);
    setCopiedMessage(true);
    setTimeout(() => setCopiedMessage(false), 3000);
  };

  // Personalized advice generator based on Q1 and Q2
  const getPersonalizedAdvice = () => {
    const q1 = answers.q1;
    const q2 = answers.q2;

    if (q1 === 'Até 3 horas' && q2.includes('equipe')) {
      return "Como sua janela é curta e você conta com uma equipe, deixe a ficha com quem prepara o imóvel e combine a conferência antes do check-in.";
    } else if (q1 === 'Até 3 horas' && q2.includes('faço tudo')) {
      return "Com apenas 3 horas entre reservas, cada minuto conta. Siga a ordem exata do checklist de bolso para não esquecer nenhum detalhe essencial.";
    } else if (q1.includes('Mais de 3 horas') || q1.includes('Um dia')) {
      return "Com uma folga maior no mesmo dia, aproveite para padronizar a reposição de itens e garantir que o enxoval esteja 100% checado com antecedência.";
    } else {
      return "Como o tempo varia por reserva, ter um padrão ágil e validado por lista de conferência evita surpresas de última hora.";
    }
  };

  // Determine priority material based on Q3
  const getPriorityMaterial = () => {
    const q3 = answers.q3;
    if (q3 === 'Limpeza e conferência') {
      return {
        title: "Ficha de Conferência por Cômodo",
        desc: "Faça a última passada por cômodo e marque o que já foi concluído antes de liberar o imóvel.",
        badge: "Foco Principal: Conferência"
      };
    } else if (q3 === 'Reposição de itens') {
      return {
        title: "Checklist de Reposição Padrão",
        desc: "Defina uma quantidade mínima de papel higiênico, sabonete e sacos de lixo. Separe o que precisa repor antes de começar a arrumação.",
        badge: "Foco Principal: Reposição"
      };
    } else {
      return {
        title: "Modelos de Mensagens (Chegada e Saída)",
        desc: "Deixe endereço, horário e acesso no mesmo recado. Revise os dados a cada reserva antes de enviar.",
        badge: "Foco Principal: Comunicação"
      };
    }
  };

  const handleBuyClick = () => {
    setPaymentError('');
    setCurrentStep('checkout');
  };

  const handlePayment = async (bumpIds = selectedBumps) => {
    if (paymentGate.current.opening || paymentGate.current.locked) return;
    paymentGate.current.opening = true;
    paymentGate.current.orderId = undefined;
    setPaymentSession(undefined);
    setPaymentError('');
    const endpoint = '/api/checkout';
    setPaymentBusy(true);
    try {
      const response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({bumpIds, embedded: true})});
      const data = await response.json();
      if (!response.ok) { setPaymentError(data.error || 'Falha ao iniciar pagamento.'); return; }
      if (typeof data.orderId === 'string' && typeof data.publicKey === 'string' && data.amount === orderTotal(bumpIds) / 100) {
        paymentGate.current.orderId = data.orderId;
        setPaymentSession({orderId: data.orderId, publicKey: data.publicKey, amount: data.amount});
        return;
      }
      const url = new URL(data.checkoutUrl);
      if (url.protocol !== 'https:' || !/(^|\.)mercadopago\.com(\.br)?$/.test(url.hostname)) throw new Error('Link inválido');
      window.location.assign(url.href);
    } catch {
      setPaymentError('Não foi possível iniciar o pagamento. Tente novamente. Nenhuma confirmação de compra foi recebida.');
    } finally { paymentGate.current.opening = false; setPaymentBusy(false); }
  };

  const beginPaymentSubmission = (orderId: string) => {
    const gate = paymentGate.current;
    if (gate.orderId !== orderId || gate.opening) return false;
    gate.locked = true;
    setPaymentLocked(true);
    return true;
  };
  const unlockPayment = (orderId: string) => {
    if (paymentGate.current.orderId !== orderId) return;
    paymentGate.current.locked = false;
    setPaymentLocked(false);
  };
  const resetPayment = () => {
    paymentGate.current.orderId = undefined;
    paymentGate.current.locked = false;
    setPaymentLocked(false);
    setPaymentSession(undefined);
  };
  const changeBump = (id: string, checked: boolean) => {
    const gate = paymentGate.current;
    if (gate.locked || gate.opening) return;
    const next = checked ? Array.from(new Set([...selectedBumps, id])) : selectedBumps.filter(x => x !== id);
    const wasOpen = !!gate.orderId;
    setPaymentError('');
    setSelectedBumps(next);
    if (wasOpen) void handlePayment(next);
  };

  if (currentStep === 'sales') {
    return <SalesPage onBuy={() => { setSelectedBumps([]); handleBuyClick(); }} />;
  }

  if (currentStep === 'checkout') {
    return (
      <div className="min-h-screen bg-[#f4f4f5] text-[#292b32] font-sans">
        <header className="bg-white border-b border-[#e5e5e7]">
          <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
            <button type="button" disabled={orderLocked} onClick={() => { resetPayment(); setCurrentStep(isSalesEntry ? 'sales' : 'result'); }} className="inline-flex items-center gap-2 text-sm text-[#60636a] hover:text-[#292b32] disabled:opacity-50"><ArrowLeft className="w-4 h-4"/> Voltar</button>
            <a href="/login" className="text-xs sm:text-sm text-[#008849] font-semibold">Já comprei</a><span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#40434a]"><Lock className="w-4 h-4 text-[#008849]"/> Ambiente de pagamento seguro</span>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-9">
          <div className="mb-5"><h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Finalizar compra</h1><p className="text-sm text-[#666970] mt-1">Revise seu pedido e escolha como pagar.</p></div>
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-4 lg:gap-6 items-start">
            <section className="space-y-4">
              <div className="bg-white border border-[#e0e0e2] rounded-lg p-4 sm:p-5">
                <div className="flex gap-4 items-center">
                  <img src="/assets/kit-completo.webp" alt="Kit do Anfitrião" className="w-20 h-20 sm:w-24 sm:h-24 object-contain rounded border border-[#eeeeef]" />
                  <div className="min-w-0 flex-1"><h2 className="font-bold text-base sm:text-lg">Kit do Anfitrião</h2><p className="text-sm text-[#666970] mt-1">Kit completo + Guia da Hospedagem 5 Estrelas</p><p className="font-bold text-[#292b32] mt-2">{money(BASE_PRICE)}</p><p className="text-xs text-[#666970] mt-1">Pagamento único</p></div>
                </div>
              </div>
              <div className="bg-white border border-[#e0e0e2] rounded-lg p-4 sm:p-5">
                <h2 className="font-bold text-lg">Aproveite estas ofertas adicionais</h2>
                <p className="text-sm text-[#666970] mt-1 mb-4">Opcional: adicione ou remova itens até enviar o pagamento. O total será atualizado automaticamente.</p>
                <div className="space-y-3">
                  {BUMPS.map(b => {
                    const selected = selectedBumps.includes(b.id);
                    return (
                      <label key={b.id} className={`flex items-start gap-3 rounded-md border p-3 sm:p-4 transition-colors cursor-pointer ${selected ? 'border-[#008849] bg-[#f0faf4]' : 'border-[#e3d8a3] bg-[#fffcf0]'} ${orderLocked ? 'opacity-75' : ''}`}>
                        <img
                          src={`/assets/order-bumps/${b.id}.webp`}
                          alt={`Mockup ilustrativo de ${b.title}`}
                          width={640}
                          height={640}
                          decoding="async"
                          className="pointer-events-none block h-auto w-16 shrink-0 sm:w-24"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-sm sm:text-base">{b.icon} {b.title}</p>
                          <p className="text-sm text-[#555860] leading-relaxed mt-1">{b.description}</p>
                          <p className="text-xs text-[#666970] mt-1">{b.format}</p>
                          <div className="mt-2 flex items-center gap-2">
                            <input type="checkbox" disabled={orderLocked} checked={selected} onChange={e=>changeBump(b.id,e.target.checked)} className="w-5 h-5 accent-[#008849] shrink-0" />
                            <span className="font-bold text-sm text-[#008849]">{selected?'Adicionado':'Sim, quero adicionar'} · + {money(b.price)}</span>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </section>
            <aside className="bg-white border border-[#e0e0e2] rounded-lg p-4 sm:p-5 lg:sticky lg:top-5 space-y-4">
              <h2 className="text-lg font-bold">Resumo do pedido</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-3"><span>Kit completo</span><span className="shrink-0">{money(BASE_PRICE)}</span></div>
                {BUMPS.filter(b=>selectedBumps.includes(b.id)).map(b=><div key={b.id} className="flex justify-between gap-3 text-[#555860]"><span>{b.title}</span><span className="shrink-0">{money(b.price)}</span></div>)}
                <div className="border-t border-[#e5e5e7] pt-4 flex items-baseline justify-between gap-3"><span className="font-semibold">Total a pagar</span><strong className="text-2xl" aria-live="polite">{money(total)}</strong></div>
                <p className="text-xs text-[#666970]">Pagamento único, sem mensalidade.</p>
              </div>
              <h3 className="border-t border-[#e5e5e7] pt-4 font-semibold text-sm">Pagamento</h3>
              {paymentError && <p role="alert" className="text-sm text-[#9c2424] bg-[#fff2f2] border border-[#efc7c7] rounded-md p-3">{paymentError}</p>}
              {paymentSession ? <EmbeddedPayment key={paymentSession.orderId} session={paymentSession} onReset={resetPayment} onBegin={beginPaymentSubmission} onUnlock={unlockPayment} /> : (
              <button type="button" disabled={paymentBusy} onClick={() => void handlePayment()} className="w-full min-h-13 py-4 px-3 rounded-md bg-[#008849] hover:bg-[#006f3c] text-white font-bold text-base flex justify-center items-center gap-2 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008849]"><Lock className="w-4 h-4 shrink-0"/>{paymentBusy?'Abrindo pagamento…':`Continuar para pagamento — ${money(total)}`}</button>
              )}
              <p className="flex items-center justify-center gap-1.5 text-xs text-[#666970]"><ShieldCheck className="w-4 h-4 text-[#008849] shrink-0"/> Pagamento processado pelo Mercado Pago</p>
            </aside>
          </div>
        </main>
        <footer className="text-center text-xs text-[#666970] py-6 px-4">Kit do Anfitrião · 2026</footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-950 via-teal-900 to-slate-900 text-slate-100 font-sans flex flex-col justify-between selection:bg-teal-500 selection:text-white">
      {/* Main Content Area */}
      <nav className="w-full max-w-3xl mx-auto flex justify-end gap-4 px-4 pt-3 text-xs sm:text-sm"><a href="/presentes" className="text-teal-200 hover:text-white">Presentes</a><a href="/login" className="inline-flex items-center gap-1.5 text-teal-100 hover:text-white"><Lock className="w-4 h-4"/> Área de membros</a></nav>
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className={`w-full ${currentStep === 'result' ? 'max-w-3xl' : 'max-w-xl'}`}>
          
          {/* Progress / Gift Counter if not on welcome */}
          {currentStep !== 'welcome' && (
            <div className="mb-4 bg-teal-900/40 border border-teal-700/40 rounded-2xl p-3 flex items-center justify-between text-xs sm:text-sm shadow-sm backdrop-blur-sm">
              <div className="flex items-center gap-2">
                {currentStep !== 'q1' && (
                  <button 
                    onClick={() => {
                      if (currentStep === 'gift1_ready') setCurrentStep('q1');
                      else if (currentStep === 'gift1_open') setCurrentStep('gift1_ready');
                      else if (currentStep === 'q2') setCurrentStep('gift1_open');
                      else if (currentStep === 'gift2_ready') setCurrentStep('q2');
                      else if (currentStep === 'gift2_open') setCurrentStep('gift2_ready');
                      else if (currentStep === 'q3') setCurrentStep('gift2_open');
                      else if (currentStep === 'result') setCurrentStep('q3');
                    }}
                    className="text-teal-300 hover:text-white p-1 rounded-lg hover:bg-teal-800/50 transition-colors flex items-center gap-1"
                    title="Voltar"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Voltar</span>
                  </button>
                )}
                <span className="text-teal-200 font-medium">
                  {currentStep.startsWith('gift') || currentStep === 'result' || currentStep.startsWith('q') ? (
                    currentStep === 'q1' ? 'Pergunta 1 de 3' :
                    currentStep === 'gift1_ready' || currentStep === 'gift1_open' ? 'Presente 1 (Checklist de Bolso)' :
                    currentStep === 'q2' ? 'Pergunta 2 de 3' :
                    currentStep === 'gift2_ready' || currentStep === 'gift2_open' ? 'Presente 2 (WhatsApp)' :
                    currentStep === 'q3' ? 'Pergunta 3 de 3' : 'Resultado & Oferta'
                  ) : ''}
                </span>
              </div>

              <div className="flex items-center gap-2 bg-teal-950/60 px-3 py-1 rounded-xl border border-teal-800/60">
                <Gift className="w-4 h-4 text-amber-400 animate-pulse" />
                <span className="font-semibold text-teal-100">{openedGiftsCount} de 2 presentes abertos</span>
              </div>
            </div>
          )}

          {/* Card Container */}
          <div className="bg-slate-900/90 border border-teal-800/50 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden transition-all duration-300">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 via-emerald-400 to-teal-400"></div>

            {/* 1. ABERTURA */}
            {currentStep === 'welcome' && (
              <div className="space-y-6 text-center py-2 animate-fadeIn">
                <div className="inline-flex items-center gap-2 bg-teal-500/10 border border-teal-500/30 text-teal-300 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase">
                  <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                  Kit do Anfitrião
                </div>

                <div className="space-y-3">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug">
                    Sua Reputação Está em Chamas
                  </h2>
                  <img
                    src="/assets/troca-hospedes.svg"
                    alt="Mãos segurando uma chave e um checklist amassado durante a troca de hóspedes"
                    width={540}
                    height={675}
                    fetchPriority="high"
                    className="mx-auto h-auto w-full max-w-56 rounded-xl sm:max-w-64"
                  />
                  <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto leading-relaxed">
                    Sai às 11, chega às 15. Errou? Você paga. Reembolso, 1 estrela e fim do Superhost. No controle ou no caos?
                  </p>
                </div>

                {/* Illustrative Preview Box */}
                <div className="bg-teal-950/60 border border-teal-800/60 rounded-2xl p-4 text-left space-y-3 shadow-inner">
                  <div className="flex items-center justify-between text-xs text-teal-300 font-medium">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-teal-400" /> Prévia ilustrativa do Kit
                    </span>
                    <span className="bg-teal-900/80 text-teal-200 px-2 py-0.5 rounded text-[10px] border border-teal-700/50">2 presentes inclusos</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="bg-slate-900/80 border border-teal-900/80 rounded-xl p-3 flex items-center gap-2.5 text-xs text-slate-200">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                        <Gift className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-teal-100">Presente 1</p>
                        <p className="text-[11px] text-slate-400">Checklist de Bolso</p>
                      </div>
                    </div>

                    <div className="bg-slate-900/80 border border-teal-900/80 rounded-xl p-3 flex items-center gap-2.5 text-xs text-slate-200">
                      <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
                        <Gift className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-teal-100">Presente 2</p>
                        <p className="text-[11px] text-slate-400">Mensagem WhatsApp</p>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    playClickSound();
                    setCurrentStep('q1');
                  }}
                  className="w-full py-4 px-6 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-2xl shadow-lg shadow-teal-900/40 hover:shadow-teal-800/60 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 text-base group"
                >
                  <span>Iniciar Diagnóstico de Emergência</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>

                <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5 pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                  Sem e-mail. Só resultado.
                </p>
              </div>
            )}

            {/* 2. PERGUNTA 1 DE 3 */}
            {currentStep === 'q1' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-teal-400 tracking-wider uppercase">Passo 1 de 3</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    <span className="block mb-2">Passo 1: Qual é o seu nível de caos?</span>Quanto tempo você tem entre uma saída e a chegada?
                  </h2>
                </div>

                <div className="space-y-3">
                  {[
                    "Até 3 horas",
                    "Mais de 3 horas no mesmo dia",
                    "Um dia ou mais",
                    "Depende da reserva"
                  ].map((option, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        playClickSound();
                        setAnswers(prev => ({ ...prev, q1: option }));
                        setCurrentStep('gift1_ready');
                      }}
                      className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between group ${
                        answers.q1 === option
                          ? 'bg-teal-600/20 border-teal-500 text-white shadow-md shadow-teal-900/30'
                          : 'bg-slate-950/40 border-teal-900/60 hover:border-teal-700 text-slate-200 hover:bg-slate-900/80'
                      }`}
                    >
                      <span className="font-medium text-sm sm:text-base">{["Até 3 horas (Pânico total)","Mais de 3 horas (Ainda dá tempo de se ferrar)","Um dia ou mais (Achei que tinha tempo, mas errei)","Depende da reserva (Vivendo no improviso)"][idx]}</span>
                      <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                        answers.q1 === option ? 'bg-teal-500 border-teal-400 text-white' : 'border-slate-700 group-hover:border-teal-600'
                      }`}>
                        {answers.q1 === option && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 3. PRESENTE 1 — CHECKLIST DE BOLSO (Fechado / Pronto para abrir) */}
            {currentStep === 'gift1_ready' && (
              <div className="space-y-6 text-center py-4 animate-fadeIn">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-amber-500/20 to-teal-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-xl shadow-amber-950/50 animate-bounce">
                  <Gift className="w-10 h-10" />
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-amber-400 tracking-wider uppercase">✨ Pergunta respondida com sucesso!</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    🎁 PRESENTE 1 DESBLOQUEADO: Checklist de Bolso Essencial
                  </h2>
                  <p className="text-sm text-slate-300 max-w-sm mx-auto">
                    Para quem não pode dar desculpa de "esqueci".
                  </p>
                </div>

                <div className="w-full mx-auto">
                  <img 
                    src="/assets/checklist.webp" 
                    alt="Kit de Checklist para Hospedagem" 
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto object-contain max-h-72 sm:max-h-80 mx-auto animate-fadeIn drop-shadow-xl"
                  />
                </div>

                <button
                  onClick={() => {
                    playClickSound();
                    playPopSound();
                    confetti({ particleCount: 100, spread: 90, origin: { y: 0.6 }, disableForReducedMotion: true });
                    setCurrentStep('gift1_open');
                  }}
                  className="w-full py-4 px-6 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold rounded-2xl shadow-lg shadow-amber-950/40 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 text-base"
                >
                  <Gift className="w-5 h-5" />
                  <span>Abrir meu presente</span>
                </button>
              </div>
            )}

            {/* 3b. PRESENTE 1 — CHECKLIST DE BOLSO (Aberto) */}
            {currentStep === 'gift1_open' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="flex items-center justify-between border-b border-teal-800/50 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-400">
                      <Gift className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-white">Presente 1 Aberto!</h3>
                      <p className="text-xs text-amber-300/90">Checklist de Bolso Essencial</p>
                    </div>
                  </div>
                  <span className="text-xs bg-teal-900/80 text-teal-200 px-2.5 py-1 rounded-full border border-teal-700/50 font-medium">1 de 2 abertos</span>
                </div>

                {/* Promotional Graphic Asset provided by User */}
                <div className="w-full mx-auto">
                  <img 
                    src="/assets/checklist.webp" 
                    alt="Kit de Checklist para Hospedagem Completo" 
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto object-contain max-h-96 sm:max-h-[460px] mx-auto animate-fadeIn drop-shadow-2xl"
                  />
                </div>

                <div className="space-y-2.5 bg-slate-950/50 border border-teal-900/60 rounded-2xl p-4">
                  <p className="text-xs text-slate-300 mb-2 font-medium">Sua rotina não pode depender de memória:</p>
                  {[
                    "Enxoval limpo separado (e conferido).",
                    "Consumo básico (papel, sabonete, lixo) REPONHIDO.",
                    "Chave/Código TESTADO (não fale \"deveria funcionar\").",
                    "Horário e instruções CONFIRMADOS por escrito."
                  ].map((item, idx) => (
                    <label 
                      key={idx}
                      onClick={() => toggleCheck(idx)}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        checkedItems[idx] 
                          ? 'bg-teal-900/30 border-teal-600 text-teal-100 line-through opacity-80' 
                          : 'bg-slate-900/80 border-teal-900/60 hover:border-teal-700 text-slate-200'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-md border mt-0.5 flex items-center justify-center shrink-0 transition-colors ${
                        checkedItems[idx] ? 'bg-teal-500 border-teal-400 text-white' : 'border-slate-600 bg-slate-950'
                      }`}>
                        {checkedItems[idx] && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                      <span className="text-sm font-medium leading-snug">{item}</span>
                    </label>
                  ))}
                </div>

                <button
                  onClick={() => {
                    playClickSound();
                    setCurrentStep('q2');
                  }}
                  className="w-full py-4 px-6 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-2xl shadow-lg shadow-teal-900/40 transition-all flex items-center justify-center gap-2 text-base"
                >
                  <span>Continuar Missão</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* 4. PERGUNTA 2 DE 3 */}
            {currentStep === 'q2' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-teal-400 tracking-wider uppercase">Passo 2 de 3</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    <span className="block mb-2">Passo 2: Quem está pagando o preço do seu desorganização?</span>Quem deixa o imóvel pronto?
                  </h2>
                </div>

                <div className="space-y-3">
                  {[
                    "Eu faço tudo",
                    "Uma pessoa ou equipe de limpeza",
                    "A gente divide as tarefas"
                  ].map((option, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        playClickSound();
                        setAnswers(prev => ({ ...prev, q2: option }));
                        setCurrentStep('gift2_ready');
                      }}
                      className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between group ${
                        answers.q2 === option
                          ? 'bg-teal-600/20 border-teal-500 text-white shadow-md shadow-teal-900/30'
                          : 'bg-slate-950/40 border-teal-900/60 hover:border-teal-700 text-slate-200 hover:bg-slate-900/80'
                      }`}
                    >
                      <span className="font-medium text-sm sm:text-base">{["Eu faço tudo (Estou exausto e cobrando caro por isso)","Limpeza/Equipe (Eles erram e eu respondo)","A gente divide (Ninguém assume a responsabilidade final)"][idx]}</span>
                      <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                        answers.q2 === option ? 'bg-teal-500 border-teal-400 text-white' : 'border-slate-700 group-hover:border-teal-600'
                      }`}>
                        {answers.q2 === option && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 5. PRESENTE 2 — MENSAGEM PRONTA PARA WHATSAPP (Fechado) */}
            {currentStep === 'gift2_ready' && (
              <div className="space-y-6 text-center py-4 animate-fadeIn">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-teal-400 tracking-wider uppercase">✨ Segunda etapa concluída!</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    ✨ ETAPA CONCLUÍDA. VOCÊ ACABOU DE DESBLOQUEAR O PRESENTE 2.
                  </h2>
                  <p className="text-sm text-slate-300 max-w-sm mx-auto">
                    Pare de digitar "Oi, tudo bem?" para cada hóspede.
                  </p>
                </div>

                <div className="w-full mx-auto">
                  <img 
                    src="/assets/whatsapp.webp" 
                    alt="Mensagens Prontas para WhatsApp" 
                    className="w-full h-auto object-contain max-h-64 sm:max-h-72 mx-auto animate-fadeIn drop-shadow-xl"
                  />
                </div>

                <button
                  onClick={() => {
                    playClickSound();
                    playPopSound();
                    confetti({ particleCount: 100, spread: 90, origin: { y: 0.6 }, disableForReducedMotion: true });
                    setCurrentStep('gift2_open');
                  }}
                  className="w-full py-4 px-6 bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-extrabold rounded-2xl shadow-lg shadow-teal-950/40 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 text-base"
                >
                  <Gift className="w-5 h-5" />
                  <span>Abrir meu presente</span>
                </button>
              </div>
            )}

            {/* 5b. PRESENTE 2 — MENSAGEM PRONTA PARA WHATSAPP (Aberto) */}
            {currentStep === 'gift2_open' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="flex items-center justify-between border-b border-teal-800/50 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-teal-500/20 border border-teal-500/40 rounded-xl text-teal-300">
                      <Gift className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-white">🎁 MENSAGENS PRONTAS PARA WHATSAPP (Copy &amp; Paste)</h3>
                      <p className="text-xs text-teal-300/90">Elimine a ansiedade do "será que ele entendeu?"</p>
                    </div>
                  </div>
                  <span className="text-xs bg-teal-900/80 text-teal-200 px-2.5 py-1 rounded-full border border-teal-700/50 font-medium">2 de 2 abertos</span>
                </div>

                {/* Product Graphic Asset for Present 2 */}
                <div className="w-full mx-auto">
                  <img 
                    src="/assets/whatsapp.webp" 
                    alt="Mensagens Prontas para WhatsApp" 
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto object-contain max-h-72 sm:max-h-80 mx-auto animate-fadeIn drop-shadow-2xl"
                  />
                </div>

                <div className="space-y-3">
                  <div className="bg-slate-950 border border-teal-800/60 rounded-2xl p-4 relative shadow-inner">
                    <div className="absolute top-2 right-2">
                      <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded border border-emerald-700/50">WhatsApp</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 font-mono leading-relaxed pt-2">
                      Modelo Desbloqueado: &quot;{whatsappText}&quot;
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      playClickSound();
                      handleCopyMessage();
                    }}
                    className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                      copiedMessage
                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                        : 'bg-teal-700 hover:bg-teal-600 text-white shadow-md shadow-teal-900/30'
                    }`}
                  >
                    {copiedMessage ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Mensagem copiada com sucesso!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar Mensagem Agora</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  onClick={() => {
                    playClickSound();
                    setCurrentStep('q3');
                  }}
                  className="w-full py-4 px-6 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-2xl shadow-lg shadow-teal-900/40 transition-all flex items-center justify-center gap-2 text-base"
                >
                  <span>Ir para a Última Missão</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* 6. PERGUNTA 3 DE 3 */}
            {currentStep === 'q3' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-teal-400 tracking-wider uppercase">Passo 3 de 3 · Final</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    <span className="block mb-2">Passo 3: Onde você está sangrando dinheiro?</span>O que mais dá trabalho (e dor de cabeça) na troca?
                  </h2>
                </div>

                <div className="space-y-3">
                  {[
                    "Limpeza e conferência",
                    "Reposição de itens",
                    "Mensagens e instruções"
                  ].map((option, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        playClickSound();
                        setAnswers(prev => ({ ...prev, q3: option }));
                        setCurrentStep('result');
                      }}
                      className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between group ${
                        answers.q3 === option
                          ? 'bg-teal-600/20 border-teal-500 text-white shadow-md shadow-teal-900/30'
                          : 'bg-slate-950/40 border-teal-900/60 hover:border-teal-700 text-slate-200 hover:bg-slate-900/80'
                      }`}
                    >
                      <span className="font-medium text-sm sm:text-base">{["Limpeza e Conferência (Sujeira e itens quebrados)","Reposição de Itens (Comprar sempre na correria)","Mensagens e Instruções (Hóspede perdido no check-in)"][idx]}</span>
                      <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                        answers.q3 === option ? 'bg-teal-500 border-teal-400 text-white' : 'border-slate-700 group-hover:border-teal-600'
                      }`}>
                        {answers.q3 === option && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 7. RESULTADO + OFERTA NA MESMA TELA */}
            {currentStep === 'result' && (() => {
              const priority = getPriorityMaterial();
              const personalAdvice = getPersonalizedAdvice();

              return (
                <div className="space-y-6 animate-fadeIn">
                  <section className="text-center space-y-4">
                    <div className="flex justify-between text-xs font-bold text-emerald-300"><span>100% concluído</span><span>3 de 3 perguntas</span></div>
                    <div className="h-2.5 bg-emerald-400 rounded-full" role="progressbar" aria-label="Progresso" aria-valuenow={100} aria-valuemin={0} aria-valuemax={100}/>
                    <h2 className="text-2xl sm:text-4xl font-black text-white">🏆 100% CONCLUÍDO. VOCÊ VIU O PROBLEMA. AGORA VEA A SOLUÇÃO.</h2>
                    <p className="text-slate-200">Você respondeu 3 perguntas e descobriu onde está perdendo tempo e dinheiro. Mas isso é só a ponta do iceberg.</p><p>O Kit Gratuito resolve o sintoma. O Kit Completo resolve a doença.</p><p className="font-bold">Seus Desbloqueios Atuais:</p>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3 items-stretch">
                      {[{id:1,title:'Checklist de Bolso',img:'checklist'},{id:2,title:'Mensagens Prontas para WhatsApp',img:'whatsapp'},{id:3,title:'Guia da Hospedagem 5 Estrelas',img:'guia-5-estrelas'}].map(g => (
                        <article key={g.id} className={`min-w-0 flex flex-col rounded-xl border p-2 sm:p-3 ${g.id===3 ? 'border-amber-400/70 bg-amber-950/30' : 'border-teal-700 bg-teal-950/70'}`}>
                          <span className="text-[10px] sm:text-xs font-bold text-amber-300">Presente {g.id}</span>
                          <img src={`/assets/${g.img}.webp`} alt={g.title} className="w-full h-24 sm:h-40 object-contain my-2" decoding="async"/>
                          <h3 className="text-[11px] sm:text-sm font-bold leading-tight flex-1">{g.title}</h3>
                          {g.id===3 ? <a href="#bonus" className="mt-2 text-[10px] sm:text-xs text-amber-300 font-bold flex items-center justify-center gap-1"><Lock className="w-3 h-3 shrink-0"/> Bônus da compra</a> : <button onClick={()=>setGiftPreview(g.id as 1|2)} className="mt-2 text-[10px] sm:text-xs font-bold text-emerald-300 flex flex-col items-center gap-1"><CheckCircle2 className="w-4 h-4"/> Desbloqueado <span className="underline">Abrir</span></button>}
                        </article>
                      ))}
                    </div>
                    <a href="/presentes" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-emerald-300 font-bold text-sm"><Download className="w-4 h-4"/> Baixar Meus Presentes Gratuitos</a>
                    <details className="text-xs text-teal-200 border border-teal-800 rounded-xl p-3"><summary className="cursor-pointer font-semibold">Ver Resumo Visual da Minha Conquista</summary><img src="/assets/conclusao.webp" alt="Arte da conclusão do desafio e dos três presentes" className="w-full h-auto mt-3" loading="lazy" decoding="async"/><p className="mt-2 text-slate-400">Ilustração do pacote; utilize os botões da página para continuar.</p></details>
                  </section>

                  {/* Personalized advice & Material highlight */}
                  <div className="space-y-4">
                    {/* Personalized sentence based on Q1 and Q2 */}
                    {answers.q1 && answers.q2 && (
                      <div className="bg-slate-950/80 border border-teal-800/60 rounded-2xl p-4 text-sm text-teal-100 flex items-start gap-3 shadow-md">
                        <div className="w-8 h-8 rounded-xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300 shrink-0 mt-0.5">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-xs uppercase tracking-wider text-teal-400 mb-1">Diagnóstico Personalizado</p>
                          <p className="leading-relaxed text-slate-200">{personalAdvice}</p>
                        </div>
                      </div>
                    )}

                    {/* Highlighted Material based on Q3 */}
                    <div className="bg-gradient-to-br from-teal-900/40 to-slate-950/80 border border-teal-600/50 rounded-2xl p-5 shadow-lg">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[11px] bg-teal-500/20 text-teal-300 px-2.5 py-1 rounded-full font-bold border border-teal-500/40">
                          {priority.badge}
                        </span>
                        <span className="text-xs text-slate-400">Destaque para sua rotina</span>
                      </div>
                      <h3 className="text-lg font-bold text-white mb-2">{priority.title}</h3>
                      <p className="text-sm text-slate-300 leading-relaxed mb-4">{priority.desc}</p>
                      
                      <div className="bg-slate-950/90 rounded-xl p-3 border border-teal-900/60 text-xs text-slate-300 flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-teal-400 shrink-0" />
                        <span>Este e outros materiais já estão inclusos no kit completo abaixo.</span>
                      </div>
                    </div>
                  </div>

                  <section className="space-y-3 text-center py-3">
                    <h2 className="text-2xl sm:text-3xl font-black leading-tight">⚠️ O Diagnóstico Brutal: Você Está Operando no Improviso</h2>
                    <p className="text-slate-200">Se você marcou "Mais de 3 horas" ou "Limpeza/Reposição": Você está desperdiçando margem de lucro em tarefas manuais e repetitivas.</p><p>O foco principal da sua falha atual: REPOSIÇÃO E PADRÃO.</p><p>A realidade crua: Seu próximo hóspede não se importa com o seu cansaço. Ele não se importa se você teve pressa. Ele quer:</p>
                    <p className="text-slate-300 text-sm">Toalha limpa (não aquela com cheiro de mofo).<br />Wi-Fi funcionando (não "está instável hoje").<br />Chuveiro quente (não frio porque ninguém testou).</p><p>Uma toalha esquecida vira review de 2 estrelas. Um erro de senha vira hóspede dormindo no sofá. Depender da memória é um erro de R$ 500 por noite.</p>
                    <p className="font-bold text-amber-300">Chega de preparar tudo na correria. Tenha um padrão inquebrável para cada troca.</p>
                  </section>
                  <section className="rounded-2xl bg-teal-950/60 border border-teal-700 p-4 sm:p-6 space-y-4 text-center">
                    <h2 className="text-2xl font-black">📦 Conheça o KIT DO ANFITRIÃO PRO</h2><p className="font-bold">Do Caos ao Controle Total.</p>
                    <img src="/assets/kit-completo.webp" alt="Mockup ilustrativo do kit completo" loading="lazy" decoding="async" className="w-full max-h-80 object-contain rounded-xl"/>
                    <p className="text-sm text-slate-300">Mockup Ilustrativo do Kit Completo Organize a operação, elimine erros e suba o preço da sua diária.</p><p className="font-bold">O que está dentro:</p>
                    <div className="grid sm:grid-cols-2 gap-2 text-left text-sm">{['📄 PDF Imprimível Completo: Para a parede da cozinha ou tablet.','📝 Modelos Editáveis: Personalize para o SEU imóvel.','🚪 Checklist por Cômodo: Quarto a Quarto, Item a Item.','📱 Ficha de Conferência + WhatsApp: Comunicação profissional.'].map(item=><div key={item} className="flex items-center gap-2 bg-slate-950/60 rounded-xl p-3"><Check className="w-4 h-4 text-emerald-400 shrink-0"/>{item}</div>)}</div>
                  </section>
                  <section id="bonus" className="scroll-mt-24 rounded-2xl border-2 border-amber-400/70 bg-gradient-to-br from-amber-950/50 to-teal-950 p-4 sm:p-6 text-center space-y-3">
                    <span className="inline-flex items-center gap-2 text-amber-300 text-sm font-bold"><Gift className="w-5 h-5"/> E você ainda ganha:</span>
                    <h2 className="text-2xl font-black text-amber-200">🎁 GUIA DA HOSPEDAGEM 5 ESTRELAS</h2><p>O segredo dos anfitriões Superhost.</p>
                    <img src="/assets/guia-5-estrelas.webp" alt="Capa do guia da hospedagem 5 estrelas" loading="lazy" decoding="async" className="mx-auto w-full max-w-xs rounded-xl"/>
                    <p className="text-slate-200 text-sm">Descubra os detalhes de conforto e atendimento que evitam reclamações e fazem o hóspede voltar (e indicar).</p>
                    <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 border border-amber-500/50 px-3 py-2 text-xs font-bold text-amber-200"><Lock className="w-4 h-4"/> (Desbloqueado imediatamente após a compra).</div>
                  </section>
                  <section className="rounded-2xl border border-teal-600 bg-slate-950 p-5 text-center space-y-4">
                    <h2 className="text-xl font-black">🛑 NÃO DEIXE SUA REPUTAÇÃO NAS MÃOS DA MEMÓRIA</h2>
                    <p className="text-xs text-slate-300">Tudo para organizar suas próximas hospedagens. Kit Completo + Guia 5 Estrelas Incluso.</p>
                    <p>De: <del>R 97,00</del> <strong>Por:</strong></p><p className="text-4xl font-black text-amber-300">{money(BASE_PRICE)}</p>
                    <p className="text-xs text-slate-400">(Pagamento único. Sem mensalidade. Sem dor de cabeça.)</p>
                    <button onClick={handleBuyClick} className="w-full bg-emerald-600 hover:bg-emerald-500 rounded-xl py-4 px-3 font-black text-white flex items-center justify-center gap-2"><Lock className="w-5 h-5 shrink-0"/> QUERO DESBLOQUEAR MEU ACESSO COMPLETO AGORA</button>
                    <p className="text-xs text-slate-400 flex justify-center gap-1"><ShieldCheck className="w-4 h-4 text-emerald-400"/> Pagamento seguro via Mercado Pago</p>
                  </section>

                  {/* Restart quiz button */}
                  <div className="text-center pt-2">
                    <button
                      onClick={() => {
                        playClickSound();
                        setCurrentStep('welcome');
                        setAnswers({ q1: '', q2: '', q3: '' });
                        setSelectedBumps([]); setCheckedItems({});
                      }}
                      className="text-xs text-teal-400 hover:text-teal-300 underline underline-offset-4"
                    >
                      Refazer missão do zero
                    </button>
                  </div>
                </div>
              );
            })()}



          </div>
        </div>
      </main>

      {/* Footer info */}
      <footer className="border-t border-teal-900/60 bg-teal-950/90 py-3 px-4 text-center text-xs text-teal-400/70">
        <p>Kit do Anfitrião © 2026 · A Ferramenta para quem não aceita falhas.</p>
      </footer>

      {giftPreview && <div role="dialog" aria-modal="true" aria-label="Presente desbloqueado" className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"><div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-slate-900 border border-teal-700 rounded-2xl p-5 space-y-4"><div className="flex justify-between items-center"><h2 className="font-bold">{giftPreview===1?'Checklist de Bolso':'Mensagem pronta para WhatsApp'}</h2><button aria-label="Fechar" onClick={()=>setGiftPreview(null)} className="p-2">✕</button></div>{giftPreview===1 ? ['Separar o enxoval limpo.','Repor papel higiênico, sabonete e sacos de lixo.','Testar a chave ou o código de acesso.','Confirmar horário e instruções de chegada.'].map((item,i)=><label key={item} className="flex gap-2 text-sm"><input type="checkbox" checked={!!checkedItems[i]} onChange={()=>toggleCheck(i)}/>{item}</label>) : <><p className="text-sm bg-slate-950 rounded-xl p-3">{whatsappText}</p><button onClick={handleCopyMessage} className="w-full rounded-xl py-3 bg-teal-700 font-bold">{copiedMessage?'Copiado!':'Copiar mensagem'}</button></>}<button onClick={()=>setGiftPreview(null)} className="w-full rounded-xl py-3 border border-teal-600">Voltar à oferta</button></div></div>}

      {/* Inlead Funnel Map & Copy Modal */}
      {showInleadMapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-slate-900 border border-teal-800 rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-5 my-8 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-teal-800 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-teal-400" />
                <div>
                  <h3 className="text-base font-bold text-white">Mapa de Montagem & Funil na Inlead</h3>
                  <p className="text-xs text-teal-300">Estrutura de telas e destinos para reproduzir no seu construtor</p>
                </div>
              </div>
              <button 
                onClick={() => setShowInleadMapModal(false)}
                className="text-slate-400 hover:text-white text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-slate-300">
              <div className="bg-teal-950/60 border border-teal-800/80 rounded-2xl p-4 space-y-2">
                <h4 className="font-bold text-teal-200 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-500 text-slate-950 flex items-center justify-center text-xs font-bold">1</span>
                  Tela 1: Abertura (Landing / Início do Quiz)
                </h4>
                <p className="text-slate-300"><strong>Título:</strong> “Sai um hóspede de manhã e entra outro à tarde?”</p>
                <p className="text-slate-300"><strong>Texto:</strong> “Responda 3 perguntas, descubra o que conferir primeiro e abra 2 presentes para usar na próxima reserva.”</p>
                <p className="text-slate-300"><strong>CTA:</strong> Botão “Começar minha missão” → Vai para Pergunta 1.</p>
              </div>

              <div className="bg-teal-950/60 border border-teal-800/80 rounded-2xl p-4 space-y-2">
                <h4 className="font-bold text-teal-200 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-500 text-slate-950 flex items-center justify-center text-xs font-bold">2</span>
                  Tela 2: Pergunta 1 de 3 & Presente 1 (Checklist de Bolso)
                </h4>
                <p className="text-slate-300"><strong>Pergunta:</strong> “Quanto tempo você costuma ter entre uma saída e a próxima chegada?”</p>
                <p className="text-slate-300"><strong>Destino ao responder:</strong> Tela do Presente 1 (Checklist de Bolso com botão “Abrir meu presente”).</p>
                <p className="text-slate-300"><strong>CTA:</strong> “Continuar missão” → Vai para Pergunta 2.</p>
              </div>

              <div className="bg-teal-950/60 border border-teal-800/80 rounded-2xl p-4 space-y-2">
                <h4 className="font-bold text-teal-200 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-500 text-slate-950 flex items-center justify-center text-xs font-bold">3</span>
                  Tela 3: Pergunta 2 de 3 & Presente 2 (WhatsApp)
                </h4>
                <p className="text-slate-300"><strong>Pergunta:</strong> “Quem costuma deixar o imóvel pronto?”</p>
                <p className="text-slate-300"><strong>Destino ao responder:</strong> Tela do Presente 2 (Mensagem WhatsApp com botão “Copiar mensagem”).</p>
                <p className="text-slate-300"><strong>CTA:</strong> “Ir para a última missão” → Vai para Pergunta 3.</p>
              </div>

              <div className="bg-teal-950/60 border border-teal-800/80 rounded-2xl p-4 space-y-2">
                <h4 className="font-bold text-teal-200 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-500 text-slate-950 flex items-center justify-center text-xs font-bold">4</span>
                  Tela 4: Pergunta 3 de 3 & Resultado + Oferta
                </h4>
                <p className="text-slate-300"><strong>Pergunta:</strong> “O que mais dá trabalho na troca de hóspedes?”</p>
                <p className="text-slate-300"><strong>Destino ao responder:</strong> Tela de Resultado com Dica Prática personalizada + Destaque do material correspondente + Oferta do Kit Completo por R$ 29,90.</p>
                <p className="text-slate-300"><strong>CTA Principal:</strong> Botão “Quero o kit completo por R$ 29,90” → Checkout seguro via API da Hostinger.</p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowInleadMapModal(false)}
                className="px-5 py-2.5 bg-teal-700 hover:bg-teal-600 text-white font-bold rounded-xl text-xs"
              >
                Fechar Mapa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zoom Image Lightbox Modal */}
      {zoomImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md animate-fadeIn" onClick={() => setZoomImage(null)}>
          <div className="relative max-w-5xl w-full max-h-[92vh] flex flex-col items-center justify-center p-2" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setZoomImage(null)}
              className="absolute -top-12 right-0 text-white bg-teal-900/90 hover:bg-teal-700 w-10 h-10 rounded-full flex items-center justify-center text-xl font-bold border border-teal-600/50 shadow-2xl transition-colors"
            >
              ✕
            </button>
            <img 
              src={zoomImage} 
              alt="Kit de Checklist Completo" 
              className="w-full h-auto max-h-[85vh] object-contain rounded-2xl border-2 border-amber-500/50 shadow-2xl bg-slate-900 p-2"
            />
            <p className="text-xs sm:text-sm text-amber-300 mt-4 text-center font-medium">Toque fora da imagem ou no botão X para fechar a visualização completa</p>
          </div>
        </div>
      )}

    </div>
  );
}
