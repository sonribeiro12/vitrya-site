import { MOS, textosMO, pessoasMO, nomeArquivoMO } from './cadastro.js';

// Preenche o MO no próprio aparelho, sobre a matriz em branco. Nada é enviado.
const PDFLIB = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
let carregando = null;
const carregar = () => carregando ??= new Promise((ok, erro) => {
  const s = document.createElement('script');
  s.src = PDFLIB; s.onload = ok; s.onerror = () => { carregando = null; erro(new Error('Não consegui carregar o gerador de PDF. Confira a internet e tente de novo.')); };
  document.head.append(s);
});

/** Devolve { nome, url } do PDF pronto; lança Error com mensagem para a tela. */
export async function gerarMO(chave, proponentes) {
  const conferido = pessoasMO(proponentes);
  if (conferido.erro) throw new Error(conferido.erro);
  await carregar();
  const { PDFDocument, StandardFonts } = window.PDFLib;
  const matriz = await fetch(MOS[chave].arquivo);
  if (!matriz.ok) throw new Error('A matriz do MO não está disponível no site.');
  const pdf = await PDFDocument.load(await matriz.arrayBuffer());
  const fonte = await pdf.embedFont(StandardFonts.Helvetica);
  const paginas = pdf.getPages();
  const L = MOS[chave].layout;
  for (const { nome } of conferido.pessoas) {
    let largura; try { largura = fonte.widthOfTextAtSize(nome, L.tamanho); } catch { throw new Error(`O nome ${nome} tem um caractere que o MO não aceita. Digite só letras.`); }
    if (largura > L.larguraNome) throw new Error(`O nome de ${nome} não cabe no campo do MO. Gere este MO pelo modelo em Word.`);
  }
  for (const [pagina, texto, x, y] of textosMO(chave, conferido.pessoas)) paginas[pagina].drawText(texto, { x, y: L.altura - y, size: L.tamanho, font: fonte });
  pdf.setTitle(''); pdf.setProducer(''); pdf.setCreator('');
  const { nome, cpf } = conferido.pessoas[0];
  return { nome: nomeArquivoMO(chave, nome, cpf), url: URL.createObjectURL(new Blob([await pdf.save()], { type: 'application/pdf' })) };
}

export function baixar({ nome, url }) {
  const link = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.append(link); link.click(); link.remove();
}
