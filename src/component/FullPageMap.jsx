import React, { useState, useRef, useEffect, useCallback } from 'react';
import Map, { NavigationControl, ScaleControl, Marker, Popup } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { io } from 'socket.io-client'; 
import '../style/FullPageMap.css';
import Sidebar from './SideBar';
import FamilyImg from '../assets/Family.png';
import FemaleImg from '../assets/Female.png';
import MaleImg from '../assets/Male.png'; 
import AlertImg from '../assets/Alert.png'; 


const SOCKET_SERVER_URL = import.meta.env.VITE_SOCKET_SERVER_URL;
const API_BASE_URL = import.meta.env.VITE_BASE_API_URL;

const FullPageMap = () => {
    
    const [markers, setMarkers] = useState([]);
    const [isLoading, setIsLoading] = useState(true); 
    const [error, setError] = useState(null); 
    const [selectedMarkerId, setSelectedMarkerId] = useState(null); 
    const [editingMarkerData, setEditingMarkerData] = useState(null); 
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
                isDraggable: true, 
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
            
            let alertLat = data?.lat;
            let alertLng = data?.lng;
            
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
            
            mapRef.current?.flyTo({
                center: [alertLng, alertLat], 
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

    
    
    const closeSidebar = () => {
        setIsDrawerOpen(false);
        setEditingMarkerData(null); 
        setFormData({ name: '', vehicleId: '', latitude: null, longitude: null }); 
        setSelectedMarkerId(null);
    };


   
    const handleMapClick = (event) => {
        // IMPORTANT: Because we stopPropagation on the Marker, 
        // this handler only runs when the bare map is clicked.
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
        
        
        
        if (editingMarkerData && editingMarkerData.id === id) {
        
            setEditingMarkerData(prevData => {
                if (prevData && prevData.id === id) {
                    return { ...prevData, latitude: lat, longitude: lng };
                }
                return prevData;
            });
            
        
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

    
    
    const handleMarkerCreate = async (formName, submittedData) => {
        
        const newPOIData = {
            latitude: formData.latitude,
            longitude: formData.longitude,
            assetType: formName, 
            details: submittedData.details 
        };

        try {
            const response = await fetch(`${API_BASE_URL}/api/poi`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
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
            closeSidebar(); 

        } catch (e) {
            console.error('Error submitting POI:', e);
            alert(`Could not save POI: ${e.message}. Check console for details.`);
        }
    };

    
    const handleMarkerUpdate = async (markerId, updatedData) => {
        try {
            const updatePayload = {
                latitude: updatedData.latitude,
                longitude: updatedData.longitude,
                assetType: updatedData.assetType,
                details: updatedData.details
            };
            
            const response = await fetch(`${API_BASE_URL}/api/poi/${markerId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatePayload),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Failed to update POI. Status: ${response.status}`);
            }

            const updatedPOI = await response.json();

            
            setMarkers(currentMarkers => 
                currentMarkers.map(m => 
                    m.id === markerId 
                    ? { 
                        ...m, 
                        latitude: updatedPOI.latitude,
                        longitude: updatedPOI.longitude,
                        type: { assetType: updatedPOI.assetType },
                        name: updatedPOI.details.name, 
                        details: updatedPOI.details,
                      } 
                    : m
                )
            );
            
            closeSidebar(); 

        } catch (e) {
            console.error('Error updating POI:', e);
            alert(`Could not update POI: ${e.message}. Check console for details.`);
        }
    };

    
    const handleMarkerDelete = async (markerId) => {
        
       
        const isConfirmed = window.confirm("Are you sure you want to delete this Service?");
        if (!isConfirmed) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/poi/${markerId}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Failed to delete POI. Status: ${response.status}`);
            }

            
            setMarkers(currentMarkers => currentMarkers.filter(m => m.id !== markerId));

            closeSidebar(); 

        } catch (e) {
            console.error('Error deleting POI:', e);
            alert(`Could not delete POI: ${e.message}. Check console for details.`);
        }
    };
    
    
    const editMarker = (marker) => {
        
        setEditingMarkerData(marker);
        
    
        setFormData({
            latitude: marker.latitude,
            longitude: marker.longitude,
        });

        
        setIsDrawerOpen(true);
    };

    
    const handleAddButtonClick = () => {
        setEditingMarkerData(null); 
        setFormData({ name: '', vehicleId: '', latitude: null, longitude: null }); 
        setIsDrawerOpen(true);
    };


    const getIcon = (marker) => {
        const assetType = marker.type?.assetType?.toLowerCase(); 
        
        if (assetType === 'alert') {//AlertImg
            // return '🚨'; 
            return <img src={AlertImg} alt="Service" style={{ width: '30px', height: '30px' }} />;
        }

        switch (assetType) {
            case 'service':
                return <img src={FamilyImg} alt="Service" style={{ width: '30px', height: '30px' }} />;
            case 'food and drink':
                return <img src={FemaleImg} alt="Food and Drink" style={{ width: '30px', height: '30px' }} />;
            case 'shopping':
                return <img src={MaleImg} alt="Shopping" style={{ width: '30px', height: '30px' }} />;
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
                    
                    if (['id', '_id', 'isDraggable', 'isPermanent', 'type', 'name', 'assettype'].includes(key.toLowerCase()) || typeof value === 'function') {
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
                                <span style={{ fontWeight: 'bold' }}>{displayLabel}:</span> {displayValue}
                            </p>
                        );
                    }
                }
            }
        };
        
        if (marker.name) {
            displayData.push(
                <h4 key="name" style={{ margin: '0 0 5px 0', color: '#1f2937' }}>
                    {getIcon(marker)} {marker.name} 
                </h4>
            );
        }
        processProps(marker.details || {});
        
        // Add coordinates
        if (!displayData.some(p => p.key === 'latitude' || p.key === 'longitude')) {
             displayData.push(
                <p key="latitude" style={{ margin: '3px 0', fontSize: '13px' }}>
                    <span style={{ fontWeight: 'bold' }}>Latitude:</span> {marker.latitude.toFixed(6)}
                </p>,
                <p key="longitude" style={{ margin: '3px 0', fontSize: '13px' }}>
                    <span style={{ fontWeight: 'bold' }}>Longitude:</span> {marker.longitude.toFixed(6)}
                </p>
            );
        }

        return displayData;
    };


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
                onClick={handleAddButtonClick} 
                title="Open Create New Asset Form"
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
                        onClick={(e) => {
                            // FIX: Stop the event from propagating to the Map's onClick handler
                            e.originalEvent.stopPropagation(); 
                            editMarker(marker); // Click to edit/view details in sidebar
                        }}
                    >
                        
                        <div 
                            style={{ 
                                color: marker.isPermanent ? '#1d4ed8' : 'red', 
                                fontSize: '24px', 
                                cursor: 'pointer',
                                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.4))'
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
                                    color: '#b91c1c', 
                                    fontSize: '30px', 
                                    cursor: 'pointer',
                                    filter: 'drop-shadow(0 0 8px rgba(255,0,0,0.6))'
                                }}
                                
                                onClick={(e) => {
                                     // Stop propagation for alert marker clicks too
                                    e.originalEvent.stopPropagation(); 
                                    setAlertMarkers(current => current.filter(a => a.id !== alert.id));
                                }}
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
                onClose={closeSidebar} // Use centralized close function
                formData={formData}
                setFormData={setFormData} 
                onSubmit={handleMarkerCreate} 
                onUpdate={handleMarkerUpdate} 
                onDelete={handleMarkerDelete} 
                editingMarker={editingMarkerData} 
            />
        </div>
    );  
};

export default FullPageMap;