/**
 * useOverpassQuery — React Query hook for fetching a single Overpass layer.
 * Only fetches when the layer is enabled (toggled on).
 */
import { useQuery } from '@tanstack/react-query';
import { fetchOverpassData } from '../services/overpassService';
import { useMapContext } from '../context/MapContext';
import { useEffect } from 'react';

export function useOverpassQuery(layerConfig) {
  const { state, setLayerData, setLayerLoading, setLayerError } = useMapContext();
  const isActive = !!state.activeLayers[layerConfig.id];

  const query = useQuery({
    queryKey: ['overpass', layerConfig.id],
    queryFn: () => fetchOverpassData(layerConfig.query, layerConfig.id),
    enabled: isActive,
    staleTime: 10 * 60 * 1000,  // 10 min
    gcTime: 30 * 60 * 1000,     // 30 min
    retry: 2,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
    refetchOnWindowFocus: false,
  });

  // Sync React Query state into MapContext
  useEffect(() => {
    if (query.data) {
      setLayerData(layerConfig.id, query.data);
    }
  }, [query.data, layerConfig.id, setLayerData]);

  useEffect(() => {
    setLayerLoading(layerConfig.id, query.isLoading || query.isFetching);
  }, [query.isLoading, query.isFetching, layerConfig.id, setLayerLoading]);

  useEffect(() => {
    setLayerError(layerConfig.id, query.error?.message || null);
  }, [query.error, layerConfig.id, setLayerError]);

  return query;
}
