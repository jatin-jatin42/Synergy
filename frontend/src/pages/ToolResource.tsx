
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, Plus, Loader2, AlertCircle } from 'lucide-react';
import { useToolResources } from '../hooks/useResources';
import type { ToolResourceFilters, CreateToolResourcePayload, ToolResource } from '../types/resource.types';
import { resourceService } from '../services/resource.service';
import { getAuthUser } from '../services/auth.service';
import ToolResourceCard from './ToolResourceCard';
import ToolResourceModal from './ToolResourceModal';

interface ToolResourcePageProps {
  mode?: 'browse' | 'create' | 'edit';
}

const ToolResource: React.FC<ToolResourcePageProps> = ({ mode = 'browse' }) => {
  const navigate = useNavigate();
  const { id } = useParams();
  const authUser = getAuthUser();

  // State Management
  const [filters, setFilters] = useState<ToolResourceFilters>({
    category: 'All Categories',
    pricing: 'All Pricing',
    search: '',
    page: 1,
    limit: 10,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTool, setSelectedTool] = useState<ToolResource | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { resources: tools, loading, error: fetchError, pagination, setPagination, refetch } = useToolResources(filters);

  const canCreate = authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER';

  // Load tool if in edit mode
  useEffect(() => {
    if (mode === 'edit' && id) {
      const loadTool = async () => {
        try {
          const tool = await resourceService.getToolResourceById(id);
          setSelectedTool(tool);
          setModalMode('edit');
          setIsModalOpen(true);
        } catch (err: any) {
          setError(err.message || 'Failed to load tool');
        }
      };
      loadTool();
    }
  }, [mode, id]);

  // Handle Filter Changes
  const handleFilterChange = (key: keyof ToolResourceFilters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1, // Reset to page 1 when filtering
    }));
  };

  // Handle Create Tool
  const handleCreateTool = () => {
    setSelectedTool(null);
    setModalMode('create');
    setIsModalOpen(true);
  };

  // Handle Edit Tool
  const handleEditTool = (tool: ToolResource) => {
    setSelectedTool(tool);
    setModalMode('edit');
    setIsModalOpen(true);
  };

  // Handle View Tool
  const handleViewTool = (tool: ToolResource) => {
    navigate(`/resources/tools/${tool._id}`);
  };

  // Handle Modal Submit
  const handleModalSubmit = async (data: CreateToolResourcePayload) => {
    setIsSubmitting(true);
    setError(null);

    try {
      if (modalMode === 'create') {
        await resourceService.createToolResource(data);
      } else if (modalMode === 'edit' && selectedTool) {
        await resourceService.updateToolResource(selectedTool._id, data);
      }

      setIsModalOpen(false);
      setSelectedTool(null);
      refetch();
    } catch (err: any) {
      setError(err.message || 'Failed to save tool');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Tool
  const handleDeleteTool = async (toolId: string) => {
    if (!confirm('Are you sure you want to delete this tool?')) return;

    try {
      await resourceService.deleteToolResource(toolId);
      refetch();
    } catch (err: any) {
      setError(err.message || 'Failed to delete tool');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Tools & Tech Stack</h1>
              <p className="text-gray-600 mt-1">Explore development tools, frameworks, and libraries</p>
            </div>
            {canCreate && (
              <button
                onClick={handleCreateTool}
                className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Tool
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
                placeholder="Search tools..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
              />
            </div>

            {/* Category Filter */}
            <select
              value={filters.category || 'All Categories'}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none bg-white"
            >
              <option value="All Categories">All Categories</option>
              <option value="DevOps">DevOps</option>
              <option value="Frontend">Frontend</option>
              <option value="Backend">Backend</option>
              <option value="Database">Database</option>
              <option value="Design">Design</option>
              <option value="Testing">Testing</option>
            </select>

            {/* Pricing Filter */}
            <select
              value={filters.pricing || 'All Pricing'}
              onChange={(e) => handleFilterChange('pricing', e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none bg-white"
            >
              <option value="All Pricing">All Pricing</option>
              <option value="Free">Free</option>
              <option value="Freemium">Freemium</option>
              <option value="Paid">Paid</option>
              <option value="Open Source">Open Source</option>
            </select>

            {/* Limit Filter */}
            <select
              value={filters.limit || 10}
              onChange={(e) => handleFilterChange('limit', e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none bg-white"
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
              <Loader2 className="w-8 h-8 text-orange-600 animate-spin mx-auto mb-3" />
              <p className="text-gray-600 font-medium">Loading tools...</p>
            </div>
          </div>
        ) : tools.length === 0 ? (
          // Empty State
          <div className="text-center py-12">
            <p className="text-gray-600 mb-4">No tools found</p>
            {canCreate && (
              <button
                onClick={handleCreateTool}
                className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add the first tool
              </button>
            )}
          </div>
        ) : (
          // Tools Grid
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tools.map((tool) => (
                <ToolResourceCard
                  key={tool._id}
                  tool={tool}
                  onView={handleViewTool}
                  onEdit={canCreate ? handleEditTool : undefined}
                  onDelete={canCreate ? handleDeleteTool : undefined}
                />
              ))}
            </div>

            {/* Pagination */}
            {tools.length > 0 && (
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
                    disabled={tools.length < (filters.limit || 10)}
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

      {/* Tool Modal */}
      <ToolResourceModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTool(null);
        }}
        onSubmit={handleModalSubmit}
        initialData={selectedTool}
        isLoading={isSubmitting}
        readOnly={modalMode === 'view'}
      />
    </div>
  );
};

export default ToolResource;