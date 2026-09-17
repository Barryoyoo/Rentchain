import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tenantsAPI, propertiesAPI } from '../../../services/api';
import { Button } from '../../../components/ui/button';
import { ArrowLeft, Printer, MapPin, User, IdentificationCard, Calendar, Scroll, FilePdf } from '@phosphor-icons/react';
import { toast } from 'sonner';

const LeaseAgreement = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [tenant, setTenant] = useState(null);
    const [property, setProperty] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, [id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            let tenantData;

            if (id) {
                const tRes = await tenantsAPI.getById(id);
                tenantData = tRes.data;
            } else {
                const tRes = await tenantsAPI.getMe();
                tenantData = tRes.data;
            }

            setTenant(tenantData);
            const pRes = await propertiesAPI.getById(tenantData.property_id);
            setProperty(pRes.data);
        } catch (err) {
            toast.error('Failed to load lease details');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-KE', {
            style: 'currency',
            currency: 'KES',
            minimumFractionDigits: 0,
        }).format(amount || 0);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!tenant || !property) {
        return <div className="p-8 text-center text-text-secondary font-heading">Lease document not found.</div>;
    }

    return (
        <div className="max-w-4xl mx-auto p-4 sm:p-8 space-y-8">
            {/* Header / Actions - Hidden during print */}
            <div className="flex items-center justify-between no-print border-b border-border pb-4">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                        <ArrowLeft size={20} />
                    </Button>
                    <h1 className="text-xl font-heading font-bold text-text-primary">Lease Agreement</h1>
                </div>
                <div className="flex items-center gap-2">
                    {property.agreement_url && (
                        <Button
                            variant="outline"
                            className="border-primary text-primary hover:bg-primary/5"
                            onClick={() => window.open(property.agreement_url, '_blank')}
                        >
                            <FilePdf size={20} className="mr-2" />
                            Original Contract
                        </Button>
                    )}
                    <Button className="bg-primary hover:bg-primary-hover text-white" onClick={handlePrint}>
                        <Printer size={20} className="mr-2" />
                        Print Agreement
                    </Button>
                </div>
            </div>

            {/* Document Content */}
            <div className="relative bg-card text-card-foreground p-8 sm:p-12 shadow-sm border border-border rounded-xl print:shadow-none print:border-none print:p-0 overflow-hidden">
                {/* Background Ownership Watermark */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-15 z-20">
                    <img src="/logo.png" alt="" className="w-96 h-96 object-contain select-none" />
                </div>

                <div className="relative z-10">
                    {/* Document Header */}
                    <div className="text-center mb-10 border-b-2 border-border pb-6">
                        <div className="flex justify-center mb-4">
                            <img 
                                src="/logo-banner.png" 
                                alt="RentChain Kenya" 
                                className="h-14 w-auto object-contain" 
                            />
                        </div>
                        <h1 className="text-2xl font-heading font-bold text-foreground tracking-tight">RESIDENTIAL LEASE AGREEMENT</h1>
                        <p className="text-muted-foreground mt-1 font-mono uppercase text-xs tracking-widest">Verified Tenancy Record</p>
                    </div>

                    {/* Date & Reference */}
                    <div className="flex justify-between text-sm mb-10">
                        <div>
                            <p className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Document Reference</p>
                            <p className="font-mono text-foreground font-semibold">LEASE-{tenant.tenant_id.slice(-8).toUpperCase()}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Execution Date</p>
                            <p className="font-medium text-foreground">{new Date(tenant.created_at).toLocaleDateString('en-KE', { dateStyle: 'long' })}</p>
                        </div>
                    </div>

                    {/* The Parties */}
                    <section className="mb-8">
                        <h2 className="text-base font-heading font-bold border-b border-border pb-2 mb-4 flex items-center gap-2 text-foreground">
                            <User size={18} className="text-primary" />
                            1. THE PARTIES
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-2">
                            <div className="space-y-1">
                                <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider">Landlord / Owner</p>
                                <p className="font-bold text-foreground text-base">{property.owner_name}</p>
                                <p className="text-xs text-muted-foreground">RentChain Properties Administrator</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider">Tenant</p>
                                <p className="font-bold text-foreground text-base underline decoration-primary decoration-2">{tenant.name}</p>
                                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                    <IdentificationCard size={14} />
                                    ID Number: {tenant.id_number || 'N/A'}
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* The Premise */}
                    <section className="mb-8">
                        <h2 className="text-base font-heading font-bold border-b border-border pb-2 mb-4 flex items-center gap-2 text-foreground">
                            <MapPin size={18} className="text-primary" />
                            2. THE PREMISE
                        </h2>
                        <div className="bg-muted/40 p-4 rounded-xl border border-border">
                            <p className="font-bold text-foreground text-base">{property.title}</p>
                            <p className="text-xs text-muted-foreground mb-3">{property.location}</p>
                            <div className="flex justify-between border-t border-border pt-3">
                                <div>
                                    <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider">Assigned Unit</p>
                                    <p className="font-bold text-primary text-base">Unit {tenant.room_number || '1'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider">Property Type</p>
                                    <p className="text-xs text-foreground capitalize font-semibold">{property.property_type}</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Charges & Payments */}
                    <section className="mb-8">
                        <h2 className="text-base font-heading font-bold border-b border-border pb-2 mb-4 flex items-center gap-2 text-foreground">
                            <Calendar size={18} className="text-primary" />
                            3. PAYMENTS & CHARGES
                        </h2>
                        <div className="border border-border rounded-xl overflow-hidden">
                            <div className="flex justify-between bg-primary text-primary-foreground p-3 text-xs font-bold uppercase">
                                <span>Charge Description</span>
                                <span>Monthly Amount</span>
                            </div>
                            <div className="flex justify-between p-3 border-b border-border text-sm font-medium">
                                <span>Base Rent</span>
                                <span className="font-bold text-primary">{formatCurrency(property.price)}</span>
                            </div>
                            {Object.entries(property.default_charges || {}).map(([key, value]) => (
                                value > 0 && (
                                    <div key={key} className="flex justify-between p-3 border-b border-border text-xs text-muted-foreground">
                                        <span className="capitalize">{key.replace('_', ' ')}</span>
                                        <span>{formatCurrency(value)}</span>
                                    </div>
                                )
                            ))}
                        </div>
                    </section>

                    {/* Specific Conditions */}
                    {property.custom_value_properties?.length > 0 && (
                        <section className="mb-8">
                            <h2 className="text-base font-heading font-bold border-b border-border pb-2 mb-4 flex items-center gap-2 text-foreground">
                                <Scroll size={18} className="text-primary" />
                                4. SPECIFIC CONDITIONS
                            </h2>
                            <div className="space-y-2">
                                {property.custom_value_properties.map((term, index) => (
                                    <div key={index} className="bg-muted/40 p-3 rounded-lg border-l-4 border-primary">
                                        <p className="text-[10px] uppercase font-bold text-muted-foreground">{term.condition}</p>
                                        <p className="text-xs font-medium text-foreground mt-0.5">{term.value}</p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Signatures */}
                    <div className="mt-12 pt-8 border-t border-border grid grid-cols-2 gap-12">
                        <div className="text-center">
                            <div className="border-b-2 border-foreground h-12 mb-2"></div>
                            <p className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Landlord / Authorized Agent</p>
                        </div>
                        <div className="text-center">
                            <div className="border-b-2 border-foreground h-12 mb-2"></div>
                            <p className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Tenant Signature</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LeaseAgreement;
