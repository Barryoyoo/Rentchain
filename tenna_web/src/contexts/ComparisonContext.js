import React, { createContext, useContext, useState, useCallback } from 'react';
import { toast } from 'sonner';

const ComparisonContext = createContext(null);

export const useComparison = () => {
  const context = useContext(ComparisonContext);
  if (!context) throw new Error('useComparison must be used within ComparisonProvider');
  return context;
};

export const ComparisonProvider = ({ children }) => {
  const [comparedProperties, setComparedProperties] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const toggleCompare = useCallback((property) => {
    if (!property) return;
    const propertyId = property.property_id || property.id;
    
    setComparedProperties((prev) => {
      const exists = prev.some(p => (p.property_id || p.id) === propertyId);
      if (exists) {
        toast.info(`Removed ${property.title} from comparison`);
        return prev.filter(p => (p.property_id || p.id) !== propertyId);
      }
      if (prev.length >= 4) {
        toast.warning('You can compare up to 4 properties at once.');
        return prev;
      }
      toast.success(`Added ${property.title} to comparison`);
      return [...prev, property];
    });
  }, []);

  const removeProperty = useCallback((propertyId) => {
    setComparedProperties(prev => prev.filter(p => (p.property_id || p.id) !== propertyId));
  }, []);

  const clearComparison = useCallback(() => {
    setComparedProperties([]);
  }, []);

  const isCompared = useCallback((propertyId) => {
    return comparedProperties.some(p => (p.property_id || p.id) === propertyId);
  }, [comparedProperties]);

  return (
    <ComparisonContext.Provider value={{
      comparedProperties,
      toggleCompare,
      removeProperty,
      clearComparison,
      isCompared,
      isModalOpen,
      setIsModalOpen
    }}>
      {children}
    </ComparisonContext.Provider>
  );
};
