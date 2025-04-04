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

// Adicione esta nova função para atualizar o áudio de um card específico
async function updateAudioElement(index) {
    const audioExists = await checkAudioExists(index);
    const audioElement = document.getElementById(`audio-${index}`);
    
    if (audioExists) {
        // Adiciona um timestamp na URL para evitar cache
        audioElement.src = `${BACK_URL}/audio/${index}?t=${Date.now()}`;
        audioElement.classList.remove('hidden');
    } else {
        audioElement.src = '';
        audioElement.classList.add('hidden');
    }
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

// Modifique a função crateAudioItem para usar a nova função updateAudioElement
async function crateAudioItem(contentDiv, index){
    const card = document.createElement('div');
    card.className = 'card';
    card.id = `card-${index}`;
    
    if (paragraphs[index][0]=='#'){
        let hn = paragraphs[index].split("#").length -1
        card.innerHTML = `<h${hn}>${paragraphs[index].slice(hn,-1)}</h${hn}>`
    }else{
        card.innerHTML = `
            <div class="bg-white mb-3 card-header">
                <input type="checkbox" id="checkbox-${index}" class="btn-check card-checkbox" onchange="toggleCardSelection(${index})">
                <label id="label-${index}" class="btn btn-danger" for="checkbox-${index}">NO</label>
                <p>${paragraphs[index]}</p>
            </div>
            <button class="mx-3 btn btn-success record-button" onclick="startRecording(${index})">Gravar</button>
            <button class="mx-3 btn btn-danger record-button recording d-none" onclick="stopRecording(${index})">Parar</button>
            <audio controls class="hidden" id="audio-${index}"></audio>
        `;
    }

    
    contentDiv.appendChild(card);
    
    // Verificar e carregar o áudio inicial
    await updateAudioElement(index);
    
    return card;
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
            document.getElementById(`audio-${index}`).classList.remove('d-none');
        };
        
        mediaRecorder.start();
        mediaRecorders[index] = mediaRecorder;
        toggleButtons(index, true);
    });
}

// Modifique a função stopRecording para chamar a atualização após o upload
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

        // Enviar o Blob para o servidor
        await sendAudioToServer(audioBlob, index);
        
        // Atualizar o elemento de áudio com a versão do servidor
        await updateAudioElement(index);
    }
}

// Adicione esta nova função para lidar com a seleção da checkbox
function toggleCardSelection(index) {
    const card = document.getElementById(`card-${index}`);
    const checkbox = document.getElementById(`checkbox-${index}`);
    const label = document.getElementById(`label-${index}`);
    
    if (checkbox.checked) {
        card.classList.add('bg-success-subtle');
        label.classList.remove('btn-danger');
        label.innerText = "OK"
        label.classList.add('btn-success');
    } else {
        label.classList.add('btn-danger');
        label.innerText = "NO"
        card.classList.remove('btn-success');
        card.classList.remove('bg-success-subtle');
    }
}


function toggleButtons(index, recording) {
    const card = document.getElementById(`card-${index}`);
    const recordButton = card.querySelector('.record-button');
    const stopButton = card.querySelector('.recording');

    recordButton.classList.toggle('d-none', recording);
    stopButton.classList.toggle('d-none', !recording);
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


