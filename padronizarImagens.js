const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const pastaEntrada = './assets/produtos';
const pastaSaida = './assets/produtos_500';
const tamanho = 500;

// cria pasta de saída se não existir
if (!fs.existsSync(pastaSaida)) {
  fs.mkdirSync(pastaSaida);
}

async function processar() {
  const arquivos = fs.readdirSync(pastaEntrada);

  for (const arquivo of arquivos) {
    const caminhoEntrada = path.join(pastaEntrada, arquivo);
    const caminhoSaida = path.join(pastaSaida, arquivo);

    if (!arquivo.endsWith('.jpg') && !arquivo.endsWith('.png')) continue;

    try {
      await sharp(caminhoEntrada)
        .resize(tamanho, tamanho, {
          fit: 'contain', // 🔥 NÃO corta
          background: { r: 255, g: 255, b: 255, alpha: 1 }, // fundo branco
        })
        .jpeg({ quality: 85 }) // reduz peso
        .toFile(caminhoSaida);

      console.log('✔', arquivo);
    } catch (err) {
      console.log('Erro em:', arquivo);
    }
  }

  console.log('\n✅ Todas imagens padronizadas em /produtos_500');
}

processar();