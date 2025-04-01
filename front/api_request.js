// Modifique a função sendAudioToServer para retornar o status
async function sendAudioToServer(audioBlob, index) {
    const formData = new FormData();
    formData.append("audio", audioBlob, `audio-${index}.webm`);
    formData.append("index", index);

    try {
        const response = await fetch(`${BACK_URL}/upload`, {
            method: "POST",
            body: formData,
        });

        if(response.status == 200) {
            console.log("Salvo com sucesso");
            return true;
        } else {
            alert("Houve algum erro");
            return false;
        }
    } catch (error) {
        console.error("Erro ao enviar áudio:", error);
        alert("Erro ao enviar áudio");
        return false;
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