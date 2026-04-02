const fs = require('fs');
const path = require('path');

// 📂 pasta das imagens
const pasta = path.join(__dirname, 'assets/produtos');

// 📦 lista de códigos (COLE A SUA COMPLETA AQUI)
const codigos = [
  '0001','0002','0004','0005','0007','0008','0010','0011'
  // ... continue sua lista
];

// 🔍 pega arquivos
const arquivos = fs.readdirSync(pasta);

// 🧠 extrai códigos das imagens
const codigosComImagem = new Set();

arquivos.forEach((arquivo) => {
  const nome = arquivo.replace('.jpg', '');
  const partes = nome.split('-');

  partes.forEach((codigo) => {
    const limpo = codigo
      .replace('.jpg', '')
      .replace(/\(.*?\)/g, '') // remove (2)
      .trim();

    if (limpo && /^\d+$/.test(limpo)) {
      codigosComImagem.add(limpo.padStart(4, '0'));
    }
  });
});

// ❌ códigos sem imagem
const faltando = codigos.filter(c => !codigosComImagem.has(c));

console.log('CÓDIGOS SEM IMAGEM:');
console.log(faltando);
console.log('TOTAL:', faltando.length);

// 🔍 códigos em imagens não usados
const naoUsados = [...codigosComImagem].filter(
  (codigo) => !codigos.includes(codigo)
);

console.log('\nCÓDIGOS EM IMAGENS NÃO USADOS:');
console.log(naoUsados);
console.log('TOTAL NÃO USADOS:', naoUsados.length);