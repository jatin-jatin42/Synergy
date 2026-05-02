// import React, { useState, useEffect } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';
// import { ArrowLeft, Edit2, Trash2, ExternalLink, Loader2, AlertCircle, Star } from 'lucide-react';
// import type { ToolResource } from '../types/resource.types';
// import { resourceService } from '../services/resource.service';
// import { getAuthUser } from '../services/auth.service';

// const ToolResourceDetail: React.FC = () => {
//   const { id } = useParams<{ id: string }>();
//   const navigate = useNavigate();
//   const authUser = getAuthUser();

//   const [tool, setTool] = useState<ToolResource | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   const canEdit = authUser?.role === 'ADMIN' || authUser?.role === 'MANAGER';

//   // Load tool details
//   useEffect(() => {
//     const loadTool = async () => {
//       if (!id) return;

//       try {
//         setLoading(true);
//         const data = await resourceService.getToolResourceById(id);
//         setTool(data);
//       } catch (err: any) {
//         setError(err.message || 'Failed to load tool');
//       } finally {
//         setLoading(false);
//       }
//     };

//     loadTool();
//   }, [id]);

//   // Handle Delete
//   const handleDelete = async () => {
//     if (!tool || !confirm('Are you sure you want to delete this tool?')) return;

//     try {
//       await resourceService.deleteToolResource(tool._id);
//       navigate('/resources/tools');
//     } catch (err: any) {
//       setError(err.message || 'Failed to delete tool');
//     }
//   };

//   if (loading) {
//     return (
//       <div className="flex items-center justify-center min-h-screen bg-gray-50">
//         <div className="text-center">
//           <Loader2 className="w-8 h-8 text-orange-600 animate-spin mx-auto mb-3" />
//           <p className="text-gray-600 font-medium">Loading tool...</p>
//         </div>
//       </div>
//     );
//   }

//   if (error || !tool) {
//     return (
//       <div className="min-h-screen bg-gray-50 flex items-center justify-center">
//         <div className="bg-white rounded-lg shadow-sm border border-gray-200 max-w-md w-full mx-4 p-6">
//           <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" />
//           <h2 className="text-lg font-semibold text-gray-900 text-center mb-2">Error Loading Tool</h2>
//           <p className="text-gray-600 text-center mb-6">{error || 'Tool not found'}</p>
//           <button
//             onClick={() => navigate('/resources/tools')}
//             className="w-full px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors"
//           >
//             Back to Tools
//           </button>
//         </div>
//       </div>
//     );
//   }

//   const createdByName = typeof tool.createdBy === 'string' ? 'Unknown' : tool.createdBy.name;

//   const categoryColor: Record<string, string> = {
//     DevOps: 'bg-purple-100 text-purple-800',
//     Frontend: 'bg-blue-100 text-blue-800',
//     Backend: 'bg-green-100 text-green-800',
//     Database: 'bg-red-100 text-red-800',
//     Design: 'bg-pink-100 text-pink-800',
//     Testing: 'bg-yellow-100 text-yellow-800',
//   };

//   const pricingColor: Record<string, string> = {
//     Free: 'bg-green-100 text-green-800',
//     Freemium: 'bg-blue-100 text-blue-800',
//     Paid: 'bg-purple-100 text-purple-800',
//     'Open Source': 'bg-orange-100 text-orange-800',
//   };

//   return (
//     <div className="min-h-screen bg-gray-50">
//       {/* Header */}
//       <div className="bg-white border-b border-gray-200 sticky top-16 z-30">
//         <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
//           <button
//             onClick={() => navigate('/resources/tools')}
//             className="flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium transition-colors"
//           >
//             <ArrowLeft className="w-5 h-5" />
//             Back to Tools
//           </button>

//           {canEdit && (
//             <div className="flex gap-2">
//               <button
//                 onClick={() => navigate(`/resources/tools/${tool._id}/edit`)}
//                 className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors"
//               >
//                 <Edit2 className="w-4 h-4" />
//                 Edit
//               </button>
//               <button
//                 onClick={handleDelete}
//                 className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors"
//               >
//                 <Trash2 className="w-4 h-4" />
//                 Delete
//               </button>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Main Content */}
//       <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
//         {/* Error Alert */}
//         {error && (
//           <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
//             <AlertCircle className="w-5 h-5 text-red-600" />
//             <p className="text-red-900">{error}</p>
//           </div>
//         )}

