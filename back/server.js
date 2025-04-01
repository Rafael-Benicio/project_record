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


const upload = multer({ 
    storage: storage,
    // Permitir campos não-arquivo no FormData
    limits: {
        fieldSize: 25 * 1024 * 1024, // 25MB (ajuste conforme necessário)
    }
});

app.post("/upload", upload.single("audio"), (req, res) => {
    console.log("Upload de audio feito com sucesso...");

    if (!req.file) {
        return res.status(400).json({ error: "Nenhum arquivo enviado!" });
    }

    // Obter o índice do corpo da requisição
    const index = req.body.index;
    
    // Criar novo nome de arquivo baseado no índice
    const newFilename = `${index}.webm`;
    const newPath = path.join(uploadDir, newFilename);
    
    // Renomear o arquivo
    fs.renameSync(req.file.path, newPath);

    console.log(`Arquivo recebido e renomeado para: ${newFilename}`);
    res.status(200).json({ 
        message: "Upload bem-sucedido!", 
        filename: newFilename 
    });
});


// Novo endpoint para obter áudio por índice
app.get("/audio/:index", (req, res) => {
    const index = req.params.index;
    const audioPath = path.join(uploadDir, `${index}.webm`);
    
    if (fs.existsSync(audioPath)) {
        const stat = fs.statSync(audioPath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
            // Suporte para streaming de áudio
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
            const chunksize = (end - start) + 1;
            const file = fs.createReadStream(audioPath, { start, end });
            const head = {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize,
                'Content-Type': 'audio/webm',
            };
            res.writeHead(206, head);
            file.pipe(res);
        } else {
            const head = {
                'Content-Length': fileSize,
                'Content-Type': 'audio/webm',
            };
            res.writeHead(200, head);
            fs.createReadStream(audioPath).pipe(res);
        }
    } else {
        res.status(404).send('Áudio não encontrado');
    }
});


app.post("/merge", async (req, res) => {
    console.log("Iniciando a mesclagem dos áudios...");

    // Obter todos os arquivos .webm na pasta uploads
    const files = fs.readdirSync(uploadDir)
        .filter(file => file.endsWith(".webm"))
        .map(file => ({
            name: file,
            path: path.join(uploadDir, file),
            // Extrair o número do nome do arquivo (removendo a extensão .webm)
            number: parseInt(file.replace('.webm', ''))
        }));

    if (files.length === 0) {
        return res.status(400).json({ error: "Nenhum arquivo para mesclar!" });
    }

    // Ordenar pelo número do arquivo (do menor para o maior)
    files.sort((a, b) => a.number - b.number);

    // Restante do código permanece igual...
    const convertedFiles = [];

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
    const listFilePath = path.join(uploadDir, "file-list.txt");
    const listContent = convertedFiles.map(file => `file '${file}'`).join("\n");
    fs.writeFileSync(listFilePath, listContent);

    ffmpeg()
        .input(listFilePath)
        .inputOptions(["-f concat", "-safe 0"])
        .output(outputFile)
        .on("end", () => {
            console.log("Áudio final criado com sucesso!");
            [...files.map(f => f.path), ...convertedFiles, listFilePath].forEach(file => {
                try {
                    fs.unlinkSync(file);
                } catch (err) {
                    console.error(`Erro ao deletar ${file}:`, err.message);
                }
            });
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
