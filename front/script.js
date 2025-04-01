let paragraphs = [];
let recordings = {};
let mediaRecorders = [];
let audioChunks = [];
let isRecording = false;
let audioStream;  // Variável para armazenar o stream do microfone
const BACK_URL = "http://localhost:3000"

// Função para obter o stream do microfone
function getAudioStream() {
    if (audioStream) {
        return Promise.resolve(audioStream);  // Retorna o stream já existente
    }
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
        audioStream = stream;  // Armazena o stream
        return audioStream;
    });
}

async function renderParagraphs() {
    const contentDiv = document.getElementById('content');
    contentDiv.innerHTML = '';
    
    // Criar um array de promessas para criar os itens na ordem correta
    const creationPromises = [];
    for (let index = 0; index < paragraphs.length; index++) {
        creationPromises.push(crateAudioItem(contentDiv, index));
    }
    
    // Esperar todas as criações serem concluídas
    await Promise.all(creationPromises);
    
    // Reordenar os elementos filhos com base no índice (caso necessário)
    const cards = Array.from(contentDiv.children);
    cards.sort((a, b) => {
        const aIndex = parseInt(a.id.split('-')[1]);
        const bIndex = parseInt(b.id.split('-')[1]);
        return aIndex - bIndex;
    });
    
    // Reinserir na ordem correta
    cards.forEach(card => contentDiv.appendChild(card));
}

async function crateAudioItem(contentDiv, index){
    const card = document.createElement('div');
    card.className = 'card';
    card.id = `card-${index}`;
    
    // Verificar se existe áudio para este índice
    const audioExists = await checkAudioExists(index);
    
    card.innerHTML = `
        <p>${paragraphs[index]}</p>
        <button class="record-button" onclick="startRecording(${index})">Gravar</button>
        <button class="record-button recording hidden" onclick="stopRecording(${index})">Parar</button>
        <audio controls ${audioExists ? '' : 'class="hidden"'} id="audio-${index}"></audio>
    `;
    
    contentDiv.appendChild(card);
    
    // Se o áudio existir, carregá-lo
    if (audioExists) {
        document.getElementById(`audio-${index}`).src = `${BACK_URL}/audio/${index}`;
    }
}

// Função para verificar se um áudio existe no servidor
async function checkAudioExists(index) {
    try {
        const response = await fetch(`${BACK_URL}/audio/${index}`, {
            method: 'HEAD' // Usamos HEAD para verificar sem baixar o arquivo
        });
        return response.ok;
    } catch (error) {
        return false;
    }
}

function startRecording(index) {
    getAudioStream().then(stream => {
        let mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];
        isRecording = true;
        mediaRecorder.ondataavailable = event => audioChunks.push(event.data);
        mediaRecorder.onstop = () => {
            const audioBlob = new Blob(audioChunks, { type: "audio/wav" });
            const audioUrl = URL.createObjectURL(audioBlob);
            recordings[index] = audioUrl;
            
            document.getElementById(`audio-${index}`).src = audioUrl;
            document.getElementById(`audio-${index}`).classList.remove('hidden');
        };
        
        mediaRecorder.start();
        mediaRecorders[index] = mediaRecorder;
        toggleButtons(index, true);
    });
}

async function stopRecording(index) {
    if (mediaRecorders[index] && isRecording) {
        // Criar uma Promise para aguardar o evento 'onstop'
        const audioBlob = await new Promise(resolve => {
            mediaRecorders[index].onstop = () => {
                const blob = new Blob(audioChunks, { type: "audio/wav" });
                resolve(blob);
            };
            mediaRecorders[index].stop();
        });

        isRecording = false;
        toggleButtons(index, false);

        // Agora envie o Blob para o servidor
        await sendAudioToServer(audioBlob, index);
    }
}

function toggleButtons(index, recording) {
    const card = document.getElementById(`card-${index}`);
    const recordButton = card.querySelector('.record-button');
    const stopButton = card.querySelector('.recording');

    recordButton.classList.toggle('hidden', recording);
    stopButton.classList.toggle('hidden', !recording);
}

async function sendAudioToServer(audioBlob, index) {
    const formData = new FormData();
    formData.append("audio", audioBlob, `audio-${index}.webm`);
    formData.append("index", index);  // Adicionando o índice ao FormData

    const response = await fetch(`${BACK_URL}/upload`, {
        method: "POST",
        body: formData,
    });

    if(response.status == 200) {
        console.log("Salvo com sucesso");
    } else {
        alert("Houve algum erro");
    }
}


async function mergeAudios() {
    try {
        const response = await fetch(`${BACK_URL}/merge`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Erro: ${response.status}`);
        }

        // Criar um blob a partir da resposta
        const blob = await response.blob();
        
        // Criar um link para download
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'final_audio.mp3';
        document.body.appendChild(a);
        a.click();
        
        // Limpar
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
    } catch (error) {
        console.error('Erro ao mesclar áudios:', error);
        alert('Erro ao mesclar áudios. Verifique o console para mais detalhes.');
    }
}


document.getElementById('mergeButton').addEventListener('click', mergeAudios);


document.getElementById('fileInput').addEventListener('change', function(event) {
    const file = event.target.files[0];
    const reader = new FileReader();
    reader.onload = function(e) {
        const content = e.target.result;
        paragraphs = content.split("\n").filter(p => p.trim() !== "");
        renderParagraphs();
    };
    reader.readAsText(file)
});


