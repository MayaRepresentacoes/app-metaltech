"""
╔══════════════════════════════════════════════════════════════╗
║   CORTAR CATÁLOGO — Metal Tech                               ║
║   Detecta, recorta e salva cada produto em 500x500px         ║
╚══════════════════════════════════════════════════════════════╝

USO:
  python cortar_catalogo.py              ← usa pastas fixas abaixo
  python cortar_catalogo.py foto.png     ← processa um arquivo só

REQUISITOS:
  pip install opencv-python numpy scipy
"""

import sys
import cv2
import numpy as np
from pathlib import Path

# ══════════════════════════════════════════════════════════════
#  PASTAS FIXAS
# ══════════════════════════════════════════════════════════════
PASTA_ENTRADA = Path(r'C:\Projetos\AppMetalTechNovo\entrada')
PASTA_SAIDA   = Path(r'C:\Projetos\AppMetalTechNovo\saida')

# ══════════════════════════════════════════════════════════════
#  CONFIGURAÇÕES
# ══════════════════════════════════════════════════════════════
MIN_LARGURA    = 80          # px mínimo de largura de produto
MIN_ALTURA     = 80          # px mínimo de altura de produto
PADDING        = 14          # margem ao redor de cada produto cortado
KERNEL_SIZE    = 8           # kernel de dilatação (menor = mais produtos separados)
KERNEL_ITER    = 2           # iterações de dilatação
TAMANHO_FINAL  = 500         # px do quadrado de saída
FUNDO_COR      = (248, 249, 250)   # fundo cinza #F8F9FA
FUNDO_MARGEM   = 10          # fundo_detectado - N = threshold de binarização
EXTENSOES      = {'.png', '.jpg', '.jpeg', '.bmp', '.webp', '.tiff'}

# Detecção de grade densa (produtos colados sem espaço entre eles)
AREA_GRADE     = 15000       # área mínima (px²) para suspeitar de grade
DENS_GRADE     = 0.22        # densidade mínima de conteúdo para confirmar grade
CELULA_CONTENT = 60          # pixels escuros mínimos para célula válida da grade
# ══════════════════════════════════════════════════════════════


def detectar_fundo(gray):
    """
    Detecta a cor do fundo lendo os pixels das 4 bordas.
    Retorna o valor de threshold para binarização.
    Funciona com fundos brancos, off-white e cinza claro.
    """
    bordas = np.concatenate([
        gray[0, :], gray[-1, :],
        gray[:, 0], gray[:, -1],
    ])
    cor_fundo = int(np.percentile(bordas, 80))
    return max(cor_fundo - FUNDO_MARGEM, 180)


def fazer_quadrado(crop):
    """Centraliza o crop em um quadrado TAMANHO_FINAL x TAMANHO_FINAL."""
    h_crop, w_crop = crop.shape[:2]
    area   = TAMANHO_FINAL - (PADDING * 2)
    escala = area / max(w_crop, h_crop)
    novo_w = max(1, int(w_crop * escala))
    novo_h = max(1, int(h_crop * escala))
    redim  = cv2.resize(crop, (novo_w, novo_h), interpolation=cv2.INTER_LANCZOS4)
    fundo  = np.full((TAMANHO_FINAL, TAMANHO_FINAL, 3), FUNDO_COR, dtype=np.uint8)
    x_off  = (TAMANHO_FINAL - novo_w) // 2
    y_off  = (TAMANHO_FINAL - novo_h) // 2
    fundo[y_off:y_off + novo_h, x_off:x_off + novo_w] = redim
    return fundo


