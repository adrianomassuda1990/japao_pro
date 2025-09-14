const express = require('express');
const cors = require('cors');
const { OpenAI } = require('openai');
const sqlite3 = require('sqlite3').verbose();

// Use a variável de ambiente para a chave da API do OpenAI
const API_KEY = process.env.OPENAI_API_KEY;
if (!API_KEY) {
    console.error('Erro: A chave da API do OpenAI não está definida nas variáveis de ambiente. Por favor, adicione OPENAI_API_KEY.');
    process.exit(1);
}

const openai = new OpenAI({
    apiKey: API_KEY,
});

const app = express();
app.use(cors());
app.use(express.json());

// Servir os arquivos estáticos
app.use(express.static('public'));

// Conectar ao banco de dados SQLite
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error(err.message);
    }
    console.log('Conectado ao banco de dados SQLite.');
    db.run('CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT)');
});

// Endpoint de registro
app.post('/register', (req, res) => {
    const { username, password } = req.body;
    const stmt = db.prepare("INSERT INTO users (username, password) VALUES (?, ?)");
    stmt.run(username, password, function(err) {
        if (err) {
            return res.status(400).json({ error: 'Nome de usuário já existe.' });
        }
        res.status(201).json({ message: 'Usuário registrado com sucesso.' });
    });
    stmt.finalize();
});

// Endpoint de login
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    db.get("SELECT * FROM users WHERE username = ? AND password = ?", [username, password], (err, row) => {
        if (err || !row) {
            return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
        }
        res.status(200).json({ message: 'Login bem-sucedido.' });
    });
});

// Endpoint da IA
app.post('/ask-ai', async (req, res) => {
    try {
        const { prompt } = req.body;
        const completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [{ role: "user", content: prompt }],
        });
        const text = completion.choices[0].message.content;
        res.json({ text });
    } catch (error) {
        console.error('Erro na chamada da API da IA:', error);
        res.status(500).json({ error: 'Ocorreu um erro ao processar a requisição da IA.' });
    }
});

// Use a porta fornecida pelo ambiente ou 3000 por padrão
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});