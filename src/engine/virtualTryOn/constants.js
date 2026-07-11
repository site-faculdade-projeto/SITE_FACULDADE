export const LIPS_OUTER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95, 78];
export const LIPS_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
export const UPPER_LIP_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291];
export const UPPER_LIP_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308];
export const LOWER_LIP_OUTER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291];
export const LOWER_LIP_INNER = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308];
export const LEFT_EYE_UPPER = [33, 246, 161, 160, 159, 158, 157, 173];
export const LEFT_EYE_LOWER = [133, 155, 154, 153, 145, 144, 163, 7];
export const RIGHT_EYE_UPPER = [362, 398, 384, 385, 386, 387, 388, 466];
export const RIGHT_EYE_LOWER = [263, 249, 390, 373, 374, 380, 381, 382];
export const LEFT_BROW = [70, 63, 105, 66, 107, 55, 65, 52];
export const RIGHT_BROW = [336, 296, 334, 293, 300, 285, 295, 282];

export const LEFT_BROW_LOWER = [70, 63, 105, 66, 107];
export const RIGHT_BROW_LOWER = [336, 296, 334, 293, 300];
export const FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];

export const TARGET_META = {
  lips: { label: 'Labios', alpha: 0.5, blur: 6 },
  lip_liner: { label: 'Contorno Labial', alpha: 0.62, blur: 3.2 },
  cheeks: { label: 'Blush', alpha: 0.34, blur: 20 },
  eyeshadow: { label: 'Olhos', alpha: 0.28, blur: 10 },
  lashes: { label: 'Cilios', alpha: 0.85, blur: 2 },
  brows: { label: 'Sobrancelhas', alpha: 0.65, blur: 3 },
  face: { label: 'Rosto', alpha: 0.14, blur: 14 }
};

export const DEFAULT_COLORS = {
  lips: '#b93b62',
  lip_liner: '#8a5360',
  cheeks: '#d56d88',
  eyeshadow: '#8b5a7a',
  lashes: '#111111',
  brows: '#5b3a2c',
  face: '#d8b08c'
};

export const MODEL_PATH = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
export const WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm';
export const IMAGE_MODE = 'IMAGE';
export const VIDEO_MODE = 'VIDEO';
