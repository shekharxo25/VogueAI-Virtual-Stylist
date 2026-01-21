
export enum OutfitType {
  CASUAL = 'Casual',
  BUSINESS = 'Business',
  NIGHT_OUT = 'Night Out'
}

export interface AnalysisResult {
  colorPalette: string[];
  style: string;
  description: string;
  keyFeatures: string[];
}

export interface OutfitOption {
  type: OutfitType;
  description: string;
  pieces: string[];
  imageUrl?: string;
}

export interface StylistState {
  originalItemImage: string | null;
  analysis: AnalysisResult | null;
  outfits: OutfitOption[];
  isAnalyzing: boolean;
  isGeneratingImages: boolean;
  error: string | null;
}

export type ImageSize = '1K' | '2K' | '4K';

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
