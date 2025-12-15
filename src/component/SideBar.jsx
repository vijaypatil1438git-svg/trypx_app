import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, Zap, CloudOff, Trash2, Edit } from 'lucide-react';


const API_URL = `${import.meta.env.VITE_BASE_API_URL}/api/forms/config`; 



const INITIAL_CATEGORIES = { 
    service: { name: 'Service', fields: [
        { id: 'service_name', type: 'text', label: 'Service Name', isRequired: true, options: '' },
        { id: 'contact_email', type: 'email', label: 'Contact Email', isRequired: false, options: '' },
    ]},
    food: { name: 'Food and Drink', fields: [
        { id: 'restaurant_name', type: 'text', label: 'Restaurant Name', isRequired: true, options: '' },
        { id: 'cuisine_type', type: 'select', label: 'Cuisine Type', isRequired: true, options: 'Italian,Mexican,Asian,American' },
    ]},
    shopping: { name: 'Shopping', fields: [
        { id: 'store_name', type: 'text', label: 'Store Name', isRequired: true, options: '' },
        { id: 'store_type', type: 'text', label: 'Store Category', isRequired: false, options: '' },
    ]},
    facilities: { name: 'Facilities', fields: []},
};


const sanitizeLabelToKey = (label) => {
    return label
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '') 
        .trim()
        .replace(/\s+/g, '_'); 
};


const keyToFieldId = (sanitizedKey, fields) => {
    return fields.find(field => sanitizeLabelToKey(field.label) === sanitizedKey)?.id || sanitizedKey;
}


