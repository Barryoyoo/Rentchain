import React, { useState, useEffect } from 'react';
import { communitiesAPI } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Wrench,
  Plus,
  Clock,
  CheckCircle,
  Warning,
  Info,
  Calendar,
  Camera,
  Image as ImageIcon,
  X,
  Eye
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { useAuth } from '../../../contexts/AuthContext';

const CATEGORIES = [
  { id: 'plumbing', label: 'Plumbing & Drainage' },
  { id: 'electrical', label: 'Electrical & Lighting' },
  { id: 'structural', label: 'Structural / Doors / Windows' },
  { id: 'locksmith', label: 'Security & Locksmith' },
  { id: 'appliance', label: 'Water Heater / Appliances' },
  { id: 'general', label: 'General Compound / Painting' }
];

const MaintenanceRequests = () => {
  const { user } = useAuth();
  const isTenant = user?.role === 'tenant';

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    category: 'plumbing',
    priority: 'medium',
    description: '',
    photo_url: ''
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = isTenant
        ? await communitiesAPI.getMyRequests()
        : await communitiesAPI.getAllRequests();
      setRequests(response.data || []);
    } catch (err) {
      toast.error('Failed to load maintenance requests');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFormData(prev => ({ ...prev, photo_url: reader.result }));
      toast.success('Photo attached');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await communitiesAPI.submitRequest(formData);
      toast.success('Maintenance ticket submitted! Property manager notified.');
      setFormData({
        title: '',
        category: 'plumbing',
        priority: 'medium',
        description: '',
        photo_url: ''
      });
      fetchData();
    } catch (err) {
      toast.error('Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'open':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20"><Clock size={12} /> Open</span>;
      case 'in-progress':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20"><Info size={12} /> In Progress</span>;
      case 'resolved':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20"><CheckCircle size={12} weight="fill" /> Resolved</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-surface-alt text-text-secondary">{status}</span>;
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'urgent':
      case 'high':
        return <span className="text-rose-500 font-bold text-xs uppercase tracking-wider">High</span>;
      case 'medium':
        return <span className="text-amber-500 font-bold text-xs uppercase tracking-wider">Medium</span>;
      case 'low':
        return <span className="text-primary font-bold text-xs uppercase tracking-wider">Low</span>;
      default:
        return <span className="text-text-secondary text-xs uppercase">{priority}</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-black text-text-primary">Maintenance & Service Tickets</h1>
          <p className="text-xs text-text-secondary mt-1">
            {isTenant ? 'Report repairs with photos and track resolution in real-time' : 'Track and dispatch maintenance requests for your units'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Card */}
        {isTenant && (
          <Card className="lg:col-span-1 h-fit glass-card border-border">
            <CardHeader>
              <CardTitle className="text-base font-heading font-black flex items-center gap-2">
                <Plus size={18} className="text-primary" />
                New Maintenance Ticket
              </CardTitle>
              <CardDescription className="text-xs">Attach a photo and describe what needs fixing.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="title" className="text-xs font-bold">Issue Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(f => ({ ...f, title: e.target.value }))}
                    required
                    placeholder="e.g. Leaking kitchen sink"
                    className="bg-surface-alt text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="category" className="text-xs font-bold">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(v) => setFormData(f => ({ ...f, category: v }))}
                  >
                    <SelectTrigger className="bg-surface-alt text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(c => (
                        <SelectItem key={c.id} value={c.id} className="text-xs">{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="priority" className="text-xs font-bold">Urgency Level</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(v) => setFormData(f => ({ ...f, priority: v }))}
                  >
                    <SelectTrigger className="bg-surface-alt text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low" className="text-xs">Low - Routine issue</SelectItem>
                      <SelectItem value="medium" className="text-xs">Medium - Standard repair</SelectItem>
                      <SelectItem value="high" className="text-xs">High - Urgent attention needed</SelectItem>
                      <SelectItem value="urgent" className="text-xs">Emergency - Immediate water/electrical hazard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="description" className="text-xs font-bold">Detailed Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(f => ({ ...f, description: e.target.value }))}
                    required
                    placeholder="Describe exact location, duration, and damage..."
                    className="bg-surface-alt min-h-[90px] text-xs"
                  />
                </div>

                {/* Photo Attachment */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Attach Photo (Optional)</Label>
                  {formData.photo_url ? (
                    <div className="relative h-28 w-full rounded-2xl overflow-hidden border border-border bg-surface-alt">
                      <img src={formData.photo_url} alt="Attachment" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFormData(f => ({ ...f, photo_url: '' }))}
                        className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors"
                      >
                        <X size={12} weight="bold" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center h-24 rounded-2xl border-2 border-dashed border-border hover:border-primary cursor-pointer bg-surface-alt/50 transition-colors">
                      <Camera size={22} className="text-primary mb-1" />
                      <span className="text-[11px] font-bold text-text-primary">Take photo or upload image</span>
                      <span className="text-[9px] text-text-secondary">PNG, JPG up to 5MB</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={submitting || !formData.title || !formData.description}
                  className="w-full bg-primary hover:bg-primary/90 text-white flex items-center justify-center gap-2 text-xs font-bold h-11 rounded-xl shadow-md shadow-primary/20"
                >
                  <Wrench size={16} />
                  {submitting ? 'Submitting...' : 'Submit Ticket'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* History Card */}
        <Card className={isTenant ? "lg:col-span-2 glass-card border-border" : "lg:col-span-3 glass-card border-border"}>
          <CardHeader>
            <CardTitle className="text-base font-heading font-black">
              {isTenant ? 'My Maintenance Tickets' : 'Incoming Service Requests'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {requests.length === 0 ? (
              <div className="p-12 text-center text-text-secondary text-xs italic">
                No active service requests logged.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    {!isTenant && <TableHead className="text-xs">Unit / Tenant</TableHead>}
                    <TableHead className="text-xs">Issue & Category</TableHead>
                    <TableHead className="text-xs">Photo</TableHead>
                    <TableHead className="text-xs">Priority</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Reported Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((req) => (
                    <TableRow key={req.request_id || req._id}>
                      {!isTenant && (
                        <TableCell>
                          <span className="font-bold text-text-primary text-xs">{req.tenant_name || req.tenant_id || 'Unit 4B'}</span>
                        </TableCell>
                      )}
                      <TableCell>
                        <div>
                          <p className="font-bold text-text-primary text-xs">{req.title}</p>
                          <p className="text-[11px] text-text-secondary line-clamp-1 mt-0.5">{req.description}</p>
                          {req.category && (
                            <span className="text-[9px] uppercase font-bold text-primary tracking-wider mt-0.5 block">
                              {req.category}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {req.photo_url ? (
                          <button
                            onClick={() => setSelectedImage(req.photo_url)}
                            className="w-9 h-9 rounded-lg overflow-hidden border border-border hover:border-primary transition-all flex items-center justify-center bg-surface-alt"
                            title="View Photo"
                          >
                            <img src={req.photo_url} alt="Proof" className="w-full h-full object-cover" />
                          </button>
                        ) : (
                          <span className="text-[10px] text-text-secondary opacity-40">No photo</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {getPriorityBadge(req.priority)}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(req.status || 'open')}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-[11px] text-text-secondary">
                          <Calendar size={13} />
                          {new Date(req.created_at || Date.now()).toLocaleDateString('en-KE')}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Photo Lightbox Modal */}
      {selectedImage && (
        <div 
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm"
        >
          <div className="relative max-w-2xl max-h-[85vh] rounded-3xl overflow-hidden border border-white/20 shadow-2xl">
            <img src={selectedImage} alt="Maintenance Inspection" className="w-full h-full object-contain" />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors"
            >
              <X size={16} weight="bold" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaintenanceRequests;
