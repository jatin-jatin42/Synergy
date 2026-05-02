import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import type { 
  LearningResource, 
  CreateLearningResourcePayload, 
  LearningCategory, 
  DifficultyLevel 
} from '../../types/resource.types';

interface LearningResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateLearningResourcePayload) => Promise<void>;
  initialData?: LearningResource | null;
  isLoading?: boolean;
  readOnly?: boolean;
}

const CATEGORIES: LearningCategory[] = ['Tutorial', 'Article', 'Video', 'Course', 'Documentation'];
const DIFFICULTIES: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

const LearningResourceModal: React.FC<LearningResourceModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isLoading = false,
  readOnly = false,
}) => {
  const [formData, setFormData] = useState<CreateLearningResourcePayload>({
    title: '',
    description: '',
    category: 'Tutorial',
    url: '',
    tags: [],
    difficulty: 'Beginner',
  });
  const [tagInput, setTagInput] = useState('');

  // Populate form when editing
  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title,
        description: initialData.description || '',
        category: initialData.category,
        url: initialData.url,
        tags: initialData.tags || [],
        difficulty: initialData.difficulty,
      });
    } else {
      // Reset for create mode
      setFormData({
        title: '',
        description: '',
        category: 'Tutorial',
        url: '',
        tags: [],
        difficulty: 'Beginner',
      });
    }
    setTagInput('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    await onSubmit(formData);
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (readOnly) return;
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!formData.tags?.includes(tagInput.trim())) {
        setFormData(prev => ({
          ...prev,
          tags: [...(prev.tags || []), tagInput.trim()]
        }));
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    if (readOnly) return;
    setFormData(prev => ({
      ...prev,
      tags: prev.tags?.filter(tag => tag !== tagToRemove)
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">
            {readOnly ? 'Resource Details' : initialData ? 'Edit Resource' : 'Add New Resource'}
          </h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-full transition-colors">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Title & URL */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Title *</label>
              <input
                type="text"
                required
                disabled={readOnly}
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none transition-all disabled:bg-gray-50 disabled:text-gray-500"
                placeholder="e.g. React Hooks Guide"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">URL *</label>
              <div className="relative">
                 <input
                    type="url"
                    required
                    disabled={readOnly}
                    value={formData.url}
                    onChange={e => setFormData({ ...formData, url: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none transition-all disabled:bg-gray-50 disabled:text-gray-500"
                    placeholder="https://..."
                 />
                 {readOnly && (
                    <a 
                       href={formData.url} 
                       target="_blank" 
                       rel="noopener noreferrer"
                       className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-600 hover:text-blue-700 text-xs font-medium mt-2"
                    >
                       Open Link
                    </a>
                 )}
              </div>
            </div>
          </div>

          {/* Category & Difficulty */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Category *</label>
              <select
                disabled={readOnly}
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value as LearningCategory })}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none bg-white disabled:bg-gray-50 disabled:text-gray-500"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Difficulty *</label>
              <select
                disabled={readOnly}
                value={formData.difficulty}
                onChange={e => setFormData({ ...formData, difficulty: e.target.value as DifficultyLevel })}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none bg-white disabled:bg-gray-50 disabled:text-gray-500"
              >
                {DIFFICULTIES.map(diff => (
                  <option key={diff} value={diff}>{diff}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Tags</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {formData.tags?.map(tag => (
                <span key={tag} className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-100">
                  {tag}
                  {!readOnly && (
                    <button type="button" onClick={() => removeTag(tag)} className="ml-1 hover:text-blue-900">
                        <X size={10} />
                    </button>
                  )}
                </span>
              ))}
            </div>
            {!readOnly && (
                <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none"
                placeholder="Type tag and press Enter..."
                />
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Description</label>
            <textarea
              rows={4}
              disabled={readOnly}
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none resize-none disabled:bg-gray-50 disabled:text-gray-500"
              placeholder="Brief description of the resource..."
            />
          </div>

          {!readOnly && (
              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 text-sm border border-gray-300 text-gray-700 font-medium rounded-md hover:bg-gray-50 focus:ring-4 focus:ring-gray-100 transition-all"
                >
                Cancel
                </button>
                <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 text-sm bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:ring-4 focus:ring-blue-100 transition-all flex items-center gap-1.5"
                >
                {isLoading && <Loader2 size={14} className="animate-spin" />}
                {initialData ? 'Update Resource' : 'Create Resource'}
                </button>
            </div>
          )}
          {readOnly && (
               <div className="flex justify-end pt-4 border-t border-gray-100">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-sm bg-gray-100 text-gray-700 font-medium rounded-md hover:bg-gray-200 transition-all"
                    >
                        Close
                    </button>
               </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default LearningResourceModal;