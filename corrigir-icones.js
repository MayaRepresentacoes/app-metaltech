const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Arquivos que deram erro no expo doctor
const icones = [
  { origem: './assets/icon.png', destino: './assets/icon.png' },
  { origem: './assets/android-icon-foreground.png', destino: './assets/android-icon-foreground.png' },
  { origem: './assets/android-icon-background.png', destino: './assets/android-icon-background.png' },
  { origem: './assets/android-icon-monochrome.png', destino: './assets/android-icon-monochrome.png' },
];

async function corrigirIcones() {
  let contador = 0;

  for (const icone of icones) {
    const caminho = icone.origem;
    if (!fs.existsSync(caminho)) {
      console.log(`⚠️ Arquivo não encontrado: ${caminho}`);
      continue;
    }

    try {
      // Obtém dimensões originais
      const metadata = await sharp(caminho).metadata();
      console.log(`📐 ${path.basename(caminho)}: ${metadata.width}x${metadata.height}`);

      // Define tamanho quadrado (pode ser 500, 488 ou o maior lado da imagem original)
      const tamanho = Math.max(metadata.width, metadata.height, 500); // garante pelo menos 500px
      // const tamanho = 488; // use este se quiser manter a resolução original próxima

      // Cria um nome temporário único
      const tmpPath = caminho + '.tmp_' + Date.now();

      await sharp(caminho)
        .resize(tamanho, tamanho, {
          fit: 'cover',        // preenche todo o quadrado (corta bordas se necessário)
          position: 'center',  // corta a partir do centro
        })
        .toFile(tmpPath);

      // Substitui o arquivo original pelo novo quadrado
      fs.renameSync(tmpPath, caminho);
      console.log(`✔ Corrigido: ${path.basename(caminho)} → ${tamanho}x${tamanho}`);
      contador++;
    } catch (err) {
      console.error(`❌ Erro ao processar ${icone.origem}:`, err.message);
    }
  }

  console.log(`\n✅ ${contador} de ${icones.length} ícones corrigidos.`);
  if (contador > 0) {
    console.log('🎯 Execute "npx expo doctor" novamente para verificar.');
  }
}

// Executa a função
corrigirIcones().catch(console.error);