import { useState, useEffect, useCallback } from 'react';
import { 
  Search, Plus, ExternalLink, Heart, Eye, 
  Edit, Trash2, BookOpen, Share2, Filter, ArrowLeft
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import { resourceService } from '../../services/resource.service';
import { getAuthUser } from '../../services/auth.service';
import LearningResourceModal from '../../components/resources/LearningResourceModal';
import ConfirmDialogbox from '../../components/common/ConfirmDialogbox';
import MainLayout from '../../components/common/MainLayout';
import type { 
  LearningResource, 
  LearningResourceFilters, 
  CreateLearningResourcePayload,
  LearningCategory,
  DifficultyLevel
} from '../../types/resource.types';

const CATEGORIES: LearningCategory[] = ['Tutorial', 'Article', 'Video', 'Course', 'Documentation'];
const DIFFICULTIES: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

// Skeleton Component for list loading state
const ResourceSkeleton = () => (
  <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-3 flex items-center justify-between animate-pulse">
    <div className="flex-1 space-y-2">
      <div className="h-4 w-1/3 bg-gray-200 rounded"></div>
      <div className="h-3 w-1/4 bg-gray-100 rounded"></div>
    </div>
    <div className="flex gap-4">
      <div className="h-3 w-16 bg-gray-100 rounded"></div>
      <div className="h-3 w-12 bg-gray-100 rounded"></div>
    </div>
  </div>
);

const LearningResources = () => {
  const navigate = useNavigate();
  // State
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Filter State
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<LearningResourceFilters>({
    category: '',
    difficulty: '',
    sort: 'newest' // Default sort
  });

  // Modal & Dialog State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<LearningResource | null>(null);
  const [isReadOnly, setIsReadOnly] = useState(false); // Track if modal is read-only
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; id: string | null }>({
    isOpen: false,
    id: null
  });

  // User Permissions
  const authUser = getAuthUser();
  const canManage = authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER';

  // --- Fetch Resources ---
  const fetchResources = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await resourceService.getLearningResources({
        search,
        category: filters.category,
        difficulty: filters.difficulty,
        sort: filters.sort
      });
      setResources(data);
    } catch (error) {
      console.error('Error fetching resources:', error);
      toast.error('Failed to load learning resources');
    } finally {
      setIsLoading(false);
    }
  }, [search, filters]);

  useEffect(() => {
    // Debounce search
    const timer = setTimeout(() => {
      fetchResources();
    }, 400); // Slightly faster debounce
    return () => clearTimeout(timer);
  }, [fetchResources]);

  // --- Handlers ---

  const handleCreate = async (data: CreateLearningResourcePayload) => {
    setIsSubmitting(true);
    try {
      await resourceService.createLearningResource(data);
      toast.success('Resource created successfully');
      setIsModalOpen(false);
      fetchResources();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.msg || 'Failed to create resource');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (data: CreateLearningResourcePayload) => {
    if (!editingResource) return;
    setIsSubmitting(true);
    try {
      await resourceService.updateLearningResource(editingResource._id, data);
      toast.success('Resource updated successfully');
      setEditingResource(null);
      setIsModalOpen(false);
      fetchResources();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.msg || 'Failed to update resource');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog.id) return;
    try {
      await resourceService.deleteLearningResource(deleteDialog.id);
      toast.success('Resource deleted successfully');
      setDeleteDialog({ isOpen: false, id: null });
      // Optimistic update
      setResources(prev => prev.filter(r => r._id !== deleteDialog.id));
    } catch (error: any) {
      toast.error(error.response?.data?.msg || 'Failed to delete resource');
    }
  };

  /* The handleView function tracks views when clicked, we'll keep it for the 'External Link' button 
     but NOT for the row click which opens internal detail view */
  const handleOpenExternal = async (resource: LearningResource) => {
      window.open(resource.url, '_blank');
      // Track view
      try {
        const result = await resourceService.trackLearningView(resource._id);
        if (!result.viewed) { 
           setResources(prev => prev.map(r => 
             r._id === resource._id ? { ...r, views: result.views } : r
           ));
        }
      } catch (error) {
        console.error('Error tracking view:', error);
      }
  };

  const handleRowClick = (resource: LearningResource) => {
      setEditingResource(resource);
      setIsReadOnly(true);
      setIsModalOpen(true);
  };

  const handleShare = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard!');
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Beginner': return 'bg-green-50 text-green-700 border-green-200';
      case 'Intermediate': return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'Advanced': return 'bg-red-50 text-red-700 border-red-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Video': return 'bg-purple-50 text-purple-700 border-purple-100';
      case 'Course': return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'Documentation': return 'bg-orange-50 text-orange-700 border-orange-100';
      default: return 'bg-blue-50 text-blue-700 border-blue-100';
    }
  };

  return (
    <MainLayout title="Resources">
      <div className="p-4 sm:p-6 max-w-7xl mx-auto min-h-screen bg-gray-50/50">
        {/* Header Section */}
        <div className="flex flex-col gap-3 mb-6">
           <button 
              onClick={() => navigate('/resources')} 
              className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors self-start group"
           >
              <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
              <span className="text-xs font-medium">Back to Resources</span>
           </button>

           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
             <div>
               <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                 <BookOpen className="text-blue-600" size={20} />
                 Learning Resources
               </h1>
               <p className="text-gray-500 text-sm mt-0.5">Curated tutorials, guides, and documentation for the team.</p>
             </div>
             
             {canManage && (
               <button
                 onClick={() => {
                   setEditingResource(null);
                   setIsReadOnly(false);
                   setIsModalOpen(true);
                 }}
                 className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm text-sm font-medium"
               >
                 <Plus size={16} />
                 Add Resource
               </button>
             )}
           </div>
        </div>

      {/* Main Controls Container */}
      <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-200 mb-6 space-y-3">
        
        {/* Top Row: Search & Sort */}
        <div className="flex flex-col md:flex-row gap-3 justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 mt-2" size={14}  />
            <input
              type="text"
              placeholder="Search resource..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 text-sm bg-gray-50 border border-gray-200 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </div>

          <div className="flex gap-2">
             {/* Sort Dropdown */}
             <select
                value={filters.sort}
                onChange={(e) => setFilters(prev => ({ ...prev, sort: e.target.value }))}
                className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-md text-xs text-gray-700 outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
             >
                <option value="newest">Newest</option>
                <option value="popular">Most Viewed</option>
                <option value="liked">Most Liked</option>
             </select>

             {/* Difficulty Filter */}
             <div className="relative min-w-[120px]">
                <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
                <select
                  value={filters.difficulty}
                  onChange={(e) => setFilters(prev => ({ ...prev, difficulty: e.target.value }))}
                  className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-md text-xs text-gray-700 outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer appearance-none"
                >
                  <option value="">All Levels</option>
                  {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
             </div>
          </div>
        </div>

        {/* Bottom Row: Category Pills */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-50">
           <button
              onClick={() => setFilters(prev => ({ ...prev, category: '' }))}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                 filters.category === '' 
                 ? 'bg-gray-800 text-white shadow-sm' 
                 : 'bg-gray-50 text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
           >
              All
           </button>
           {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setFilters(prev => ({ ...prev, category: cat }))}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                   filters.category === cat 
                   ? 'bg-blue-600 text-white shadow-sm' 
                   : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-300 hover:text-blue-600'
                }`}
              >
                {cat}
              </button>
           ))}
        </div>
      </div>

      {/* Content List */}
      {isLoading ? (
        <div className="flex flex-col gap-2">
           {/* Skeleton Loaders */}
           {[...Array(5)].map((_, i) => <ResourceSkeleton key={i} />)}
        </div>
      ) : resources.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg border border-gray-200 border-dashed">
          <BookOpen className="mx-auto h-10 w-10 text-gray-300 mb-3" />
          <h3 className="text-sm font-medium text-gray-900">No resources found</h3>
          <p className="text-xs text-gray-500 mt-1">Try adjusting your filters or search query.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {resources.map((resource) => {
            const isLiked = resource.isLiked || resource.likedBy?.includes(authUser?._id || '') || false;
            
            return (
              <div 
                key={resource._id} 
                onClick={() => handleRowClick(resource)}
                className="group bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all p-3 flex items-center justify-between cursor-pointer"
              >
                <div className="flex-1 min-w-0 pr-4">
                  <div className="mb-0.5">
                     <h3 className="text-sm font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                       {resource.title}
                     </h3>
                  </div>
                  <div className="flex items-center gap-2.5">
                     <span className={`px-1.5 py-0.5 rounded-[4px] text-[10px] uppercase font-bold tracking-wider border ${getCategoryColor(resource.category)}`}>
                       {resource.category}
                     </span>
                     <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${getDifficultyColor(resource.difficulty)}`}>
                       {resource.difficulty}
                     </span>
                     {resource.tags?.slice(0, 3).map(tag => (
                       <span key={tag} className="hidden sm:inline-block text-[10px] text-gray-500">#{tag}</span>
                     ))}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                   {/* Metrics */}
                   <div className="flex items-center gap-3 text-gray-400 text-xs">
                      <div className="flex items-center gap-1" title="Likes">
                         <Heart size={12} className={isLiked ? "text-red-500 fill-red-500" : ""} />
                         <span>{resource.likes || 0}</span>
                      </div>
                      <div className="flex items-center gap-1 hidden sm:flex" title="Views">
                         <Eye size={12} />
                         <span>{resource.views || 0}</span>
                      </div>
                   </div>

                   {/* Actions */}
                   <div className="flex items-center gap-1 pl-3 border-l border-gray-100">
                      <button
                         onClick={(e) => { e.stopPropagation(); handleOpenExternal(resource); }}
                         className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                         title="Open External Link"
                      >
                         <ExternalLink size={14} />
                      </button>
                      
                      {canManage && (
                         <>
                            <button 
                               onClick={(e) => { e.stopPropagation(); setEditingResource(resource); setIsReadOnly(false); setIsModalOpen(true); }}
                               className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                               title="Edit"
                            >
                               <Edit size={14} />
                            </button>
                            <button 
                               onClick={(e) => { e.stopPropagation(); setDeleteDialog({ isOpen: true, id: resource._id }); }}
                               className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                               title="Delete"
                            >
                               <Trash2 size={14} />
                            </button>
                         </>
                      )}
                      
                      {!canManage && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleShare(resource.url); }}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="Share"
                          >
                             <Share2 size={14} />
                          </button>
                      )}
                   </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <LearningResourceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={editingResource && !isReadOnly ? handleUpdate : handleCreate}
        initialData={editingResource}
        isLoading={isSubmitting}
        readOnly={isReadOnly}
      />

      <ConfirmDialogbox
        isOpen={deleteDialog.isOpen}
        title="Delete Resource"
        message="Are you sure you want to delete this learning resource? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ isOpen: false, id: null })}
      />
      </div>
    </MainLayout>
  );
};

export default LearningResources;