def detectar_periodo(gray_zona):
    """
    Usa autocorrelação para detectar o período de repetição
    em uma zona de grade densa (altura e largura de cada célula).
    """
    from numpy.fft import fft, ifft

    def periodo_sinal(sinal, lo=12, hi=None):
        if hi is None:
            hi = min(150, len(sinal) // 2)
        if lo >= hi:
            return 30
        s = sinal - sinal.mean()
        c = np.real(ifft(fft(s) * np.conj(fft(s))))[:len(s) // 2]
        trecho = c[lo:hi]
        if trecho.max() == 0:
            return 30
        picos = np.where(
            (trecho[1:-1] > trecho[:-2]) &
            (trecho[1:-1] > trecho[2:]) &
            (trecho[1:-1] > trecho.max() * 0.25)
        )[0]
        return int(picos[0] + lo + 1) if len(picos) else 30

    content_h = np.array([np.sum(gray_zona[y, :] < 238) for y in range(gray_zona.shape[0])])
    content_v = np.array([np.sum(gray_zona[:, x] < 238) for x in range(gray_zona.shape[1])])
    return periodo_sinal(content_h), periodo_sinal(content_v)


def cortar_grade_densa(img, gray, bx, by, bw, bh, pasta_saida, idx_start, prefixo):
    """
    Divide uma zona de grade densa usando o período detectado
    por autocorrelação. Retorna (n_salvos, novo_idx).
    """
    H, W = img.shape[:2]
    x1 = max(0, bx - PADDING); y1 = max(0, by - PADDING)
    x2 = min(W, bx + bw + PADDING); y2 = min(H, by + bh + PADDING)

    zona      = img[y1:y2, x1:x2]
    zona_gray = gray[y1:y2, x1:x2]
    zH, zW    = zona_gray.shape

    ph, pv = detectar_periodo(zona_gray)
    print(f'      Grade: período {ph}px (alt) × {pv}px (larg)')

    salvos = 0
    idx    = idx_start

    for ry in range(0, zH - ph // 2, ph):
        for rx in range(0, zW - pv // 2, pv):
            cy1 = ry; cy2 = min(zH, ry + ph)
            cx1 = rx; cx2 = min(zW, rx + pv)
            cel_gray = zona_gray[cy1:cy2, cx1:cx2]
            if np.sum(cel_gray < 238) < CELULA_CONTENT:
                continue
            cel   = zona[cy1:cy2, cx1:cx2]
            final = fazer_quadrado(cel)
            nome  = f'{prefixo}produto_{idx:02d}.png'
            cv2.imwrite(str(pasta_saida / nome), final)
            print(f'    ✅ {nome}  (célula grade {ph}×{pv}px)')
            idx += 1; salvos += 1

    return salvos, idx


def detectar_e_cortar(caminho_img: Path, pasta_saida: Path, prefixo: str = '') -> int:
    img = cv2.imread(str(caminho_img))
    if img is None:
        print(f'  ⚠️  Não foi possível abrir: {caminho_img.name}')
        return 0

    H, W = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # ── Threshold automático baseado na cor do fundo ────────────
    thresh_val = detectar_fundo(gray)
    _, thresh  = cv2.threshold(gray, thresh_val, 255, cv2.THRESH_BINARY_INV)

    # ── Dilatação com kernel PEQUENO (não funde produtos próximos)
    kernel  = np.ones((KERNEL_SIZE, KERNEL_SIZE), np.uint8)
    dilated = cv2.dilate(thresh, kernel, iterations=KERNEL_ITER)

    contours, _ = cv2.findContours(dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    boxes = [cv2.boundingRect(c) for c in contours]
    boxes = [(x, y, w, h) for x, y, w, h in boxes
             if w >= MIN_LARGURA and h >= MIN_ALTURA]

    if not boxes:
        print(f'  ⚠️  Nenhum produto detectado: {caminho_img.name}')
        return 0

    # Ordenar de cima para baixo, da esquerda para a direita
    linha_h = H // 4
    boxes   = sorted(boxes, key=lambda b: (b[1] // linha_h, b[0]))

    pasta_saida.mkdir(parents=True, exist_ok=True)
    total = 0
    idx   = 1

    for x, y, w, h in boxes:
        x1 = max(0, x - PADDING); y1 = max(0, y - PADDING)
        x2 = min(W, x + w + PADDING); y2 = min(H, y + h + PADDING)

        zona_gray = gray[y1:y2, x1:x2]
        area      = w * h
        densidade = np.sum(zona_gray < 238) / max((y2 - y1) * (x2 - x1), 1)

        # ── Grade densa? → cortar por período ───────────────────
        if area >= AREA_GRADE and densidade >= DENS_GRADE:
            print(f'  🔲 Grade densa ({w}×{h}px  dens={densidade:.0%}) → corte por grade')
            n, idx = cortar_grade_densa(img, gray, x, y, w, h, pasta_saida, idx, prefixo)
            total += n
            continue

        # ── Produto individual ───────────────────────────────────
        crop  = img[y1:y2, x1:x2]
        final = fazer_quadrado(crop)
        nome  = f'{prefixo}produto_{idx:02d}.png'
        cv2.imwrite(str(pasta_saida / nome), final)
        print(f'  ✅ {nome}  →  {TAMANHO_FINAL}×{TAMANHO_FINAL}px')
        idx += 1; total += 1

    return total


def processar_pasta(entrada=None):
    entrada = entrada or PASTA_ENTRADA
    if not entrada.exists():
        print(f'\n❌ Pasta de entrada não encontrada: {entrada}')
        return

    imagens = sorted([f for f in entrada.iterdir() if f.suffix.lower() in EXTENSOES])

    if not imagens:
        print(f'\n❌ Nenhuma imagem encontrada em: {entrada}')
        return

    print(f'\n╔══════════════════════════════════════════════╗')
    print(f'║   Metal Tech — Cortador de Catálogo          ║')
    print(f'╚══════════════════════════════════════════════╝')
    print(f'\n📂 Entrada : {entrada}')
    print(f'📁 Saída   : {PASTA_SAIDA}')
    print(f'🖼️  Imagens : {len(imagens)}\n')

    total = 0
    for img_path in imagens:
        nome_base   = img_path.stem
        pasta_saida = PASTA_SAIDA / nome_base
        print(f'🖼️  {img_path.name}')
        total += detectar_e_cortar(img_path, pasta_saida, prefixo=f'{nome_base}_')
        print()

    print(f'╔══════════════════════════════════════════════╗')
    print(f'║  ✅ CONCLUÍDO!                               ║')
    print(f'╠══════════════════════════════════════════════╣')
    print(f'║  🛒 Produtos cortados : {total:<22}║')
    print(f'║  📐 Tamanho           : 500 × 500 px         ║')
    print(f'║  🎨 Fundo             : Cinza #F8F9FA        ║')
    print(f'╚══════════════════════════════════════════════╝')
    print(f'\n📁 Salvos em: {PASTA_SAIDA}\n')


def processar_arquivo(caminho: Path):
    pasta_saida = PASTA_SAIDA / caminho.stem
    print(f'\n🖼️  {caminho.name}\n')
    n = detectar_e_cortar(caminho, pasta_saida, prefixo=f'{caminho.stem}_')
    print(f'\n✅ {n} produto(s) → {TAMANHO_FINAL}×{TAMANHO_FINAL}px')
    print(f'📁 {pasta_saida}\n')


if __name__ == '__main__':
    if len(sys.argv) >= 2:
        alvo = Path(sys.argv[1])
        if alvo.is_file():
            processar_arquivo(alvo)
        elif alvo.is_dir():
            processar_pasta(alvo)
        else:
            print(f'\n❌ Não encontrado: {alvo}')
    else:
        processar_pasta()