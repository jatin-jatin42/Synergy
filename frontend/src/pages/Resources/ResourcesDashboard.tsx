import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Wrench, ArrowRight, ExternalLink, Loader2 } from 'lucide-react';
import { resourceService } from '../../services/resource.service';
import type { LearningResource, ToolResource } from '../../types/resource.types';
import MainLayout from '../../components/common/MainLayout';

const ResourcesDashboard = () => {
  const navigate = useNavigate();
  const [learningResources, setLearningResources] = useState<LearningResource[]>([]);
  const [toolResources, setToolResources] = useState<ToolResource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResources = async () => {
      try {
        // Fetch limited results for dashboard efficiency
        const [learningData, toolData] = await Promise.all([
          resourceService.getLearningResources({ limit: 6 }),
          resourceService.getAllTools({ limit: 6 })
        ]);
        
        // Backend should handle limit, but if it returns full list, slice acts as fallback
        setLearningResources(Array.isArray(learningData) ? learningData.slice(0, 6) : []);
        setToolResources(Array.isArray(toolData) ? toolData.slice(0, 6) : []);
      } catch (error) {
        console.error('Failed to fetch resources dashboard data', error);
      } finally {
        setLoading(false);
      }
    };

    fetchResources();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <MainLayout title="Resources">
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900">Resources Hub</h1>
          <p className="text-gray-500 text-sm mt-0.5">Access learning materials and essential tools for your workflow.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* --- Learning Resources Card --- */}
          <div 
            onClick={() => navigate('/resources/learning')}
            className="group bg-white border border-gray-200 rounded-lg p-5 shadow-sm hover:shadow-md transition-all cursor-pointer relative overflow-hidden"
          >
            {/* Decorative background element */}
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <BookOpen size={100} />
            </div>

            <div className="flex items-center justify-between mb-4 relative z-10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <BookOpen size={20} />
                </div>
                <h2 className="text-lg font-bold text-gray-900">Learning Resources</h2>
              </div>
              <div className="p-1.5 bg-gray-50 rounded-full text-gray-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                <ArrowRight size={18} />
              </div>
            </div>

            <div className="space-y-2 relative z-10">
              {learningResources.length > 0 ? (
                learningResources.map((resource) => (
                  <div key={resource._id} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg group-hover:bg-white group-hover:border-gray-100 border border-transparent transition-colors">
                    <div className="min-w-0">
                      <h3 className="text-sm font-medium text-gray-900 truncate">{resource.title}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">
                          {resource.category}
                        </span>
                        <span className="text-[10px] text-gray-500">• {resource.difficulty}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-xs py-4">No learning resources added yet.</p>
              )}
            </div>
            
            <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-xs font-medium text-blue-600 relative z-10">
              View all learning resources <ArrowRight size={14} className="ml-1" />
            </div>
          </div>

          {/* --- Tools & Tech Card --- */}
          <div 
            onClick={() => navigate('/resources/tools-tech')}
            className="group bg-white border border-gray-200 rounded-lg p-5 shadow-sm hover:shadow-md transition-all cursor-pointer relative overflow-hidden"
          >
            {/* Decorative background element */}
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Wrench size={100} />
            </div>

            <div className="flex items-center justify-between mb-4 relative z-10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                  <Wrench size={20} />
                </div>
                <h2 className="text-lg font-bold text-gray-900">Tools & Tech</h2>
              </div>
              <div className="p-1.5 bg-gray-50 rounded-full text-gray-400 group-hover:bg-purple-50 group-hover:text-purple-600 transition-colors">
                <ArrowRight size={18} />
              </div>
            </div>

            <div className="space-y-2 relative z-10">
              {toolResources.length > 0 ? (
                toolResources.map((tool) => (
                  <div key={tool._id} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg group-hover:bg-white group-hover:border-gray-100 border border-transparent transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-gray-900 truncate">{tool.toolName}</h3>
                        {tool.officialUrl && <ExternalLink size={10} className="text-gray-400" />}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 font-medium">
                          {tool.category}
                        </span>
                        <span className="text-[10px] text-gray-500">• {tool.pricing}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-xs py-4">No tools added yet.</p>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-xs font-medium text-purple-600 relative z-10">
              View all tools & tech <ArrowRight size={14} className="ml-1" />
            </div>
          </div>

        </div>
      </div>
    </MainLayout>
  );
};

export default ResourcesDashboard;