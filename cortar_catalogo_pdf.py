import sys
import cv2
import numpy as np
from pathlib import Path
import pdfplumber
from pdf2image import convert_from_path
import re

# ========== CONFIGURAÇÕES ==========
PASTA_SAIDA = Path(r'C:\Projetos\AppMetalTechNovo\saida')
MIN_LARGURA = 80
MIN_ALTURA = 80
PADDING = 14
KERNEL_SIZE = 8
KERNEL_ITER = 2
TAMANHO_FINAL = 500
FUNDO_COR = (248, 249, 250)
FUNDO_MARGEM = 10

AREA_GRADE = 15000
DENS_GRADE = 0.22
CELULA_CONTENT = 60

# ========== CAMINHO DO POPPLER (AJUSTE CONFORME SUA INSTALAÇÃO) ==========
POPPLER_PATH = r'C:\poppler\bin'  # <-- ALTERE AQUI PARA O LOCAL ONDE VOCÊ EXTRAIU O POPPLER

# ========== FUNÇÕES ==========
def detectar_fundo(gray):
    bordas = np.concatenate([gray[0, :], gray[-1, :], gray[:, 0], gray[:, -1]])
    cor_fundo = int(np.percentile(bordas, 80))
    return max(cor_fundo - FUNDO_MARGEM, 180)

def fazer_quadrado(crop):
    h_crop, w_crop = crop.shape[:2]
    area = TAMANHO_FINAL - (PADDING * 2)
    escala = area / max(w_crop, h_crop)
    novo_w = max(1, int(w_crop * escala))
    novo_h = max(1, int(h_crop * escala))
    redim = cv2.resize(crop, (novo_w, novo_h), interpolation=cv2.INTER_LANCZOS4)
    fundo = np.full((TAMANHO_FINAL, TAMANHO_FINAL, 3), FUNDO_COR, dtype=np.uint8)
    x_off = (TAMANHO_FINAL - novo_w) // 2
    y_off = (TAMANHO_FINAL - novo_h) // 2
    fundo[y_off:y_off + novo_h, x_off:x_off + novo_w] = redim
    return fundo

def detectar_periodo(gray_zona):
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

