import type { Grupo } from "@/domain/grupos";

export const PLATAFORMAS: Record<Grupo["plataforma"], string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
};

export const TIPOS: Record<Grupo["tipo"], string> = {
  grupo: "Grupo",
  canal: "Canal",
};

export const STATUS: Record<Grupo["status"], string> = {
  aberto: "Aberto",
  fechado: "Fechado",
  pausado: "Pausado",
};

export const DESCRICAO_STATUS: Record<Grupo["status"], string> = {
  aberto: "recebendo membros e ofertas",
  fechado: "só ofertas",
  pausado: "nada",
};
