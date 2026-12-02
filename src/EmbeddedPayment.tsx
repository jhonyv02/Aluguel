import { useEffect, useRef, useState } from 'react';

export type PaymentSession = { orderId: string; publicKey: string; amount: number };
type PaymentResult = {
  paymentId?: string;
  status: string;
  challenge?: { externalResourceURL: string; creq: string };
};
type Brick = { unmount(): void };
type Builder = {
  create(kind: 'payment' | 'statusScreen', container: string, options: object): Promise<Brick>;
};
type MercadoPagoWindow = Window & {
  MercadoPago?: new (key: string, options: { locale: 'pt-BR' }) => { bricks(): Builder };
};

let sdk: Promise<void> | undefined;
function loadSdk() {
  if ((window as MercadoPagoWindow).MercadoPago) return Promise.resolve();
  if (!sdk) {
    sdk = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://sdk.mercadopago.com/js/v2';
      script.async = true;
      const timer = window.setTimeout(fail, 15000);
      function fail() {
        window.clearTimeout(timer);
        script.remove();
        reject(new Error('Mercado Pago indisponível.'));
      }
      script.onload = () => {
        window.clearTimeout(timer);
        resolve();
      };
      script.onerror = fail;
      document.head.appendChild(script);
    }).catch(error => {
      sdk = undefined;
      throw error;
    });
  }
  return sdk;
}

const isPending = (status: string) => ['pending', 'in_process', 'authorized', 'in_mediation'].includes(status);

export default function EmbeddedPayment({ session, onReset, onBegin, onUnlock }: {
  session: PaymentSession;
  onReset: () => void;
  onBegin?: (orderId: string) => boolean;
  onUnlock?: (orderId: string) => void;
}) {
  const [result, setResult] = useState<PaymentResult>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const submittedBody = useRef<string | undefined>(undefined);
  const busy = useRef(false);
  const orderUrl = '/pedido/' + session.orderId;
  const paymentContainer = 'temporada-payment-' + session.orderId;
  const statusContainer = 'temporada-status-' + session.orderId;

  useEffect(() => {
    let active = true;
    let controller: Brick | undefined;

    async function mount() {
      await loadSdk();
      const MercadoPago = (window as MercadoPagoWindow).MercadoPago;
      if (!active) return;
      if (!MercadoPago) throw new Error('SDK indisponível');
      controller = await new MercadoPago(session.publicKey, { locale: 'pt-BR' }).bricks().create(
        'payment',
        paymentContainer,
        {
          initialization: { amount: session.amount },
          customization: { paymentMethods: { creditCard: 'all', prepaidCard: 'all', bankTransfer: 'all' }, visual: { defaultPaymentOption: { creditCardForm: true } } },
          callbacks: {
            onReady: () => { if (active) setLoading(false); },
            onError: () => {
              if (!active) return;
              setLoading(false);
              setError(previous => previous || 'O formulário encontrou um erro. Confira os dados e tente novamente.');
            },
            onSubmit: async ({ formData }: { formData: object }) => {
              if (!active || busy.current || (onBegin && !onBegin(session.orderId))) throw new Error('O pedido foi atualizado. Confira o total antes de pagar.');
              busy.current = true;
              setSubmitting(true);
              setError('');
              submittedBody.current ??= JSON.stringify(formData);
              try {
                const response = await fetch(orderUrl + '/pagamento', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: submittedBody.current,
                });
                const data = await response.json();
                if (!response.ok) {
                  if (response.status === 422) { submittedBody.current = undefined; onUnlock?.(session.orderId); }
                  throw new Error(data.error || 'Não foi possível confirmar o envio. Tente novamente.');
                }
                submittedBody.current = undefined;
                if (active) setResult(data);
              } catch (failure) {
                if (active) {
                  setUncertain(!!submittedBody.current);
                  setError(failure instanceof Error ? failure.message : 'Não foi possível enviar o pagamento.');
                }
                throw failure;
              } finally {
                busy.current = false;
                if (active) setSubmitting(false);
              }
            },
          },
        },
      );
      if (!active) controller.unmount();
    }

    mount().catch(() => {
      if (!active) return;
      setLoading(false);
      setLoadFailed(true);
      setError('Não foi possível carregar o formulário. Tente novamente.');
    });
    return () => {
      active = false;
      controller?.unmount();
    };
  }, [orderUrl, session]);

  const paymentId = result?.paymentId;
  const challenge = result?.challenge;
  const pending = result ? isPending(result.status) : false;

  useEffect(() => {
    if (!paymentId) return;
    let active = true;
    let controller: Brick | undefined;
    async function mountStatus() {
      const MercadoPago = (window as MercadoPagoWindow).MercadoPago;
      if (!MercadoPago) return;
      controller = await new MercadoPago(session.publicKey, { locale: 'pt-BR' }).bricks().create(
        'statusScreen',
        statusContainer,
        {
          initialization: { paymentId, ...(challenge ? { additionalInfo: challenge } : {}) },
          callbacks: {
            onReady: () => {},
            onError: () => { if (active) setError('Não foi possível exibir os detalhes do pagamento. Consulte a situação do pedido.'); },
          },
        },
      );
      if (!active) controller.unmount();
    }
    mountStatus().catch(() => {
      if (active) setError('Não foi possível exibir os detalhes do pagamento. Consulte a situação do pedido.');
    });
    return () => {
      active = false;
      controller?.unmount();
    };
  }, [paymentId, challenge, session.publicKey]);

  useEffect(() => {
    if (!pending || !paymentId) return;
    let active = true;
    let timer: number;
    const expires = Date.now() + 15 * 60 * 1000;
    async function check() {
      try {
        const response = await fetch(orderUrl + '/pagamento?id=' + encodeURIComponent(paymentId!));
        if (response.ok) {
          const { status } = await response.json();
          if (active) setResult(previous => previous ? { ...previous, status } : previous);
        }
      } catch {
        // The webhook can confirm the payment even if this browser loses connection.
      } finally {
        if (active && Date.now() < expires) timer = window.setTimeout(check, 7000);
      }
    }
    timer = window.setTimeout(check, 4000);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pending, paymentId, orderUrl]);

  return (
    <div className="space-y-3" aria-busy={loading && !result}>
      {loading && !result && <p role="status" className="text-sm text-[#666970]">Carregando Pix e cartão…</p>}
      {error && <p role="alert" className="rounded-md bg-[#fff2f2] p-3 text-sm text-[#9c2424]">{error}</p>}
      <div id={paymentContainer} hidden={!!result} />
      {paymentId && <div id={statusContainer} />}
      {result?.status === 'approved' && (
        <a className="block rounded-md bg-[#008849] p-3 text-center font-bold text-white" href={orderUrl + '/ativar'}>Criar senha e acessar meus materiais</a>
      )}
      {uncertain && !result && <a href={orderUrl} className="block text-sm font-semibold text-[#008849] underline">Consultar situação do pedido</a>}
      {pending && <a className="block text-sm font-semibold text-[#008849] underline" href={orderUrl + (paymentId ? '?payment_id=' + encodeURIComponent(paymentId) : '')}>Consultar situação do pedido</a>}
      {(loadFailed || (result && !pending && result.status !== 'approved')) && (
        <button type="button" onClick={onReset} className="text-sm font-semibold text-[#008849] underline">Tentar novamente</button>
      )}
      {!result && !loadFailed && !loading && !submitting && !uncertain && (
        <button type="button" onClick={() => { if (!busy.current && !submittedBody.current) onReset(); }} className="text-sm font-semibold text-[#008849] underline">Editar itens do pedido</button>
      )}
    </div>
  );
}
