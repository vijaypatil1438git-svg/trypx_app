import React, { useState, useCallback, useEffect } from 'react';
import { Trash2, CheckSquare, Mail, Type, Hash, ListOrdered, ChevronDown, Save, Loader2, RefreshCcw, WifiOff } from 'lucide-react';

const BASE_API_URL = import.meta.env.VITE_BASE_API_URL

const API_URL = `${BASE_API_URL}/api/forms/config`;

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
  facilities: { name: 'Facilities', fields: [
    { id: 'f1', type: 'text', label: 'Field 1', isRequired: false, options: '' },
    { id: 'f2', type: 'text', label: 'Field 2', isRequired: false, options: '' },
    { id: 'f3', type: 'text', label: 'Field 3', isRequired: false, options: '' },
    { id: 'f4', type: 'text', label: 'Field 4', isRequired: false, options: '' },
    { id: 'f5', type: 'text', label: 'Field 5', isRequired: false, options: '' },
    { id: 'f6', type: 'text', label: 'Field 6 (Scroll Test)', isRequired: false, options: '' },
  ]},
};

const FIELD_TYPES = [
  { id: 'text', label: 'Text Input', icon: Type },
  { id: 'email', label: 'Email Input', icon: Mail },
  { id: 'number', label: 'Number Input', icon: Hash },
  { id: 'checkbox', label: 'Checkbox', icon: CheckSquare },
  { id: 'select', label: 'Select Dropdown', icon: ListOrdered },
];

// =========================================================================
// --- FIELD CONFIGURATOR ---
// =========================================================================

