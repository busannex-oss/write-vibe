import { base44 } from '@/api/base44Client';
export const masterRequest = async (action, fields = {}) => (await base44.functions.invoke('workflowMaster', { action, ...fields })).data;
export const workflowLink = id => `/Settings?tab=workflow-master${id ? `&workflow=${encodeURIComponent(id)}` : ''}`;
export const masterError = error => error?.response?.data?.error || 'Unable to complete this request. Try again.';