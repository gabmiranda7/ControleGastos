import { exec, query } from "../_lib/db";

export type Lancamento = {
  id: number;
  data: string;           // "2025-10-12" (recomendado ISO)
  valor: number;
  categoria_id: number;
  tipopagrec_id: number;
  tipo: "D" | "C";
  observacao?: string | null;
};

export async function listarLancamentos(limit = 50) {
  return query<Lancamento & { categoria: string; tipopagrec: string }>(
    `
    SELECT l.id, l.data, l.valor, l.categoria_id, l.tipopagrec_id, l.tipo, l.observacao,
           c.descricao AS categoria,
           t.descricao AS tipopagrec
    FROM lancamento l
    JOIN categoria   c ON c.id = l.categoria_id
    JOIN tipo_pagrec t ON t.id = l.tipopagrec_id
    ORDER BY date(l.data) DESC, l.id DESC
    LIMIT ?;
    `,
    [limit]
  );
}

export async function criarLancamento(l: Omit<Lancamento, "id">) {
  await exec(
    `
    INSERT INTO lancamento (data, valor, categoria_id, tipopagrec_id, tipo, observacao)
    VALUES (?, ?, ?, ?, ?, ?);
    `,
    [l.data, l.valor, l.categoria_id, l.tipopagrec_id, l.tipo, l.observacao ?? null]
  );
}

export async function removerLancamento(id: number) {
  await exec("DELETE FROM lancamento WHERE id = ?", [id]);
}

export type TotaisLancamentos = {
  totalCreditos: number;
  totalDebitos: number;
  saldo: number;
};

export async function obterTotais(mes?: number | null, ano?: number | null): Promise<TotaisLancamentos> {
  let sql = `
    SELECT 
      COALESCE(SUM(CASE WHEN tipo = 'C' THEN valor ELSE 0 END), 0) as totalCreditos,
      COALESCE(SUM(CASE WHEN tipo = 'D' THEN valor ELSE 0 END), 0) as totalDebitos
    FROM lancamento
  `;
  
  const params: any[] = [];
  const whereClauses: string[] = [];
  
  // O mes e ano podem vir como null de home.jsx, então a verificação deve incluir null.
  if (mes !== undefined && mes !== null) {
    // Filtra pelo mês (MM) na string 'YYYY-MM-DD'. O SQLite usa 1-based indexing para substr.
    // O mês é armazenado como string 'MM', então a comparação deve ser com o mês formatado '0M' ou 'MM'.
    // Como o mês é um número, vamos formatá-lo para string 'MM' para a comparação.
    const mesFormatado = String(mes).padStart(2, '0');
    whereClauses.push(`substr(data, 6, 2) = ?`);
    params.push(mesFormatado);
  }
  
  if (ano !== undefined && ano !== null) {
    // Filtra pelo ano (YYYY) na string 'YYYY-MM-DD'.
    whereClauses.push(`substr(data, 1, 4) = ?`);
    params.push(String(ano));
  }
  
  if (whereClauses.length > 0) {
    sql += ` WHERE ${whereClauses.join(' AND ')}`;
  }
  
  const resultado = await query<{ totalCreditos: number; totalDebitos: number }>(sql, params);
  
  const totais = resultado[0] || { totalCreditos: 0, totalDebitos: 0 };
  
  return {
    totalCreditos: Number(totais.totalCreditos) || 0,
    totalDebitos: Number(totais.totalDebitos) || 0,
    saldo: (Number(totais.totalCreditos) || 0) - (Number(totais.totalDebitos) || 0)
  };
}
