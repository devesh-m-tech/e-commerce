import axiosInstance from "./axiosInstance";

export const createDeals = async (dealsData) => {
  const response = await axiosInstance.post('/add/deals', dealsData);
  return response.data;
};

export const getAllDeals = async (params = {}) => {
  const response = await axiosInstance.get('/all/deals', { params });
  return response.data;
};

export const getActiveDeals = async () => {
  const response = await axiosInstance.get('/all/deals', {
    params: { activeOnly: true },
  });
  return response.data;
};

export const getDealsPageConfig = async () => {
  const response = await axiosInstance.get('/deals/config');
  return response.data;
};
