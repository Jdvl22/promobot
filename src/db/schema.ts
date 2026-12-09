import {
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const plataformaEnum = pgEnum("plataforma", ["whatsapp", "telegram"]);
export const tipoGrupoEnum = pgEnum("tipo_grupo", ["grupo", "canal"]);
export const statusGrupoEnum = pgEnum("status_grupo", ["aberto", "fechado", "pausado"]);

export const nichos = pgTable("nichos", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  slug: text("slug").notNull().unique(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const grupos = pgTable(
  "grupos",
  {
    id: serial("id").primaryKey(),
    plataforma: plataformaEnum("plataforma").notNull(),
    tipo: tipoGrupoEnum("tipo").notNull().default("grupo"),
    nome: text("nome").notNull(),
    nichoId: integer("nicho_id")
      .notNull()
      .references(() => nichos.id, { onDelete: "restrict" }),
    status: statusGrupoEnum("status").notNull().default("aberto"),
    /** JID do WhatsApp ou chat id do Telegram. */
    destinoId: text("destino_id").notNull(),
    conviteUrl: text("convite_url"),
    ordemRodizio: integer("ordem_rodizio").notNull().default(0),
    membrosAtual: integer("membros_atual"),
    membrosAtualizadoEm: timestamp("membros_atualizado_em", { withTimezone: true }),
    ultimoErro: text("ultimo_erro"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("grupos_plataforma_destino_unique").on(t.plataforma, t.destinoId)],
);

export const gruposMembrosHistorico = pgTable("grupos_membros_historico", {
  id: serial("id").primaryKey(),
  grupoId: integer("grupo_id")
    .notNull()
    .references(() => grupos.id, { onDelete: "cascade" }),
  membros: integer("membros").notNull(),
  medidoEm: timestamp("medido_em", { withTimezone: true }).notNull().defaultNow(),
});

export const config = pgTable("config", {
  chave: text("chave").primaryKey(),
  valor: jsonb("valor"),
});
