const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: './config.env' });

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Configuração inicial do banco de dados MySQL (sem especificar database)
const initialDb = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306
});

// Configuração do banco de dados MySQL (com database)
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'projeto_fit_21_dias',
    port: process.env.DB_PORT || 3306
});

// Função para inicializar o banco de dados
function initializeDatabase() {
    // Primeiro, conectar sem especificar database
    initialDb.connect((err) => {
        if (err) {
            console.error('Erro ao conectar ao MySQL:', err);
            return;
        }
        
        console.log('Conectado ao MySQL com sucesso!');
        
        // Criar banco de dados se não existir
        const dbName = process.env.DB_NAME || 'projeto_fit_21_dias';
        initialDb.query(`CREATE DATABASE IF NOT EXISTS ${dbName}`, (err, result) => {
            if (err) {
                console.error('Erro ao criar banco de dados:', err);
                return;
            }
            
            console.log(`Banco de dados '${dbName}' criado/verificado com sucesso!`);
            
            // Fechar conexão inicial
            initialDb.end();
            
            // Aguardar um pouco antes de conectar ao banco específico
            setTimeout(() => {
                // Conectar ao banco de dados específico
                db.connect((err) => {
                    if (err) {
                        console.error('Erro ao conectar ao banco de dados:', err);
                        return;
                    }
                    console.log('Conectado ao banco de dados MySQL com sucesso!');
                    
                    // Criar tabela se não existir
                    createTable();
                });
            }, 1000);
        });
    });
}

// Inicializar banco de dados
initializeDatabase();

// Função para criar a tabela de capturas
function createTable() {
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS capturas (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL,
            telefone VARCHAR(20) NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            source VARCHAR(50) DEFAULT 'modal_capture',
            ip_address VARCHAR(45),
            user_agent TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;
    
    db.query(createTableQuery, (err, result) => {
        if (err) {
            console.error('Erro ao criar tabela:', err);
        } else {
            console.log('Tabela capturas criada/verificada com sucesso');
        }
    });
}

// Rota principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Rota para captura de dados
app.post('/api/capture', (req, res) => {
    const { nome, email, telefone, timestamp, source } = req.body;
    const ip_address = req.ip || req.connection.remoteAddress;
    const user_agent = req.get('User-Agent');
    
    // Validação básica
    if (!nome || !email || !telefone) {
        return res.status(400).json({
            success: false,
            message: 'Todos os campos são obrigatórios'
        });
    }
    
    // Validação de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({
            success: false,
            message: 'Email inválido'
        });
    }
    
    // Validação de telefone (formato brasileiro)
    const phoneRegex = /^\(\d{2}\) \d{5}-\d{4}$/;
    if (!phoneRegex.test(telefone)) {
        return res.status(400).json({
            success: false,
            message: 'Telefone inválido. Use o formato (11) 99999-9999'
        });
    }
    
    // Query para inserir dados
    const insertQuery = `
        INSERT INTO capturas (nome, email, telefone, timestamp, source, ip_address, user_agent)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    const values = [nome, email, telefone, timestamp, source, ip_address, user_agent];
    
    db.query(insertQuery, values, (err, result) => {
        if (err) {
            console.error('Erro ao inserir dados:', err);
            return res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
        
        console.log('Dados capturados com sucesso:', {
            id: result.insertId,
            nome,
            email,
            telefone,
            timestamp
        });
        
        res.json({
            success: true,
            message: 'Dados capturados com sucesso',
            id: result.insertId
        });
    });
});

// Rota para listar capturas (para administração)
app.get('/api/capturas', (req, res) => {
    const query = 'SELECT * FROM capturas ORDER BY created_at DESC LIMIT 100';
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Erro ao buscar capturas:', err);
            return res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
        
        res.json({
            success: true,
            data: results,
            total: results.length
        });
    });
});

// Rota para estatísticas
app.get('/api/stats', (req, res) => {
    const queries = {
        total: 'SELECT COUNT(*) as total FROM capturas',
        hoje: 'SELECT COUNT(*) as hoje FROM capturas WHERE DATE(created_at) = CURDATE()',
        semana: 'SELECT COUNT(*) as semana FROM capturas WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)',
        mes: 'SELECT COUNT(*) as mes FROM capturas WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'
    };
    
    const stats = {};
    let completedQueries = 0;
    const totalQueries = Object.keys(queries).length;
    
    Object.keys(queries).forEach(key => {
        db.query(queries[key], (err, result) => {
            if (err) {
                console.error(`Erro ao buscar estatística ${key}:`, err);
            } else {
                stats[key] = result[0][key];
            }
            
            completedQueries++;
            if (completedQueries === totalQueries) {
                res.json({
                    success: true,
                    stats
                });
            }
        });
    });
});

// Rota para página de agradecimento
app.get('/obrigado', (req, res) => {
    res.sendFile(path.join(__dirname, 'obrigado.html'));
});

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
    console.error('Erro:', err);
    res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
    });
});

// Rota 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Rota não encontrada'
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Acesse: http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nEncerrando servidor...');
    db.end((err) => {
        if (err) {
            console.error('Erro ao fechar conexão com banco:', err);
        } else {
            console.log('Conexão com banco fechada');
        }
        process.exit(0);
    });
});
