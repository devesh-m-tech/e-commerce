import { useState, useEffect, useRef, useMemo } from 'react';
import { SERVER_URL } from '../../config/envConfig.js';
import {
  Box,
  Button,
  Paper,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Chip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  InputAdornment,
  Autocomplete,
  CircularProgress,
  Tooltip,
  TablePagination,
  Checkbox,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SearchIcon from '@mui/icons-material/Search';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import * as XLSX from 'xlsx';
import '../styles/ComboOffers.css';
import AdminPageHeader from '../components/common/AdminPageHeader';
import AdminTableToolbar from '../components/common/AdminTableToolbar';
import AdminTableEmptyState from '../components/common/AdminTableEmptyState';
import { comboApi } from '../api/comboApi';
import { productApi } from '../api/productApi';
import { variantApi } from '../api/variantApi';
import { useSnackbar } from 'notistack';
import usePermissions from '../hooks/usePermissions';
import { PERMISSIONS, ACTIONS } from '../constants/permissions';

const compressImage = (base64String, maxWidth = 800) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64String;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
  });
};

const safeSetLocalStorage = (key, value) => {
  try {
    const serializedValue = JSON.stringify(value);
    localStorage.setItem(key, serializedValue);
    return true;
  } catch (error) {
    console.error(`Error saving to localStorage: ${error.message}`);
    return false;
  }
};

export const getVariantLabel = (variant) => {
  if (!variant) return 'Standard';
  const attrs = variant.attributes || {};
  const parts = [];
  if (attrs.size) parts.push(`Size: ${attrs.size}`);
  if (attrs.color) parts.push(`Color: ${attrs.color}`);
  if (attrs.weight) parts.push(`Weight: ${attrs.weight}`);
  if (attrs.shoe) parts.push(`Shoe: ${attrs.shoe}`);
  if (attrs.belt) parts.push(`Belt: ${attrs.belt}`);
  if (parts.length > 0) return parts.join(', ');

  if (variant.size && variant.size !== 'undefined') return variant.size;
  if (variant.color) return `Color: ${variant.color}`;
  if (variant.weight) return `Weight: ${variant.weight}`;
  if (variant.value) return variant.value;
  return 'Standard';
};

export const getVariantShortLabel = (variant) => {
  if (!variant) return 'Standard';
  const attrs = variant.attributes || {};
  if (attrs.size) return attrs.size;
  if (attrs.color) return attrs.color;
  if (attrs.weight) return attrs.weight;
  if (attrs.shoe) return attrs.shoe;
  if (attrs.belt) return attrs.belt;
  if (variant.size && variant.size !== 'undefined') return variant.size;
  if (variant.color) return variant.color;
  if (variant.weight) return variant.weight;
  if (variant.value) return variant.value;
  return 'Standard';
};

export const getVariantType = (variant) => {
  if (!variant) return 'color';
  if (variant.type && ['size', 'color', 'weight'].includes(variant.type)) {
    return variant.type;
  }
  const attrs = variant.attributes || {};
  if (attrs.size || attrs.shoe || attrs.belt) return 'size';
  if (attrs.weight) return 'weight';
  if (attrs.color) return 'color';
  if (variant.size && variant.size !== 'Standard' && variant.size !== 'undefined') return 'size';
  if (variant.weight) return 'weight';
  return 'color';
};