//         {/* Header Section with Logo */}
//         <div className="flex gap-6 mb-8">
//           {tool.logoUrl && (
//             <img src={tool.logoUrl} alt={tool.toolName} className="w-24 h-24 rounded-lg object-cover" />
//           )}
//           <div className="flex-1">
//             <h1 className="text-4xl font-bold text-gray-900 mb-2">{tool.toolName}</h1>
//             <div className="flex flex-wrap gap-3 mb-4">
//               <span className={`px-3 py-1 rounded-full text-sm font-medium ${categoryColor[tool.category]}`}>
//                 {tool.category}
//               </span>
//               <span className={`px-3 py-1 rounded-full text-sm font-medium ${pricingColor[tool.pricing]}`}>
//                 {tool.pricing}
//               </span>
//             </div>
//           </div>
//         </div>

//         {/* Rating */}
//         {tool.rating && (
//           <div className="mb-6 flex items-center gap-2">
//             <div className="flex items-center">
//               {[...Array(5)].map((_, i) => (
//                 <Star
//                   key={i}
//                   className={`w-5 h-5 ${i < Math.round(tool.rating!) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
//                 />
//               ))}
//             </div>
//             <span className="text-lg font-semibold text-gray-900">{tool.rating.toFixed(1)} / 5</span>
//           </div>
//         )}

//         {/* Description */}
//         {tool.description && (
//           <div className="mb-8 bg-white rounded-lg border border-gray-200 p-6">
//             <h2 className="text-lg font-semibold text-gray-900 mb-3">About</h2>
//             <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{tool.description}</p>
//           </div>
//         )}

//         {/* Grid: Features and Use Cases */}
//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
//           {/* Features */}
//           {tool.features && tool.features.length > 0 && (
//             <div className="bg-white rounded-lg border border-gray-200 p-6">
//               <h2 className="text-lg font-semibold text-gray-900 mb-4">Key Features</h2>
//               <ul className="space-y-3">
//                 {tool.features.map((feature, index) => (
//                   <li key={index} className="flex items-start gap-3">
//                     <span className="text-orange-600 font-bold mt-1">✓</span>
//                     <span className="text-gray-700">{feature}</span>
//                   </li>
//                 ))}
//               </ul>
//             </div>
//           )}

//           {/* Use Cases */}
//           {tool.useCases && tool.useCases.length > 0 && (
//             <div className="bg-white rounded-lg border border-gray-200 p-6">
//               <h2 className="text-lg font-semibold text-gray-900 mb-4">Use Cases</h2>
//               <ul className="space-y-3">
//                 {tool.useCases.map((useCase, index) => (
//                   <li key={index} className="flex items-start gap-3">
//                     <span className="text-blue-600 font-bold mt-1">→</span>
//                     <span className="text-gray-700">{useCase}</span>
//                   </li>
//                 ))}
//               </ul>
//             </div>
//           )}
//         </div>

//         {/* Tech Stack */}
//         {tool.techStack && tool.techStack.length > 0 && (
//           <div className="mb-8 bg-white rounded-lg border border-gray-200 p-6">
//             <h2 className="text-lg font-semibold text-gray-900 mb-4">Tech Stack</h2>
//             <div className="flex flex-wrap gap-2">
//               {tool.techStack.map((tech) => (
//                 <span key={tech} className="px-3 py-1 bg-gray-200 text-gray-800 text-sm rounded-full">
//                   {tech}
//                 </span>
//               ))}
//             </div>
//           </div>
//         )}

//         {/* Tags */}
//         {tool.tags.length > 0 && (
//           <div className="mb-8 bg-white rounded-lg border border-gray-200 p-6">
//             <h2 className="text-lg font-semibold text-gray-900 mb-4">Tags</h2>
//             <div className="flex flex-wrap gap-2">
//               {tool.tags.map((tag) => (
//                 <span key={tag} className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">
//                   #{tag}
//                 </span>
//               ))}
//             </div>
//           </div>
//         )}

//         {/* URLs Section */}
//         <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
//           {/* Official URL */}
//           <div className="bg-white rounded-lg border border-gray-200 p-6">
//             <h2 className="text-lg font-semibold text-gray-900 mb-4">Official Website</h2>
//             <a
//               href={tool.officialUrl}
//               target="_blank"
//               rel="noopener noreferrer"
//               className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors"
//             >
//               Visit Website
//               <ExternalLink className="w-4 h-4" />
//             </a>
//             <p className="text-xs text-gray-500 mt-3 break-all">{tool.officialUrl}</p>
//           </div>

