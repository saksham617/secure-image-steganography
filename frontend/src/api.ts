import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

export const hideMessage = async (formData: FormData) => {
  const response = await axios.post(`${API_URL}/hide`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const revealMessage = async (formData: FormData) => {
  const response = await axios.post(`${API_URL}/reveal`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const getBfsDemoData = async (roots: {x: number, y: number}[]) => {
  const response = await axios.post(`${API_URL}/bfs-demo`, {
    width: 20,
    height: 20,
    roots: roots.map(r => [r.x, r.y])
  });
  return response.data;
};

export const hideAudioMessage = async (formData: FormData) => {
  const response = await axios.post(`${API_URL}/hide-audio`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const revealAudioMessage = async (formData: FormData) => {
  const response = await axios.post(`${API_URL}/reveal-audio`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