const ComboOffers = () => {
  const fileInputRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [productOptions, setProductOptions] = useState([]);
  const [comboOffers, setComboOffers] = useState(() => {
    try {
      const savedCombos = localStorage.getItem('comboOffers');
      return savedCombos ? JSON.parse(savedCombos) : [];
    } catch (error) {
      console.error('Error loading combo offers:', error);
      return [];
    }
  });
  const { canWrite, canDelete } = usePermissions();

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [selectedQuantities, setSelectedQuantities] = useState({});
  const [editCombo, setEditCombo] = useState(null);
  const [previewImage, setPreviewImage] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    discount: '',
    status: 'active',
    image: ''
  });
  const [errors, setErrors] = useState({});
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [comboToDelete, setComboToDelete] = useState(null);
  const { enqueueSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);

  const formatImageUrl = (imagePath) => {
    if (!imagePath) return 'https://via.placeholder.com/120';

    // Handle array of images
    if (Array.isArray(imagePath) && imagePath.length > 0) {
      imagePath = imagePath[0];
    }

    // Handle relative paths
    if (typeof imagePath === 'string') {
      if (imagePath.startsWith('http') || imagePath.startsWith('data:')) {
        return imagePath;
      }
      const backendBase = SERVER_URL;
      const clean = imagePath.replace(/\\/g, '/');
      return clean.startsWith('/') ? `${backendBase}${clean}` : `${backendBase}/${clean}`;
    }

    return 'https://via.placeholder.com/120';
  };

  const handleImageError = (e) => {
    console.log('Image failed to load:', e.target.src);
    e.target.src = 'https://via.placeholder.com/120';
    e.target.onerror = null; // Prevent infinite loop
  };

  const fetchCombos = async () => {
    try {
      const response = await comboApi.getAllCombos();
      const rawCombos = Array.isArray(response)
        ? response
        : Array.isArray(response?.combos)
        ? response.combos
        : Array.isArray(response?.data)
        ? response.data
        : [];
      
      const sortedCombos = rawCombos.sort((a, b) =>
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setComboOffers(sortedCombos);
    } catch (error) {
      console.error('Error fetching combos:', error);
      setComboOffers([]);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch all products with pagination handling
        let allProducts = [];
        let currentPage = 1;
        let hasMoreProducts = true;
        const pageSize = 1000; // Fetch 100 products at a time

        while (hasMoreProducts) {
          const productsResponse = await productApi.getAllProducts(currentPage, pageSize);
          if (productsResponse.success && productsResponse.products) {
            allProducts = [...allProducts, ...productsResponse.products];
            // If we got less than pageSize products, we've reached the end
            hasMoreProducts = productsResponse.products.length === pageSize;
            currentPage++;
          } else {
            hasMoreProducts = false;
            console.error('Failed to fetch products:', productsResponse);
          }
        }

        console.log('Total products fetched:', allProducts.length);

        // Fetch variants for each product
        const productsWithVariants = await Promise.all(
          allProducts.map(async (product) => {
            try {
              const variantsResponse = await variantApi.getProductVariants(product._id);
              return {
                ...product,
                variants: variantsResponse.success ? variantsResponse.variants : []
              };
            } catch (error) {
              console.error(`Error fetching variants for product ${product._id}:`, error);
              return {
                ...product,
                variants: []
              };
            }
          })
        );

        // Sort products by name for better organization
        const sortedProducts = productsWithVariants.sort((a, b) =>
          (a.pName || '').localeCompare(b.pName || '')
        );

        setProducts(sortedProducts);
        console.log('Products with variants:', sortedProducts.length);

        // Create flattened options array with product-variant combinations
        const options = sortedProducts.flatMap(product => {
          // Ensure product has a valid price
          const basePrice = product.pPrice || 0;

          // Create base product option
          const baseOption = {
            ...product,
            selectedVariant: null,
            optionLabel: `${product.pName} - Base Price (₹${basePrice})`
          };

          // If product has variants, create options for each variant
          if (product.variants && product.variants.length > 0) {
            const variantOptions = product.variants.map(variant => ({
              ...product,
              selectedVariant: variant,
              optionLabel: `${product.pName} - ${getVariantLabel(variant)} (₹${variant.price || basePrice})`
            }));
            return variantOptions;
          }

          // If no variants, return just the base option
          return [baseOption];
        });

        setProductOptions(options);
        console.log('Total product options:', options.length);

        // Fetch combos
        await fetchCombos();
      } catch (error) {
        console.error('Error fetching data:', error);
        enqueueSnackbar(error.message || 'Failed to fetch data', { variant: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [enqueueSnackbar]);

  const handleOpen = (combo = null) => {
    if (combo && !canWrite(PERMISSIONS.COMBO_OFFERS)) {
      enqueueSnackbar('You do not have permission to edit combo offers', { variant: 'error' });
      return;
    }

    if (combo) {
      setEditCombo(combo);
      setFormData({
        name: combo.ccName,
        description: combo.ccDescription,
        price: combo.ccPrice?.toString() || '',
        discount: combo.ccOffer?.toString() || '',
        status: combo.ccStatus,
        image: combo.ccImage?.[0] || ''
      });
      setPreviewImage(combo.ccImage || '');

      // Group products from combo while preserving all their available variants from products state
      const productMap = new Map();
      const variantsFromCombo = {};
      const quantitiesFromCombo = {};

      (combo.ccProducts || []).forEach(item => {
        const pId = item._id || item.product;
        const fullProduct = products.find(p => p._id === pId) || item;
        
        if (!productMap.has(pId)) {
          productMap.set(pId, {
            _id: pId,
            pName: item.pName || fullProduct.pName,
            pPrice: item.pPrice || fullProduct.pPrice,
            pImage: item.pImage || fullProduct.pImage,
            variants: fullProduct.variants && fullProduct.variants.length > 0 ? fullProduct.variants : (item.variant ? [item.variant] : []),
            quantity: item.quantity || 1
          });
        }

        if (item.variant) {
          if (!variantsFromCombo[pId]) variantsFromCombo[pId] = [];
          variantsFromCombo[pId].push(item.variant);
          quantitiesFromCombo[`${pId}_${item.variant._id}`] = item.quantity || 1;
        }
        quantitiesFromCombo[pId] = item.quantity || 1;
      });

      setSelectedProducts(Array.from(productMap.values()));
      setSelectedVariants(variantsFromCombo);
      setSelectedQuantities(quantitiesFromCombo);
    } else {
      setEditCombo(null);
      setFormData({
        name: '',
        description: '',
        price: '',
        discount: '',
        status: 'active',
        image: ''
      });
      setPreviewImage('');
      setSelectedProducts([]);
      setSelectedVariants({});
      setSelectedQuantities({});
    }
    setErrors({});
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditCombo(null);
    setSelectedProducts([]);
    setSelectedVariants({});
    setSelectedQuantities({});
    setPreviewImage('');
    setFormData({
      name: '',
      description: '',
      price: '',
      discount: '',
      status: 'active',
      image: ''
    });
    setErrors({});
  };

  const handleProductSelect = (event, newValue) => {
    if (newValue) {
      if (!selectedProducts.find(p => p._id === newValue._id)) {
        // Store the product with default quantity
        const productData = {
          _id: newValue._id,
          pName: newValue.pName,
          pPrice: newValue.pPrice,
          pImage: newValue.pImage,
          variants: newValue.variants || [],
          selectedVariant: newValue.selectedVariant,
          quantity: selectedQuantities[newValue._id] || 1
        };

        setSelectedProducts([...selectedProducts, productData]);
        // If specific variant was clicked in dropdown or default to first variant
        if (newValue.selectedVariant) {
          setSelectedVariants(prev => ({
            ...prev,
            [newValue._id]: [newValue.selectedVariant]
          }));
        } else if (newValue.variants && newValue.variants.length > 0) {
          setSelectedVariants(prev => ({
            ...prev,
            [newValue._id]: [newValue.variants[0]]
          }));
        }
        setSelectedQuantities(prev => ({
          ...prev,
          [newValue._id]: productData.quantity
        }));
      }
    }
  };

  const isVariantSelected = (productId, variantId) => {
    return (selectedVariants[productId] || []).some(v => v._id === variantId);
  };

  const handleToggleVariant = (productId, variant) => {
    setSelectedVariants(prev => {
      const current = prev[productId] || [];
      const exists = current.some(v => v._id === variant._id);
      if (exists) {
        return {
          ...prev,
          [productId]: current.filter(v => v._id !== variant._id)
        };
      } else {
        return {
          ...prev,
          [productId]: [...current, variant]
        };
      }
    });
  };

  const handleSelectAllVariants = (product) => {
    if (!product.variants) return;
    setSelectedVariants(prev => ({
      ...prev,
      [product._id]: [...product.variants]
    }));
  };

  const handleClearVariants = (productId) => {
    setSelectedVariants(prev => ({
      ...prev,
      [productId]: []
    }));
  };

  const handleRemoveProduct = (productId) => {
    setSelectedProducts(prev => prev.filter(p => p._id !== productId));
    setSelectedVariants(prev => {
      const newVariants = { ...prev };
      delete newVariants[productId];
      return newVariants;
    });
    setSelectedQuantities(prev => {
      const newQuantities = { ...prev };
      Object.keys(newQuantities).forEach(k => {
        if (k === productId || k.startsWith(`${productId}_`)) {
          delete newQuantities[k];
        }
      });
      return newQuantities;
    });
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.price) {
      newErrors.price = 'Price is required';
    } else if (isNaN(formData.price) || parseFloat(formData.price) < 0) {
      newErrors.price = 'Price must be a positive number';
    }
    if (!formData.discount) {
      newErrors.discount = 'Discount is required';
    } else if (isNaN(formData.discount) || parseFloat(formData.discount) < 0 || parseFloat(formData.discount) > 100) {
      newErrors.discount = 'Discount must be between 0 and 100';
    }
    const totalItems = selectedProducts.reduce((acc, p) => {
      const vCount = (selectedVariants[p._id] || []).length;
      return acc + (vCount > 0 ? vCount : 1);
    }, 0);

    if (selectedProducts.length < 2 && totalItems < 2) {
      newErrors.products = 'Select at least 2 products or variants for combo';
    }

    const productsWithoutVariants = selectedProducts.filter(product => {
      const hasVariants = product.variants && product.variants.length > 0;
      return hasVariants && (!selectedVariants[product._id] || selectedVariants[product._id].length === 0);
    });

    if (productsWithoutVariants.length > 0) {
      newErrors.variants = 'Please check at least one variant for each product with variants';
    }

    // Validate quantities
    const invalidQuantities = selectedProducts.filter(product => {
      const quantity = selectedQuantities[product._id] || 1;
      return quantity < 1 || !Number.isInteger(quantity);
    });

    if (invalidQuantities.length > 0) {
      newErrors.quantities = 'All quantities must be positive integers';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5000000) {
        setErrors(prev => ({
          ...prev,
          image: 'Image size should be less than 5MB'
        }));
        return;
      }

      try {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const compressedImage = await compressImage(reader.result);
          setPreviewImage(compressedImage);
          setFormData(prev => ({
            ...prev,
            image: compressedImage
          }));
          setErrors(prev => ({ ...prev, image: undefined }));
        };
        reader.readAsDataURL(file);
      } catch (error) {
        console.error('Error processing image:', error);
        setErrors(prev => ({
          ...prev,
          image: 'Failed to process image. Please try again.'
        }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setLoading(true);

      // Prepare the combo data with proper variant resolution
      const preparedProducts = [];
      selectedProducts.forEach(p => {
        if (!p || !p._id) return;
        const variantsForP = selectedVariants[p._id] || [];
        if (variantsForP.length > 0) {
          variantsForP.forEach(v => {
            preparedProducts.push({
              product: p._id,
              variant: {
                _id: v._id,
                type: getVariantType(v),
                size: getVariantLabel(v),
                price: Number(v.price || p.pPrice || 0)
              },
              quantity: selectedQuantities[`${p._id}_${v._id}`] || selectedQuantities[p._id] || 1
            });
          });
        } else {
          preparedProducts.push({
            product: p._id,
            variant: null,
            quantity: selectedQuantities[p._id] || 1
          });
        }
      });

      const comboData = {
        name: formData.name || '',
        description: formData.description || '',
        price: parseFloat(formData.price || 0),
        offer: parseFloat(formData.discount || 0),
        quantity: 1,
        status: formData.status || 'active',
        products: preparedProducts,
        images: previewImage ? [previewImage] : []
      };

      console.log('Combo data being sent:', comboData);
      console.log('Selected quantities:', selectedQuantities);

      // Validate the data before sending
      if (!comboData.name || !comboData.description || !comboData.price || comboData.products.length === 0) {
        throw new Error('Please fill in all required fields and select at least one product');
      }

      let response;
      if (editCombo) {
        response = await comboApi.updateCombo(editCombo._id, {
          ccName: comboData.name,
          ccDescription: comboData.description,
          ccPrice: comboData.price,
          ccOffer: comboData.offer,
          ccQuantity: comboData.quantity,
          ccStatus: comboData.status,
          ccProducts: comboData.products,
          ccImage: comboData.images
        });
        if (response?.success) {
          await fetchCombos();
          handleClose();
          enqueueSnackbar('Combo updated successfully', { variant: 'success' });
        } else {
          throw new Error(response?.message || 'Failed to update combo');
        }
      } else {
        response = await comboApi.createCombo(comboData);
        if (response?.success) {
          await fetchCombos();
          handleClose();
          enqueueSnackbar('Combo created successfully', { variant: 'success' });
        } else {
          throw new Error(response?.message || 'Failed to create combo');
        }
      }
    } catch (error) {
      console.error('Error saving combo:', error);
      enqueueSnackbar(error.message || 'Failed to save combo', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (combo) => {
    if (!canDelete(PERMISSIONS.COMBO_OFFERS)) {
      enqueueSnackbar('You do not have permission to delete combo offers', { variant: 'error' });
      return;
    }
    setComboToDelete(combo);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (comboToDelete) {
      try {
        setLoading(true);
        const response = await comboApi.deleteCombo(comboToDelete._id);
        await fetchCombos();
        enqueueSnackbar(response.message || 'Combo deleted successfully', { variant: 'success' });
      } catch (error) {
        console.error('Error deleting combo:', error);
        enqueueSnackbar(error.message || 'Failed to delete combo', { variant: 'error' });
      } finally {
        setLoading(false);
        setDeleteConfirmOpen(false);
        setComboToDelete(null);
      }
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirmOpen(false);
    setComboToDelete(null);
  };

  const handleEditClick = (combo) => {
    if (!canWrite(PERMISSIONS.COMBO_OFFERS)) {
      enqueueSnackbar('You do not have permission to edit combo offers', { variant: 'error' });
      return;
    }
    handleOpen(combo);
  };

  const filteredComboOffers = useMemo(() => {
    return (comboOffers || []).filter(combo => {
      const searchLower = (searchQuery || '').toLowerCase().trim();
      const matchesSearch = !searchLower ||
        (combo.ccName?.toLowerCase() || '').includes(searchLower) ||
        (combo.ccDescription?.toLowerCase() || '').includes(searchLower) ||
        (combo.ccProducts?.some(product =>
          (product.pName?.toLowerCase() || '').includes(searchLower) ||
          (getVariantLabel(product.variant).toLowerCase()).includes(searchLower)
        ));

      const status = (combo.ccStatus || 'active').toLowerCase();
      const matchesStatus = statusFilter === 'all' || status === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [comboOffers, searchQuery, statusFilter]);

  const totalCombosCount = (comboOffers || []).length;
  const activeCombosCount = useMemo(() => (comboOffers || []).filter(c => (c.ccStatus || 'active').toLowerCase() === 'active').length, [comboOffers]);
  const inactiveCombosCount = useMemo(() => (comboOffers || []).filter(c => (c.ccStatus || '').toLowerCase() === 'inactive').length, [comboOffers]);

  const paginatedComboOffers = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredComboOffers.slice(start, start + rowsPerPage);
  }, [filteredComboOffers, page, rowsPerPage]);

  const handleExportToExcel = () => {
    // Prepare the data for export
    const exportData = comboOffers.map(combo => ({
      'ID': combo._id,
      'Combo Name': combo.ccName,
      'Description': combo.ccDescription,
      'Price': combo.ccPrice,
      'Offer': combo.ccOffer + '%',
      'Products': combo.ccProducts?.map(p => `${p.pName} ${p.variant ? `(${getVariantLabel(p.variant)})` : ''} (Qty: ${p.quantity || 1})`).join(', '),
      'Status': combo.ccStatus,
      'Created At': new Date(combo.createdAt).toLocaleDateString()
    }));

    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(exportData);

    // Create workbook
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Combo Offers');

    // Generate Excel file and trigger download
    XLSX.writeFile(wb, `combo_offers_list_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`);
  };

  const renderProductCard = (product) => {
    const checkedVariantsCount = (selectedVariants[product._id] || []).length;

    return (
      <Paper
        key={product._id}
        elevation={2}
        sx={{
          p: 2,
          mt: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          border: errors.variants && product.variants?.length > 0 && checkedVariantsCount === 0 ? '1px solid #f44336' : '1px solid #EDE2D2',
          borderRadius: 2,
          bgcolor: '#FFF'
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <img
              src={formatImageUrl(product.pImage)}
              alt={product.pName}
              style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: '6px', border: '1px solid #E0D4C5' }}
              onError={handleImageError}
            />
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#2C1810' }}>
                {product.pName}
              </Typography>
              <Typography variant="body2" sx={{ color: '#800000', fontWeight: 600 }}>
                Base Price: ₹{product.pPrice || 0}
              </Typography>
            </Box>
          </Box>
          <IconButton
            onClick={() => handleRemoveProduct(product._id)}
            color="error"
            size="small"
            title="Remove Product"
          >
            <DeleteIcon />
          </IconButton>
        </Box>

        {product.variants && product.variants.length > 0 && (
          <Box sx={{ mt: 0.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, flexWrap: 'wrap', gap: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#4A3728' }}>
                  Select Variant(s) (Multi-Check enabled):
                </Typography>
                <Chip
                  label={`${checkedVariantsCount} checked`}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.68rem',
                    bgcolor: checkedVariantsCount > 0 ? '#800000' : '#E0D4C5',
                    color: checkedVariantsCount > 0 ? '#FFF' : '#333'
                  }}
                />
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  size="small"
                  variant="outlined"
                  sx={{
                    fontSize: '0.72rem',
                    py: 0.2,
                    px: 1,
                    minWidth: 'auto',
                    borderColor: '#800000',
                    color: '#800000',
                    '&:hover': { bgcolor: '#FDF7F2', borderColor: '#800000' }
                  }}
                  onClick={() => handleSelectAllVariants(product)}
                >
                  Check All ({product.variants.length})
                </Button>
                <Button
                  size="small"
                  variant="text"
                  sx={{ fontSize: '0.72rem', py: 0.2, px: 1, minWidth: 'auto', color: '#777' }}
                  onClick={() => handleClearVariants(product._id)}
                >
                  Clear
                </Button>
              </Box>
            </Box>
            <Box sx={{
              display: 'flex',
              gap: 1,
              flexWrap: 'wrap',
              p: 1.5,
              bgcolor: '#FAF7F2',
              borderRadius: 1.5,
              border: '1px solid #EAE0D5'
            }}>
              {product.variants.map(variant => {
                const isSelected = isVariantSelected(product._id, variant._id);
                const labelText = getVariantLabel(variant);
                return (
                  <Chip
                    key={variant._id}
                    icon={
                      <Checkbox
                        size="small"
                        checked={isSelected}
                        sx={{
                          p: 0,
                          ml: 0.5,
                          color: isSelected ? '#FFF' : '#800000',
                          '&.Mui-checked': { color: '#FFF' }
                        }}
                      />
                    }
                    label={`${labelText} - ₹${variant.price || product.pPrice || 0}`}
                    onClick={() => handleToggleVariant(product._id, variant)}
                    color={isSelected ? 'primary' : 'default'}
                    variant={isSelected ? 'filled' : 'outlined'}
                    sx={{
                      cursor: 'pointer',
                      py: 2.2,
                      px: 0.8,
                      borderRadius: '8px',
                      fontWeight: isSelected ? 600 : 500,
                      bgcolor: isSelected ? '#800000 !important' : '#FFFFFF',
                      borderColor: isSelected ? '#800000' : '#D5C7B7',
                      color: isSelected ? '#FFFFFF !important' : '#2C1810',
                      boxShadow: isSelected ? '0 2px 6px rgba(128,0,0,0.22)' : 'none',
                      transition: 'all 0.15s ease-in-out',
                      '&:hover': {
                        bgcolor: isSelected ? '#680000 !important' : '#F2E8DC',
                      }
                    }}
                  />
                );
              })}
            </Box>
            {errors.variants && (!selectedVariants[product._id] || selectedVariants[product._id].length === 0) && (
              <Typography
                color="error"
                variant="caption"
                sx={{
                  display: 'block',
                  mt: 0.8,
                  fontWeight: 'bold'
                }}
              >
                Please check at least one variant for this product
              </Typography>
            )}
          </Box>
        )}

        <TextField
          fullWidth
          label="Quantity"
          type="number"
          min="1"
          value={selectedQuantities[product._id] || 1}
          onChange={(e) => {
            const value = parseInt(e.target.value) || 1;
            const validValue = Math.max(1, value);
            setSelectedQuantities(prev => ({
              ...prev,
              [product._id]: validValue
            }));
          }}
          InputProps={{
            startAdornment: <InputAdornment position="start">Qty</InputAdornment>,
          }}
          size="small"
          sx={{ mt: 0.5 }}
          error={!!errors.quantities}
          helperText={errors.quantities}
        />
      </Paper>
    );
  };

  return (
    <Box className="admin-page-container">
      <AdminPageHeader
        title="Combo Offers & Gift Hampers"
        subtitle="Curate festive saree pairings, matching silk accessories, and special festive value bundles"
        icon={ShoppingBagIcon}
        badges={[
          { label: 'Total Combos', count: totalCombosCount },
          { label: 'Active', count: activeCombosCount, color: 'success' },
          { label: 'Inactive', count: inactiveCombosCount, color: 'error' }
        ]}
        onExport={handleExportToExcel}
        exportLabel="Export to Excel"
        primaryAction={{
          label: 'Add Combo Offer',
          icon: <AddIcon />,
          onClick: () => handleOpen(),
        }}
        onPrimaryAction={() => handleOpen()}
        primaryActionLabel="Add Combo Offer"
        primaryActionIcon={AddIcon}
      />

      <AdminTableToolbar
        searchPlaceholder="Search combo offers by name, description, or included products..."
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(0);
        }}
        filters={[
          {
            id: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All Statuses', value: 'all' },
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' }
            ]
          }
        ]}
        quickFilters={{
          selected: statusFilter,
          onChange: (val) => {
            setStatusFilter(val);
            setPage(0);
          },
          options: [
            { label: 'All', value: 'all', count: totalCombosCount },
            { label: 'Active', value: 'active', count: activeCombosCount, color: 'success' },
            { label: 'Inactive', value: 'inactive', count: inactiveCombosCount, color: 'error' }
          ]
        }}
        totalCount={totalCombosCount}
        filteredCount={filteredComboOffers.length}
        onResetFilters={() => {
          setSearchQuery('');
          setStatusFilter('all');
          setPage(0);
        }}
      />

      <TableContainer component={Paper} className="admin-table-paper">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell className="admin-table-th" width="80px">Image</TableCell>
              <TableCell className="admin-table-th">Combo Details</TableCell>
              <TableCell className="admin-table-th">Included Products</TableCell>
              <TableCell className="admin-table-th" width="140px">Price & Offer</TableCell>
              <TableCell className="admin-table-th" width="110px">Status</TableCell>
              <TableCell className="admin-table-th" width="100px" align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  <CircularProgress size={32} sx={{ color: '#6D1734' }} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, fontWeight: 500 }}>
                    Loading combo offers...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : paginatedComboOffers.length === 0 ? (
              <AdminTableEmptyState
                colSpan={6}
                title="No combo offers found"
                subtitle={comboOffers.length === 0 ? "You haven't created any combo offers yet. Click below to add your first festive gift hamper or combo deal." : "Try adjusting your search query or filter options."}
                action={{
                  label: 'Add Combo Offer',
                  icon: <AddIcon />,
                  onClick: () => handleOpen(),
                }}
                onReset={searchQuery || statusFilter !== 'all' ? () => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setPage(0);
                } : undefined}
              />
            ) : (
              paginatedComboOffers.map((combo) => {
                const discountedPrice = (combo.ccPrice || 0) * (1 - (combo.ccOffer || 0) / 100);
                return (
                  <TableRow key={combo._id} className="admin-table-row">
                    <TableCell className="admin-table-cell">
                      <Box sx={{
                        width: 56,
                        height: 56,
                        borderRadius: '6px',
                        overflow: 'hidden',
                        border: '1px solid #EDE2D2',
                        bgcolor: '#FAF7F2'
                      }}>
                        <img
                          src={formatImageUrl(combo.ccImage)}
                          alt={combo.ccName}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                          }}
                          onError={handleImageError}
                          loading="lazy"
                        />
                      </Box>
                    </TableCell>
                    <TableCell className="admin-table-cell">
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#282321', mb: 0.5 }}>
                        {combo.ccName}
                      </Typography>
                      {combo.ccDescription && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebKitLineClamp: 2, WebKitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {combo.ccDescription}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell className="admin-table-cell">
                      <Box sx={{
                        maxHeight: '160px',
                        overflowY: 'auto',
                        pr: 0.5,
                        '&::-webkit-scrollbar': { width: '4px' },
                        '&::-webkit-scrollbar-thumb': { bgcolor: '#DDD', borderRadius: '2px' }
                      }}>
                        {combo.ccProducts?.map((product, index) => (
                          <Box
                            key={`${product._id || index}-${index}`}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1,
                              py: 0.5,
                              borderBottom: index < (combo.ccProducts?.length || 0) - 1 ? '1px dashed #EDE2D2' : 'none'
                            }}
                          >
                            <Box sx={{
                              width: 32,
                              height: 32,
                              borderRadius: '4px',
                              overflow: 'hidden',
                              border: '1px solid #EDE2D2',
                              flexShrink: 0,
                              bgcolor: '#FFF'
                            }}>
                              <img
                                src={formatImageUrl(product.pImage)}
                                alt={product.pName}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={handleImageError}
                                loading="lazy"
                              />
                            </Box>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography variant="caption" sx={{
                                display: 'block',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}>
                                {product.pName}
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', flexWrap: 'wrap' }}>
                                <Typography variant="caption" color="success.main" className="font-number" sx={{ fontWeight: 600 }}>
                                  Qty: {product.quantity || 1}
                                </Typography>
                                {product.variant && (
                                  <>
                                    <Typography variant="caption" color="text.secondary">•</Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {getVariantLabel(product.variant)}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">•</Typography>
                                    <Typography variant="caption" color="primary.main" className="font-number" sx={{ fontWeight: 600 }}>
                                      ₹{Number(product.variant.price || 0).toLocaleString('en-IN')}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">•</Typography>
                                    <Typography variant="caption" className="font-number" color={parseInt(product.variant.stock) > 0 ? 'success.main' : 'error.main'}>
                                      Stock: {product.variant.stock || 0}
                                    </Typography>
                                  </>
                                )}
                              </Box>
                            </Box>
                          </Box>
                        ))}
                      </Box>
                    </TableCell>
                    <TableCell className="admin-table-cell">
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.3 }}>
                        <Typography variant="caption" color="text.secondary" className="font-number" sx={{ textDecoration: 'line-through' }}>
                          ₹{Number(combo.ccPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Typography>
                        <Chip
                          label={`-${combo.ccOffer || 0}% OFF`}
                          size="small"
                          className="font-number"
                          sx={{
                            height: '18px',
                            width: 'fit-content',
                            bgcolor: '#FFF0F0',
                            color: '#D32F2F',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            borderRadius: '3px',
                            border: '1px solid #FFCDD2'
                          }}
                        />
                        <Typography variant="subtitle2" className="font-number" sx={{ fontWeight: 800, color: '#2E7D32', fontSize: '0.92rem' }}>
                          ₹{discountedPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell className="admin-table-cell">
                      <Chip
                        label={combo.ccStatus === 'active' ? 'Active' : 'Inactive'}
                        size="small"
                        sx={{
                          height: '22px',
                          textTransform: 'capitalize',
                          fontWeight: 700,
                          fontSize: '0.72rem',
                          borderRadius: '3px',
                          bgcolor: combo.ccStatus === 'active' ? 'rgba(46, 125, 50, 0.08)' : 'rgba(211, 47, 47, 0.08)',
                          color: combo.ccStatus === 'active' ? '#2E7D32' : '#D32F2F',
                          border: combo.ccStatus === 'active' ? '1px solid rgba(46, 125, 50, 0.25)' : '1px solid rgba(211, 47, 47, 0.25)'
                        }}
                      />
                    </TableCell>
                    <TableCell className="admin-table-cell" align="right">
                      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                        <Tooltip title="Edit Combo">
                          <IconButton
                            onClick={() => handleEditClick(combo)}
                            size="small"
                            color="primary"
                            disabled={!canWrite(PERMISSIONS.COMBO_OFFERS)}
                            sx={{ p: 0.75, border: '1px solid #EDE2D2', borderRadius: '4px' }}
                          >
                            <EditIcon sx={{ fontSize: '1rem' }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Combo">
                          <IconButton
                            onClick={() => handleDeleteClick(combo)}
                            size="small"
                            color="error"
                            disabled={!canDelete(PERMISSIONS.COMBO_OFFERS)}
                            sx={{ p: 0.75, border: '1px solid #FFCDD2', borderRadius: '4px' }}
                          >
                            <DeleteIcon sx={{ fontSize: '1rem' }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          className="admin-pagination font-number"
          count={filteredComboOffers.length}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </TableContainer>

      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>
          {loading ? <CircularProgress size={24} /> : (editCombo ? 'Edit Combo Offer' : 'Create Combo Offer')}
        </DialogTitle>
        <DialogContent>
          <Box component="form" sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Box
                  className="image-upload-container"
                  onClick={() => fileInputRef.current.click()}
                  sx={{
                    height: 200,
                    border: '2px dashed #ccc',
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    backgroundImage: previewImage ? `url(${formatImageUrl(previewImage)})` : 'none',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  {!previewImage && (
                    <Box sx={{ textAlign: 'center' }}>
                      <CloudUploadIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
                      <Typography color="text.secondary">
                        Click to upload combo image
                      </Typography>
                    </Box>
                  )}
                </Box>
                {errors.image && (
                  <Typography color="error" variant="caption">
                    {errors.image}
                  </Typography>
                )}
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Combo Name"
                  name="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  error={!!errors.name}
                  helperText={errors.name}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Description"
                  name="description"
                  multiline
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  error={!!errors.description}
                  helperText={errors.description}
                />
              </Grid>

              <Grid item xs={12}>
                <Autocomplete
                  multiple
                  disableCloseOnSelect
                  options={products}
                  getOptionLabel={(option) => option.pName || ''}
                  isOptionEqualToValue={(option, value) => option._id === value._id}
                  value={selectedProducts}
                  onChange={(event, newValues) => {
                    setSelectedProducts(newValues);
                    // Initialize variants & quantities for newly checked products
                    newValues.forEach(product => {
                      if (product.variants && product.variants.length > 0) {
                        if (!selectedVariants[product._id] || selectedVariants[product._id].length === 0) {
                          setSelectedVariants(prev => ({
                            ...prev,
                            [product._id]: [product.variants[0]]
                          }));
                        }
                      }
                      if (!selectedQuantities[product._id]) {
                        setSelectedQuantities(prev => ({
                          ...prev,
                          [product._id]: 1
                        }));
                      }
                    });
                  }}
                  renderOption={(props, option, { selected }) => (
                    <Box component="li" {...props} key={option._id}>
                      <Checkbox
                        checked={selected}
                        sx={{
                          mr: 1,
                          color: '#800000',
                          '&.Mui-checked': { color: '#800000' }
                        }}
                      />
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1 }}>
                        <img
                          src={formatImageUrl(option.pImage)}
                          alt={option.pName}
                          style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: '4px', border: '1px solid #E0D4C5' }}
                          onError={handleImageError}
                        />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#2C1810' }}>
                            {option.pName}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 0.2 }}>
                            <Typography variant="caption" sx={{ color: '#800000', fontWeight: 600 }}>
                              ₹{option.pPrice || 0}
                            </Typography>
                            {option.variants && option.variants.length > 0 && (
                              <Chip
                                label={`${option.variants.length} variant(s)`}
                                size="small"
                                sx={{ height: 18, fontSize: '0.65rem', bgcolor: '#F5EBE1', color: '#800000' }}
                              />
                            )}
                          </Box>
                        </Box>
                      </Box>
                    </Box>
                  )}
                  renderTags={() => null}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Search & Multi-Check Products for Combo *"
                      placeholder={selectedProducts.length === 0 ? "Click to search and check multiple products..." : `${selectedProducts.length} product(s) checked`}
                      variant="outlined"
                      error={!!errors.products}
                      helperText={errors.products || "Click and check 2 or more products from the dropdown"}
                    />
                  )}
                  filterOptions={(options, { inputValue }) => {
                    const searchTerm = inputValue.toLowerCase().trim();
                    if (!searchTerm) return options;
                    return options.filter(option =>
                      (option.pName || '').toLowerCase().includes(searchTerm) ||
                      (option.variants || []).some(v => getVariantLabel(v).toLowerCase().includes(searchTerm))
                    );
                  }}
                />

                {selectedProducts.length > 0 && (
                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#800000' }}>
                      Selected Products ({selectedProducts.length})
                    </Typography>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => {
                        setSelectedProducts([]);
                        setSelectedVariants({});
                        setSelectedQuantities({});
                      }}
                      sx={{ fontSize: '0.75rem' }}
                    >
                      Clear All Products
                    </Button>
                  </Box>
                )}

                {selectedProducts.map(product => renderProductCard(product))}
              </Grid>

              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Price (₹)"
                  name="price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  error={!!errors.price}
                  helperText={errors.price}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                  }}
                />
              </Grid>

              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Discount (%)"
                  name="discount"
                  type="number"
                  value={formData.discount}
                  onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                  error={!!errors.discount}
                  helperText={errors.discount}
                  InputProps={{
                    endAdornment: <InputAdornment position="end">%</InputAdornment>,
                  }}
                />
              </Grid>

              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    label="Status"
                  >
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained" disabled={loading}>
            {editCombo ? 'Update Combo' : 'Create Combo'}
          </Button>
        </DialogActions>
      </Dialog>

      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleImageUpload}
      />

      <Dialog
        open={deleteConfirmOpen}
        onClose={handleCancelDelete}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6" component="div">
            Confirm Delete
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 2 }}>
            <Typography>
              Are you sure you want to delete the combo offer "{comboToDelete?.ccName}"?
            </Typography>
            {comboToDelete && (
              <Box sx={{ mt: 2, bgcolor: 'background.paper', p: 2, borderRadius: 1 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Combo Details:
                </Typography>
                <Typography variant="body2">
                  Products: {comboToDelete.ccProducts?.length || 0}
                </Typography>
                <Typography variant="body2">
                  Price: ₹{comboToDelete.ccPrice?.toFixed(2)}
                </Typography>
                <Typography variant="body2">
                  Discount: {comboToDelete.ccOffer}%
                </Typography>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={handleCancelDelete}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            variant="contained"
            color="error"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <DeleteIcon />}
          >
            {loading ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ComboOffers; 