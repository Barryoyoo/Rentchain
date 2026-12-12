import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { propertiesAPI, filesAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Checkbox } from '../../../components/ui/checkbox';
import { 
  Plus, 
  Trash, 
  ArrowLeft, 
  Buildings, 
  FileArrowUp, 
  FilePdf, 
  CheckCircle,
  Warning
} from '@phosphor-icons/react';
import { toast } from 'sonner';

const AMENITIES = [
  { id: 'parking', label: 'Parking' },
  { id: 'security', label: '24/7 Security' },
  { id: 'gym', label: 'Gym' },
  { id: 'swimming_pool', label: 'Swimming Pool' },
  { id: 'elevator', label: 'Elevator' },
  { id: 'garden', label: 'Garden' },
  { id: 'fiber_internet', label: 'Fiber Internet' },
  { id: 'backup_power', label: 'Backup Power' },
  { id: 'water_tank', label: 'Water Tank' },
  { id: 'servant_quarters', label: 'Servant Quarters' },
];

const PropertyForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { isAdmin, isAgent, user } = useAuth();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [fetchingProperty, setFetchingProperty] = useState(isEditing);
  const [formData, setFormData] = useState({
    title: '',
    title_deed_number: '',
    location: '',
    property_type: 'residential',
    description: '',
    price: '',
    amenities: [],
    images: [''],
    rooms: [],
    water_billing_mode: 'fixed',
    water_meter_rate: '',
    default_charges: {
      water: '',
      electricity: '',
      service_charge: '',
      wifi: '',
      garbage: '',
      Security: '',
    },
    custom_value_properties: [],
    agreement_url: null,
    billing_frequency: '1',
    billing_date: '5',
    paybill_number: '',
    account_number: '',
    listing_type: 'rent',
    agent_name: '',
    agent_email: '',
    agent_phone: '',
  });
  const [uploading, setUploading] = useState(false);

  // Pre-populate agent contact from logged-in user
  useEffect(() => {
    if (user && !isEditing) {
      setFormData(prev => ({
        ...prev,
        agent_name: user.name || '',
        agent_email: user.email || '',
        agent_phone: user.phone_number || '',
      }));
    }
  }, [user, isEditing]);

  useEffect(() => {
    if (isEditing) {
      fetchProperty();
    }
  }, [id]);

  const fetchProperty = async () => {
    try {
      const response = await propertiesAPI.getById(id);
      const property = response.data;
      setFormData({
        title: property.title || '',
        title_deed_number: property.title_deed_number || '',
        location: property.location || '',
        property_type: property.property_type || 'residential',
        description: property.description || '',
        price: property.price?.toString() || '',
        amenities: property.amenities || [],
        images: property.images?.length > 0 ? property.images : [''],
        rooms: property.rooms || [],
        water_billing_mode: property.water_billing_mode || 'fixed',
        water_meter_rate: property.water_meter_rate || '',
        default_charges: property.default_charges || {
          water: '',
          electricity: '',
          service_charge: '',
          wifi: '',
          garbage: '',
          Security: ''
        },
        custom_value_properties: property.custom_value_properties || [],
        agreement_url: property.agreement_url || null,
        billing_frequency: property.billing_frequency?.toString() || '1',
        billing_date: property.billing_date?.toString() || '5',
        paybill_number: property.paybill_number || '',
        account_number: property.account_number || '',
        listing_type: property.listing_type || 'rent',
        agent_name: property.agent_name || user?.name || '',
        agent_email: property.agent_email || user?.email || '',
        agent_phone: property.agent_phone || user?.phone_number || '',
      });
    } catch (err) {
      toast.error('Failed to load property');
      navigate('/dashboard/properties');
    } finally {
      setFetchingProperty(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAmenityToggle = (amenityId) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenityId)
        ? prev.amenities.filter(a => a !== amenityId)
        : [...prev.amenities, amenityId]
    }));
  };

  const handleImageChange = (index, value) => {
    setFormData(prev => {
      const newImages = [...prev.images];
      newImages[index] = value;
      return { ...prev, images: newImages };
    });
  };

  const handleImageUpload = async (index, file) => {
    if (!file) return;

    try {
      toast.loading('Uploading image...', { id: `image-upload-${index}` });
      const response = await filesAPI.upload(file);
      setFormData(prev => {
        const newImages = [...prev.images];
        newImages[index] = response.data.url;
        return { ...prev, images: newImages };
      });
      toast.success('Image uploaded successfully', { id: `image-upload-${index}` });
    } catch (err) {
      toast.error('Failed to upload image', { id: `image-upload-${index}` });
      console.error(err);
    }
  };

  const addImageField = () => {
    setFormData(prev => ({ ...prev, images: [...prev.images, ''] }));
  };

  const removeImageField = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const addUnitsToFloor = (floorNum, count) => {
    const num = parseInt(count) || 0;
    if (num <= 0) return;
    
    setFormData(prev => {
      const totalCurrentUnits = prev.rooms.length;
      const newUnits = [...prev.rooms];
      for (let i = 0; i < num; i++) {
        const serialNum = totalCurrentUnits + i + 1;
        newUnits.push({
          room_number: `UNIT-${serialNum.toString().padStart(3, '0')}`,
          room_name: '',
          room_type: 'single',
          status: 'vacant',
          floor: floorNum,
          price: prev.price || 0,
          bedrooms: '1',
          bathrooms: 1,
          size_sqft: ''
        });
      }
      return { ...prev, rooms: newUnits };
    });
  };

  const handleRoomFieldChange = (index, field, value) => {
    setFormData(prev => {
      const newRooms = [...prev.rooms];
      newRooms[index] = { ...newRooms[index], [field]: value };
      return { ...prev, rooms: newRooms };
    });
  };

  const handleChargeChange = (charge, value) => {
    setFormData(prev => ({
      ...prev,
      default_charges: {
        ...prev.default_charges,
        [charge]: value
      }
    }));
  };

  const addCustomProperty = () => {
    setFormData(prev => ({
      ...prev,
      custom_value_properties: [...prev.custom_value_properties, { condition: '', value: '' }]
    }));
  };

  const handleCustomPropertyChange = (index, field, value) => {
    setFormData(prev => {
      const newProps = [...prev.custom_value_properties];
      newProps[index] = { ...newProps[index], [field]: value };
      return { ...prev, custom_value_properties: newProps };
    });
  };

  const removeCustomProperty = (index) => {
    setFormData(prev => ({
      ...prev,
      custom_value_properties: prev.custom_value_properties.filter((_, i) => i !== index)
    }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const response = await filesAPI.upload(file);
      setFormData(prev => ({ ...prev, agreement_url: response.data.url }));
      toast.success('Contract document uploaded successfully');
    } catch (err) {
      toast.error('Failed to upload contract document');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = {
        title: formData.title,
        title_deed_number: formData.title_deed_number,
        location: formData.location,
        property_type: formData.property_type,
        price: parseFloat(formData.price),
        description: formData.description || null,
        amenities: formData.amenities,
        images: formData.images.filter(img => img.trim() !== ''),
        rooms: formData.rooms || [],
        water_billing_mode: formData.water_billing_mode,
        water_meter_rate: formData.water_billing_mode === 'metered' ? (parseFloat(formData.water_meter_rate) || 0) : null,
        default_charges: {
          water: parseFloat(formData.default_charges.water) || 0,
          electricity: parseFloat(formData.default_charges.electricity) || 0,
          service_charge: parseFloat(formData.default_charges.service_charge) || 0,
          wifi: parseFloat(formData.default_charges.wifi) || 0,
          garbage: parseFloat(formData.default_charges.garbage) || 0,
          Security: parseFloat(formData.default_charges.Security) || 0
        },
        custom_value_properties: formData.custom_value_properties.filter(p => p.condition.trim() !== ''),
        agreement_url: formData.agreement_url,
        billing_frequency: parseInt(formData.billing_frequency) || 1,
        billing_date: parseInt(formData.billing_date) || 5,
        paybill_number: formData.paybill_number,
        account_number: formData.account_number,
        listing_type: formData.listing_type,
        agent_name: formData.agent_name,
        agent_email: formData.agent_email,
        agent_phone: formData.agent_phone,
      };

      if (isEditing) {
        await propertiesAPI.update(id, data);
        toast.success('Property updated successfully');
      } else {
        await propertiesAPI.create(data);
        toast.success('Property created successfully');
      }
      navigate('/dashboard/properties');
    } catch (err) {
      toast.error(err.response?.data?.detail || `Failed to ${isEditing ? 'update' : 'create'} property`);
    } finally {
      setLoading(false);
    }
  };

  if (fetchingProperty) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin && !isAgent) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <p className="text-text-secondary">You don't have permission to access this page.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 fade-in max-w-4xl" data-testid="property-form-page">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/dashboard/properties')}
        >
          <ArrowLeft size={20} />
        </Button>
        <div>
          <h1 className="text-2xl font-heading font-bold text-text-primary">
            {isEditing ? 'Edit Property' : 'Add New Property'}
          </h1>
          <p className="text-text-secondary mt-1">
            {isEditing ? 'Update property information' : 'Fill in the details to list a new property'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Property Title *</Label>
                <Input
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g., Modern 3BR Apartment in Kilimani"
                  required
                  className="bg-surface-alt border-border"
                  data-testid="property-title-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="listing_type">Listing Type *</Label>
                <Select
                  value={formData.listing_type}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, listing_type: v }))}
                >
                  <SelectTrigger className="bg-surface-alt border-border" data-testid="listing-type-select">
                    <SelectValue placeholder="Listing Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="rent">For Rent</SelectItem>
                    <SelectItem value="sale">For Sale / Buy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g., Kilimani, Nairobi"
                  required
                  className="bg-surface-alt border-border"
                  data-testid="property-location-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="property_type">Property Type *</Label>
                <Select
                  value={formData.property_type}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, property_type: v }))}
                >
                  <SelectTrigger className="bg-surface-alt border-border" data-testid="property-type-select">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="residential">Residential (General)</SelectItem>
                    <SelectItem value="apartment">Apartment</SelectItem>
                    <SelectItem value="house">House / Villa</SelectItem>
                    <SelectItem value="studio">Studio</SelectItem>
                    <SelectItem value="commercial">Commercial</SelectItem>
                    <SelectItem value="land">Land</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {(formData.listing_type === 'sale' || formData.property_type === 'land') && (
              <div className="space-y-2 animate-in fade-in duration-300">
                <Label htmlFor="title_deed_number">Title Deed Number *</Label>
                <Input
                  id="title_deed_number"
                  name="title_deed_number"
                  value={formData.title_deed_number}
                  onChange={handleChange}
                  placeholder="e.g., TD-NAI-2024-001"
                  required
                  disabled={isEditing}
                  className="bg-surface-alt border-border"
                  data-testid="property-deed-input"
                />
                {isEditing && (
                  <p className="text-xs text-text-secondary">Title deed cannot be changed after creation</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="price">Monthly Rent / Price (KES) *</Label>
              <Input
                id="price"
                name="price"
                type="number"
                value={formData.price}
                onChange={handleChange}
                placeholder="e.g., 85000"
                required
                min="0"
                className="bg-surface-alt border-border"
                data-testid="property-price-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe the property..."
                rows={4}
                className="bg-surface-alt border-border"
                data-testid="property-description-input"
              />
            </div>
          </CardContent>
        </Card>

        {/* Agent Contact Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Agent Contact Details</CardTitle>
            <CardDescription>Contact information for prospective tenants to reach the listing agent.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="agent_name">Agent Name</Label>
                <Input
                  id="agent_name"
                  name="agent_name"
                  value={formData.agent_name}
                  onChange={handleChange}
                  placeholder="e.g., John Kariuki"
                  className="bg-surface-alt border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="agent_email">Agent Email</Label>
                <Input
                  id="agent_email"
                  name="agent_email"
                  type="email"
                  value={formData.agent_email}
                  onChange={handleChange}
                  placeholder="e.g., john@agency.co.ke"
                  className="bg-surface-alt border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="agent_phone">Agent Phone</Label>
                <Input
                  id="agent_phone"
                  name="agent_phone"
                  type="tel"
                  value={formData.agent_phone}
                  onChange={handleChange}
                  placeholder="e.g., +254 712 345 678"
                  className="bg-surface-alt border-border"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Floor & Unit Management</CardTitle>
            <CardDescription>Define individual units, bedroom counts, and pricing for each floor.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="font-heading font-black text-sm uppercase tracking-widest text-text-primary">Floor Management</h3>
                <p className="text-[10px] text-text-secondary">Organize units by building floors (Ground, Floor 1, etc.)</p>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 border-primary/30 text-primary hover:bg-primary/5 px-4 rounded-lg font-bold"
                  onClick={() => {
                    const nextFloor = Math.max(-1, ...formData.rooms.map(r => r.floor || 0)) + 1;
                    setFormData(prev => ({
                      ...prev,
                      rooms: [...prev.rooms, {
                        room_number: `F${nextFloor}-NEW`,
                        room_name: '',
                        room_type: 'single',
                        status: 'vacant',
                        floor: nextFloor,
                        bedrooms: '1',
                        bathrooms: 1,
                        size_sqft: ''
                      }]
                    }));
                    toast.success(`Floor ${nextFloor} added`);
                  }}
                >
                  <Plus size={16} className="mr-2" />
                  Add Floor
                </Button>
              </div>
            </div>

                {/* Group units by floor */}
                <div className="space-y-10">
                  {Array.from(new Set(formData.rooms.map(r => r.floor || 0))).sort((a, b) => a - b).map(floorNum => (
                    <div key={floorNum} className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-surface-alt/80 p-4 rounded-2xl border border-primary/10 shadow-sm">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="h-8 w-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary font-black text-sm">
                            {floorNum}
                          </div>
                          <span className="text-xs font-black text-text-primary uppercase tracking-widest">
                            {floorNum === 0 ? 'Ground Floor' : `Floor ${floorNum}`}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2 border-r border-border pr-4">
                            <Input 
                              type="number" 
                              placeholder="Qty" 
                              className="w-16 h-8 text-xs bg-surface border-border/50 text-center"
                              id={`bulk-qty-${floorNum}`}
                            />
                            <Button 
                              type="button" 
                              variant="secondary" 
                              size="sm" 
                              className="h-8 text-[10px] font-black uppercase px-3"
                              onClick={() => {
                                const input = document.getElementById(`bulk-qty-${floorNum}`);
                                addUnitsToFloor(floorNum, input.value);
                                input.value = '';
                                toast.success(`Added units to floor ${floorNum}`);
                              }}
                            >
                              Bulk Add
                            </Button>
                          </div>
                          <Button 
                            type="button" 
                            size="sm" 
                            variant="ghost" 
                            className="h-8 text-primary hover:bg-primary/10 text-[10px] font-black uppercase"
                            onClick={() => {
                              const floorPrefix = floorNum === 0 ? 'G' : `F${floorNum}`;
                              const floorUnitsCount = formData.rooms.filter(r => (r.floor || 0) === floorNum).length + 1;
                              setFormData(prev => ({
                                ...prev,
                                rooms: [...prev.rooms, {
                                  room_number: `${floorPrefix}-${floorUnitsCount.toString().padStart(2, '0')}`,
                                  room_name: '',
                                  room_type: 'single',
                                  status: 'vacant',
                                  floor: floorNum,
                                  bedrooms: '1',
                                  bathrooms: 1,
                                  size_sqft: ''
                                }]
                              }));
                            }}
                          >
                            <Plus size={14} className="mr-1" />
                            Add Single Unit
                          </Button>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-surface-alt/30 p-4 rounded-2xl border border-dashed border-border/50">
                        {formData.rooms
                          .filter(r => (r.floor || 0) === floorNum)
                          .map((room, idx) => {
                            const originalIndex = formData.rooms.indexOf(room);
                            return (
                              <div key={originalIndex} className="space-y-3 bg-surface p-4 border border-border rounded-xl shadow-sm hover:border-primary/30 transition-all duration-200 group relative">
                                <button 
                                  type="button" 
                                  onClick={() => {
                                    setFormData(p => ({ ...p, rooms: p.rooms.filter((_, i) => i !== originalIndex) }));
                                    toast.info("Unit removed");
                                  }}
                                  className="absolute top-3 right-3 text-danger/50 hover:text-danger p-1 rounded-md hover:bg-danger/5 transition-colors"
                                >
                                  <Trash size={14} />
                                </button>

                                <div className="space-y-1">
                                  <Label className="text-[10px] font-black text-text-secondary uppercase tracking-widest opacity-70">Serial # (Fixed)</Label>
                                  <div className="h-9 flex items-center px-3 text-sm font-black bg-surface-alt border border-border/50 rounded-lg text-primary select-none">
                                    {room.room_number}
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <Label className="text-[10px] font-black text-text-secondary uppercase tracking-widest opacity-70">Unit Name / Label</Label>
                                  <Input
                                    type="text"
                                    value={room.room_name || ''}
                                    placeholder="e.g. A1, Penthouse"
                                    onChange={(e) => handleRoomFieldChange(originalIndex, 'room_name', e.target.value)}
                                    className="h-9 text-xs font-bold bg-surface-alt border-border/50"
                                  />
                                </div>
                                
                                <div className="grid grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-text-secondary uppercase tracking-widest opacity-70">Type</Label>
                                    <Select
                                      value={room.room_type || 'single'}
                                      onValueChange={(v) => handleRoomFieldChange(originalIndex, 'room_type', v)}
                                    >
                                      <SelectTrigger className="h-9 text-xs bg-surface-alt border-border/50">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="single">Single</SelectItem>
                                        <SelectItem value="bedsitter">Bedsitter</SelectItem>
                                        <SelectItem value="1_bedroom">1 BR</SelectItem>
                                        <SelectItem value="2_bedroom">2 BR</SelectItem>
                                        <SelectItem value="3_bedroom">3 BR</SelectItem>
                                        <SelectItem value="studio">Studio</SelectItem>
                                        <SelectItem value="shop">Shop</SelectItem>
                                        <SelectItem value="office">Office</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>

                                  <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-text-secondary uppercase tracking-widest opacity-70">Monthly Rent</Label>
                                    <Input
                                      type="number"
                                      value={room.price || 0}
                                      onChange={(e) => handleRoomFieldChange(originalIndex, 'price', parseFloat(e.target.value) || 0)}
                                      className="h-9 text-xs text-center font-bold bg-surface-alt border-border/50"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 pb-2">
                                  <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-text-secondary uppercase tracking-widest opacity-70">Bedrooms</Label>
                                    <Select
                                      value={room.bedrooms || '1'}
                                      onValueChange={(v) => handleRoomFieldChange(originalIndex, 'bedrooms', v)}
                                    >
                                      <SelectTrigger className="h-9 text-xs bg-surface-alt border-border/50">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="bedsitter">Bedsitter</SelectItem>
                                        <SelectItem value="1">1 BR</SelectItem>
                                        <SelectItem value="2">2 BR</SelectItem>
                                        <SelectItem value="3">3 BR</SelectItem>
                                        <SelectItem value="4">4 BR</SelectItem>
                                        <SelectItem value="5">5+ BR</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>

                                  <div className="space-y-1">
                                    <Label className="text-[10px] font-black text-text-secondary uppercase tracking-widest opacity-70">Bathrooms</Label>
                                    <Input
                                      type="number"
                                      value={room.bathrooms || 1}
                                      onChange={(e) => handleRoomFieldChange(originalIndex, 'bathrooms', parseInt(e.target.value) || 1)}
                                      className="h-9 text-xs text-center font-bold bg-surface-alt border-border/50"
                                      min="0"
                                    />
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <Label className="text-[10px] font-black text-text-secondary uppercase tracking-widest opacity-70">Size (sqft)</Label>
                                  <Input
                                    type="number"
                                    value={room.size_sqft || ''}
                                    placeholder="e.g. 1500"
                                    onChange={(e) => handleRoomFieldChange(originalIndex, 'size_sqft', e.target.value)}
                                    className="h-9 text-xs font-bold bg-surface-alt border-border/50"
                                    min="0"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        
                        {/* Empty state for floor */}
                        {formData.rooms.filter(r => (r.floor || 0) === floorNum).length === 0 && (
                          <div className="col-span-full py-6 text-center text-text-secondary/50 text-xs italic">
                            No units on this floor yet.
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {formData.rooms.length === 0 && (
                  <div className="text-center py-16 bg-surface-alt border-2 border-dashed border-border rounded-3xl animate-in fade-in zoom-in duration-500">
                    <Buildings size={48} className="mx-auto text-primary opacity-20 mb-4" />
                    <h4 className="text-text-primary font-bold">No floors or units defined</h4>
                    <p className="text-xs text-text-secondary mt-1">Start building your property structure by adding a floor.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-6 h-9 border-primary text-primary hover:bg-primary/5 px-6 rounded-full"
                      onClick={() => addUnitsToFloor(0, 1)}
                    >
                      <Plus size={16} className="mr-2" />
                      Add Ground Floor Unit
                    </Button>
                  </div>
                )}
          </CardContent>
        </Card>

        {/* Contract Agreement Upload */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Official Contract Agreement</CardTitle>
            <CardDescription>Upload the scanned copy of the agreement or the template to be used for this property.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl p-8 bg-surface-alt hover:bg-surface transition-colors">
              {formData.agreement_url ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                    <CheckCircle size={32} weight="fill" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-text-primary">Contract Document Attached</p>
                    <a 
                      href={formData.agreement_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-primary hover:underline text-sm flex items-center justify-center gap-1 mt-1"
                    >
                      <FilePdf size={16} />
                      View Uploaded Document
                    </a>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-danger mt-2"
                    onClick={() => setFormData(f => ({ ...f, agreement_url: null }))}
                  >
                    Remove and Upload New
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <div className="h-16 w-16 bg-text-secondary/10 rounded-full flex items-center justify-center text-text-secondary">
                    <FileArrowUp size={32} />
                  </div>
                  <div className="text-center">
                    <p className="font-medium text-text-primary">Click to upload contract document</p>
                    <p className="text-xs text-text-secondary mt-1">PDF, DOCX, or Image (Max 10MB)</p>
                  </div>
                  <Input
                    id="agreement-upload"
                    type="file"
                    className="hidden"
                    onChange={handleFileUpload}
                    accept=".pdf,.doc,.docx,image/*"
                    disabled={uploading}
                  />
                  <Button 
                    type="button"
                    onClick={() => document.getElementById('agreement-upload').click()}
                    disabled={uploading}
                    className="bg-primary hover:bg-primary-hover text-white"
                  >
                    {uploading ? 'Uploading...' : 'Choose File'}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Billing Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Billing Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="billing_frequency">Billing Frequency</Label>
                <Select
                  value={formData.billing_frequency?.toString()}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, billing_frequency: v }))}
                >
                  <SelectTrigger className="bg-surface-alt border-border">
                    <SelectValue placeholder="Select frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Monthly (Every 1 Month)</SelectItem>
                    <SelectItem value="2">Bi-Monthly (Every 2 Months)</SelectItem>
                    <SelectItem value="3">Quarterly (Every 3 Months)</SelectItem>
                    <SelectItem value="6">Bi-Annually (Every 6 Months)</SelectItem>
                    <SelectItem value="12">Annually (Every 12 Months)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-text-secondary">How often tenants will be billed</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="billing_date">Constant Billing Date</Label>
                <Select
                  value={formData.billing_date?.toString()}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, billing_date: v }))}
                >
                  <SelectTrigger className="bg-surface-alt border-border">
                    <SelectValue placeholder="Select day of month" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 28 }, (_, i) => i + 1).map(day => (
                      <SelectItem key={day} value={day.toString()}>
                        {day}{day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : 'th'} of the month
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-text-secondary">The specific day of the month bills are generated</p>
              </div>
            </div>
            
            <div className="mt-6 pt-6 border-t border-border">
              <h4 className="text-sm font-bold text-text-primary mb-4 flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-primary" />
                Payment & M-Pesa Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="paybill_number">Paybill / Till Number</Label>
                  <Input
                    id="paybill_number"
                    name="paybill_number"
                    value={formData.paybill_number}
                    onChange={handleChange}
                    placeholder="e.g. 174379"
                    className="bg-surface-alt border-border"
                  />
                  <p className="text-[10px] text-text-secondary">Official business shortcode</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="account_number">Account Number</Label>
                  <Input
                    id="account_number"
                    name="account_number"
                    value={formData.account_number}
                    onChange={handleChange}
                    placeholder="e.g. RENT-C"
                    className="bg-surface-alt border-border"
                  />
                  <p className="text-[10px] text-text-secondary">Payment reference / account name</p>
                </div>
              </div>
              <p className="text-[10px] text-text-secondary mt-3 italic">
                These structured details will be automatically inserted into billing SMS sent to tenants.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Default Charges */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Default Monthly Charges (KES)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Water Billing Mode */}
              <div className="p-4 bg-surface-alt border border-border rounded-lg space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
                  <div className="space-y-2 flex-1">
                    <Label>Water Billing Mode</Label>
                    <Select
                      value={formData.water_billing_mode}
                      onValueChange={(v) => setFormData(prev => ({ ...prev, water_billing_mode: v }))}
                    >
                      <SelectTrigger className="bg-surface border-border">
                        <SelectValue placeholder="Select mode" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fixed">Fixed Monthly Amount</SelectItem>
                        <SelectItem value="metered">Metered (Pay per Unit/Meter)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {formData.water_billing_mode === 'metered' ? (
                    <div className="space-y-2 flex-1">
                      <Label htmlFor="water_meter_rate">Rate per Unit/Meter (KES)</Label>
                      <Input
                        id="water_meter_rate"
                        type="number"
                        value={formData.water_meter_rate}
                        onChange={(e) => setFormData(prev => ({ ...prev, water_meter_rate: e.target.value }))}
                        placeholder="e.g. 150"
                        min="0"
                        className="bg-surface border-border"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2 flex-1">
                      <Label htmlFor="water_fixed_rate">Fixed Monthly Water (KES)</Label>
                      <Input
                        id="water_fixed_rate"
                        type="number"
                        value={formData.default_charges.water}
                        onChange={(e) => handleChargeChange('water', e.target.value)}
                        placeholder="0"
                        min="0"
                        className="bg-surface border-border"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Other Charges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {['electricity', 'service_charge', 'wifi', 'garbage', 'Security'].map((charge) => (
                  <div key={charge} className="space-y-2">
                    <Label htmlFor={charge} className="capitalize">{charge.replace('_', ' ')}</Label>
                    <Input
                      id={charge}
                      type="number"
                      value={formData.default_charges[charge]}
                      onChange={(e) => handleChargeChange(charge, e.target.value)}
                      placeholder="0"
                      min="0"
                      className="bg-surface-alt border-border"
                    />
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Custom Contract Terms (Value Properties) */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Value Properties (Custom Contract Terms)</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addCustomProperty}
              className="h-8"
            >
              <Plus size={16} className="mr-1" />
              Add Term
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {formData.custom_value_properties.length === 0 ? (
              <p className="text-sm text-text-secondary text-center py-4">No custom terms added yet. These will appear on the lease agreement.</p>
            ) : (
              formData.custom_value_properties.map((prop, index) => (
                <div key={index} className="flex gap-4 items-end">
                  <div className="flex-1 space-y-2">
                    <Label className="text-xs">Condition / Item</Label>
                    <Input
                      value={prop.condition}
                      onChange={(e) => handleCustomPropertyChange(index, 'condition', e.target.value)}
                      placeholder="e.g., Wall Condition"
                      className="bg-surface-alt border-border"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <Label className="text-xs">Value / Description</Label>
                    <Input
                      value={prop.value}
                      onChange={(e) => handleCustomPropertyChange(index, 'value', e.target.value)}
                      placeholder="e.g., Freshly Painted"
                      className="bg-surface-alt border-border"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-danger"
                    onClick={() => removeCustomProperty(index)}
                  >
                    <Trash size={18} />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Amenities */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Amenities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {AMENITIES.map((amenity) => (
                <div key={amenity.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={amenity.id}
                    checked={formData.amenities.includes(amenity.id)}
                    onCheckedChange={() => handleAmenityToggle(amenity.id)}
                    data-testid={`amenity-${amenity.id}`}
                  />
                  <Label htmlFor={amenity.id} className="text-sm font-normal cursor-pointer">
                    {amenity.label}
                  </Label>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Images */}
        <Card className="glass-panel border-border/40 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Buildings size={20} className="text-primary" />
              Property Images
            </CardTitle>
            <p className="text-xs text-text-secondary">Upload high-quality images of the property. Max 10MB per image.</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {formData.images.map((image, index) => {
                const hasImage = image && image.trim() !== '';
                return (
                  <div key={index} className="relative group aspect-video rounded-2xl border border-border/40 bg-secondary/30 flex flex-col items-center justify-center overflow-hidden transition-all duration-300 hover:border-primary/40">
                    {hasImage ? (
                      <>
                        <img 
                          src={image} 
                          alt={`Property ${index + 1}`} 
                          className="w-full h-full object-cover" 
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
                          <label className="cursor-pointer bg-white text-text-primary px-3 py-1.5 rounded-xl text-xs font-bold shadow-md hover:bg-secondary active:scale-95 transition-all">
                            Change
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={(e) => handleImageUpload(index, e.target.files[0])} 
                            />
                          </label>
                          <Button 
                            type="button" 
                            variant="destructive" 
                            size="sm"
                            className="h-8 px-3 rounded-xl text-xs font-bold"
                            onClick={() => removeImageField(index)}
                          >
                            Delete
                          </Button>
                        </div>
                      </>
                    ) : (
                      <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-4 text-center hover:bg-secondary/40 transition-colors">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
                          <Buildings size={20} weight="duotone" />
                        </div>
                        <span className="text-xs font-bold text-text-primary">Upload Image</span>
                        <span className="text-[10px] text-text-secondary mt-1">PNG, JPG or WEBP</span>
                        <input 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={(e) => handleImageUpload(index, e.target.files[0])} 
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
            
            <Button
              type="button"
              variant="outline"
              onClick={addImageField}
              className="w-full h-11 border-dashed border-border/60 hover:border-primary/50 hover:bg-primary/5 rounded-2xl flex items-center justify-center gap-2 font-bold"
            >
              Add Another Image Slot
            </Button>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/dashboard/properties')}
            className="flex-1 md:flex-none"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="flex-1 md:flex-none bg-primary hover:bg-primary-hover text-white"
            disabled={loading}
            data-testid="property-submit-btn"
          >
            {loading ? 'Saving...' : isEditing ? 'Update Property' : 'Create Property'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default PropertyForm;
