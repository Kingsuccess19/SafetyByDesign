import { GoogleGenAI, GenerateContentResponse, Modality, Part } from "@google/genai";

// Utility to get the correct client. 
// For high-end models (Veo, 3-Pro-Image), we prefer the window.aistudio key if available.
export const getAiClient = async (usePaidKey = false) => {
  let apiKey = process.env.API_KEY;
  
  if (usePaidKey) {
    // @ts-ignore
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
       // @ts-ignore
       const hasKey = await window.aistudio.hasSelectedApiKey();
       if (!hasKey) {
          // @ts-ignore
          await window.aistudio.openSelectKey();
       }
       // API Key is injected automatically into env when selected via aistudio
       apiKey = process.env.API_KEY; 
    }
  }
  
  return new GoogleGenAI({ apiKey });
};

export const fileToPart = async (file: File): Promise<Part> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = (reader.result as string).split(',')[1];
            resolve({
                inlineData: {
                    data: base64String,
                    mimeType: file.type
                }
            });
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

export interface ChatConfig {
    model: string;
    systemInstruction?: string;
    tools?: any[];
    toolConfig?: any;
    thinkingBudget?: number;
}

export const streamChat = async (
    prompt: string, 
    history: {role: string, parts: Part[]}[],
    files: File[],
    config: ChatConfig
) => {
  const ai = await getAiClient(config.model.includes('pro') || config.model.includes('veo')); // Use paid key for Pro/Veo models generally
  
  let messageParts: Part[] = [];
  
  if (files && files.length > 0) {
      const fileParts = await Promise.all(files.map(f => fileToPart(f)));
      messageParts = [...fileParts];
  }
  messageParts.push({ text: prompt });

  const chat = ai.chats.create({
    model: config.model,
    history: history,
    config: {
      systemInstruction: config.systemInstruction || "You are a safety-focused AI assistant. Prioritize helpful, harmless, and honest responses.",
      tools: config.tools,
      toolConfig: config.toolConfig,
      thinkingConfig: config.thinkingBudget ? { thinkingBudget: config.thinkingBudget } : undefined,
    }
  });

  const response = await chat.sendMessageStream({ parts: messageParts });
  return response;
};

export const generateSpeech = async (text: string) => {
  const ai = await getAiClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });
  return response;
};

export const transcribeAudio = async (audioFile: File) => {
    const ai = await getAiClient();
    const audioPart = await fileToPart(audioFile);
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                audioPart,
                { text: "Transcribe this audio file exactly as spoken." }
            ]
        }
    });
    return response.text;
};

// Audio decoding utilities
export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}