def cortar_grade_densa(img, gray, bx, by, bw, bh, pasta_saida, idx_start, prefixo, textos_pagina=None):
    H, W = img.shape[:2]
    x1 = max(0, bx - PADDING); y1 = max(0, by - PADDING)
    x2 = min(W, bx + bw + PADDING); y2 = min(H, by + bh + PADDING)
    zona = img[y1:y2, x1:x2]
    zona_gray = gray[y1:y2, x1:x2]
    zH, zW = zona_gray.shape
    ph, pv = detectar_periodo(zona_gray)
    salvos = 0
    idx = idx_start
    for ry in range(0, zH - ph // 2, ph):
        for rx in range(0, zW - pv // 2, pv):
            cy1 = ry; cy2 = min(zH, ry + ph)
            cx1 = rx; cx2 = min(zW, rx + pv)
            cel_gray = zona_gray[cy1:cy2, cx1:cx2]
            if np.sum(cel_gray < 238) < CELULA_CONTENT:
                continue
            cel = zona[cy1:cy2, cx1:cx2]
            final = fazer_quadrado(cel)

            nome = f'{prefixo}produto_{idx:02d}.png'
            if textos_pagina is not None:
                x_cel = x1 + cx1
                y_cel = y1 + cy1
                w_cel = cx2 - cx1
                h_cel = cy2 - cy1
                txt = encontrar_texto_para_regiao(textos_pagina, (x_cel, y_cel, w_cel, h_cel))
                if txt:
                    nome = limpar_nome(txt) + '.png'
            cv2.imwrite(str(pasta_saida / nome), final)
            idx += 1; salvos += 1
    return salvos, idx

def encontrar_texto_para_regiao(textos, bbox_produto):
    xp, yp, wp, hp = bbox_produto
    candidatos = []
    for t in textos:
        tx0, ty0, tx1, ty1 = t['bbox']
        if tx1 < xp - 50 or tx0 > xp + wp + 50:
            continue
        if ty1 < yp - 5:
            dist = yp - ty1
            candidatos.append((dist, t['texto'], 'acima'))
        if ty0 > yp + hp + 5:
            dist = ty0 - (yp + hp)
            candidatos.append((dist, t['texto'], 'abaixo'))
    if not candidatos:
        return None
    melhor = min(candidatos, key=lambda x: x[0])
    return melhor[1].strip()

def limpar_nome(texto):
    texto = re.sub(r'[\\/*?:"<>|]', '', texto)
    texto = texto.replace('\n', ' ').strip()
    if len(texto) > 80:
        texto = texto[:80]
    return texto

# ========== FUNÇÃO PRINCIPAL ==========
def processar_pdf(pdf_path: Path):
    pasta_saida = PASTA_SAIDA / pdf_path.stem
    pasta_saida.mkdir(parents=True, exist_ok=True)

    print("🖨️  Convertendo PDF para imagens...")
    # === CORREÇÃO: informa o caminho do Poppler ===
    imagens_pil = convert_from_path(str(pdf_path), dpi=150, poppler_path=POPPLER_PATH)

    textos_por_pagina = []
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            words = page.extract_words(keep_blank_chars=False)
            lista_textos = []
            for w in words:
                bbox = (w['x0'], w['top'], w['x1'], w['bottom'])
                lista_textos.append({'texto': w['text'], 'bbox': bbox})
            textos_por_pagina.append(lista_textos)

    total_geral = 0
    for num_pag, (img_pil, textos) in enumerate(zip(imagens_pil, textos_por_pagina), start=1):
        print(f"\n📄 Página {num_pag}")

        img_cv = cv2.cvtColor(np.array(img_pil), cv2.COLOR_RGB2BGR)
        H, W = img_cv.shape[:2]
        gray = cv2.cvtColor(img_cv, cv2.COLOR_BGR2GRAY)

        thresh_val = detectar_fundo(gray)
        _, thresh = cv2.threshold(gray, thresh_val, 255, cv2.THRESH_BINARY_INV)
        kernel = np.ones((KERNEL_SIZE, KERNEL_SIZE), np.uint8)
        dilated = cv2.dilate(thresh, kernel, iterations=KERNEL_ITER)
        contours, _ = cv2.findContours(dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        boxes = [cv2.boundingRect(c) for c in contours]
        boxes = [(x, y, w, h) for x, y, w, h in boxes if w >= MIN_LARGURA and h >= MIN_ALTURA]

        linha_h = H // 4
        boxes = sorted(boxes, key=lambda b: (b[1] // linha_h, b[0]))

        idx_produto = 1
        for x, y, w, h in boxes:
            x1 = max(0, x - PADDING); y1 = max(0, y - PADDING)
            x2 = min(W, x + w + PADDING); y2 = min(H, y + h + PADDING)
            area = w * h
            densidade = np.sum(gray[y1:y2, x1:x2] < 238) / max((y2 - y1) * (x2 - x1), 1)

            if area >= AREA_GRADE and densidade >= DENS_GRADE:
                n, idx_produto = cortar_grade_densa(
                    img_cv, gray, x, y, w, h, pasta_saida, idx_produto,
                    f'{pdf_path.stem}_p{num_pag}_', textos
                )
                total_geral += n
                continue

            crop = img_cv[y1:y2, x1:x2]
            final = fazer_quadrado(crop)

            texto_associado = encontrar_texto_para_regiao(textos, (x, y, w, h))
            if texto_associado:
                nome_arquivo = limpar_nome(texto_associado) + '.png'
            else:
                nome_arquivo = f'{pdf_path.stem}_p{num_pag}_produto_{idx_produto:02d}.png'

            cv2.imwrite(str(pasta_saida / nome_arquivo), final)
            print(f"  ✅ {nome_arquivo}")
            idx_produto += 1
            total_geral += 1

    print(f"\n✨ Processamento concluído! {total_geral} produtos salvos em: {pasta_saida}")

# ========== EXECUÇÃO ==========
if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("Uso: python cortar_pdf.py <caminho_do_pdf>")
        sys.exit(1)

    caminho_pdf = Path(sys.argv[1])
    if not caminho_pdf.exists():
        print(f"❌ Arquivo não encontrado: {caminho_pdf}")
        sys.exit(1)

    processar_pdf(caminho_pdf)