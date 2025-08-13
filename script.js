// Variáveis globais
let modalTimer;
let userData = {
    nome: '',
    email: '',
    telefone: '',
    timestamp: null
};

// Função para abrir o modal
function openModal() {
    const modal = document.getElementById('captureModal');
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// Função para fechar o modal
function closeModal() {
    const modal = document.getElementById('captureModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Função para rolar até o vídeo
function scrollToVideo() {
    const videoSection = document.getElementById('video');
    videoSection.scrollIntoView({ behavior: 'smooth' });
}

// Função para formatar telefone
function formatPhoneNumber(input) {
    let value = input.value.replace(/\D/g, '');
    if (value.length <= 11) {
        value = value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    }
    input.value = value;
}

// Função para salvar dados no localStorage
function saveUserData(data) {
    localStorage.setItem('userData', JSON.stringify(data));
}

// Função para carregar dados do localStorage
function loadUserData() {
    const data = localStorage.getItem('userData');
    return data ? JSON.parse(data) : null;
}

// Função para enviar dados para o servidor
async function sendUserData(data) {
    try {
        const response = await fetch('/api/capture', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            console.log('Dados enviados com sucesso!');
            return true;
        } else {
            console.error('Erro ao enviar dados');
            return false;
        }
    } catch (error) {
        console.error('Erro na requisição:', error);
        return false;
    }
}

// Função para iniciar o timer de 1 minuto
function startModalTimer() {
    // Verifica se já existe um timer ativo
    if (modalTimer) {
        clearTimeout(modalTimer);
    }
    
    // Inicia o timer de 1 minuto (60000ms)
    modalTimer = setTimeout(() => {
        // Verifica se o modal já está aberto
        const modal = document.getElementById('captureModal');
        if (modal.style.display !== 'block') {
            openModal();
        }
    }, 60000); // 1 minuto
}

// Função para resetar o timer
function resetModalTimer() {
    if (modalTimer) {
        clearTimeout(modalTimer);
    }
    startModalTimer();
}

// Função para detectar atividade do usuário
function detectUserActivity() {
    // Resetar timer quando há atividade
    resetModalTimer();
}

// Função para inicializar o formulário
function initializeForm() {
    const form = document.getElementById('captureForm');
    const phoneInput = document.getElementById('phone');
    
    // Formatação automática do telefone
    phoneInput.addEventListener('input', function() {
        formatPhoneNumber(this);
    });
    
    // Submissão do formulário
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(form);
        const data = {
            nome: formData.get('nome'),
            email: formData.get('email'),
            telefone: formData.get('telefone'),
            timestamp: new Date().toISOString(),
            source: 'modal_capture'
        };
        
        // Salvar dados no localStorage
        saveUserData(data);
        
        // Enviar dados para o servidor
        const success = await sendUserData(data);
        
        if (success) {
            showSuccessMessage();
            closeModal();
            form.reset();
            
            // Redirecionar para página de agradecimento após 2 segundos
            setTimeout(() => {
                window.location.href = '/obrigado';
            }, 2000);
        } else {
            showErrorMessage();
        }
    });
}

// Função para mostrar mensagem de sucesso
function showSuccessMessage() {
    const successMessage = document.getElementById('successMessage');
    successMessage.style.display = 'block';
    
    setTimeout(() => {
        successMessage.style.display = 'none';
    }, 3000);
}

// Função para mostrar mensagem de erro
function showErrorMessage() {
    const errorMessage = document.getElementById('errorMessage');
    errorMessage.style.display = 'block';
    
    setTimeout(() => {
        errorMessage.style.display = 'none';
    }, 3000);
}

// Função para inicializar a aplicação
function initializeApp() {
    // Inicializar formulário
    initializeForm();
    
    // Iniciar timer do modal
    startModalTimer();
    
    // Adicionar listeners para detectar atividade
    document.addEventListener('click', detectUserActivity);
    document.addEventListener('scroll', detectUserActivity);
    document.addEventListener('keypress', detectUserActivity);
    
    console.log('Aplicação inicializada com sucesso!');
}

// Inicializar quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', initializeApp);
