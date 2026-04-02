import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';

export const gerarPDF = async (cliente, itens, total) => {
  const html = `
    <html>
      <head>
        <style>
          body { font-family: Arial; padding: 20px; }
          h1 { color: #333; }
          .cliente { margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          .total { font-size: 18px; font-weight: bold; text-align: right; margin-top: 20px; }
        </style>
      </head>
      <body>
        <h1>Orçamento</h1>
        <div class="cliente">
          <p><strong>Cliente:</strong> ${cliente.razao_social}</p>
          <p><strong>CNPJ:</strong> ${cliente.cnpj}</p>
          <p><strong>Data:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
        </div>
        <table>
          <thead>
            <tr><th>Código</th><th>Descrição</th><th>Qtd</th><th>Preço</th><th>Subtotal</th></tr>
          </thead>
          <tbody>
            ${itens
              .map(
                (item) => `
              <tr>
                <td>${item.codigo}</td>
                <td>${item.nome}</td>
                <td>${item.quantidade}</td>
                <td>R$ ${item.preco.toFixed(2)}</td>
                <td>R$ ${(item.preco * item.quantidade).toFixed(2)}</td>
              </tr>
            `,
              )
              .join('')}
          </tbody>
        </table>
        <div class="total">Total: R$ ${total.toFixed(2)}</div>
      </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });
  await shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
};