//           {/* Documentation URL */}
//           {tool.documentationUrl && (
//             <div className="bg-white rounded-lg border border-gray-200 p-6">
//               <h2 className="text-lg font-semibold text-gray-900 mb-4">Documentation</h2>
//               <a
//                 href={tool.documentationUrl}
//                 target="_blank"
//                 rel="noopener noreferrer"
//                 className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
//               >
//                 View Docs
//                 <ExternalLink className="w-4 h-4" />
//               </a>
//               <p className="text-xs text-gray-500 mt-3 break-all">{tool.documentationUrl}</p>
//             </div>
//           )}
//         </div>

//         {/* Tool Info */}
//         <div className="text-sm text-gray-600 space-y-2">
//           <p>Created by {createdByName}</p>
//           <p>Added on {new Date(tool.createdAt).toLocaleDateString()}</p>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default ToolResourceDetail;


// src/components/resources/ToolResourceCard.tsx

import React from 'react';
import { ExternalLink, Edit2, Trash2, Star } from 'lucide-react';
import type { ToolResource } from '../types/resource.types';

interface ToolResourceCardProps {
  tool: ToolResource;
  onView?: (tool: ToolResource) => void;
  onEdit?: (tool: ToolResource) => void;
  onDelete?: (toolId: string) => void;
}

const ToolResourceCard: React.FC<ToolResourceCardProps> = ({
  tool,
  onView,
  onEdit,
  onDelete,
}) => {
  const categoryColor: Record<string, string> = {
    DevOps: 'bg-purple-100 text-purple-800',
    Frontend: 'bg-blue-100 text-blue-800',
    Backend: 'bg-green-100 text-green-800',
    Database: 'bg-red-100 text-red-800',
    Design: 'bg-pink-100 text-pink-800',
    Testing: 'bg-yellow-100 text-yellow-800',
  };

  const pricingColor: Record<string, string> = {
    Free: 'bg-green-100 text-green-800',
    Freemium: 'bg-blue-100 text-blue-800',
    Paid: 'bg-purple-100 text-purple-800',
    'Open Source': 'bg-orange-100 text-orange-800',
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow h-full flex flex-col">
      {/* Card Header with Logo */}
      <div className="h-32 bg-linear-to-br from-gray-50 to-gray-100 flex items-center justify-center overflow-hidden relative">
        {tool.logoUrl ? (
          <img
            src={tool.logoUrl}
            alt={tool.toolName}
            className="w-24 h-24 object-cover rounded-lg"
          />
        ) : (
          <div className="w-24 h-24 bg-gray-200 rounded-lg flex items-center justify-center">
            <span className="text-gray-400 font-bold text-lg">
              {tool.toolName.charAt(0)}
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col">
        {/* Title */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{tool.toolName}</h3>

        {/* Category and Pricing Badges */}
        <div className="flex flex-wrap gap-2 mb-3">
          <span
            className={`px-2 py-1 rounded-full text-xs font-medium ${
              categoryColor[tool.category]
            }`}
          >
            {tool.category}
          </span>
          <span
            className={`px-2 py-1 rounded-full text-xs font-medium ${
              pricingColor[tool.pricing]
            }`}
          >
            {tool.pricing}
          </span>
        </div>

        {/* Description */}
        {tool.description && (
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">{tool.description}</p>
        )}

        {/* Rating */}
        {tool.rating && (
          <div className="flex items-center gap-2 mb-3">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${
                    i < Math.round(tool.rating!)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-gray-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-semibold text-gray-900">
              {tool.rating.toFixed(1)} / 5
            </span>
          </div>
        )}

        {/* Tech Stack */}
        {tool.techStack && tool.techStack.length > 0 && (
          <div className="mb-3">
            <p className="text-xs font-medium text-gray-700 mb-1">Tech Stack:</p>
            <div className="flex flex-wrap gap-1">
              {tool.techStack.slice(0, 3).map((tech) => (
                <span
                  key={tech}
                  className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded"
                >
                  {tech}
                </span>
              ))}
              {tool.techStack.length > 3 && (
                <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                  +{tool.techStack.length - 3}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Tags */}
        {tool.tags.length > 0 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-1">
              {tool.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded"
                >
                  #{tag}
                </span>
              ))}
              {tool.tags.length > 2 && (
                <span className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded">
                  +{tool.tags.length - 2}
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
          onClick={() => onView?.(tool)}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors text-sm"
        >
          <ExternalLink className="w-4 h-4" />
          View
        </button>

        {/* Edit Button */}
        {onEdit && (
          <button
            onClick={() => onEdit(tool)}
            className="px-3 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition-colors"
            title="Edit"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        )}

        {/* Delete Button */}
        {onDelete && (
          <button
            onClick={() => onDelete(tool._id)}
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

export default ToolResourceCard;