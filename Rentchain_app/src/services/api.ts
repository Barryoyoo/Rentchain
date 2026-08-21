import api from './client';
import { authAPI } from './auth';
import { usersAPI } from './users';
import { propertiesAPI } from './properties';
import { tenantsAPI } from './tenants';
import { transactionsAPI } from './transactions';
import { notificationsAPI } from './notifications';
import { verificationsAPI } from './verifications';
import { analyticsAPI } from './analytics';
import { communitiesAPI } from './communities';
import { auditLogsAPI } from './auditLogs';
import { filesAPI } from './files';
import { settingsAPI } from './settings';
import { publicAPI } from './public';
import { bookingsAPI } from './bookings';

// Re-export all modular services to avoid breaking existing imports in pages/components
export {
  api,
  authAPI,
  usersAPI,
  propertiesAPI,
  tenantsAPI,
  transactionsAPI,
  notificationsAPI,
  verificationsAPI,
  analyticsAPI,
  communitiesAPI,
  auditLogsAPI,
  filesAPI,
  settingsAPI,
  publicAPI,
  bookingsAPI
};

export default api;
