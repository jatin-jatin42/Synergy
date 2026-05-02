import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Search, Plus, ExternalLink, Wrench, 
  Edit, Trash2, Share2, Filter, ArrowLeft 
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import { resourceService } from '../../services/resource.service';
import { getAuthUser } from '../../services/auth.service';
import ToolResourceModal from '../../components/resources/ToolResourceModal';
import ConfirmDialogbox from '../../components/common/ConfirmDialogbox';
import MainLayout from '../../components/common/MainLayout';
import type { 
  ToolResource, 
  ToolResourceFilters, 
  CreateToolResourcePayload,
  ToolCategory,
  ToolPricing
} from '../../types/resource.types';

const CATEGORIES: ToolCategory[] = ['DevOps', 'Frontend', 'Backend', 'Database', 'Design', 'Testing'];
const PRICING_OPTIONS: ToolPricing[] = ['Free', 'Freemium', 'Paid', 'Open Source'];

// Skeleton Loader
const ToolSkeleton = () => (
  <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-3 flex items-center justify-between animate-pulse">
    <div className="flex-1 space-y-2">
      <div className="h-4 w-1/3 bg-gray-200 rounded"></div>
      <div className="h-3 w-1/4 bg-gray-100 rounded"></div>
    </div>
    <div className="h-3 w-16 bg-gray-100 rounded"></div>
  </div>
);

