// src/pages/LearningResources.tsx

import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, Plus, Loader2, AlertCircle } from 'lucide-react';
import { useLearningResources } from '../hooks/useResources';
import type { LearningResourceFilters, CreateLearningResourcePayload, LearningResource } from '../types/resource.types';
import { resourceService } from '../services/resource.service';
import { getAuthUser } from '../services/auth.service';
import LearningResourceCard from '../components/resources/LearningResourceCard';
import LearningResourceModal from '../components/resources/LearningResourceModal';

const LearningResourcesPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const authUser = getAuthUser();

  // State Management
  const [filters, setFilters] = useState<LearningResourceFilters>({
    category: 'All Categories',
    difficulty: 'All Levels',
    search: '',
    page: 1,
    limit: 10,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<LearningResource | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { resources, loading, error: fetchError, pagination, setPagination, refetch, likeResource } = useLearningResources(filters);

  const canCreate = authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER';

  // Load resource if in edit mode
  useEffect(() => {
    if (id) {
      const loadResource = async () => {
        try {
          const resource = await resourceService.getLearningResourceById(id);
          setSelectedResource(resource);
          setModalMode('view');
          setIsModalOpen(true);
        } catch (err: any) {
          setError(err.message || 'Failed to load resource');
        }
      };
      loadResource();
    }
  }, [id]);

  // Handle Filter Changes
  const handleFilterChange = (key: keyof LearningResourceFilters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1, // Reset to page 1 when filtering
    }));
  };

  // Handle Create Resource
  const handleCreateResource = () => {
    setSelectedResource(null);
    setModalMode('create');
    setIsModalOpen(true);
  };

  // Handle Edit Resource
  const handleEditResource = (resource: LearningResource) => {
    setSelectedResource(resource);
    setModalMode('edit');
    setIsModalOpen(true);
  };

  // Handle View Resource
  const handleViewResource = (resource: LearningResource) => {
    navigate(`/resources/learning/${resource._id}`);
  };

  // Handle Modal Submit
  const handleModalSubmit = async (data: CreateLearningResourcePayload) => {
    setIsSubmitting(true);
    setError(null);

    try {
      if (modalMode === 'create') {
        await resourceService.createLearningResource(data);
      } else if (modalMode === 'edit' && selectedResource) {
        await resourceService.updateLearningResource(selectedResource._id, data);
      }

      setIsModalOpen(false);
      setSelectedResource(null);
      refetch();
    } catch (err: any) {
      setError(err.message || 'Failed to save resource');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Resource
  const handleDeleteResource = async (resourceId: string) => {
    if (!confirm('Are you sure you want to delete this resource?')) return;

    try {
      await resourceService.deleteLearningResource(resourceId);
      refetch();
    } catch (err: any) {
      setError(err.message || 'Failed to delete resource');
    }
  };

  // Handle Like Resource
  const handleLikeResource = async (resourceId: string) => {
    try {
      await likeResource(resourceId);
    } catch (err: any) {
      setError(err.message || 'Failed to like resource');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Learning Resources</h1>
              <p className="text-gray-600 mt-1">Discover tutorials, articles, videos, and more</p>
            </div>
            {canCreate && (
              <button
                onClick={handleCreateResource}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Create Resource
              </button>
            )}
          </div>

          {/* Filters Section */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search resources..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>

            {/* Category Filter */}
            <select
              value={filters.category || 'All Categories'}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white"
            >
              <option value="All Categories">All Categories</option>
              <option value="Tutorial">Tutorial</option>
              <option value="Article">Article</option>
              <option value="Video">Video</option>
              <option value="Course">Course</option>
              <option value="Documentation">Documentation</option>
            </select>

            {/* Difficulty Filter */}
            <select
              value={filters.difficulty || 'All Levels'}
              onChange={(e) => handleFilterChange('difficulty', e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white"
            >
              <option value="All Levels">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            {/* Limit Filter */}
            <select
              value={filters.limit || 10}
              onChange={(e) => handleFilterChange('limit', e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white"
            >
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Alert */}
        {(error || fetchError) && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <div>
              <p className="font-medium text-red-900">{error || fetchError}</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
              <p className="text-gray-600 font-medium">Loading resources...</p>
            </div>
          </div>
        ) : resources.length === 0 ? (
          // Empty State
          <div className="text-center py-12">
            <p className="text-gray-600 mb-4">No resources found</p>
            {canCreate && (
              <button
                onClick={handleCreateResource}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Create the first resource
              </button>
            )}
          </div>
        ) : (
          // Resources Grid
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {resources.map((resource) => (
                <LearningResourceCard
                  key={resource._id}
                  resource={resource}
                  onView={handleViewResource}
                  onEdit={canCreate ? handleEditResource : undefined}
                  onDelete={canCreate ? handleDeleteResource : undefined}
                  onLike={handleLikeResource}
                />
              ))}
            </div>

            {/* Pagination */}
            {resources.length > 0 && (
              <div className="mt-8 flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  Showing page {pagination.page} of {Math.ceil(pagination.total / (filters.limit || 10))}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                    disabled={pagination.page === 1}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                    disabled={resources.length < (filters.limit || 10)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Resource Modal */}
      <LearningResourceModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedResource(null);
        }}
        onSubmit={handleModalSubmit}
        initialData={selectedResource}
        isLoading={isSubmitting}
        readOnly={modalMode === 'view'}
      />
    </div>
  );
};

export default LearningResourcesPage;