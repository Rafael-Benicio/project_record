const express = require("express");
const fs = require("fs");
const path = require("path");
const ffmpeg = require("fluent-ffmpeg");
const multer = require("multer");

const app = express();
const cors = require('cors');
const uploadDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

app.use(cors());
app.use(cors({
    origin: '*', // Permite todas as origens (apenas para desenvolvimento)
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});


const upload = multer({ storage });


app.post("/upload", upload.single("audio"), (req, res) => {
    console.log("Upload de audio feito com sucesso...");

    if (!req.file) {
        return res.status(400).json({ error: "Nenhum arquivo enviado!" });
    }

    console.log(`Arquivo recebido: ${req.file.filename}`);
    res.status(200).json({ 
        message: "Upload bem-sucedido!", 
        filename: req.file.filename 
    });
});


app.post("/merge", async (req, res) => {
    console.log("Iniciando a mesclagem dos áudios...");

    // Obter todos os arquivos .webm na pasta uploads
    const files = fs.readdirSync(uploadDir)
        .filter(file => file.endsWith(".webm"))
        .map(file => ({
            name: file,
            path: path.join(uploadDir, file),
            // Pegar a data de criação do arquivo (usando birthtime ou ctime)
            createdAt: fs.statSync(path.join(uploadDir, file)).birthtime || fs.statSync(path.join(uploadDir, file)).ctime
        }));

    if (files.length === 0) {
        return res.status(400).json({ error: "Nenhum arquivo para mesclar!" });
    }

    // Ordenar do mais novo para o mais velho (decrescente)
    files.sort((a, b) => b.createdAt - a.createdAt);

    const convertedFiles = [];

    // Converter cada arquivo WebM para MP3 (opcional, se necessário)
    for (const file of files) {
        const mp3File = file.path.replace(".webm", ".mp3");
        await new Promise((resolve, reject) => {
            ffmpeg(file.path)
                .output(mp3File)
                .on("end", () => {
                    convertedFiles.push(mp3File);
                    resolve();
                })
                .on("error", (err) => reject(err))
                .run();
        });
    }

    const outputFile = path.join(uploadDir, "final_output.mp3");

    // Criar um arquivo de lista para o FFmpeg (na ordem correta)
    const listFilePath = path.join(uploadDir, "file-list.txt");
    const listContent = convertedFiles.map(file => `file '${file}'`).join("\n");
    fs.writeFileSync(listFilePath, listContent);

    // Mesclar os arquivos MP3
    ffmpeg()
        .input(listFilePath)
        .inputOptions(["-f concat", "-safe 0"])
        .output(outputFile)
        .on("end", () => {
            console.log("Áudio final criado com sucesso!");
            // Limpar arquivos temporários (arquivos originais, convertidos e lista)
            [...files.map(f => f.path), ...convertedFiles, listFilePath].forEach(file => {
                try {
                    fs.unlinkSync(file);
                } catch (err) {
                    console.error(`Erro ao deletar ${file}:`, err.message);
                }
            });
            // Enviar o arquivo final para download e depois deletá-lo
            res.download(outputFile, "final_audio.mp3", () => {
                fs.unlinkSync(outputFile);
            });
        })
        .on("error", (err) => {
            console.error("Erro ao mesclar áudios:", err);
            res.status(500).json({ error: "Falha ao mesclar áudios" });
        })
        .run();
});


app.listen(3000, () => {
    console.log("Servidor rodando na porta 3000");
});
