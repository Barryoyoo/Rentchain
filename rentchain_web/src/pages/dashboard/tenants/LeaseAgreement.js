import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tenantsAPI, propertiesAPI } from '../../../services/api';
import { Button } from '../../../components/ui/button';
import { Card, CardContent } from '../../../components/ui/card';
import { ArrowLeft, Printer, Buildings, MapPin, User, IdentificationCard, Calendar, Scroll, FilePdf } from '@phosphor-icons/react';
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
            <div className="bg-card text-card-foreground p-8 sm:p-12 shadow-sm border border-border rounded-lg print:shadow-none print:border-none print:p-0">

                {/* Document Header */}
                <div className="text-center mb-12 border-b-4 border-foreground pb-6">
                    <div className="flex justify-center mb-4">
                        <Buildings size={48} className="text-foreground" weight="duotone" />
                    </div>
                    <h1 className="text-3xl font-heading font-bold text-foreground tracking-tight">RESIDENTIAL LEASE AGREEMENT</h1>
                    <p className="text-muted-foreground mt-2 font-mono uppercase text-sm tracking-widest">Property Management Platform</p>
                </div>

                {/* Date & Reference */}
                <div className="flex justify-between text-sm mb-12">
                    <div>
                        <p className="text-muted-foreground uppercase text-[10px] font-bold">Document Reference</p>
                        <p className="font-mono text-foreground">LEASE-{tenant.tenant_id.slice(-8).toUpperCase()}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-muted-foreground uppercase text-[10px] font-bold">Date of Signature</p>
                        <p className="font-medium text-foreground">{new Date(tenant.created_at).toLocaleDateString('en-KE', { dateStyle: 'long' })}</p>
                    </div>
                </div>

                {/* The Parties */}
                <section className="mb-10">
                    <h2 className="text-lg font-heading font-bold border-b border-border pb-2 mb-4 flex items-center gap-2 text-foreground">
                        <User size={20} className="text-foreground" />
                        1. THE PARTIES
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pl-4">
                        <div className="space-y-3">
                            <div>
                                <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider mb-1">The Landlord / Agent</p>
                                <p className="font-medium text-foreground">{property.owner_name}</p>
                                <p className="text-sm text-muted-foreground">RentChain Properties Administrator</p>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div>
                                <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider mb-1">The Tenant</p>
                                <p className="font-medium text-foreground underline decoration-border decoration-2">{tenant.name}</p>
                                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                                    <IdentificationCard size={14} />
                                    ID Number: {tenant.id_number}
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* The Premise */}
                <section className="mb-10">
                    <h2 className="text-lg font-heading font-bold border-b border-border pb-2 mb-4 flex items-center gap-2 text-foreground">
                        <MapPin size={20} className="text-foreground" />
                        2. THE PREMISE
                    </h2>
                    <div className="pl-4 space-y-4">
                        <p className="text-foreground leading-relaxed">
                            The Landlord hereby leases to the Tenant, and the Tenant hereby takes from the Landlord, the following property:
                        </p>
                        <div className="bg-secondary p-4 rounded-lg border border-border text-foreground">
                            <h3 className="font-bold uppercase tracking-wide">{property.title}</h3>
                            <p className="text-sm text-muted-foreground mt-1">{property.location}</p>
                            <div className="mt-4 pt-4 border-t border-border flex gap-8">
                                <div>
                                    <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider">Unit Number</p>
                                    <p className="font-heading font-bold text-foreground text-xl">Unit {tenant.room_number}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider">Property Type</p>
                                    <p className="font-medium capitalize text-foreground">{property.property_type}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Charges & Payments */}
                <section className="mb-10 text-foreground">
                    <h2 className="text-lg font-heading font-bold border-b border-border pb-2 mb-4 flex items-center gap-2">
                        <Calendar size={20} className="text-foreground" />
                        3. CHARGES &amp; PAYMENTS
                    </h2>
                    <div className="pl-4 space-y-6">
                        <p className="text-foreground">The Tenant agrees to pay the following monthly amounts:</p>

                        <div className="border border-border rounded-lg overflow-hidden">
                            <table className="w-full text-left">
                                <thead className="bg-secondary border-b border-border">
                                    <tr>
                                        <th className="px-4 py-2 text-[10px] uppercase font-bold text-muted-foreground">Charge Type</th>
                                        <th className="px-4 py-2 text-[10px] uppercase font-bold text-muted-foreground text-right">Monthly Amount</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    <tr>
                                        <td className="px-4 py-3 font-medium text-foreground">Base Rent</td>
                                        <td className="px-4 py-3 text-right font-bold text-foreground">{formatCurrency(property.price)}</td>
                                    </tr>
                                    {Object.entries(property.default_charges || {}).map(([key, value]) => (
                                        value > 0 && (
                                            <tr key={key}>
                                                <td className="px-4 py-3 text-sm text-foreground capitalize">{key.replace('_', ' ')}</td>
                                                <td className="px-4 py-3 text-sm text-right text-muted-foreground">{formatCurrency(value)}</td>
                                            </tr>
                                        )
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* Custom Contract Terms (Value Properties) */}
                {property.custom_value_properties?.length > 0 && (
                    <section className="mb-10 text-foreground">
                        <h2 className="text-lg font-heading font-bold border-b border-border pb-2 mb-4 flex items-center gap-2">
                            <Scroll size={20} className="text-foreground" />
                            4. SPECIFIC CONTRACT TERMS
                        </h2>
                        <div className="pl-4 space-y-4">
                            <p className="text-muted-foreground italic">The following additional conditions were agreed upon during signing:</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {property.custom_value_properties.map((term, index) => (
                                    <div key={index} className="p-3 bg-secondary rounded border-l-4 border-primary/40">
                                        <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider mb-1">{term.condition}</p>
                                        <p className="text-sm font-medium text-foreground">{term.value}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {/* Signatures */}
                <div className="mt-20 pt-10 border-t border-border grid grid-cols-2 gap-20 text-foreground">
                    <div className="text-center space-y-12">
                        <div className="border-b border-foreground w-full"></div>
                        <p className="text-xs uppercase font-bold tracking-widest text-muted-foreground">Landlord / Authorized Agent Signature</p>
                    </div>
                    <div className="text-center space-y-12">
                        <div className="border-b border-foreground w-full"></div>
                        <p className="text-xs uppercase font-bold tracking-widest text-muted-foreground">Tenant Signature</p>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-20 pt-8 border-t border-border text-center no-print">
                    <p className="text-[10px] text-muted-foreground italic">
                        This is a computer-generated document. Digital verification of this lease is available on the RentChain Property Management Platform.
                    </p>
                </div>
            </div>

            {/* Print Styles */}
            <style dangerouslySetInnerHTML={{
                __html: `
                @media print {
                    body { background: white !important; color: black !important; }
                    .no-print { display: none !important; }
                    .print\\:shadow-none { box-shadow: none !important; }
                    .print\\:border-none { border: none !important; }
                    .print\\:p-0 { padding: 0 !important; }
                    nav, aside, header { display: none !important; }
                    main { margin: 0 !important; padding: 0 !important; }
                }
            ` }} />
        </div>
    );
};

export default LeaseAgreement;