const FieldConfigurator = React.memo(({ field, handleUpdateFieldConfig, handleRemoveField }) => {
    const [localLabel, setLocalLabel] = useState(field.label); 
    const [localOptions, setLocalOptions] = useState(field.options || '');
    const isSelect = field.type === 'select';

    useEffect(() => {
        setLocalLabel(field.label);
        setLocalOptions(field.options || '');
    }, [field.label, field.options]); 

    const handleLabelBlur = () => {
        if (localLabel !== field.label) {
            handleUpdateFieldConfig(field.id, 'label', localLabel);
        }
    };
    
    const handleOptionsBlur = () => {
        if (localOptions !== field.options) {
            // Note: Trimming is good practice for select options
            handleUpdateFieldConfig(field.id, 'options', localOptions.split(',').map(s => s.trim()).join(','));
        }
    };

    return (
      <div className="flex flex-col space-y-2 w-full">
        {/* Label and Required Toggle */}
        <div className="flex items-center space-x-3 text-sm flex-wrap">
          <input
            type="text"
            value={localLabel} 
            onChange={(e) => setLocalLabel(e.target.value)} 
            onBlur={handleLabelBlur} 
            className="p-1 border border-indigo-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 w-40 text-gray-800 font-medium"
            aria-label={`Edit label for ${field.type} field`}
          />
          <label className="flex items-center space-x-1 cursor-pointer">
            <input
              type="checkbox"
              checked={field.isRequired}
              onChange={(e) => handleUpdateFieldConfig(field.id, 'isRequired', e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-gray-600 font-medium">Required</span>
          </label>
        </div>

        {/* Options Editor (Only for Select type) */}
        {isSelect && (
          <div className="mt-2 text-xs">
            <label className="block font-semibold text-gray-700">Dropdown Options (Comma-separated)</label>
            <input
              type="text"
              value={localOptions}
              onChange={(e) => setLocalOptions(e.target.value)}
              onBlur={handleOptionsBlur}
              className="mt-1 p-1 w-full border border-indigo-200 rounded-lg text-sm"
              placeholder="e.g., Option A, Option B, Option C"
            />
          </div>
        )}

        {/* Remove Button */}
        <div className="flex justify-end">
          <button
            onClick={() => handleRemoveField(field.id)}
            className="flex items-center space-x-1 text-xs text-red-600 hover:text-white hover:bg-red-500 px-2 py-1 rounded-lg transition duration-150"
            aria-label={`Remove ${field.label}`}
          >
            <Trash2 size={14} />
            <span>Remove</span>
          </button>
        </div>
      </div>
    );
}); 


const DynamicFormBuilder = () => {
 
  // State for the configuration data
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  // State for the currently selected category
  const [activeCategoryId, setActiveCategoryId] = useState(Object.keys(INITIAL_CATEGORIES)[0] || 'service');
  
  // API loading and error states
  const [isApiLoading, setIsApiLoading] = useState(false);
  const [apiError, setApiError] = useState(API_URL ? null : "Local API calls skipped. Edit API_URL to enable."); 
  const [submissionMessage, setSubmissionMessage] = useState(null);
  
  // Derived state
  const activeCategory = categories[activeCategoryId];
  const activeCategoryFields = activeCategory?.fields || [];

  // State update helper
  const saveCategoriesLocally = useCallback((updatedCategories) => {
      setCategories(updatedCategories); 
  }, []); 

  // --- API Functions ---

  /**
   * Performs a GET request to load the current configuration from the API.
   */
  const fetchConfiguration = useCallback(async () => {
    setIsApiLoading(true);
    setApiError(API_URL ? null : "Local API calls skipped. Edit API_URL to enable.");
    setSubmissionMessage('Fetching configuration...');
    
    if (!API_URL) {
      // Simulation/Fallback
      await new Promise(resolve => setTimeout(resolve, 500)); 
      
      const fetchedCategories = { ...INITIAL_CATEGORIES }; // Start fresh
      setCategories(fetchedCategories);
      
      if (!fetchedCategories[activeCategoryId]) {
          const firstKey = Object.keys(fetchedCategories)[0];
          setActiveCategoryId(firstKey || 'service');
      }

      setSubmissionMessage('Configuration loaded successfully (Local Simulation).');
      setIsApiLoading(false);
      setTimeout(() => setSubmissionMessage(null), 5000);
      return;
    }

    // Original API call logic (only runs if API_URL is defined)
    try {
      // setSubmissionMessage('Fetching configuration from API...');
      // const response = await fetch(API_URL, { method: 'GET' });

      // if (!response.ok) {
      //   throw new Error(`Failed to fetch configuration. Status: ${response.status}`);
      // }

      // const data = await response.json();
      
      // // Ensure the fetched data is a valid structure before setting it
      // if (typeof data === 'object' && data !== null) {
      //     setCategories(data);
          
      //     // Check if the current active category ID still exists in the fetched data
      //     if (!data[activeCategoryId]) {
      //         const firstKey = Object.keys(data)[0];
      //         if (firstKey) setActiveCategoryId(firstKey);
      //     }
      // } else {
      //    throw new Error("API returned invalid data structure.");
      // }

      // setSubmissionMessage('Configuration loaded successfully from API.');

    } catch (error) {
      console.error('API Fetch Error:', error);
      setApiError(error.message);
      setSubmissionMessage(`Error loading configuration: ${error.message}`);
      // Fallback to local default state if API fails
      setCategories(INITIAL_CATEGORIES); 
    } finally {
      setIsApiLoading(false);
      setTimeout(() => setSubmissionMessage(null), 5000);
    }
  }, [activeCategoryId]);


  /**
   * Performs a POST request to save the current configuration to the API.
   */
  const saveConfiguration = useCallback(async () => {
    setIsApiLoading(true);
    setApiError(API_URL ? null : "Local API calls skipped. Edit API_URL to enable.");
    setSubmissionMessage('Saving configuration...');

    if (!API_URL) {
      // Simulation/Fallback
      await new Promise(resolve => setTimeout(resolve, 500)); 
      setSubmissionMessage('Configuration saved successfully! (Local Simulation)');
      setIsApiLoading(false);
      setTimeout(() => setSubmissionMessage(null), 5000);
      return;
    }
    
    // Original API call logic (only runs if API_URL is defined)
    try {
      console.log("Saving configuration to API:", API_URL);
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(categories), // Send the entire categories map
      });

      if (!response.ok) {
        // Try to parse error message from server
        const errorText = await response.text();
        let errorMessage = `Failed to save configuration. Status: ${response.status}.`;
        try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.message || errorMessage;
        } catch {
            errorMessage = `${errorMessage} Server response: ${errorText.substring(0, 100)}...`;
        }
        throw new Error(errorMessage);
      }

      const result = await response.json().catch(() => ({ message: 'Save successful (No content response).' }));
      setSubmissionMessage(`Configuration saved successfully! Server message: ${result.message || 'Data Posted.'}`);

    } catch (error) {
      console.error('API Save Error:', error);
      setApiError(error.message);
      setSubmissionMessage(`Error saving configuration: ${error.message}`);
    } finally {
      setIsApiLoading(false);
      setTimeout(() => setSubmissionMessage(null), 5000);
    }
  }, [categories]);

  // --- Effects and Handlers ---
  
  // Load configuration on component mount (UNCOMMENTED)
  useEffect(() => {
    fetchConfiguration();
  }, [fetchConfiguration]); 

  // Handler for the Save button (now triggers API save)
  const handleSaveConfig = () => {
    saveConfiguration();
  };
  
  // Handler for the Refresh button
  const handleRefreshConfig = () => {
    fetchConfiguration();
  };

  const handleUpdateFieldConfig = useCallback((id, key, value) => {
    const newFields = activeCategoryFields.map(field =>
      field.id === id ? { ...field, [key]: value } : field
    );
    const updatedCategories = {
      ...categories,
      [activeCategoryId]: { ...activeCategory, fields: newFields }
    };
    saveCategoriesLocally(updatedCategories); 
    setSubmissionMessage(null);
  }, [categories, activeCategoryId, activeCategory, activeCategoryFields, saveCategoriesLocally]);


  const handleAddField = (type) => {
    const typeDef = FIELD_TYPES.find(f => f.id === type);
    const newField = {
      id: `${activeCategoryId}_field_${Date.now()}`,
      type: type,
      label: `${typeDef.label} ${activeCategoryFields.length + 1}`,
      isRequired: false,
      options: type === 'select' ? 'Option 1, Option 2, Option 3' : '',
    };

    const newFields = [...activeCategoryFields, newField];
    const updatedCategories = {
      ...categories,
      [activeCategoryId]: { ...activeCategory, fields: newFields }
    };

    saveCategoriesLocally(updatedCategories); 
    setSubmissionMessage(null);
  };

  const handleRemoveField = (id) => {
    const newFields = activeCategoryFields.filter(field => field.id !== id);
    const updatedCategories = {
      ...categories,
      [activeCategoryId]: { ...activeCategory, fields: newFields }
    };

    saveCategoriesLocally(updatedCategories); 
    setSubmissionMessage(null);
  };

  // --- UI RENDERERS ---

  if (isApiLoading && !activeCategory) {
    return (
        <div className="flex items-center justify-center bg-gray-50 h-screen">
            <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
            <p className="ml-3 text-lg text-gray-600">Loading Configuration...</p>
        </div>
    );
  }

  return (
    // FIX: Replaced 'p-4 sm:p-8 w-full' with 'w-full min-h-screen' to guarantee 
    // the outer container fills the viewport height, ensuring the fixed bar 
    // anchors correctly to the bottom of the screen when content is short.
    <div className="bg-gray-50 font-['Inter'] w-full min-h-screen pb-24">
      
      {/* Custom CSS for Scrollbar */}
      <style>{`
        /* Custom Scrollbar Styles for the Field List */
        .field-list-scroll::-webkit-scrollbar {
            width: 8px;
        }
        .field-list-scroll::-webkit-scrollbar-track {
            background: #f1f1f1;
            border-radius: 10px;
        }
        .field-list-scroll::-webkit-scrollbar-thumb {
            background: #a5b4fc; /* Tailwind indigo-300 */
            border-radius: 10px;
        }
        .field-list-scroll::-webkit-scrollbar-thumb:hover {
            background: #818cf8; /* Tailwind indigo-400 */
        }
      `}</style>

      {/* New Inner Content Wrapper to apply padding and max-width for centering */}
      <div className="p-4 sm:p-8 max-w-4xl mx-auto">
        <h1 className="text-4xl font-extrabold text-indigo-800 mb-6 text-center">
          Services Form Configuration Panel 🛠️
        </h1>

        {/* Status and Error Messages */}
        {submissionMessage && (
            <div className={`p-3 mb-4 rounded-xl text-sm font-medium ${apiError && apiError !== "Local API calls skipped. Edit API_URL to enable." ? 'bg-red-100 text-red-700 border border-red-300' : 'bg-green-100 text-green-700 border border-green-300'}`}>
                {submissionMessage}
            </div>
        )}
        
        {apiError && apiError.includes("skipped") && (
            <div className="p-4 mb-4 flex items-center space-x-2 bg-yellow-50 border border-yellow-300 text-yellow-700 rounded-xl">
                <WifiOff className="w-5 h-5" />
                <span>API Simulation Active: {apiError}</span>
            </div>
        )}
        
        {apiError && !apiError.includes("skipped") && (
            <div className="p-4 mb-4 flex items-center space-x-2 bg-red-50 border border-red-300 text-red-700 rounded-xl">
                <WifiOff className="w-5 h-5" />
                <span>Connection Error: {apiError}.</span>
            </div>
        )}

        {/* Category Selector */}
        <div className="flex justify-center mb-8">
            <div className="relative w-full max-w-sm">
                <label htmlFor="category-select" className="sr-only">Select Category</label>
                <select
                    id="category-select"
                    value={activeCategoryId}
                    onChange={(e) => {
                        setActiveCategoryId(e.target.value);
                        setSubmissionMessage(null);
                    }}
                    disabled={isApiLoading}
                    className="w-full py-3 pl-4 pr-10 text-lg font-semibold bg-white border border-indigo-300 rounded-xl shadow-md appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500 text-indigo-700 disabled:opacity-70"
                >
                    {Object.entries(categories).map(([id, category]) => (
                        <option key={id} value={id}>
                            {category.name}
                        </option>
                    ))}
                </select>
                <ChevronDown size={20} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-indigo-500 pointer-events-none" />
            </div>
        </div>
        
        
        <div className="bg-white shadow-xl rounded-2xl p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Configure '{activeCategory?.name}' Fields
            </h2>

            
            <div className="mb-6 border-b pb-4">
              <p className="text-md font-semibold text-gray-700 mb-3">Add New Field:</p>
              <div className="flex flex-wrap gap-2">
                {FIELD_TYPES.map((typeDef) => (
                  <button
                    key={typeDef.id}
                    onClick={() => handleAddField(typeDef.id)}
                    disabled={isApiLoading}
                    className="flex items-center space-x-2 px-3 py-2 text-sm bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium rounded-xl border border-indigo-200 transition duration-150 shadow-md disabled:opacity-50"
                    aria-label={`Add ${typeDef.label}`}
                  >
                    <typeDef.icon size={16} />
                    <span>{typeDef.label}</span>
                  </button>
                ))}
              </div>
            </div>

            
            <div className="mt-4">
              <h3 className="text-xl font-semibold text-gray-700 mb-4">
                {activeCategoryFields.length} Fields Defined
              </h3>
              
              {/* === START SCROLL CONTAINER === */}
              <div className="max-h-96 overflow-y-auto field-list-scroll pr-4">
                <div className="space-y-4">
                  {activeCategoryFields.length === 0 ? (
                    <p className="text-gray-500 italic p-4 bg-gray-50 rounded-xl text-center border border-gray-200">
                      Add fields to start collecting data for {activeCategory?.name}.
                    </p>
                  ) : (
                    activeCategoryFields.map((field) => (
                      <div key={field.id} className="p-3 bg-gray-50 border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition duration-200">
                        <FieldConfigurator 
                            field={field} 
                            handleUpdateFieldConfig={handleUpdateFieldConfig}
                            handleRemoveField={handleRemoveField}
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>
              {/* === END SCROLL CONTAINER === */}
            </div>
          </div>
        </div>
      
      
      {/* Fixed Action Bar for Save and Refresh */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-2xl p-4">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
            
            <button
                type="button"
                onClick={handleRefreshConfig}
                disabled={isApiLoading}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-gray-200 text-gray-700 font-bold rounded-xl shadow-lg hover:bg-gray-300 transition duration-200 focus:outline-none focus:ring-4 focus:ring-gray-400 focus:ring-opacity-50 disabled:opacity-50"
            >
                <RefreshCcw size={20} className={isApiLoading ? 'animate-spin' : ''} />
                <span>Refresh Config (GET)</span>
            </button>
            
            <button
                type="button"
                onClick={handleSaveConfig}
                disabled={isApiLoading}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-green-600 text-white font-bold rounded-xl shadow-lg hover:bg-green-700 transition duration-200 focus:outline-none focus:ring-4 focus:ring-green-500 focus:ring-opacity-50 disabled:opacity-50"
            >
                {isApiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save size={20} />}
                <span>{isApiLoading ? 'Saving...' : 'Save Configuration (POST)'}</span>
            </button>
            
        </div>
      </div>
      
    </div>
  );
};

export default DynamicFormBuilder;