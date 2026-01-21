
import React, { useState } from 'react';
import { OutfitOption, ImageSize } from '../types';
import { editOutfitImage } from '../services/geminiService';

interface OutfitCardProps {
  outfit: OutfitOption;
  onRefresh?: () => void;
}

export const OutfitCard: React.FC<OutfitCardProps> = ({ outfit }) => {
  const [currentImage, setCurrentImage] = useState(outfit.imageUrl);
  const [isEditing, setIsEditing] = useState(false);
  const [editPrompt, setEditPrompt] = useState('');

  const handleEdit = async () => {
    if (!currentImage || !editPrompt) return;
    setIsEditing(true);
    try {
      const newImage = await editOutfitImage(currentImage, editPrompt);
      if (newImage) {
        setCurrentImage(newImage);
        setEditPrompt('');
      }
    } catch (err) {
      console.error("Edit failed", err);
    } finally {
      setIsEditing(false);
    }
  };

  return (
    <div className="bg-white border border-stone-200 rounded-lg overflow-hidden shadow-sm transition-all hover:shadow-md">
      <div className="aspect-[3/4] bg-stone-100 relative group">
        {currentImage ? (
          <img 
            src={currentImage} 
            alt={outfit.type} 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full text-stone-400">
            <span className="animate-pulse">Designing visual...</span>
          </div>
        )}
        
        {isEditing && (
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-white p-4 rounded-full animate-bounce">
              <svg className="w-6 h-6 text-stone-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </div>
          </div>
        )}
      </div>

      <div className="p-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold tracking-widest uppercase text-stone-500">{outfit.type}</span>
        </div>
        <h3 className="font-serif text-xl mb-3 text-stone-800">{outfit.pieces.join(' + ')}</h3>
        <p className="text-sm text-stone-600 mb-4 line-clamp-3 leading-relaxed">
          {outfit.description}
        </p>
        
        <div className="space-y-3 pt-4 border-t border-stone-100">
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Refine (e.g. 'Add retro filter')" 
              className="flex-1 text-xs bg-stone-50 border border-stone-200 rounded px-3 py-2 outline-none focus:ring-1 focus:ring-stone-400 transition-all"
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              disabled={isEditing || !currentImage}
            />
            <button 
              onClick={handleEdit}
              disabled={isEditing || !currentImage || !editPrompt}
              className="px-4 py-2 bg-stone-800 text-white text-xs rounded hover:bg-stone-900 disabled:opacity-50 transition-colors"
            >
              Edit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
