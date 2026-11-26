# Home Workstation (PC dedicado con GPU NVIDIA)

Esta carpeta contiene los servicios pesados con GPU que corren en un **PC independiente** al `home-server/` (iMac):

- **`whisper/`**: Microservicio de transcripción con `faster-whisper` en GPU NVIDIA (probado en RTX 3050, pensado para GTX 1060 6GB VRAM).
- *(Futuro)* **`llm-formatter/`** o **Agentes de IA**: Para dar formato ejecutivo a las transcripciones y generar noticias automáticamente.

## Cómo iniciar Whisper en el Workstation
```powershell
cd home-workstation\whisper
python -m venv .venv
.venv\Scripts\activate
pip install --upgrade pip
pip install -r requirements.txt
pip install nvidia-cublas-cu12 nvidia-cudnn-cu12
copy .env.example .env
python app.py
```

Ver guía detallada de GPU en [README_GPU.md](./whisper/README_GPU.md).
