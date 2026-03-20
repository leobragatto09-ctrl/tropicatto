const express = require('express');
const path = require('path');
const fs = require('fs').promises; 
const stripe = require('stripe')('sua_chave_secreta_aqui');

const app = express();
const PORT = 3000;

// Middlewares
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const caminhoArquivo = path.join(__dirname, 'public', 'produtos.json');

/**
 * ROTA: CRIAR CHECKOUT (Stripe)
 */
app.post('/criar-preferencia', async (req, res) => {
    try {
        const { itens } = req.body;

        if (!itens || itens.length === 0) {
            return res.status(400).json({ erro: "Carrinho vazio" });
        }

        // Criando a sessão com a correção da vírgula e removendo o Pix que estava dando erro
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'], 
            line_items: itens.map(item => ({
                price_data: {
                    currency: 'brl',
                    product_data: { 
                        name: item.nome,
                        images: item.img ? [item.img] : [], 
                    },
                    unit_amount: Math.round(item.preco * 100), // Converte para centavos
                },
                quantity: Math.floor(item.qtd), 
            })),
            mode: 'payment',
            success_url: `http://localhost:${PORT}/sucesso.html`,
            cancel_url: `http://localhost:${PORT}/index.html`,
        });

        // Retorna a URL para o script.js redirecionar o usuário
        res.json({ url: session.url });

    } catch (error) {
        console.error("Erro Stripe:", error.message);
        res.status(500).json({ erro: "Falha ao gerar pagamento" });
    }
});

/**
 * ROTA: SALVAR PRODUTO (Admin)
 */
app.post('/salvar-produto', async (req, res) => {
    try {
        const data = await fs.readFile(caminhoArquivo, 'utf8');
        const produtos = JSON.parse(data);
        produtos.push(req.body);
        await fs.writeFile(caminhoArquivo, JSON.stringify(produtos, null, 2));
        res.send('Produto salvo!');
    } catch (err) {
        console.error("Erro ao salvar:", err);
        res.status(500).send('Erro ao salvar');
    }
});

/**
 * INICIALIZAÇÃO DO SERVIDOR
 */
app.listen(PORT, () => {
    console.log(`\n✅ Tropicatto ONLINE: http://localhost:${PORT}`);
    console.log(`💳 Stripe pronto para receber Cartão\n`);
});