/**
 * MarkerClusterGroup — Wrapper for leaflet.markercluster with react-leaflet v4.
 * Creates a cluster layer that wraps child Marker components.
 */
import { createPathComponent } from '@react-leaflet/core';
import L from 'leaflet';
import 'leaflet.markercluster';

const MarkerClusterGroup = createPathComponent(
  function createMarkerClusterGroup({ children: _c, ...props }, ctx) {
    const clusterProps = {};
    const clusterEvents = {};

    // Separate event handlers from options
    Object.entries(props).forEach(([key, val]) => {
      if (key.startsWith('on') && typeof val === 'function') {
        // Convert onXxx to xxx event
        const event = key.charAt(2).toLowerCase() + key.slice(3);
        clusterEvents[event] = val;
      } else {
        clusterProps[key] = val;
      }
    });

    const instance = new L.MarkerClusterGroup(clusterProps);

    // Attach event handlers
    Object.entries(clusterEvents).forEach(([event, handler]) => {
      instance.on(event, handler);
    });

    return {
      instance,
      context: { ...ctx, layerContainer: instance },
    };
  },
  function updateMarkerClusterGroup(instance, props, prevProps) {
    // No dynamic updates needed for cluster options
  }
);

export default MarkerClusterGroup;
