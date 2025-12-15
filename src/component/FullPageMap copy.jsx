import React, { useState, useRef, useEffect, useCallback } from 'react';
import Map, { NavigationControl, ScaleControl, Marker, Popup } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { io } from 'socket.io-client'; 
import '../style/FullPageMap.css';
import Sidebar from './SideBar'; 

const SOCKET_SERVER_URL = import.meta.env.VITE_SOCKET_SERVER_URL;
const API_BASE_URL = import.meta.env.VITE_BASE_API_URL;
const FullPageMap = () => {
    
    const [markers, setMarkers] = useState([]);
    const [isLoading, setIsLoading] = useState(true); 
    const [error, setError] = useState(null); 
    const [selectedMarkerId, setSelectedMarkerId] = useState(null);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    
    const [alertMarkers, setAlertMarkers] = useState([]); 
    
    const [mapStyleMode, setMapStyleMode] = useState('light'); 

    const closePopupTimeoutRef = useRef(null);
    const mapRef = useRef(null); 
    
    const MAPBOX_ACCESS_TOKEN = "pk.eyJ1IjoibWVycmlsbGdvbnNhbHZlcyIsImEiOiJjajN6ampkbzcwM3VxMzJyemR5Y2dqdTZuIn0.EGosEkXFJM5K_82Vy0XuCA";
    
    const MAPBOX_STYLE_URL_LIGHT = "mapbox://styles/merrillgonsalves/cjciol6p20l1f2slqplpq3d6m"; 
    const MAPBOX_STYLE_URL_DARK = "mapbox://styles/merrillgonsalves/ckox6xx0119wn17qyfw9kolp0";   
    
    const currentMapStyle = mapStyleMode === 'dark' 
        ? MAPBOX_STYLE_URL_DARK 
        : MAPBOX_STYLE_URL_LIGHT;

    const initialViewState = {
        latitude: 25.321760, 
        longitude: 55.520337,
        zoom: 18.71,
        pitch: 60,
        bearing: 60
    };
    
    const maxBounds = [
        [50, 20],   
        [70, 30]    
    ];

    const [formData, setFormData] = useState({
        name: '',
        vehicleId: '',
        latitude: null,
        longitude: null,
    });

    const getRandomCoordinates = useCallback(() => {
        const lat = initialViewState.latitude + (Math.random() - 0.5) * 0.0005; 
        const lng = initialViewState.longitude + (Math.random() - 0.5) * 0.0005;
        return { lat, lng };
    }, []);

    const fetchPOIs = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await fetch(`${API_BASE_URL}/api/poi`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            const poiMarkers = data.map(poi => ({
                id: poi._id, 
                latitude: poi.latitude,
                longitude: poi.longitude,
                isPermanent: true, 
                isDraggable: false,
                type: { assetType: poi.assetType }, 
                name: poi.details.name || 'POI',
                details: poi.details,
            }));
            setMarkers(poiMarkers);
        } catch (e) {
            console.error("Failed to fetch POIs:", e);
            setError("Failed to load map data. Please ensure the backend server is running.");
            setMarkers([]);
        } finally {
            setIsLoading(false);
        }
    }, []); 

    useEffect(() => {
        fetchPOIs();
    }, [fetchPOIs]);
    
    
    useEffect(() => {
        const socket = io(SOCKET_SERVER_URL);
        
        socket.on('connect', () => {
            console.log(`Socket connected: ${socket.id}`);
        });

        socket.on('newAlert', (data) => {
            console.log('Real-time Alert Received:', data);
            
            // Determine the final coordinates for the marker
            let alertLat = data?.lat;
            let alertLng = data?.lng;
            
            // If lat/lng are missing from data, generate random ones as a fallback
            if (alertLat === undefined || alertLng === undefined || alertLat === null || alertLng === null) {
                const randomCoords = getRandomCoordinates();
                alertLat = randomCoords.lat;
                alertLng = randomCoords.lng;
                console.warn("Alert data missing coordinates, using random fallback.");
            }
            
            const alertId = 'alert-' + Date.now();
            
            const newAlertMarker = {
                id: alertId,
                latitude: alertLat,
                longitude: alertLng,
                isPermanent: false,       
                isDraggable: false,
                type: { assetType: 'alert' }, 
                name: data.type || 'System Alert',
                details: data,            
            };
            
            setAlertMarkers(currentAlerts => [...currentAlerts, newAlertMarker]);
            
            // Fly to the actual alert coordinates (alertLng, alertLat)
            mapRef.current?.flyTo({
                center: [alertLng, alertLat], // <--- CORRECTED to use the determined coordinates
                zoom: 20,
                duration: 1000
            });
            
            setTimeout(() => {
                setAlertMarkers(currentAlerts => currentAlerts.filter(a => a.id !== alertId));
            }, 15000); 
        });

        return () => {
            socket.disconnect();
        };
    }, [getRandomCoordinates]);
    const handleMapClick = (event) => {
        const { lng, lat } = event.lngLat;
        setSelectedMarkerId(null); 
        setFormData((prevFormData) => ({
            ...prevFormData,
            latitude: lat,
            longitude: lng,
        }));
    };
    
    const onMarkerDragEnd = (event, id) => {
        const { lng, lat } = event.lngLat;
        
        setMarkers((currentMarkers) =>
            currentMarkers.map((marker) =>
                marker.id === id ? { ...marker, latitude: lat, longitude: lng } : marker
            )
        );
        setSelectedMarkerId(id);
        
        if (markers.find(m => m.id === id)?.isTemporary) {
             setFormData((prevFormData) => ({
                ...prevFormData,
                latitude: lat,
                longitude: lng,
            }));
        }
    };
    
    const openPopup = (id) => { 
        if (closePopupTimeoutRef.current) {
            clearTimeout(closePopupTimeoutRef.current);
            closePopupTimeoutRef.current = null;
        }
        setSelectedMarkerId(id);
    };

    const startClosePopupTimeout = () => {
        if (!closePopupTimeoutRef.current) {
            closePopupTimeoutRef.current = setTimeout(() => {
                setSelectedMarkerId(null);
                closePopupTimeoutRef.current = null;
            }, 700); 
        }
    };

    const toggleMapStyle = () => {
        setMapStyleMode(prevMode => prevMode === 'light' ? 'dark' : 'light');
    };

    
    const handleFormSubmit = async (formName, submittedData) => {
        
        if (formData.latitude === null || formData.longitude === null) {
            alert("Please click on the map to select a location first.");
            return;
        }
        
        const newPOIData = {
            latitude: formData.latitude,
            longitude: formData.longitude,
            assetType: formName.assetType || 'default',
            ...submittedData 
        };

        try {
            const response = await fetch(`${API_BASE_URL}/api/poi`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(newPOIData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Failed to save POI. Status: ${response.status}`);
            }

            const savedPOI = await response.json();
            
            const newPermanentMarker = {
                id: savedPOI._id || Date.now(), 
                latitude: savedPOI.latitude,
                longitude: savedPOI.longitude,
                isPermanent: true, 
                isDraggable: true,
                type: { assetType: savedPOI.assetType },
                name: savedPOI.details.name, 
                details: savedPOI.details
            };

            setMarkers((currentMarkers) => [...currentMarkers, newPermanentMarker]);
            setFormData({ name: '', vehicleId: '', latitude: null, longitude: null });
            setIsDrawerOpen(false); 

        } catch (e) {
            console.error('Error submitting POI:', e);
            alert(`Could not save POI: ${e.message}. Check console for details.`);
        }
    };

    const getIcon = (marker) => {
        const assetType = marker.type?.assetType?.toLowerCase(); 
        
        if (assetType === 'alert') {
            return '🚨'; 
        }

        switch (assetType) {
            case 'service':
                return '🛠️'; 
            case 'food and drink':
                return '🍔'; 
            case 'shopping':
                return '🛍️'; 
            case 'facilities':
                return '🏢'; 
            default:
                if (marker.isTemporary || !marker.isPermanent) {
                    return '📍';
                }
                return '❓'; 
        }
    };

    const renderPopupDetails = (marker) => {
        if (!marker) return null;

        const formatKey = (key) => {
            return key
                .replace(/([a-z])([A-Z])/g, '$1 $2') 
                .replace(/_/g, ' ')                   
                .replace(/^./, str => str.toUpperCase()) 
                .replace(/\b\w/g, str => str.toUpperCase()); 
        };
        
        const displayData = [];
        const processProps = (obj) => {
            for (const key in obj) {
                if (obj.hasOwnProperty(key)) {
                    const value = obj[key];
                    
                    if (['id', '_id', 'isDraggable', 'isPermanent', 'type'].includes(key) || typeof value === 'function') {
                        continue;
                    }

                    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                        processProps(value); 
                    } else {
                        const displayLabel =  formatKey(key);
                        let displayValue = String(value);
                        if (typeof value === 'number') {
                            displayValue = value % 1 !== 0 ? value.toFixed(6) : value.toString();
                        } else if (value === null || value === undefined || displayValue.trim() === '') {
                            displayValue = 'N/A';
                        }
                        displayData.push(
                            <p key={ key} style={{ margin: '3px 0', fontSize: '13px' }}>
                                **{displayLabel}**: {displayValue}
                            </p>
                        );
                    }
                }
            }
        };
        
        processProps(marker);
        return displayData;
    };

    const editMarker=(marker)=>{
        console.log(marker)
        setIsDrawerOpen(!isDrawerOpen)
    }
    
    if (isLoading) {
        return <div className="map-loading-screen">Loading map data...</div>;
    }

    if (error) {
         return <div className="map-error-screen">Error: {error}</div>;
    }
    
    const selectedMarker = markers.find(m => m.id === selectedMarkerId);

    return (
        <div className="map-container-wrapper">
             <button
                className="add-button"
                onClick={() => setIsDrawerOpen(!isDrawerOpen)}
                title="Open Driver Form"
            >
                +
            </button>
            
            <button
                className="add-dark-mode-button"
                onClick={toggleMapStyle}
                title={mapStyleMode === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            >
                {mapStyleMode === 'light' ? '🌙 Dark' : '☀️ Light'} 
            </button>


            <Map
                key={currentMapStyle} 
                
                mapboxAccessToken={MAPBOX_ACCESS_TOKEN}
                mapStyle={currentMapStyle} 
                initialViewState={initialViewState}
                maxBounds={maxBounds}
                scrollZoom={true}
                style={{ width: '100%', height: '100%' }}
                maxZoom={22}
                minZoom={19}
                onClick={handleMapClick} 
                ref={mapRef} 
            >

                
                {markers.map((marker) => (
                    <Marker
                        key={marker.id}
                        longitude={marker.longitude}
                        latitude={marker.latitude}
                        anchor="bottom"
                        draggable={!!marker.isDraggable} 
                        onDragEnd={(e) => onMarkerDragEnd(e, marker.id)}
                        onClick={()=>editMarker(marker)}
                    >
                        
                        <div 
                            style={{ 
                                color: marker.isPermanent ? 'blue' : 'red', 
                                fontSize: '24px', 
                                cursor: 'pointer' 
                            }}
                        onMouseEnter={() => openPopup(marker.id)} 
                        onMouseLeave={startClosePopupTimeout} 
                        >
                            {getIcon(marker)}
                        </div>
                    </Marker>
                ))}
                
                
                {alertMarkers.map((alert) => (
                    <React.Fragment key={alert.id}>
                        
                        <Marker
                            longitude={alert.longitude}
                            latitude={alert.latitude}
                            anchor="bottom"
                        >
                            <div 
                                style={{ 
                                    color: 'red', 
                                    fontSize: '30px', 
                                    cursor: 'pointer' 
                                }}
                                
                                onClick={() => setAlertMarkers(current => current.filter(a => a.id !== alert.id))}
                            >
                                {getIcon(alert)}
                            </div>
                        </Marker>

                       
                        <Popup
                            longitude={alert.longitude}
                            latitude={alert.latitude}
                            anchor="top"
                            closeButton={true} 
                            closeOnClick={false} 
                            onClose={() => setAlertMarkers(current => current.filter(a => a.id !== alert.id))}
                        >
                            <div 
                                style={{ 
                                    padding: '5px',
                                    backgroundColor: '#fee2e2', 
                                    border: '2px solid #ef4444', 
                                    borderRadius: '4px',
                                    color: '#991b1b' 
                                }}>
                                <h4 style={{ margin: '0 0 5px 0', color: '#dc2626' }}>
                                    🚨 REAL-TIME ALERT
                                </h4>
                                {renderPopupDetails(alert)}
                            </div>
                        </Popup>
                    </React.Fragment>
                ))}

                
                {selectedMarker && alertMarkers.length === 0 && (
                    <Popup
                        longitude={selectedMarker.longitude}
                        latitude={selectedMarker.latitude}
                        anchor="top"
                        closeButton={false} 
                        closeOnClick={false} 
                        onMouseEnter={() => openPopup(selectedMarker.id)} 
                        onMouseLeave={startClosePopupTimeout} 
                    >
                        <div style={{ padding: '5px' }}>
                            {renderPopupDetails(selectedMarker)}
                        </div>
                    </Popup>
                )}

                <NavigationControl position="top-right" showCompass={true} showZoom={true} />
                <ScaleControl unit="metric" position="bottom-left" />

            </Map>
             <Sidebar
                isOpen={isDrawerOpen}
                onClose={() => setIsDrawerOpen(false)}
                formData={formData}
                setFormData={setFormData} 
                onSubmit={handleFormSubmit}
            />
        </div>
    );  
};

export default FullPageMap;