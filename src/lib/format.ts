export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatDateBR(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatCep(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function formatPhone(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pendente: "Pendente",
  aprovado: "Aprovado",
  enviado: "Enviado",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  aprovado: "Aprovado",
  aguardando_pagamento: "Aguardando pagamento",
  recusado: "Recusado",
  estornado: "Estornado",
};

export const PAYMENT_METHODS = [
  { id: "PIX", label: "PIX", detail: "Aprovação imediata" },
  { id: "Cartão de Crédito", label: "Cartão de Crédito", detail: "Até 6x sem juros" },
  { id: "Cartão de Débito", label: "Cartão de Débito", detail: "Débito à vista" },
  { id: "Boleto Bancário", label: "Boleto Bancário", detail: "Compensação em até 2 dias úteis" },
] as const;

export interface StyleEditorial {
  slug: string;
  nome: string;
  descricao: string;
  tags: string[];
  imagem: string;
}

export const ESTILOS_EDITORIAIS: StyleEditorial[] = [
  {
    slug: "darkwear",
    nome: "DARKWEAR",
    descricao: "Todo preto, silhuetas dramáticas e tecidos pesados.",
    tags: ["OVERSIZED", "GÓTICO", "DRAPEADO"],
    imagem: "/images/style-darkwear.jpg",
  },
  {
    slug: "streetwear",
    nome: "STREETWEAR",
    descricao: "Modelagens amplas, lavagens cruas e atitude de rua.",
    tags: ["WIDE LEG", "CONCRETE", "HEAVYWEIGHT"],
    imagem: "/images/style-streetwear.jpg",
  },
  {
    slug: "minimalista",
    nome: "MINIMALISTA",
    descricao: "Linhas limpas, alfaiataria urbana e essenciais precisos.",
    tags: ["BOXY", "ALFAIATARIA", "ESSENCIAL"],
    imagem: "/images/style-minimalista.jpg",
  },
  {
    slug: "techwear",
    nome: "TECHWEAR",
    descricao: "Funcionalidade tática, tecidos técnicos e cortes ergonômicos.",
    tags: ["UTILITY", "WATERPROOF", "FIDLOCK"],
    imagem: "/images/style-techwear.jpg",
  },
];

export const ESTADOS_BR = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;