import api from './client';

export const filesAPI = {
  upload: (file: any) => {
    const formData = new FormData();
    // Assuming file is an object with uri, type, and name (standard React Native file upload)
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};
