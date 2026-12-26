export type Celula = string | { reais: number } | { dia: string } | null;
export type Aba = { nome: string; larguras: number[]; linhas: Celula[][] };

const xml = (s: string) =>
  [...s]
    .filter((c) => c >= " " || c === "\t" || c === "\n")
    .join("")
    .replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const CABECA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const PRINCIPAL = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const RELACOES = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACOTE = "http://schemas.openxmlformats.org/package/2006";

export function coluna(i: number): string {
  return i < 26 ? String.fromCharCode(65 + i) : coluna(Math.floor(i / 26) - 1) + coluna(i % 26);
}

const diasDesde1900 = (dia: string) => Math.round((Date.parse(`${dia}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000);

function celula(c: Celula, i: number, k: number): string {
  if (c === null || c === "") return "";
  const onde = `${coluna(i)}${k + 1}`;
  if (typeof c === "string") return `<c r="${onde}" t="inlineStr"${k === 0 ? ' s="1"' : ""}><is><t xml:space="preserve">${xml(c)}</t></is></c>`;
  return "reais" in c ? `<c r="${onde}" s="2"><v>${c.reais / 100}</v></c>` : `<c r="${onde}" s="3"><v>${diasDesde1900(c.dia)}</v></c>`;
}

function folha(a: Aba): string {
  const fim = `${coluna(a.larguras.length - 1)}${Math.max(1, a.linhas.length)}`;
  return `${CABECA}<worksheet xmlns="${PRINCIPAL}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${a.larguras.map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`).join("")}</cols><sheetData>${a.linhas.map((l, k) => `<row r="${k + 1}">${l.map((c, i) => celula(c, i, k)).join("")}</row>`).join("")}</sheetData><autoFilter ref="A1:${fim}"/></worksheet>`;
}

const ESTILOS = `${CABECA}<styleSheet xmlns="${PRINCIPAL}"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00;\\-&quot;R$&quot;\\ #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFAB20F"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/></cellXfs></styleSheet>`;

const TABELA = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (b: Uint8Array) => (b.reduce((c, x) => (TABELA[(c ^ x) & 255] ?? 0) ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

function zipar(arquivos: [string, string][]): Uint8Array<ArrayBuffer> {
  const cod = new TextEncoder();
  const partes: Uint8Array[] = [];
  const indice: Uint8Array[] = [];
  let onde = 0;
  const campos = (lista: [number, 2 | 4][]) => {
    const v = new DataView(new ArrayBuffer(lista.reduce((s, [, t]) => s + t, 0)));
    let p = 0;
    for (const [valor, t] of lista) {
      if (t === 2) v.setUint16(p, valor, true);
      else v.setUint32(p, valor, true);
      p += t;
    }
    return new Uint8Array(v.buffer);
  };
  for (const [nome, texto] of arquivos) {
    const n = cod.encode(nome);
    const d = cod.encode(texto);
    const comum: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
    const cabeca = campos([[0x04034b50, 4], ...comum]);
    partes.push(cabeca, n, d);
    indice.push(campos([[0x02014b50, 4], [20, 2], ...comum, [0, 2], [0, 2], [0, 2], [0, 4], [onde, 4]]), n);
    onde += cabeca.length + n.length + d.length;
  }
  const tamanho = indice.reduce((s, x) => s + x.length, 0);
  const tudo = [...partes, ...indice, campos([[0x06054b50, 4], [0, 2], [0, 2], [arquivos.length, 2], [arquivos.length, 2], [tamanho, 4], [onde, 4], [0, 2]])];
  const r = new Uint8Array(tudo.reduce((s, x) => s + x.length, 0));
  let p = 0;
  for (const x of tudo) {
    r.set(x, p);
    p += x.length;
  }
  return r;
}

export function planilha(abas: Aba[]): Uint8Array<ArrayBuffer> {
  const tipo = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  return zipar([
    ["[Content_Types].xml", `${CABECA}<Types xmlns="${PACOTE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${tipo}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${tipo}.styles+xml"/>${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${tipo}.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${CABECA}<Relationships xmlns="${PACOTE}/relationships"><Relationship Id="rId1" Type="${RELACOES}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${CABECA}<workbook xmlns="${PRINCIPAL}" xmlns:r="${RELACOES}"><sheets>${abas.map((a, i) => `<sheet name="${xml(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${CABECA}<Relationships xmlns="${PACOTE}/relationships">${abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${RELACOES}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${abas.length + 1}" Type="${RELACOES}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", ESTILOS],
    ...abas.map((a, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, folha(a)]),
  ]);
}
