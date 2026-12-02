export const BASE_PRICE = 2990;
export const BUMPS = [
  { id: 'lucro', title: 'Planilha de Lucro por Reserva', price: 990, icon: '📊', description: 'Calcule a diária líquida, taxas, limpeza e despesas para saber quanto sobra em cada reserva.', format: 'Planilha CSV editável + instruções' },
  { id: 'manual', title: 'Manual do Hóspede Personalizável', price: 790, icon: '🏡', description: 'Entregue um guia de consulta com Wi-Fi, regras da casa, equipamentos e dicas locais. Diferente das mensagens de chegada.', format: 'Modelo editável em HTML' },
  { id: 'ocorrencias', title: 'Kit de Registro de Danos e Ocorrências', price: 790, icon: '🛡️', description: 'Documente avarias, itens faltantes e imprevistos com um formulário de registro e organização de evidências.', format: 'Ficha editável e imprimível' },
  { id: 'anuncio', title: 'Guia de Fotos e Anúncio Atrativo', price: 690, icon: '📸', description: 'Organize as fotos, destaque os diferenciais reais e revise a descrição do imóvel para apresentar melhor sua hospedagem.', format: 'Guia prático editável' },
] as const;
export const money = (cents: number) => (cents / 100).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
export function orderTotal(ids: string[]) { return BASE_PRICE + BUMPS.filter(b => ids.includes(b.id)).reduce((sum,b) => sum+b.price,0); }
