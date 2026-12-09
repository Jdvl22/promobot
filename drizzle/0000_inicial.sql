CREATE TYPE "public"."plataforma" AS ENUM('whatsapp', 'telegram');--> statement-breakpoint
CREATE TYPE "public"."status_grupo" AS ENUM('aberto', 'fechado', 'pausado');--> statement-breakpoint
CREATE TYPE "public"."tipo_grupo" AS ENUM('grupo', 'canal');--> statement-breakpoint
CREATE TABLE "config" (
	"chave" text PRIMARY KEY NOT NULL,
	"valor" jsonb
);
--> statement-breakpoint
CREATE TABLE "grupos" (
	"id" serial PRIMARY KEY NOT NULL,
	"plataforma" "plataforma" NOT NULL,
	"tipo" "tipo_grupo" DEFAULT 'grupo' NOT NULL,
	"nome" text NOT NULL,
	"nicho_id" integer NOT NULL,
	"status" "status_grupo" DEFAULT 'aberto' NOT NULL,
	"destino_id" text NOT NULL,
	"convite_url" text,
	"ordem_rodizio" integer DEFAULT 0 NOT NULL,
	"membros_atual" integer,
	"membros_atualizado_em" timestamp with time zone,
	"ultimo_erro" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "grupos_plataforma_destino_unique" UNIQUE("plataforma","destino_id")
);
--> statement-breakpoint
CREATE TABLE "grupos_membros_historico" (
	"id" serial PRIMARY KEY NOT NULL,
	"grupo_id" integer NOT NULL,
	"membros" integer NOT NULL,
	"medido_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nichos" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"slug" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "nichos_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "grupos" ADD CONSTRAINT "grupos_nicho_id_nichos_id_fk" FOREIGN KEY ("nicho_id") REFERENCES "public"."nichos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grupos_membros_historico" ADD CONSTRAINT "grupos_membros_historico_grupo_id_grupos_id_fk" FOREIGN KEY ("grupo_id") REFERENCES "public"."grupos"("id") ON DELETE cascade ON UPDATE no action;