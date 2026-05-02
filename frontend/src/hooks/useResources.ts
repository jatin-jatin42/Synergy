
import { useState, useCallback, useEffect } from 'react';
import type {
  LearningResource,
  ToolResource,
  LearningResourceFilters,
  ToolResourceFilters,
} from '../types/resource.types';
import { resourceService } from '../services/resource.service';

interface Pagination {
  page: number;
  limit: number;
  total: number;
}

/**
 * Hook for managing Learning Resources
 */
export const useLearningResources = (filters: LearningResourceFilters) => {
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: filters.page || 1,
    limit: filters.limit || 10,
    total: 0,
  });

  const fetchResources = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await resourceService.getLearningResources(filters);
      const data = Array.isArray(response) ? response : (response as any).data || [];
      setResources(data);
      const paginationData = (response as any).pagination || {};
      setPagination({
        page: paginationData.page || 1,
        limit: paginationData.limit || 10,
        total: paginationData.total || data.length,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to fetch resources');
      setResources([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const likeResource = useCallback(
    async (resourceId: string) => {
      try {
        const result = await resourceService.likeLearningResource(resourceId);
        setResources((prev) =>
          prev.map((resource) =>
            resource._id === resourceId
              ? {
                  ...resource,
                  likes: result.likes,
                  isLiked: !resource.isLiked,
                }
              : resource
          )
        );
        return result;
      } catch (err: any) {
        setError(err.message || 'Failed to like resource');
        throw err;
      }
    },
    []
  );

  const refetch = useCallback(() => {
    fetchResources();
  }, [fetchResources]);

  return {
    resources,
    loading,
    error,
    pagination,
    setPagination,
    refetch,
    likeResource,
  };
};

/**
 * Hook for managing Tool Resources
 */
export const useToolResources = (filters: ToolResourceFilters) => {
  const [resources, setResources] = useState<ToolResource[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: filters.page || 1,
    limit: filters.limit || 10,
    total: 0,
  });

  const fetchResources = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await resourceService.getToolResources(filters);
      const data = Array.isArray(response) ? response : (response as any).data || [];
      setResources(data);
      const paginationData = (response as any).pagination || {};
      setPagination({
        page: paginationData.page || 1,
        limit: paginationData.limit || 10,
        total: paginationData.total || data.length,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to fetch tools');
      setResources([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const refetch = useCallback(() => {
    fetchResources();
  }, [fetchResources]);

  return {
    resources,
    loading,
    error,
    pagination,
    setPagination,
    refetch,
  };
};