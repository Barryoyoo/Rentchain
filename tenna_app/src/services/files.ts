import api from './client';

export const filesAPI = {
  upload: (file: any) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  uploadMultiple: (files: any[]) => {
    const formData = new FormData();
    files.forEach((f) => {
      formData.append('files', f);
    });
    return api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};
