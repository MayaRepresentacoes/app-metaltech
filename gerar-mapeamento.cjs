const fs = require('fs');
const path = require('path');

const pastaImagens = path.join(__dirname, 'assets', 'produtos');
const saidaArquivo = path.join(
  __dirname,
  'src',
  'services',
  'imagensProdutos.js',
);

if (!fs.existsSync(pastaImagens)) {
  console.error(`❌ Pasta não encontrada: ${pastaImagens}`);
  process.exit(1);
}

const arquivos = fs
  .readdirSync(pastaImagens)
  .filter((f) => /\.(jpg|jpeg)$/i.test(f));

const mapa = {};
arquivos.forEach((arquivo) => {
  const nome = path.parse(arquivo).name;
  nome.split('-').forEach((id) => {
    const limpo = id.trim();
    if (/^\d{4}$/.test(limpo)) mapa[limpo] = arquivo;
  });
});

let saida = `// AUTO-GERADO por gerar-mapeamento.js\n`;
saida += `// ${Object.keys(mapa).length} IDs · ${arquivos.length} imagens\n\n`;
saida += `const imagensProdutos = {\n`;
Object.entries(mapa)
  .sort()
  .forEach(([id, arq]) => {
    saida += `  '${id}': require('../../assets/produtos/${arq}'),\n`;
  });
saida += `};\n\nexport default imagensProdutos;\n`;

fs.writeFileSync(saidaArquivo, saida, 'utf8');
console.log(`✅ ${Object.keys(mapa).length} IDs mapeados → ${saidaArquivo}`);
