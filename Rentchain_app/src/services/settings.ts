import api from './client';

export const settingsAPI = {
  getAgency: (companyId: any) => api.get('/settings/agency', { params: { company_id: companyId } }),
  updateAgency: (data: any) => api.put('/settings/agency', data),
  getSystem: () => api.get('/settings/system'),
  updateSystem: (data: any) => api.put('/settings/system', data),
};
