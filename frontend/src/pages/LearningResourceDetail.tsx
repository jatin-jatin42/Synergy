import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Trash2, Heart, Eye, Loader2, AlertCircle } from 'lucide-react';
import type { LearningResource } from '../types/resource.types';
import { resourceService } from '../services/resource.service';
import { getAuthUser } from '../services/auth.service';

const LearningResourceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const authUser = getAuthUser();

  const [resource, setResource] = useState<LearningResource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLiking, setIsLiking] = useState(false);

  const canEdit = authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER';

  // Load resource details
  useEffect(() => {
    const loadResource = async () => {
      if (!id) return;

      try {
        setLoading(true);
        const data = await resourceService.getLearningResourceById(id);
        setResource(data);

        // Track view
        try {
          await resourceService.trackLearningView(id);
        } catch (err) {
          // View tracking failure shouldn't break the page
          console.warn('Failed to track view:', err);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load resource');
      } finally {
        setLoading(false);
      }
    };

    loadResource();
  }, [id]);

  // Handle Like
  const handleLike = async () => {
    if (!resource) return;

    try {
      setIsLiking(true);
      const result = await resourceService.likeLearningResource(resource._id);
      setResource((prev) =>
        prev
          ? {
              ...prev,
              likes: result.likes,
              isLiked: !prev.isLiked,
            }
          : null
      );
    } catch (err: any) {
      setError(err.message || 'Failed to like resource');
    } finally {
      setIsLiking(false);
    }
  };

  // Handle Delete
  const handleDelete = async () => {
    if (!resource || !confirm('Are you sure you want to delete this resource?')) return;

    try {
      await resourceService.deleteLearningResource(resource._id);
      navigate('/resources/learning');
    } catch (err: any) {
      setError(err.message || 'Failed to delete resource');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
          <p className="text-gray-600 font-medium">Loading resource...</p>
        </div>
      </div>
    );
  }

  if (error || !resource) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 max-w-md w-full mx-4 p-6">
          <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-900 text-center mb-2">Error Loading Resource</h2>
          <p className="text-gray-600 text-center mb-6">{error || 'Resource not found'}</p>
          <button
            onClick={() => navigate('/resources/learning')}
            className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Resources
          </button>
        </div>
      </div>
    );
  }

  const createdByName = typeof resource.createdBy === 'string' ? 'Unknown' : resource.createdBy.name;
  const categoryColor: Record<string, string> = {
    Tutorial: 'bg-blue-100 text-blue-800',
    Article: 'bg-green-100 text-green-800',
    Video: 'bg-red-100 text-red-800',
    Course: 'bg-purple-100 text-purple-800',
    Documentation: 'bg-yellow-100 text-yellow-800',
  };

  const difficultyColor: Record<string, string> = {
    Beginner: 'bg-green-100 text-green-800',
    Intermediate: 'bg-yellow-100 text-yellow-800',
    Advanced: 'bg-red-100 text-red-800',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/resources/learning')}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Resources
          </button>

          {canEdit && (
            <div className="flex gap-2">
              <button
                onClick={() => navigate(`/resources/learning/${resource._id}/edit`)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Edit2 className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-900">{error}</p>
          </div>
        )}

        {/* Title and Metadata */}
        <div className="mb-6">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{resource.title}</h1>

          <div className="flex flex-wrap gap-3 mb-6">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${categoryColor[resource.category]}`}>
              {resource.category}
            </span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${difficultyColor[resource.difficulty]}`}>
              {resource.difficulty}
            </span>
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              <span>{resource.views} views</span>
            </div>
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4" />
              <span>{resource.likes} likes</span>
            </div>
            <div>Created by {createdByName}</div>
            <div>{new Date(resource.createdAt).toLocaleDateString()}</div>
          </div>
        </div>

        {/* Tags */}
        {resource.tags.length > 0 && (
          <div className="mb-6">
            <p className="text-sm font-semibold text-gray-600 mb-3">Tags</p>
            <div className="flex flex-wrap gap-2">
              {resource.tags.map((tag) => (
                <span key={tag} className="px-3 py-1 bg-gray-200 text-gray-800 text-sm rounded-full">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        {resource.description && (
          <div className="mb-6">
            <p className="text-sm font-semibold text-gray-600 mb-3">Description</p>
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{resource.description}</p>
          </div>
        )}

        {/* Resource URL */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <p className="text-sm font-semibold text-gray-600 mb-3">Resource URL</p>
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Open Resource
            <span>↗</span>
          </a>
          <p className="text-xs text-gray-500 mt-2 break-all">{resource.url}</p>
        </div>

        {/* Like Button */}
        <div className="flex gap-3">
          <button
            onClick={handleLike}
            disabled={isLiking}
            className={`flex items-center gap-2 px-4 py-2 font-medium rounded-lg transition-colors ${
              resource.isLiked
                ? 'bg-red-100 text-red-600 hover:bg-red-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            } disabled:opacity-50`}
          >
            <Heart className={`w-5 h-5 ${resource.isLiked ? 'fill-current' : ''}`} />
            {resource.isLiked ? 'Liked' : 'Like'} ({resource.likes})
          </button>
        </div>
      </div>
    </div>
  );
};

export default LearningResourceDetail;
