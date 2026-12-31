import axiosInstance from './axiosInstance';

// Get all deals (supports optional query params e.g. { status, activeOnly })
export const getAllDeals = async (params = {}) => {
  try {
    const response = await axiosInstance.get('/all/deals', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Get deal by ID
export const getDealById = async (dealsId) => {
  try {
    const response = await axiosInstance.get(`/deals/${dealsId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Add new deal
export const addDeal = async (formData) => {
  try {
    const products = formData.get('products');
    if (!products) {
      throw new Error('Products are required');
    }

    if (Array.isArray(products)) {
      formData.set('products', JSON.stringify(products));
    } else if (typeof products === 'string' && !products.startsWith('[')) {
      try {
        const parsedProducts = JSON.parse(products);
        if (Array.isArray(parsedProducts)) {
          formData.set('products', JSON.stringify(parsedProducts));
        }
      } catch {
        throw new Error('Invalid products format');
      }
    }

    const response = await axiosInstance.post('/add/deals', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Update deal
export const updateDeal = async (dealsId, formData) => {
  try {
    const products = formData.get('products');
    if (products) {
      if (Array.isArray(products)) {
        formData.set('products', JSON.stringify(products));
      } else if (typeof products === 'string' && !products.startsWith('[')) {
        try {
          const parsedProducts = JSON.parse(products);
          if (Array.isArray(parsedProducts)) {
            formData.set('products', JSON.stringify(parsedProducts));
          }
        } catch {
          throw new Error('Invalid products format');
        }
      }
    }

    const response = await axiosInstance.put(`/update/deals/${dealsId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Quick toggle deal status (active / inactive)
export const toggleDealStatus = async (dealsId, status) => {
  try {
    const response = await axiosInstance.patch(`/deals/${dealsId}/toggle-status`, status ? { status } : {});
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Quick toggle featured spotlight deal on /deals
export const setFeaturedDeal = async (dealsId, isFeatured) => {
  try {
    const response = await axiosInstance.patch(`/deals/${dealsId}/featured`, { isFeatured });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Delete deal
export const deleteDeal = async (dealsId) => {
  try {
    const response = await axiosInstance.delete(`/delete/deals/${dealsId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Get /deals storefront page content config
export const getDealsPageConfig = async () => {
  try {
    const response = await axiosInstance.get('/deals/config');
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Update /deals storefront page content config
export const updateDealsPageConfig = async (config) => {
  try {
    const response = await axiosInstance.put('/deals/config', config);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};
