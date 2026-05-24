# Arquitetura Completa — Provador Virtual Beauty (Nível PulpoAR)

## Objetivo

Implementar um provador virtual de maquiagem para ecommerce beauty com qualidade visual próxima da PulpoAR, porém sem utilizar serviços SaaS terceiros.

O sistema deve funcionar via navegador web desktop/mobile utilizando:

- webcam
- processamento local
- WebGL
- renderização facial em tempo real
- shaders de maquiagem
- tracking facial avançado
- FaceMesh
- segmentação facial
- GPU acceleration

O sistema deve ser modular, escalável e preparado para ecommerce.

---

# Stack Tecnológica Obrigatória

## Frontend

- React
- Next.js
- TypeScript

---

## Renderização

- Three.js
- WebGL2
- GLSL shaders

---

## Face Tracking

- MediaPipe FaceMesh / Face Landmarker

Referência:
https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker

---

## Processamento Visual

- Canvas API
- OffscreenCanvas
- requestAnimationFrame

---

## Webcam

Usar:

```js
navigator.mediaDevices.getUserMedia()
```

---

## Segmentação Facial

Inicialmente:

- landmarks do FaceMesh

Posteriormente:

- segmentação semântica facial
- IA para regiões da pele
- refinamento de bordas

---

## Infraestrutura

- Vercel
- Cloudflare CDN
- armazenamento S3 compatível

---

# Objetivos Visuais

O sistema deve atingir:

- renderização fluida
- maquiagem realista
- tracking facial estável
- baixa latência
- blend natural na pele
- suporte mobile
- FPS estável
- aparência premium

---

# Arquitetura Geral

## Pipeline

```txt
Webcam
↓
Video Stream
↓
FaceMesh Detection
↓
Landmarks Faciais
↓
Face Regions Mapping
↓
Shader Pipeline
↓
Canvas Render
↓
Composite Final Output
```

---

# Arquitetura de Render

## Canvas Layers

Implementar múltiplas canvases.

### Canvas 1

Responsabilidade:

- vídeo base
- tracking
- render principal

---

### Canvas 2

Responsabilidade:

- overlays
- maquiagem
- shaders
- composição

---

### Canvas 3 (opcional)

Responsabilidade:

- pós-processamento
- bloom
- iluminação
- suavização

---

# Pipeline Facial

## Etapa 1 — Captura da webcam

Criar stream via:

```js
navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: 'user'
  }
})
```

---

## Etapa 2 — Feed para FaceMesh

Enviar frames continuamente para o Face Landmarker.

Objetivos:

- detectar rosto
- detectar landmarks
- estabilizar tracking
- detectar rotação da cabeça

---

## Etapa 3 — Construção das regiões faciais

Criar máscaras para:

- lábios
- pele
- blush
- olhos
- sobrancelhas
- contorno
- cílios

As regiões devem ser geradas a partir dos landmarks.

---

## Etapa 4 — Shader Makeup Pipeline

Aplicar shaders GLSL nas regiões faciais.

Cada produto deve possuir:

```json
{
  "category": "foundation",
  "colors": [
    {
      "hex": "#ffc4a8",
      "opacity": 0.6,
      "blend": "multiply"
    }
  ],
  "finish": "matte"
}
```

---

# Sistema de Produtos

## Estrutura

Criar arquitetura orientada a catálogo.

Cada produto deve possuir:

```json
{
  "id": "uuid",
  "name": "BR06 Clara Quente",
  "category": "foundation",
  "thumbnail": "url",
  "config": {
    "shader": "foundation",
    "colors": [
      {
        "hex": "#ffc4a8",
        "opacity": 0.6,
        "blend": "multiply"
      }
    ]
  }
}
```

---

# Categorias Obrigatórias

Implementar:

- lipstick
- foundation
- blush
- contour
- eyeshadow
- eyebrow
- lashes
- eyeliner
- highlighter

---

# Sistema de Blend Modes

Implementar blend modes:

- normal
- multiply
- overlay
- soft-light
- screen
- color-burn
- color-dodge

---

# Shader System

## Objetivo

Toda maquiagem deve ser aplicada via fragment shaders.

---

## Exemplo conceitual

```glsl
vec4 finalColor = mix(
  skinColor,
  makeupColor,
  opacity * facialMask
);
```

---

# Sistema de Máscaras

## Requisitos

Criar máscaras faciais suaves.

As bordas devem:

- possuir feathering
- anti-aliasing
- suavização
- blend gradual

---

# Tracking Facial

## Requisitos críticos

O tracking deve:

- acompanhar movimento rápido
- acompanhar rotação
- acompanhar inclinação
- evitar jitter
- suavizar landmarks

---

# Sistema Anti-Jitter

Implementar:

- interpolação temporal
- smoothing
- averaging
- damping

---

# Renderização GPU

## Requisitos

Toda composição deve usar:

- GPU
- WebGL2
- shaders
- framebuffer
- render targets

Evitar processamento pesado em CPU.

---

# Otimizações Obrigatórias

## Performance

Implementar:

