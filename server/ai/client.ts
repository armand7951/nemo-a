import OpenAI from "openai";

// NVIDIA NIM — OpenAI-compatible endpoint
export const nim = new OpenAI({
  baseURL: "https://integrate.api.nvidia.com/v1",
  apiKey: process.env.NVIDIA_API_KEY!,
});

// Model constants
export const NEMOTRON_SUPER = "nvidia/llama-3.3-nemotron-super-49b-v1.5"; // 提案、推理
export const NEMOTRON_NANO  = "nvidia/nemotron-3-nano-30b-a3b";            // 跟進信、分類
export const NEMOTRON_9B    = "nvidia/nemotron-nano-9b-v2";                // 極輕量任務
export const NVIDIA_EMBED   = "nvidia/nv-embedqa-e5-v5";                   // 1024-dim RAG