const ToolResources = () => {
  const navigate = useNavigate();
  // State
  const [tools, setTools] = useState<ToolResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Filters
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<ToolResourceFilters>({
    category: '',
    pricing: '',
    sort: 'newest'
  });

  // Refs for Debounce Logic
  const isFirstRun = useRef(true);

  // Modal & Dialogs
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTool, setEditingTool] = useState<ToolResource | null>(null);
  const [isReadOnly, setIsReadOnly] = useState(false); // Track if modal is read-only
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; id: string | null }>({
    isOpen: false,
    id: null
  });

  const authUser = getAuthUser();
  const canManage = authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER';

  // --- Fetch ---
  const fetchTools = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await resourceService.getAllTools({
        search,
        category: filters.category,
        pricing: filters.pricing,
        sort: filters.sort
      });
      setTools(data);
    } catch (error) {
      console.error('Error fetching tools:', error);
      toast.error('Failed to load tools');
    } finally {
      setIsLoading(false);
    }
  }, [search, filters]);

  // Optimized Debounce: Instant on first load, debounced on updates
  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      fetchTools();
      return;
    }

    const timer = setTimeout(() => {
      fetchTools();
    }, 400);

    return () => clearTimeout(timer);
  }, [fetchTools]);

  // --- Handlers ---
  const handleCreate = async (data: CreateToolResourcePayload) => {
    setIsSubmitting(true);
    try {
      await resourceService.createTool(data);
      toast.success('Tool created successfully');
      setIsModalOpen(false);
      fetchTools();
    } catch (error: any) {
      toast.error(error.response?.data?.msg || 'Failed to create tool');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (data: CreateToolResourcePayload) => {
    if (!editingTool) return;
    setIsSubmitting(true);
    try {
      await resourceService.updateTool(editingTool._id, data);
      toast.success('Tool updated successfully');
      setEditingTool(null);
      setIsModalOpen(false);
      fetchTools();
    } catch (error: any) {
      toast.error(error.response?.data?.msg || 'Failed to update tool');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog.id) return;
    try {
      await resourceService.deleteTool(deleteDialog.id);
      toast.success('Tool deleted successfully');
      setDeleteDialog({ isOpen: false, id: null });
      setTools(prev => prev.filter(t => t._id !== deleteDialog.id));
    } catch (error: any) {
      toast.error(error.response?.data?.msg || 'Failed to delete tool');
    }
  };

  const handleShare = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard!');
  };

  const handleRowClick = (tool: ToolResource) => {
    setEditingTool(tool);
    setIsReadOnly(true);
    setIsModalOpen(true);
  };

  const handleOpenExternal = (url: string) => {
    if (url) window.open(url, '_blank');
  };

  const getPricingColor = (pricing: string) => {
    switch (pricing) {
      case 'Free': return 'bg-green-50 text-green-700 border-green-200';
      case 'Open Source': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Paid': return 'bg-red-50 text-red-700 border-red-200';
      default: return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    }
  };

  return (
    <MainLayout title="Resources">
      <div className="p-4 sm:p-6 max-w-7xl mx-auto min-h-screen bg-gray-50/50">
        {/* Header */}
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
                 <Wrench className="text-purple-600" size={20} />
                 Tools & Tech
               </h1>
               <p className="text-gray-500 text-sm mt-0.5">Recommended tools, libraries, and software for development.</p>
             </div>
             
             {canManage && (
               <button
                 onClick={() => {
                   setEditingTool(null);
                   setIsReadOnly(false);
                   setIsModalOpen(true);
                 }}
                 className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm text-sm font-medium"
               >
                 <Plus size={16} />
                 Add Tool
               </button>
             )}
           </div>
        </div>

      {/* Controls Container */}
      <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-200 mb-6 space-y-3">
        
        {/* Top Row: Search & Filters */}
        <div className="flex flex-col md:flex-row gap-3 justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 mt-2" size={14} />
            <input
              type="text"
              placeholder="Search tools..."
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
                <option value="name">Name (A-Z)</option>
             </select>

            {/* Pricing Filter */}
            <div className="relative min-w-[120px]">
              <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
              <select
                value={filters.pricing}
                onChange={(e) => setFilters(prev => ({ ...prev, pricing: e.target.value }))}
                className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-md outline-none text-xs text-gray-700 focus:ring-1 focus:ring-blue-500 cursor-pointer appearance-none"
              >
                <option value="">All Pricing</option>
                {PRICING_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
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
                   ? 'bg-purple-600 text-white shadow-sm' 
                   : 'bg-white border border-gray-200 text-gray-600 hover:border-purple-300 hover:text-purple-600'
                }`}
              >
                {cat}
              </button>
           ))}
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {[...Array(5)].map((_, i) => <ToolSkeleton key={i} />)}
        </div>
      ) : tools.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg border border-gray-200 border-dashed">
          <Wrench className="mx-auto h-10 w-10 text-gray-300 mb-3" />
          <h3 className="text-sm font-medium text-gray-900">No tools found</h3>
          <p className="text-xs text-gray-500 mt-1">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {tools.map((tool) => (
            <div 
              key={tool._id} 
              onClick={() => handleRowClick(tool)}
              className="group bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md hover:border-purple-200 transition-all p-3 flex items-center justify-between cursor-pointer"
            >
              <div className="flex-1 min-w-0 pr-4">
                  <div className="mb-0.5">
                    <h3 className="text-sm font-semibold text-gray-900 truncate group-hover:text-purple-600 transition-colors">
                      {tool.toolName}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold uppercase tracking-wider border ${getPricingColor(tool.pricing)}`}>
                      {tool.pricing}
                    </span>
                    <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{tool.category}</span>
                    {tool.tags?.slice(0, 3).map(tag => (
                      <span key={tag} className="hidden sm:inline-block text-[10px] text-gray-500">#{tag}</span>
                    ))}
                  </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 pl-3 border-l border-gray-100 shrink-0">
                  <button
                      onClick={(e) => { e.stopPropagation(); handleOpenExternal(tool.officialUrl); }}
                      className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Visit Website"
                  >
                      <ExternalLink size={14} />
                  </button>

                  {canManage && (
                      <>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setEditingTool(tool); setIsReadOnly(false); setIsModalOpen(true); }}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Edit"
                        >
                          <Edit size={14} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setDeleteDialog({ isOpen: true, id: tool._id }); }}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                  )}

                  {!canManage && (
                       <button
                          onClick={(e) => { e.stopPropagation(); handleShare(tool.officialUrl); }}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Share"
                       >
                          <Share2 size={14} />
                       </button>
                  )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      <ToolResourceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={editingTool && !isReadOnly ? handleUpdate : handleCreate}
        initialData={editingTool}
        isLoading={isSubmitting}
        readOnly={isReadOnly}
      />

      <ConfirmDialogbox
        isOpen={deleteDialog.isOpen}
        title="Delete Tool"
        message="Are you sure you want to delete this tool? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ isOpen: false, id: null })}
      />
      </div>
    </MainLayout>
  );
};

export default ToolResources;