- OffscreenCanvas
- Web Workers
- requestAnimationFrame
- texture pooling
- frame skipping adaptativo
- lazy loading
- dynamic resolution

---

# Mobile First

O sistema deve funcionar:

- Android
- iPhone
- Safari
- Chrome Mobile

---

# Compatibilidade

Implementar fallback para:

- navegadores sem WebGL2
- dispositivos fracos
- câmera lenta

---

# Sistema de Texturas

Permitir:

- texturas matte
- brilho
- glow
- glitter
- reflexos
- acabamento líquido

---

# Sistema de Iluminação

Implementar:

- light estimation
- adaptação tonal
- preservação de sombras
- preservação de textura da pele

---

# Sistema de Segmentação

## Fase 1

Landmarks do FaceMesh.

---

## Fase 2

Adicionar:

- segmentação facial por IA
- semantic segmentation
- refinamento de pele

---

# Sistema de Assets

Criar CDN para:

- thumbnails
- texturas
- máscaras
- shaders
- presets

---

# Sistema de Presets

Permitir:

- looks completos
- kits
- combinações
- maquiagem pronta

---

# Estrutura Recomendada do Projeto

```txt
/src
  /engine
    /tracking
    /render
    /shaders
    /masks
    /segmentation

  /catalog

  /components

  /workers

  /webgl

  /effects

  /utils
```

---

# Engine de Maquiagem

## Estrutura sugerida

```txt
MakeupEngine
 ├── FaceTracker
 ├── LandmarkMapper
 ├── RegionBuilder
 ├── ShaderPipeline
 ├── BlendSystem
 ├── TextureManager
 ├── RenderComposer
 └── PerformanceManager
```

---

# Sistema de Região Facial

Mapear:

- upper lip
- lower lip
- cheeks
- forehead
- jawline
- eyelids
- eyelashes
- eyebrows

---

# Sistema de Stabilization

Implementar:

- Kalman filter
- temporal smoothing
- interpolation
- landmark stabilization

---

# Sistema de Render Pipeline

## Ordem ideal

```txt
Video Frame
↓
Landmark Detection
↓
Mask Generation
↓
Shader Pass
↓
Blend Pass
↓
Lighting Pass
↓
Composite Pass
↓
Final Canvas
```

---

# Sistema de Foundation

## Requisitos

A base deve:

- respeitar textura da pele
- preservar iluminação
- preservar sombras
- preservar poros
- permitir cobertura configurável

---

# Sistema de Lipstick

## Requisitos

O batom deve:

- acompanhar lábios perfeitamente
- respeitar abertura da boca
- respeitar iluminação
- suportar matte/glossy

---

# Sistema de Blush

## Requisitos

O blush deve:

- seguir maçãs do rosto
- possuir feather suave
- parecer natural

---

# Sistema de Eyeliner

## Requisitos

O delineado deve:

- acompanhar piscadas
- acompanhar movimento ocular
- acompanhar inclinação facial

---

# Sistema de Analytics

Capturar:

- tempo de uso
- produtos testados
- taxa de conversão
- interações

---

# Segurança

## Requisitos

- processamento local
- não enviar webcam para servidor
- LGPD ready
- sem gravação automática

---

# Requisitos de UX

## O sistema deve:

- abrir rápido
- iniciar câmera rapidamente
- possuir feedback visual
- possuir loading states
- possuir fallback elegante

---

# Meta de Performance

## Desktop

- 60 FPS ideal
- mínimo 30 FPS

---

## Mobile

- mínimo 24 FPS
- preferencial 30 FPS

---

# Estratégia Recomendada de Desenvolvimento

## Fase 1 — MVP

Implementar:

- webcam
- FaceMesh
- lipstick
- foundation simples
- blush
- shaders básicos

---

## Fase 2 — Refinamento

Adicionar:

- iluminação
- smoothing
- blend avançado
- tracking refinado
- mobile optimization

---

## Fase 3 — Enterprise

Adicionar:

- semantic segmentation
- skin refinement
- advanced shaders
- texture system
- multi-face support
- analytics

---

# Prioridades Técnicas

## Prioridade máxima

- estabilidade do tracking
- naturalidade do blend
- performance mobile
- baixa latência

---

# NÃO UTILIZAR

Não utilizar:

- filtros CSS simples
- overlays 2D básicos
- canvas sem GPU
- face-api.js antigo
- soluções sem shaders

---

# Resultado Esperado

O sistema final deve atingir:

- qualidade visual próxima da PulpoAR
- maquiagem natural
- tracking premium
- renderização fluida
- experiência mobile premium
- integração com ecommerce

---

# Referências Técnicas

## MediaPipe

https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker

---

## Three.js

https://threejs.org

---

## WebGL Fundamentals

https://webglfundamentals.org

---

## GLSL

https://thebookofshaders.com

---

# Conclusão

A arquitetura deve ser construída como:

```txt
Face Tracking
+
Facial Masks
+
GLSL Shaders
+
Blend Modes
+
GPU Rendering
+
Tracking Stabilization
```

Esse é o núcleo técnico necessário para atingir nível visual próximo de soluções enterprise como PulpoAR.

