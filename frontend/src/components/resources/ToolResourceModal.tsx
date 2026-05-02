import React, { useState, useEffect } from 'react';
import { X, Loader2, Plus } from 'lucide-react';
import type { 
  ToolResource, 
  CreateToolResourcePayload, 
  ToolCategory, 
  ToolPricing 
} from '../../types/resource.types';

interface ToolResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateToolResourcePayload) => Promise<void>;
  initialData?: ToolResource | null;
  isLoading?: boolean;
  readOnly?: boolean;
}

const CATEGORIES: ToolCategory[] = ['DevOps', 'Frontend', 'Backend', 'Database', 'Design', 'Testing'];
const PRICING_OPTIONS: ToolPricing[] = ['Free', 'Freemium', 'Paid', 'Open Source'];

const ToolResourceModal: React.FC<ToolResourceModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isLoading = false,
  readOnly = false,
}) => {
  const [formData, setFormData] = useState<CreateToolResourcePayload>({
    toolName: '',
    description: '',
    category: 'Frontend',
    officialUrl: '',
    documentationUrl: '',
    tags: [],
    pricing: 'Free',
    features: []
  });

  const [tagInput, setTagInput] = useState('');
  const [featureInput, setFeatureInput] = useState('');

  // Populate form when editing
  useEffect(() => {
    if (initialData) {
      setFormData({
        toolName: initialData.toolName,
        description: initialData.description || '',
        category: initialData.category,
        officialUrl: initialData.officialUrl,
        documentationUrl: initialData.documentationUrl || '',
        tags: initialData.tags || [],
        pricing: initialData.pricing,
        features: initialData.features || [],
      });
    } else {
      setFormData({
        toolName: '',
        description: '',
        category: 'Frontend',
        officialUrl: '',
        documentationUrl: '',
        tags: [],
        pricing: 'Free',
        features: []
      });
    }
    setTagInput('');
    setFeatureInput('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    await onSubmit(formData);
  };

  // --- Tag Handlers ---
  const handleAddTag = (e: React.KeyboardEvent) => {
    if (readOnly) return;
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!formData.tags?.includes(tagInput.trim())) {
        setFormData(prev => ({ ...prev, tags: [...(prev.tags || []), tagInput.trim()] }));
      }
      setTagInput('');
    }
  };
  const removeTag = (tagToRemove: string) => {
    if (readOnly) return;
    setFormData(prev => ({ ...prev, tags: prev.tags?.filter(t => t !== tagToRemove) }));
  };

  // --- Feature Handlers ---
  const handleAddFeature = () => {
    if (readOnly) return;
    if (featureInput.trim()) {
      if (!formData.features?.includes(featureInput.trim())) {
        setFormData(prev => ({ ...prev, features: [...(prev.features || []), featureInput.trim()] }));
      }
      setFeatureInput('');
    }
  };
  const removeFeature = (featureToRemove: string) => {
    if (readOnly) return;
    setFormData(prev => ({ ...prev, features: prev.features?.filter(f => f !== featureToRemove) }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">
            {readOnly ? 'Tool Details' : initialData ? 'Edit Tool' : 'Add New Tool'}
          </h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-full transition-colors">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Name & Pricing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Tool Name *</label>
              <input
                type="text"
                required
                disabled={readOnly}
                value={formData.toolName}
                onChange={e => setFormData({ ...formData, toolName: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none disabled:bg-gray-50 disabled:text-gray-500"
                placeholder="e.g. Docker"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Pricing *</label>
              <select
                disabled={readOnly}
                value={formData.pricing}
                onChange={e => setFormData({ ...formData, pricing: e.target.value as ToolPricing })}
                className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none bg-white disabled:bg-gray-50 disabled:text-gray-500"
              >
                {PRICING_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          {/* URLs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Official URL *</label>
              <div className="relative">
                 <input
                    type="url"
                    required
                    disabled={readOnly}
                    value={formData.officialUrl}
                    onChange={e => setFormData({ ...formData, officialUrl: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none disabled:bg-gray-50 disabled:text-gray-500"
                    placeholder="https://..."
                 />
                 {readOnly && (
                    <a 
                       href={formData.officialUrl} 
                       target="_blank" 
                       rel="noopener noreferrer"
                       className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-600 hover:text-blue-700 text-xs font-medium mt-2"
                    >
                       Open Link
                    </a>
                 )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Docs URL</label>
              <div className="relative">
                 <input
                    type="url"
                    disabled={readOnly}
                    value={formData.documentationUrl}
                    onChange={e => setFormData({ ...formData, documentationUrl: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none disabled:bg-gray-50 disabled:text-gray-500"
                    placeholder="https://docs..."
                 />
                 {readOnly && formData.documentationUrl && (
                    <a 
                       href={formData.documentationUrl} 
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

          {/* Category */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Category *</label>
            <select
              disabled={readOnly}
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value as ToolCategory })}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none bg-white disabled:bg-gray-50 disabled:text-gray-500"
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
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

          {/* Key Features */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Key Features</label>
            <ul className="space-y-1 mb-2">
                {formData.features?.map((feature, index) => (
                    <li key={index} className="flex items-center justify-between bg-gray-50 px-2 py-1 rounded text-xs text-gray-700 border border-gray-100">
                        <span>• {feature}</span>
                        {!readOnly && (
                            <button type="button" onClick={() => removeFeature(feature)} className="text-gray-400 hover:text-red-500">
                                <X size={12} />
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            {!readOnly && (
                <div className="flex gap-2">
                <input
                    type="text"
                    value={featureInput}
                    onChange={e => setFeatureInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddFeature())}
                    className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none"
                    placeholder="Add a key feature..."
                />
                <button 
                    type="button"
                    onClick={handleAddFeature}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-md text-gray-600 transition-colors"
                >
                    <Plus size={16} />
                </button>
                </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Description</label>
            <textarea
              rows={3}
              disabled={readOnly}
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md outline-none resize-none disabled:bg-gray-50 disabled:text-gray-500"
              placeholder="Describe the tool..."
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
                {initialData ? 'Update Tool' : 'Create Tool'}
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

export default ToolResourceModal;