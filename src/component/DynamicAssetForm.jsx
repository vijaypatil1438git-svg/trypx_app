import React, { useCallback, useState, useEffect } from 'react';
import { Type, Mail, Hash, CheckSquare, ListOrdered, ChevronDown } from 'lucide-react';

const FIELD_TYPES = [
    { id: 'text', label: 'Text Input', icon: Type },
    { id: 'email', label: 'Email Input', icon: Mail },
    { id: 'number', label: 'Number Input', icon: Hash },
    { id: 'checkbox', label: 'Checkbox', icon: CheckSquare },
    { id: 'select', label: 'Select Dropdown', icon: ListOrdered },
];


const validateForm = (fields, data) => {
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    fields.forEach(field => {
        const value = data[field.id];
        const stringValue = String(value || '').trim();

        if (field.isRequired) {
            if (field.type === 'checkbox') {
                if (value !== true) {
                    errors[field.id] = `${field.label} must be checked.`;
                }
            } else if (stringValue === '' || value === undefined || value === null) {
                errors[field.id] = `${field.label} is required.`;
            }
        }

        if (stringValue !== '') {
            if (field.type === 'email' && !emailRegex.test(stringValue)) {
                errors[field.id] = `Please enter a valid email address.`;
            }

            if (field.type === 'number' && isNaN(Number(stringValue))) {
                errors[field.id] = `Value must be a valid number.`;
            }
        }
    });
    return errors;
};


const RenderedFormInput = React.memo(({ field, value, error, handleChange }) => {
    const Icon = FIELD_TYPES.find(f => f.id === field.type)?.icon || Type;

    const commonProps = {
        id: field.id,
        name: field.id,
        onChange: handleChange, 
        className: `w-full p-2 border ${error ? 'border-red-500' : 'border-gray-300'} rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 text-gray-700`,
    };
    const isInputType = field.type !== 'checkbox';

    const renderInput = () => {
        switch (field.type) {
            case 'checkbox':
                return (
                    <div className="flex items-center space-x-2">
                      <input
                        {...commonProps}
                        type="checkbox"
                        checked={value === true}
                        className="h-5 w-5 rounded text-indigo-600 border-gray-300 focus:ring-indigo-500 cursor-pointer"
                      />
                      <label htmlFor={field.id} className="text-base font-medium text-gray-700 cursor-pointer select-none">
                        {field.label} {field.isRequired && <span className="text-red-500">*</span>}
                      </label>
                    </div>
                  );

            case 'select':{
                const options = field.options ? field.options.split(',').map(s => s.trim()).filter(s => s) : [];
                return (
                    <div className="relative">
                        <select
                            {...commonProps}
                            value={value || ''}
                            className={`${commonProps.className} appearance-none pr-10`}
                            style={{ paddingLeft: '2.5rem' }}
                        >
                            <option value="" disabled>Select {field.label}</option>
                            {options.map((option) => (
                                <option key={option} value={option}>{option}</option>
                            ))}
                        </select>
                        <ChevronDown size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none" />
                    </div>
                );
            }
            case 'text':
            case 'email':
            case 'number':
            default:
                return (
                    <input
                        {...commonProps}
                        type={field.type}
                        value={value || ''}
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                        style={{ paddingLeft: '2.5rem' }}
                    />
                );
        }
    };

    return (
        <div className="mb-4">
            {isInputType && field.type !== 'select' && (
                <label htmlFor={field.id} className="block text-sm font-medium text-gray-700 mb-1">
                    {field.label} {field.isRequired && <span className="text-red-500">*</span>}
                </label>
            )}
            <div className="relative">
                {isInputType && (field.type !== 'select') && ( 
                    <Icon size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
                )}
                {renderInput()}
            </div>
            {error && (
                <p className="mt-1 text-sm text-red-600 font-medium">{error}</p>
            )}
        </div>
    );
});



export const DynamicAssetForm = ({ 
    activeCategoryFields, 
    formName, 
    formData, 
    setFormData, 
    onValidationSuccess,
    latitude, 
    longitude,
}) => {
    const [formErrors, setFormErrors] = useState({});
    const [submissionMessage, setSubmissionMessage] = useState(null);

   
    useEffect(() => {
        setFormErrors({});
        setSubmissionMessage(null);
    }, [formData, activeCategoryFields]);


    
    const handleChange = useCallback((e) => {
        const { name, value, type, checked } = e.target;
        const newValue = type === 'checkbox' ? checked : value;

        setFormData(prev => ({
            ...prev,
            [name]: newValue,
        }));

        
        if (formErrors[name]) {
            setFormErrors(prev => {
                const { [name]: removed, ...rest } = prev;
                return rest;
            });
        }
        setSubmissionMessage(null);
    }, [formErrors, setFormData]); 


    const handleSubmit = (e) => {
        e.preventDefault();
        console.log('Submitting form with data:',formName);
        
        const currentData = { ...formData, latitude, longitude, };
        
        const errors = validateForm(activeCategoryFields, currentData);
        
        
        if (!latitude) {
            errors.location = "Location must be selected on the map.";
        }
        setFormErrors(errors);

        if (Object.keys(errors).length === 0) {
            const submissionData = activeCategoryFields.reduce((acc, field) => {
                if (currentData[field.id] !== undefined) {
                    acc[field.label] = currentData[field.id];
                }
                return acc;
            }, {});
            
            submissionData.Latitude = latitude.toFixed(6);
            submissionData.Longitude = longitude.toFixed(6);
            submissionData['assetType'] = formName;
            console.log('Form validated successfully. Submission data:', submissionData);
            

            onValidationSuccess(formName, submissionData);
            setSubmissionMessage(`Form validated and ready for submission!`);
            
        } else {
            setSubmissionMessage('Please fix the errors above before saving.');
        }
    };

    const isSubmitDisabled = !latitude || Object.keys(formErrors).length > 0;

    return (
        <form className="form-section" onSubmit={handleSubmit}>
            <h4 className="form-title driver-color">{formName} Details</h4>
            
            
            {activeCategoryFields.map((field) => (
                <RenderedFormInput
                    key={field.id}
                    field={field}
                    value={formData[field.id]}
                    error={formErrors[field.id]}
                    handleChange={handleChange} 
                />
            ))}
            
            
            <div className="form-info" style={{ marginBottom: '15px', color: latitude ? '#155724' : '#856404' }}>
                <p style={{ fontWeight: 'bold' }}>Location:</p>
                {latitude ? (
                    <>
                        Lat: {latitude.toFixed(6)} | Lng: {longitude.toFixed(6)}
                        {formErrors.location && <p className="mt-1 text-sm text-red-600 font-medium">({formErrors.location})</p>}
                        <p style={{ margin: '5px 0 0 0', fontSize: '0.8em' }}>Ready to save at this location.</p>
                    </>
                ) : (
                    <p style={{ margin: 0, color: '#856404' }}>Click map to select location.</p>
                )}
            </div>
            {formErrors.location && <p className="mt-1 text-sm text-red-600 font-medium">{formErrors.location}</p>}

            
            {submissionMessage && (
                <div className={`p-2 rounded font-semibold text-center text-sm ${
                    submissionMessage.includes('Successfully') || submissionMessage.includes('validated')
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                }`}>
                    {submissionMessage}
                </div>
            )}
            
            <button type="submit" className="form-button driver-button" disabled={isSubmitDisabled}>
                Save {formName} Asset
            </button>
        </form>
    );
};