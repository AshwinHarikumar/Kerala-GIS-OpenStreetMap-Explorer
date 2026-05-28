/**
 * MapContext — Global state for the Kerala GIS Dashboard
 * Manages active layers, loaded data, theme, search, and selected features.
 */
import { createContext, useContext, useReducer, useCallback } from 'react';

const MapContext = createContext(null);

const initialState = {
  /** @type {Object<string, boolean>} layer ID → active */
  activeLayers: {},
  /** @type {Object<string, Array>} layer ID → features array */
  layerData: {},
  /** @type {Object<string, boolean>} layer ID → loading */
  loadingLayers: {},
  /** @type {Object<string, string|null>} layer ID → error message */
  layerErrors: {},
  /** @type {'light'|'dark'} */
  theme: 'dark',
  /** @type {string} */
  searchQuery: '',
  /** @type {{lat: number, lon: number, zoom: number}|null} */
  flyTo: null,
  /** @type {object|null} Selected feature to highlight */
  selectedFeature: null,
  /** @type {boolean} Mobile sidebar open */
  sidebarOpen: false,
  /** @type {Object<string, boolean>} layerId-featureId → excluded */
  excludedFeatures: {},
  /** @type {Array} Custom layers added dynamically */
  customLayers: [],
};

function reducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_LAYER':
      return {
        ...state,
        activeLayers: {
          ...state.activeLayers,
          [action.layerId]: !state.activeLayers[action.layerId],
        },
      };

    case 'SET_LAYER_ACTIVE':
      return {
        ...state,
        activeLayers: {
          ...state.activeLayers,
          [action.layerId]: action.active,
        },
      };

    case 'SET_ALL_LAYERS':
      return { ...state, activeLayers: action.activeLayers };

    case 'SET_LAYER_DATA':
      return {
        ...state,
        layerData: { ...state.layerData, [action.layerId]: action.data },
      };

    case 'SET_LAYER_LOADING':
      return {
        ...state,
        loadingLayers: { ...state.loadingLayers, [action.layerId]: action.loading },
      };

    case 'SET_LAYER_ERROR':
      return {
        ...state,
        layerErrors: { ...state.layerErrors, [action.layerId]: action.error },
      };

    case 'SET_THEME':
      return { ...state, theme: action.theme };

    case 'SET_SEARCH':
      return { ...state, searchQuery: action.query };

    case 'FLY_TO':
      return { ...state, flyTo: action.target };

    case 'CLEAR_FLY_TO':
      return { ...state, flyTo: null };

    case 'SET_SELECTED_FEATURE':
      return { ...state, selectedFeature: action.feature };

    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };

    case 'SET_SIDEBAR':
      return { ...state, sidebarOpen: action.open };

    case 'TOGGLE_EXCLUDE_FEATURE':
      const key = `${action.layerId}-${action.featureId}`;
      return {
        ...state,
        excludedFeatures: {
          ...state.excludedFeatures,
          [key]: !state.excludedFeatures[key],
        },
      };

    case 'CLEAR_EXCLUDED_FEATURES':
      return {
        ...state,
        excludedFeatures: {},
      };

    case 'ADD_CUSTOM_LAYER':
      if (state.customLayers.some(l => l.id === action.layer.id)) {
        return state;
      }
      return {
        ...state,
        customLayers: [...state.customLayers, action.layer],
        activeLayers: {
          ...state.activeLayers,
          [action.layer.id]: true,
        }
      };

    case 'REMOVE_CUSTOM_LAYER':
      const remainingCustom = state.customLayers.filter(l => l.id !== action.layerId);
      const remainingActive = { ...state.activeLayers };
      delete remainingActive[action.layerId];
      
      const remainingData = { ...state.layerData };
      delete remainingData[action.layerId];

      const remainingErrors = { ...state.layerErrors };
      delete remainingErrors[action.layerId];

      const remainingLoading = { ...state.loadingLayers };
      delete remainingLoading[action.layerId];

      return {
        ...state,
        customLayers: remainingCustom,
        activeLayers: remainingActive,
        layerData: remainingData,
        layerErrors: remainingErrors,
        loadingLayers: remainingLoading
      };

    default:
      return state;
  }
}

export function MapProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const toggleLayer = useCallback((layerId) => {
    dispatch({ type: 'TOGGLE_LAYER', layerId });
  }, []);

  const setLayerData = useCallback((layerId, data) => {
    dispatch({ type: 'SET_LAYER_DATA', layerId, data });
  }, []);

  const setLayerLoading = useCallback((layerId, loading) => {
    dispatch({ type: 'SET_LAYER_LOADING', layerId, loading });
  }, []);

  const setLayerError = useCallback((layerId, error) => {
    dispatch({ type: 'SET_LAYER_ERROR', layerId, error });
  }, []);

  const setTheme = useCallback((theme) => {
    dispatch({ type: 'SET_THEME', theme });
    document.documentElement.setAttribute('data-theme', theme);
  }, []);

  const toggleTheme = useCallback(() => {
    const newTheme = state.theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  }, [state.theme, setTheme]);

  const setSearch = useCallback((query) => {
    dispatch({ type: 'SET_SEARCH', query });
  }, []);

  const flyTo = useCallback((target) => {
    dispatch({ type: 'FLY_TO', target });
  }, []);

  const clearFlyTo = useCallback(() => {
    dispatch({ type: 'CLEAR_FLY_TO' });
  }, []);

  const setSelectedFeature = useCallback((feature) => {
    dispatch({ type: 'SET_SELECTED_FEATURE', feature });
  }, []);

  const toggleSidebar = useCallback(() => {
    dispatch({ type: 'TOGGLE_SIDEBAR' });
  }, []);

  const setSidebar = useCallback((open) => {
    dispatch({ type: 'SET_SIDEBAR', open });
  }, []);

  const selectAllLayers = useCallback((layerIds, active) => {
    const activeLayers = {};
    layerIds.forEach(id => { activeLayers[id] = active; });
    dispatch({ type: 'SET_ALL_LAYERS', activeLayers });
  }, []);

  const toggleExcludeFeature = useCallback((layerId, featureId) => {
    dispatch({ type: 'TOGGLE_EXCLUDE_FEATURE', layerId, featureId });
  }, []);

  const clearExcludedFeatures = useCallback(() => {
    dispatch({ type: 'CLEAR_EXCLUDED_FEATURES' });
  }, []);

  const addCustomLayer = useCallback((layer) => {
    dispatch({ type: 'ADD_CUSTOM_LAYER', layer });
  }, []);

  const removeCustomLayer = useCallback((layerId) => {
    dispatch({ type: 'REMOVE_CUSTOM_LAYER', layerId });
  }, []);

  const value = {
    state,
    dispatch,
    toggleLayer,
    setLayerData,
    setLayerLoading,
    setLayerError,
    setTheme,
    toggleTheme,
    setSearch,
    flyTo,
    clearFlyTo,
    setSelectedFeature,
    toggleSidebar,
    setSidebar,
    selectAllLayers,
    toggleExcludeFeature,
    clearExcludedFeatures,
    addCustomLayer,
    removeCustomLayer,
  };

  return <MapContext.Provider value={value}>{children}</MapContext.Provider>;
}

export function useMapContext() {
  const ctx = useContext(MapContext);
  if (!ctx) throw new Error('useMapContext must be used within MapProvider');
  return ctx;
}