const DynamicAssetForm = ({ 
    formName, 
    activeCategoryFields, 
    formData, 
    setFormData, 
    onValidationSuccess, 
    isEditing, 
    onUpdate,  
    onDelete,  
    markerId,  
    allCategories 
}) => {
    
    if (!activeCategoryFields) {
        return <p className="text-red-500 font-bold">Error: Field configuration is missing.</p>;
    }

    const handleSubmit = (e) => {
        e.preventDefault();
        
        
        const isDynamicFieldsValid = activeCategoryFields.every(field => 
            !field.isRequired || (formData[field.id] && String(formData[field.id]).trim() !== '')
        );

        
        const isLocationValid = formData.latitude !== null && formData.longitude !== null;


        if (!isDynamicFieldsValid) {
            console.warn("Form validation failed. Check required fields.");
            alert("Please fill out all required fields.");
            return;
        }
        
        if (!isLocationValid) {
            console.warn("Location validation failed. Please click on the map.");
            alert("Please click on the map to select a location.");
            return;
        }

        
        
        
        const finalSubmissionData = {
            latitude: formData.latitude,
            longitude: formData.longitude,
            assetType: formName,
            details: {}
        };
        
        
        activeCategoryFields.forEach(field => {
            if (formData[field.id] !== undefined && formData[field.id] !== null) {
                const submissionKey = sanitizeLabelToKey(field.label);
                finalSubmissionData.details[submissionKey] = formData[field.id];
            }
        });

        if (isEditing) {
            console.log(`Attempting to update marker ${markerId}.`);
            onUpdate(markerId, finalSubmissionData); 
        } else {
            console.log("Attempting to create new asset.");
            onValidationSuccess(formName, finalSubmissionData); 
        }
    };

    
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-gray-700 font-semibold text-lg mt-4 border-b pb-2">
                Data Fields for: **{formName}**
            </p>
            {activeCategoryFields.length === 0 ? (
                <p className="text-gray-500 italic text-sm pt-2">No fields configured for this asset type.</p>
            ) : (
                activeCategoryFields.map(field => (
                    <div key={field.id} className="flex flex-col space-y-1">
                        <label htmlFor={field.id} className="text-sm font-medium text-gray-700">
                            {field.label} {field.isRequired && <span className="text-red-500">*</span>}
                        </label>
                        {field.type === 'select' ? (
                            <select
                                id={field.id} 
                                required={field.isRequired}
                                value={formData[field.id] || ''}
                                onChange={(e) => setFormData(prev => ({ ...prev, [field.id]: e.target.value }))}
                                className="p-2 border border-gray-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
                            >
                                <option value="">Select an option</option>
                                
                                {field.options.split(',').filter(o => o.trim()).map(option => (
                                    <option key={option} value={option.trim()}>{option.trim()}</option>
                                ))}
                            </select>
                        ) : (
                            <input 
                                id={field.id} 
                                type={field.type} 
                                required={field.isRequired}
                                value={formData[field.id] || ''}
                                onChange={(e) => setFormData(prev => ({ ...prev, [field.id]: e.target.value }))}
                                className="p-2 border border-gray-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        )}
                    </div>
                ))
            )}

            <div className="form-info p-3 border-l-4 rounded-md" 
                 style={{ 
                     marginBottom: '15px', 
                     backgroundColor: formData.latitude ? '#e6ffe6' : '#fff3cd', 
                     borderColor: formData.latitude ? '#28a745' : '#ffc107',
                     color: formData.latitude ? '#155724' : '#856404' 
                 }}>
                <p style={{ fontWeight: 'bold' }}>Location:</p>
                {formData.latitude ? (
                    <>
                        Lat: **{formData.latitude.toFixed(6)}** | Lng: **{formData.longitude.toFixed(6)}**
                        <p style={{ margin: '5px 0 0 0', fontSize: '0.8em' }}>
                            {isEditing ? 'Drag marker on map to quickly update location.' : 'Ready to save at this location.'}
                        </p>
                    </>
                ) : (
                    <p style={{ margin: 0, color: '#856404' }}>Click map to select location.</p>
                )}
            </div>
            
            <div className="pt-4 border-t mt-4 flex space-x-4">
                {isEditing ? (
                    <>
                        <button 
                            disabled={!formData.latitude}
                            type="submit" 
                            className="w-2/3 py-3 bg-green-600 text-white font-bold rounded-xl shadow-md transition duration-150 
                            disabled:bg-gray-400 disabled:cursor-not-allowed hover:bg-green-700 flex items-center justify-center"
                        >
                            <Edit size={20} className="mr-2"/> Update Asset
                        </button>
                        <button 
                            type="button" 
                            onClick={() => onDelete(markerId)}
                            className="w-1/3 py-3 bg-red-600 text-white font-bold rounded-xl shadow-md transition duration-150 hover:bg-red-700 flex items-center justify-center"
                        >
                           <Trash2 size={20} className="mr-1"/> Delete
                        </button>
                    </>
                ) : (
                    <button 
                        disabled={!formData.latitude}
                        type="submit" 
                        className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-md transition duration-150 
                        disabled:bg-gray-400 disabled:cursor-not-allowed hover:bg-indigo-700"
                    >
                        Submit New Asset
                    </button>
                )}
            </div>
        </form>
    );
};




const Sidebar = ({ isOpen, formData, setFormData, onSubmit, onUpdate, onDelete, onClose, editingMarker }) => { 
    
    const [categories, setCategories] = useState({});
    const [formType, setFormType] = useState('');
    const [isLoading, setIsLoading] = useState(false); 
    const [apiStatusMessage, setApiStatusMessage] = useState('Awaiting sidebar activation...');
        console.log("editingMarker",editingMarker)
    const isEditing = !!editingMarker;
    const categoryKeys = Object.keys(categories);
    
    
    const findKeyByName = (name, cats) => {
        const lowerName = name?.toLowerCase();
        for (const key in cats) {
            if (cats[key].name.toLowerCase() === lowerName) return key;
        }
        return '';
    };

    const fetchConfiguration = useCallback(async () => {
        setIsLoading(true);
        setApiStatusMessage('Fetching data from API...');
        let loadedCategories = {};

        if (API_URL) {
            
            try {
                const response = await fetch(API_URL, { method: 'GET' });

                if (!response.ok) {
                    throw new Error(`Failed to fetch configuration. Status: ${response.status}`);
                }

                const responseBody = await response.json();
                const data = responseBody.data; 
               
                if (typeof data !== 'object' || data === null || Object.keys(data).length === 0) {
                     throw new Error("API returned empty, null, or non-object data in the 'data' field.");
                }

                const isValidStructure = Object.values(data).every(
                    cat => typeof cat === 'object' && cat !== null && Array.isArray(cat.fields)
                );

                if (!isValidStructure) {
                    throw new Error("Data structure invalid. Categories must contain a 'fields' array.");
                }

                loadedCategories = data; 
                setApiStatusMessage('Configuration loaded successfully from API.');

            } catch (error) {on
                console.error('API Fetch Error:', error);
                const errorMessage = error.message.includes("fetch") 
                    ? `Error: Could not connect to API at ${API_URL}. (Network/CORS issue?) Falling back to default data.`
                    : `Error: ${error.message}. Falling back to default data.`;

                setApiStatusMessage(errorMessage);
                loadedCategories = INITIAL_CATEGORIES;
            }
        } else {
            await new Promise(resolve => setTimeout(resolve, 500)); 
            loadedCategories = INITIAL_CATEGORIES;
            setApiStatusMessage('Local configuration loaded successfully.');
        }
        
        setCategories(loadedCategories);
        
        
        let initialFormKey;
        if (isEditing && editingMarker.type?.assetType) {
            initialFormKey = findKeyByName(editingMarker.type.assetType, loadedCategories);
        }
        
        
        if (!initialFormKey && Object.keys(loadedCategories).length > 0) {
            initialFormKey = Object.keys(loadedCategories)[0];
        } else if (!initialFormKey) {
            initialFormKey = '';
        }
        
        setFormType(initialFormKey);
        
        setIsLoading(false);
    }, [isEditing, editingMarker]);


    useEffect(() => {
        if (isOpen) {
            fetchConfiguration();
        } else {
            
            setApiStatusMessage('Awaiting sidebar activation...');
            setFormType('');
            setCategories({});
        }
    }, [isOpen, fetchConfiguration]);
    
    
    
    useEffect(() => {
        if (isEditing && formType && categories[formType] && editingMarker && editingMarker.details) {
            
            const activeCategoryFields = categories[formType].fields;
            const markerDetails = editingMarker.details;
            
            const prePopulatedFields = {};
            
           
            Object.keys(markerDetails).forEach(sanitizedKey => {
                const fieldId = keyToFieldId(sanitizedKey, activeCategoryFields);
                
                if (fieldId) {
                    prePopulatedFields[fieldId] = markerDetails[sanitizedKey];
                }
            });
            
            
            setFormData(prev => ({
                ...prev,
                ...prePopulatedFields,
            }));
            
            console.log("Sidebar: Pre-populated form data for editing:", { ...prePopulatedFields, latitude: editingMarker.latitude, longitude: editingMarker.longitude });
            
        } else if (!isEditing) {
            
             setFormData(prev => ({ 
                latitude: prev.latitude, 
                longitude: prev.longitude 
            })); 
        }
        
    }, [isEditing, formType, editingMarker, categories, setFormData]); 

    
    const handleFormTypeChange = (e) => {
        const newFormType = e.target.value;
        
        setFormData(prev => ({
            latitude: prev.latitude, 
            longitude: prev.longitude 
        })); 
        setFormType(newFormType);
    };

    const renderForm = () => {
        if (isLoading || formType === '') {
            return (
                <div className="flex items-center justify-center p-8 text-gray-500">
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    <span>Loading Form Configuration...</span>
                </div>
            );
        }

        const activeCategory = categories[formType];
        if (!activeCategory || !activeCategory.fields || !Array.isArray(activeCategory.fields)) {
            return <p className="text-gray-500 italic p-4 text-center">No fields configured or category not found.</p>;
        }
        
        return (
            <DynamicAssetForm 
                activeCategoryFields={activeCategory.fields}
                formName={activeCategory.name}
                formData={formData} 
                setFormData={setFormData}
                onValidationSuccess={onSubmit} 
                allCategories={categories}
                isEditing={isEditing}
                onUpdate={onUpdate}
                onDelete={onDelete}
                markerId={editingMarker?.id}
            />
        );
    };
   
    const isError = apiStatusMessage.includes('Error');
    const statusIcon = isError ? <CloudOff size={16} className="text-red-500" /> : <Zap size={16} className="text-green-500" />;

    const sidebarClasses = `fixed top-0 right-0 h-full w-full sm:w-96 bg-white shadow-2xl z-50 
                            transform transition-transform duration-300 ease-in-out 
                            ${isOpen ? 'translate-x-0' : 'translate-x-full'}`;
                            
    const title = isEditing 
        ? `Edit Asset: ${editingMarker.name || 'Untitled'}`
        : 'Create New Asset';

    return (
        <div 
            className={sidebarClasses}
            aria-modal="true"
            role="dialog"
        >
            
            {isOpen && (
                <div 
                    className="fixed inset-0 bg-black opacity-30 z-40" 
                    onClick={onClose}
                    aria-label="Close sidebar"
                ></div>
            )}
            
            <div className="relative h-full overflow-y-auto bg-gray-50 z-50 p-6 sm:p-8"> 
                
            
                <button 
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 text-gray-500 hover:text-gray-800 transition duration-150 rounded-full hover:bg-gray-200"
                    aria-label="Close sidebar"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
                
                
                <h2 className="text-3xl font-bold text-indigo-700 mb-6 border-b pb-2">{title}</h2>

                <div className="mb-6 p-3 rounded-xl text-sm font-medium bg-gray-100 border border-gray-200">
                    <p className="flex items-center space-x-2 text-gray-700">
                        {statusIcon}
                        <span className={isError ? 'text-red-600' : 'text-gray-700'}>
                            {apiStatusMessage}
                        </span>
                    </p>
                </div>
                
                
                <h3 className="text-lg font-semibold text-gray-700 mb-2">Asset Type:</h3>
                
                <select 
                    value={formType}
                    onChange={handleFormTypeChange}
                    
                    disabled={isLoading || isEditing || categoryKeys.length === 0}
                    className="w-full py-3 px-4 text-base font-medium bg-white border border-gray-300 rounded-xl shadow-sm appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-800 mb-6 disabled:opacity-50"
                >
                    {isLoading && <option value="">Loading...</option>}
                    {!isLoading && categoryKeys.length === 0 && (
                        <option value="">No Categories Available</option>
                    )}
                    {categoryKeys.map(key => (
                        <option key={key} value={key}>
                            {categories[key].name} {isEditing && key === formType && '(Type Locked)'}
                        </option>
                    ))}
                </select>
                
                
                <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 mb-10">
                    {renderForm()}
                </div>
            </div>
        </div>
    );
};

export default Sidebar;