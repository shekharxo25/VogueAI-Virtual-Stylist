
import React, { useState, useCallback } from 'react';
import { OutfitCard } from './components/OutfitCard';
import { ChatBot } from './components/ChatBot';
import { 
  analyzeItem, 
  searchTrends, 
  generateOutfitDescriptions, 
  generateOutfitVisual 
} from './services/geminiService';
import { StylistState, OutfitOption } from './types';

const App: React.FC = () => {
  const [state, setState] = useState<StylistState>({
    originalItemImage: null,
    analysis: null,
    outfits: [],
    isAnalyzing: false,
    isGeneratingImages: false,
    error: null,
  });

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      setState(prev => ({ 
        ...prev, 
        originalItemImage: base64, 
        isAnalyzing: true, 
        error: null,
        outfits: [],
        analysis: null
      }));

      try {
        // Step 1: Analyze the item
        const analysis = await analyzeItem(base64);
        setState(prev => ({ ...prev, analysis }));

        // Step 2: Search grounding for trends
        const trends = await searchTrends(analysis.style);

        // Step 3: Generate 3 outfit descriptions
        const outfitDescriptions = await generateOutfitDescriptions(analysis, trends);
        setState(prev => ({ 
          ...prev, 
          outfits: outfitDescriptions.map(o => ({ ...o, imageUrl: undefined })),
          isAnalyzing: false,
          isGeneratingImages: true 
        }));

        // Step 4: Generate images in parallel
        const outfitPromises = outfitDescriptions.map(async (outfit, idx) => {
          const prompt = `A ${outfit.type} outfit containing: ${outfit.pieces.join(', ')}. The key item is ${analysis.description}.`;
          const imageUrl = await generateOutfitVisual(prompt);
          return { ...outfit, imageUrl };
        });

        const completedOutfits = await Promise.all(outfitPromises);
        setState(prev => ({ 
          ...prev, 
          outfits: completedOutfits, 
          isGeneratingImages: false 
        }));

      } catch (err: any) {
        console.error(err);
        setState(prev => ({ 
          ...prev, 
          isAnalyzing: false, 
          isGeneratingImages: false, 
          error: "Failed to style your item. Please try again with a clearer photo." 
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-stone-900 pb-20">
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-stone-100 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-2xl tracking-tight">VogueAI</h1>
            <span className="text-[10px] bg-stone-100 px-2 py-0.5 rounded tracking-widest uppercase font-semibold text-stone-500">Stylist</span>
          </div>
          
          <div className="flex items-center gap-4">
             <button 
               onClick={() => window.location.reload()}
               className="text-stone-400 hover:text-stone-900 transition-colors"
               title="New Styling Session"
             >
               <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
               </svg>
             </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Left Column: Input & Analysis */}
          <div className="lg:col-span-4 space-y-8">
            <section>
              <h2 className="text-xs uppercase tracking-[0.2em] font-bold text-stone-400 mb-4">Input Item</h2>
              <div className={`relative aspect-[3/4] rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center p-4 overflow-hidden ${
                state.originalItemImage ? 'border-transparent bg-stone-50' : 'border-stone-200 bg-white hover:border-stone-300'
              }`}>
                {state.originalItemImage ? (
                  <>
                    <img src={state.originalItemImage} className="w-full h-full object-contain" alt="Selected clothing" />
                    <label className="absolute bottom-4 right-4 bg-white/90 backdrop-blur shadow-sm rounded-full p-2 cursor-pointer hover:scale-105 transition-transform">
                      <svg className="w-5 h-5 text-stone-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <input type="file" className="hidden" accept="image/*" onChange={onFileChange} />
                    </label>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-stone-50 rounded-full flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-stone-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                    <p className="text-sm font-medium text-stone-600 mb-1">Upload a piece</p>
                    <p className="text-xs text-stone-400">Difficult-to-match item?</p>
                    <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={onFileChange} />
                  </>
                )}
              </div>
            </section>

            {state.isAnalyzing && (
              <div className="space-y-4 animate-pulse">
                <div className="h-4 bg-stone-200 rounded w-1/4"></div>
                <div className="space-y-2">
                  <div className="h-24 bg-stone-100 rounded"></div>
                  <div className="h-4 bg-stone-100 rounded w-1/2"></div>
                </div>
              </div>
            )}

            {state.analysis && (
              <section className="space-y-6 animate-in fade-in duration-700">
                <div>
                  <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 mb-3">Color Palette</h3>
                  <div className="flex gap-2">
                    {state.analysis.colorPalette.map((color, i) => (
                      <div 
                        key={i} 
                        className="w-10 h-10 rounded-full border border-black/5 shadow-sm"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 mb-2">Analysis</h3>
                  <p className="text-stone-800 font-serif text-xl mb-2">{state.analysis.style} Aesthetic</p>
                  <p className="text-sm text-stone-600 leading-relaxed italic">
                    "{state.analysis.description}"
                  </p>
                </div>

                <div>
                  <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 mb-3">Key Features</h3>
                  <div className="flex flex-wrap gap-2">
                    {state.analysis.keyFeatures.map((feature, i) => (
                      <span key={i} className="px-3 py-1 bg-white border border-stone-200 rounded-full text-[10px] uppercase tracking-wide text-stone-600">
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {state.error && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-lg text-rose-800 text-sm">
                {state.error}
              </div>
            )}
          </div>

          {/* Right Column: Outfits */}
          <div className="lg:col-span-8">
            <h2 className="text-xs uppercase tracking-[0.2em] font-bold text-stone-400 mb-4">Curated Looks</h2>
            
            {state.isAnalyzing || state.isGeneratingImages ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 {[1,2,3].map(i => (
                   <div key={i} className="bg-white border border-stone-100 rounded-lg aspect-[3/4] flex items-center justify-center p-12">
                     <div className="text-center space-y-4">
                       <div className="inline-block w-8 h-8 border-2 border-stone-900 border-t-transparent rounded-full animate-spin"></div>
                       <p className="text-xs font-serif italic text-stone-400">Styling outfit {i} of 3...</p>
                     </div>
                   </div>
                 ))}
              </div>
            ) : state.outfits.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {state.outfits.map((outfit, idx) => (
                  <OutfitCard key={idx} outfit={outfit} />
                ))}
              </div>
            ) : (
              <div className="h-[60vh] flex flex-col items-center justify-center text-center px-12 border border-stone-100 bg-white rounded-2xl">
                <div className="w-16 h-16 mb-6 opacity-20">
                  <svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                </div>
                <h3 className="font-serif text-2xl mb-2">Your Stylist Awaits</h3>
                <p className="text-stone-400 text-sm max-w-sm">Upload a photo of any garment and let VogueAI curate three distinct, trending looks for you.</p>
              </div>
            )}
          </div>

        </div>
      </main>

      <ChatBot />
      
      <footer className="max-w-7xl mx-auto px-6 mt-20 pt-10 border-t border-stone-100">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-[10px] uppercase tracking-widest text-stone-400">© 2025 VogueAI Labs. Driven by Gemini 3.0</p>
          <div className="flex gap-8 text-[10px] uppercase tracking-widest text-stone-400 font-bold">
            <a href="#" className="hover:text-stone-900 transition-colors">Instagram</a>
            <a href="#" className="hover:text-stone-900 transition-colors">Pinterest</a>
            <a href="#" className="hover:text-stone-900 transition-colors">TikTok</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
