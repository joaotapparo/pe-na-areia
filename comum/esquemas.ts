import { z } from "zod";

const texto = (max: number) => z.string().trim().min(1).max(max);
const centavos = z.number().int().min(1).max(99_999_999);
export const idPessoa = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);

export const esquemaDia = z.iso.date();

export const esquemaItem = z
  .strictObject({ name: texto(80), amount_cents: centavos, personal: z.boolean(), people: z.array(idPessoa).min(1).max(12) })
  .refine((i) => new Set(i.people).size === i.people.length, "pessoa repetida")
  .refine((i) => !i.personal || i.people.length === 1, "gasto pessoal é de uma pessoa só");

export const esquemaGasto = z.strictObject({
  day: esquemaDia,
  description: texto(80),
  payer_id: idPessoa,
  items: z.array(esquemaItem).min(1).max(60),
});

export const esquemaPagamento = z.strictObject({ id: z.uuid(), from_id: idPessoa, to_id: idPessoa, amount_cents: centavos });

export const esquemaSenha = z.strictObject({ password: z.string().trim().min(4).max(60) });
export const esquemaPin = z.strictObject({ person_id: idPessoa, pin: z.string().regex(/^\d{4}$/) });
export const esquemaEu = z.strictObject({ pix_key: texto(77).nullable() });
export const esquemaZerar = z.strictObject({ person_id: idPessoa });

export const PERSONAGENS = ["caramelo", "piramide", "coracao", "gaviao", "onigiri", "faraos", "milho", "drinque"] as const;

export const esquemaViagem = z.strictObject({
  name: texto(40),
  password: z.string().trim().min(4).max(60).optional(),
  people: z
    .array(z.strictObject({ id: idPessoa, name: texto(40), nickname: texto(24), character: z.enum(PERSONAGENS), admin: z.boolean().default(false), weight: z.number().int().min(1).max(6).default(1) }))
    .min(2)
    .max(12)
    .refine((l) => new Set(l.map((p) => p.id)).size === l.length, "id repetido"),
});

export const esquemaPessoa = z.strictObject({ name: texto(40), nickname: texto(24), character: z.enum(PERSONAGENS), weight: z.number().int().min(1).max(6) });
export const esquemaNome = z.strictObject({ name: texto(40) });
export const MAXIMO_DE_PESSOAS = 12;

export type GastoNovo = z.infer<typeof esquemaGasto>;
export type PessoaNova = z.infer<typeof esquemaPessoa>;
export type Personagem = (typeof PERSONAGENS)[number];
export type PessoaNome = { id: string; name: string; nickname: string; character: Personagem; weight: number; has_pin: boolean };
export type Pessoa = PessoaNome & { pix_key: string | null; is_admin: boolean };
export type Gasto = GastoNovo & { id: string; created_by: string; created_at: string; can_edit: boolean };
export type Pagamento = z.infer<typeof esquemaPagamento> & { created_at: string };
export type Estado = { version: number; trip: string; me: string; people: Pessoa[]; expenses: Gasto[]; payments: Pagamento[] };
export type Sessao = { person_id: string | null; trip: string; people: PessoaNome[] };
