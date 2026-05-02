// src/components/resources/LearningResourceCard.tsx

import React, { useState } from 'react';
import { Heart, Eye, Edit2, Trash2, ExternalLink } from 'lucide-react';
import type { LearningResource } from '../../types/resource.types';

interface LearningResourceCardProps {
  resource: LearningResource;
  onView?: (resource: LearningResource) => void;
  onEdit?: (resource: LearningResource) => void;
  onDelete?: (resourceId: string) => void;
  onLike?: (resourceId: string) => void;
}

const LearningResourceCard: React.FC<LearningResourceCardProps> = ({
  resource,
  onView,
  onEdit,
  onDelete,
  onLike,
}) => {
  const [isLiking, setIsLiking] = useState(false);

  const categoryColor: Record<string, string> = {
    Tutorial: 'bg-blue-100 text-blue-800',
    Article: 'bg-green-100 text-green-800',
    Video: 'bg-red-100 text-red-800',
    Course: 'bg-purple-100 text-purple-800',
    Documentation: 'bg-yellow-100 text-yellow-800',
  };

  const difficultyColor: Record<string, string> = {
    Beginner: 'bg-green-50 text-green-700',
    Intermediate: 'bg-yellow-50 text-yellow-700',
    Advanced: 'bg-red-50 text-red-700',
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onLike) return;

    setIsLiking(true);
    try {
      await onLike(resource._id);
    } finally {
      setIsLiking(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow h-full flex flex-col">
      {/* Card Header */}
      <div className="h-32 bg-linear-to-br from-blue-50 to-blue-100 flex items-center justify-center relative">
        <div className="text-center">
          <div className="text-4xl font-bold text-blue-200 opacity-50">
            {resource.category.charAt(0)}
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col">
        {/* Category Badge */}
        <div className="mb-2">
          <span
            className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
              categoryColor[resource.category]
            }`}
          >
            {resource.category}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          {resource.title}
        </h3>

        {/* Description */}
        {resource.description && (
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">
            {resource.description}
          </p>
        )}

        {/* Difficulty and Stats */}
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`px-2 py-1 rounded text-xs font-medium ${
                difficultyColor[resource.difficulty] ||
                'bg-gray-100 text-gray-700'
              }`}
            >
              {resource.difficulty}
            </span>
          </div>

          {/* Views and Likes */}
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              <span>{resource.views || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <Heart className="w-4 h-4" />
              <span>{resource.likes || 0}</span>
            </div>
          </div>
        </div>

        {/* Tags */}
        {resource.tags.length > 0 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-1">
              {resource.tags.slice(0, 2).map((tag: string) => (
                <span
                  key={tag}
                  className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded"
                >
                  #{tag}
                </span>
              ))}
              {resource.tags.length > 2 && (
                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">
                  +{resource.tags.length - 2}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="border-t border-gray-200 px-4 py-3 bg-gray-50 flex gap-2">
        {/* View Button */}
        <button
          onClick={() => onView?.(resource)}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors text-sm"
        >
          <ExternalLink className="w-4 h-4" />
          Read
        </button>

        {/* Like Button */}
        <button
          onClick={handleLike}
          disabled={isLiking || !onLike}
          className={`px-3 py-2 font-medium rounded-lg transition-colors flex items-center gap-1 ${
            resource.isLiked
              ? 'bg-red-50 text-red-700 border border-red-300'
              : 'border border-gray-300 text-gray-700 hover:bg-gray-100'
          } disabled:opacity-50`}
          title="Like"
        >
          <Heart
            className={`w-4 h-4 ${resource.isLiked ? 'fill-red-700' : ''}`}
          />
        </button>

        {/* Edit Button */}
        {onEdit && (
          <button
            onClick={() => onEdit(resource)}
            className="px-3 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition-colors"
            title="Edit"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        )}

        {/* Delete Button */}
        {onDelete && (
          <button
            onClick={() => onDelete(resource._id)}
            className="px-3 py-2 border border-red-300 text-red-700 font-medium rounded-lg hover:bg-red-50 transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default LearningResourceCard;
