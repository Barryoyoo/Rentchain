import api from './client';

export const chatbotAPI = {
  ask: (question) => api.post('/chatbot/ask', { question }),
};
