import api from './client';

export const settingsAPI = {
  getAgency: (companyId) => api.get('/settings/agency', { params: { company_id: companyId } }),
  updateAgency: (data) => api.put('/settings/agency', data),
  getSystem: () => api.get('/settings/system'),
  updateSystem: (data) => api.put('/settings/system', data),
};
