/**
 * TROPICATTO - Sistema de Gerenciamento de Carrinho e Checkout
 */

// 1. ESTADO GLOBAL (Dados da aplicação)
let carrinho = [];
const API_URL = 'http://localhost:3000'; // Centralizando a URL do servidor

// 2. INICIALIZAÇÃO
document.addEventListener('DOMContentLoaded', () => {
    carregarProdutos();
    // Atualiza a vitrine a cada 30 segundos (opcional)
    setInterval(carregarProdutos, 30000);
});

/**
 * 3. COMUNICAÇÃO COM O SERVIDOR (API)
 */
async function carregarProdutos() {
    try {
        const resposta = await fetch(`${API_URL}/produtos.json?t=${Date.now()}`);
        if (!resposta.ok) throw new Error("Falha ao ler banco de dados.");
        
        const produtos = await resposta.json();
        renderizarProdutos(produtos);
    } catch (erro) {
        console.error("Erro ao carregar produtos:", erro);
        exibirMensagemErro("Não foi possível carregar os produtos. Verifique o servidor.");
    }
}

/**
 * 4. RENDERIZAÇÃO DA INTERFACE (UI)
 */
function renderizarProdutos(lista) {
    const container = document.getElementById('lista-frutas');
    if (!container) return;

    if (!lista || lista.length === 0) {
        container.innerHTML = `<div class="col-span-full text-center py-10 text-gray-400 italic">Nenhum produto cadastrado no momento.</div>`;
        return;
    }

    container.innerHTML = lista.map(p => `
        <div class="product-card bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 p-4 border border-gray-100">
            <div class="relative group mb-4">
                <img src="${p.img}" alt="${p.nome}" class="w-full h-40 object-cover rounded-lg group-hover:scale-105 transition-transform">
            </div>
            <h3 class="text-lg font-bold text-gray-800 mb-1">${p.nome}</h3>
            <p class="text-green-600 font-extrabold text-xl mb-3">R$ ${p.preco.toFixed(2)} <span class="text-xs text-gray-400 font-normal">/ kg</span></p>
            
            <div class="flex items-center gap-2">
                <input type="number" id="qtd-${p.id}" value="1" min="1" 
                       class="w-14 border border-gray-200 rounded-md p-2 text-center text-sm outline-none focus:border-green-500">
                <button onclick="addAoCarrinho('${p.nome}', ${p.preco}, ${p.id})" 
                        id="btn-add-${p.id}"
                        class="flex-grow bg-green-500 hover:bg-green-600 text-white font-bold py-2 rounded-md text-sm transition-colors uppercase tracking-tighter">
                    Adicionar
                </button>
            </div>
        </div>
    `).join('');
}

/**
 * 5. LÓGICA DO CARRINHO
 */
function addAoCarrinho(nome, preco, id) {
    const inputQtd = document.getElementById(`qtd-${id}`);
    const qtd = parseFloat(inputQtd.value);

    if (isNaN(qtd) || qtd <= 0) return alert("Insira uma quantidade válida.");

    const itemIndex = carrinho.findIndex(item => item.nome === nome);

    if (itemIndex > -1) {
        carrinho[itemIndex].qtd += qtd;
    } else {
        carrinho.push({ nome, preco, qtd });
    }

    // Feedback visual e sonoro/UI
    animarBotaoSucesso(id);
    atualizarPainelCarrinho();
}

function removerDoCarrinho(nome) {
    carrinho = carrinho.filter(item => item.nome !== nome);
    atualizarPainelCarrinho();
}

/**
 * 6. ATUALIZAÇÃO DO RESUMO DE VENDAS
 */
function atualizarPainelCarrinho() {
    const container = document.getElementById('itens-carrinho');
    const totalElement = document.getElementById('total-preco');
    const badge = document.getElementById('cart-count');

    let totalGeral = 0;
    if (badge) badge.innerText = carrinho.length;

    if (carrinho.length === 0) {
        container.innerHTML = `<p class="text-center text-gray-400 py-4 text-sm">Seu carrinho está vazio</p>`;
        if (totalElement) totalElement.innerText = "R$ 0,00";
        return;
    }

    container.innerHTML = carrinho.map(item => {
        const subtotal = item.preco * item.qtd;
        totalGeral += subtotal;
        return `
            <div class="flex justify-between items-center p-3 mb-2 bg-gray-50 rounded-lg animate-fade-in">
                <div class="flex-grow">
                    <p class="font-bold text-gray-700 text-sm">${item.nome}</p>
                    <p class="text-xs text-gray-500">${item.qtd}kg x R$ ${item.preco.toFixed(2)}</p>
                </div>
                <div class="flex items-center gap-4">
                    <span class="font-bold text-green-600 text-sm">R$ ${subtotal.toFixed(2)}</span>
                    <button onclick="removerDoCarrinho('${item.nome}')" class="text-red-400 hover:text-red-600 transition-colors">
                        <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                </div>
            </div>`;
    }).join('');

    if (totalElement) totalElement.innerText = `R$ ${totalGeral.toFixed(2)}`;
}

/**
 * 7. FINALIZAÇÃO (STRIPE CHECKOUT)
 */
async function finalizarPagamento() {
    if (carrinho.length === 0) return alert("Seu carrinho está vazio!");

    const btn = document.querySelector('.btn-checkout');
    const labelOriginal = btn.innerHTML;

    try {
        btn.disabled = true;
        btn.innerHTML = `<span class="animate-pulse">⏳ PROCESSANDO...</span>`;

        const resposta = await fetch(`${API_URL}/criar-preferencia`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ itens: carrinho })
        });

        const dados = await resposta.json();

        if (dados.url) {
            window.location.href = dados.init_point || dados.url;; // Redireciona para o Stripe
        } else {
            throw new Error("Resposta do servidor inválida.");
        }

    } catch (erro) {
        console.error("Erro no checkout:", erro);
        alert("Erro ao conectar com o servidor. Verifique se o servidor Node está rodando.");
        btn.disabled = false;
        btn.innerHTML = labelOriginal;
    }
}

/**
 * HELPERS (Auxiliares de Experiência do Usuário)
 */
function animarBotaoSucesso(id) {
    const btn = document.getElementById(`btn-add-${id}`);
    const originalText = btn.innerText;
    
    btn.innerText = "✓ OK!";
    btn.classList.add('bg-emerald-600');
    
    setTimeout(() => {
        btn.innerText = originalText;
        btn.classList.remove('bg-emerald-600');
    }, 1200);
}

function exibirMensagemErro(msg) {
    const container = document.getElementById('lista-frutas');
    if (container) {
        container.innerHTML = `<p class="col-span-full text-red-500 bg-red-50 p-4 rounded-lg text-center">${msg}</p>`;
    }
}