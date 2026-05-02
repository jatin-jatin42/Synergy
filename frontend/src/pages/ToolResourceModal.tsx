// src/components/resources/ToolResourceModal.tsx

import React, { useState, useEffect } from 'react';
import { X, AlertCircle, Plus } from 'lucide-react';
import type { ToolResource, CreateToolResourcePayload } from '../types/resource.types';

interface ToolResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateToolResourcePayload) => Promise<void>;
  initialData?: ToolResource | null;
  isLoading?: boolean;
  readOnly?: boolean;
}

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
    techStack: [],
    pricing: 'Free',
    features: [],
    useCases: [],
  });

  const [tagInput, setTagInput] = useState('');
  const [featureInput, setFeatureInput] = useState('');
  const [useCaseInput, setUseCaseInput] = useState('');
  const [techInput, setTechInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        toolName: initialData.toolName,
        description: initialData.description || '',
        category: initialData.category,
        officialUrl: initialData.officialUrl,
        documentationUrl: initialData.documentationUrl || '',
        tags: initialData.tags || [],
        techStack: initialData.techStack || [],
        pricing: initialData.pricing,
        features: initialData.features || [],
        useCases: initialData.useCases || [],
      });
    } else {
      setFormData({
        toolName: '',
        description: '',
        category: 'Frontend',
        officialUrl: '',
        documentationUrl: '',
        tags: [],
        techStack: [],
        pricing: 'Free',
        features: [],
        useCases: [],
      });
    }
    setError(null);
  }, [initialData, isOpen]);

  const handleInputChange = (field: keyof CreateToolResourcePayload, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const addItem = (field: 'tags' | 'features' | 'useCases' | 'techStack', value: string) => {
    const items = formData[field] || [];
    if (value.trim() && !(items as string[]).includes(value.trim())) {
      setFormData((prev) => ({
        ...prev,
        [field]: [...(prev[field] as string[]), value.trim()],
      }));
      return true;
    }
    return false;
  };

  const removeItem = (field: 'tags' | 'features' | 'useCases' | 'techStack', item: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: (prev[field] as string[]).filter((i) => i !== item),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.toolName.trim()) {
      setError('Tool name is required');
      return;
    }

    if (!formData.officialUrl.trim()) {
      setError('Official URL is required');
      return;
    }

    try {
      await onSubmit(formData);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save tool');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            {readOnly ? 'View Tool' : initialData ? 'Edit Tool' : 'Create Tool'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Error Alert */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-900">{error}</p>
            </div>
          )}

          {/* Tool Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tool Name *</label>
            <input
              type="text"
              value={formData.toolName}
              onChange={(e) => handleInputChange('toolName', e.target.value)}
              disabled={readOnly}
              placeholder="Enter tool name"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
            <textarea
              value={formData.description || ''}
              onChange={(e) => handleInputChange('description', e.target.value)}
              disabled={readOnly}
              placeholder="Enter tool description"
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
            />
          </div>

          {/* Category and Pricing */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Category *</label>
              <select
                value={formData.category}
                onChange={(e) => handleInputChange('category', e.target.value)}
                disabled={readOnly}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100 bg-white"
              >
                <option value="DevOps">DevOps</option>
                <option value="Frontend">Frontend</option>
                <option value="Backend">Backend</option>
                <option value="Database">Database</option>
                <option value="Design">Design</option>
                <option value="Testing">Testing</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Pricing *</label>
              <select
                value={formData.pricing}
                onChange={(e) => handleInputChange('pricing', e.target.value)}
                disabled={readOnly}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100 bg-white"
              >
                <option value="Free">Free</option>
                <option value="Freemium">Freemium</option>
                <option value="Paid">Paid</option>
                <option value="Open Source">Open Source</option>
              </select>
            </div>
          </div>

          {/* URLs */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Official URL *</label>
              <input
                type="url"
                value={formData.officialUrl}
                onChange={(e) => handleInputChange('officialUrl', e.target.value)}
                disabled={readOnly}
                placeholder="https://example.com"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Documentation URL</label>
              <input
                type="url"
                value={formData.documentationUrl || ''}
                onChange={(e) => handleInputChange('documentationUrl', e.target.value)}
                disabled={readOnly}
                placeholder="https://docs.example.com"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
              />
            </div>
          </div>

          {/* Tech Stack */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tech Stack</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (addItem('techStack', techInput)) {
                      setTechInput('');
                    }
                  }
                }}
                disabled={readOnly}
                placeholder="e.g., Node.js"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
              />
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    if (addItem('techStack', techInput)) {
                      setTechInput('');
                    }
                  }}
                  className="px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}
            </div>

            {(formData.techStack || []).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {(formData.techStack || []).map((tech) => (
                  <div
                    key={tech}
                    className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm flex items-center gap-2"
                  >
                    {tech}
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => removeItem('techStack', tech)}
                        className="text-orange-600 hover:text-orange-800"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Features */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Features</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={featureInput}
                onChange={(e) => setFeatureInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (addItem('features', featureInput)) {
                      setFeatureInput('');
                    }
                  }
                }}
                disabled={readOnly}
                placeholder="Add a feature"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
              />
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    if (addItem('features', featureInput)) {
                      setFeatureInput('');
                    }
                  }}
                  className="px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}
            </div>

            {(formData.features || []).length > 0 && (
              <div className="space-y-2">
                {(formData.features || []).map((feature) => (
                  <div key={feature} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-700">{feature}</span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => removeItem('features', feature)}
                        className="text-red-600 hover:text-red-800"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Use Cases */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Use Cases</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={useCaseInput}
                onChange={(e) => setUseCaseInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (addItem('useCases', useCaseInput)) {
                      setUseCaseInput('');
                    }
                  }
                }}
                disabled={readOnly}
                placeholder="Add a use case"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
              />
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    if (addItem('useCases', useCaseInput)) {
                      setUseCaseInput('');
                    }
                  }}
                  className="px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}
            </div>

            {(formData.useCases || []).length > 0 && (
              <div className="space-y-2">
                {(formData.useCases || []).map((useCase) => (
                  <div key={useCase} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-700">{useCase}</span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => removeItem('useCases', useCase)}
                        className="text-red-600 hover:text-red-800"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tags</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (addItem('tags', tagInput)) {
                      setTagInput('');
                    }
                  }
                }}
                disabled={readOnly}
                placeholder="Add a tag"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
              />
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    if (addItem('tags', tagInput)) {
                      setTagInput('');
                    }
                  }}
                  className="px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}
            </div>

            {(formData.tags || []).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {(formData.tags || []).map((tag) => (
                  <div
                    key={tag}
                    className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm flex items-center gap-2"
                  >
                    {tag}
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => removeItem('tags', tag)}
                        className="text-orange-600 hover:text-orange-800"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            {!readOnly && (
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Saving...' : 'Save'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default ToolResourceModal;