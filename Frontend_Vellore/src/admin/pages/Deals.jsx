import { useState, useEffect, useMemo } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  CircularProgress,
  Alert,
  TablePagination,
  Avatar,
  Tooltip,
  Autocomplete,
  InputAdornment,
  Switch,
  FormControlLabel,
  Tabs,
  Tab,
  Divider,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import TuneIcon from '@mui/icons-material/Tune';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import SaveIcon from '@mui/icons-material/Save';
import * as XLSX from 'xlsx';
import { useSnackbar } from 'notistack';
import {
  getAllDeals,
  addDeal,
  updateDeal,
  deleteDeal,
  toggleDealStatus,
  setFeaturedDeal,
  getDealsPageConfig,
  updateDealsPageConfig,
} from '../api/dealsApi';
import { productApi } from '../api/productApi';
import { variantApi } from '../api/variantApi';
import { SERVER_URL } from '../../config/envConfig.js';
import AdminPageHeader from '../components/common/AdminPageHeader';
import AdminTableToolbar from '../components/common/AdminTableToolbar';
import AdminTableEmptyState from '../components/common/AdminTableEmptyState';

const formatImageUrl = (raw) => {
  if (!raw) return '';
  let url = raw;
  if (Array.isArray(raw)) {
    url = raw[0] || '';
  } else if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      url = Array.isArray(parsed) ? parsed[0] || '' : raw;
    } catch {
      url = raw;
    }
  }
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  const cleanUrl = trimmed.replace(/\\/g, '/').replace(/^\/+/, '');
  return `${SERVER_URL}/${cleanUrl}`;
};

const getVariantLabel = (variant) => {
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

const DEFAULT_CONFIG = {
  heroBadge: 'Festive Weaves & Heirloom Savings • Shri Deepaalaya Silks',
  heroTitle: 'Royal Handloom Offers & Festive Deals',
  heroSubtitle:
    'Authentic handwoven pure silk sarees, auspicious wedding pattu, and handcrafted temple jewellery curated with limited-edition festive privileges directly from our Vellore vaults.',
  stats: [
    { value: 'Up to 25% OFF', label: 'Authentic Handlooms' },
    { value: '100% Pure Silk', label: 'Silk Mark Certified' },
    { value: '24–48h Dispatch', label: 'From Vellore Showroom' },
    { value: 'Free Insured Air', label: 'On Eligible Orders' },
  ],
  spotlightRibbon: 'LIMITED EDITION',
  showSummaryCards: true,
  summaryEyebrow: 'CELEBRATION CATALOG',
  summaryHeading: 'Active Store Offers & Collections',
  summarySubtitle: 'Special edition packages curated by our master handloom stylists in Vellore.',
  productsEyebrow: 'HANDPICKED PIECES',
  productsHeading: 'Products with Exclusive Offer Pricing',
  productsSubtitle: 'Direct weaver prices on qualifying bridal sarees and heirloom accessories.',
  showCouponsSection: true,
  couponsEyebrow: 'COUPONS & COURTESIES',
  couponsHeading: 'Boutique Discount Codes',
  couponsSubtitle: 'Apply these promotional codes at checkout for instant order privileges.',
  showGuaranteeStrip: true,
  emptyTitle: 'No Active Deals Right Now',
  emptySubtitle: 'Our artisans are curating the next festive showcase. Explore our full collection or check back soon!',
};

const Deals = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [configLoading, setConfigLoading] = useState(false);
  const [configSaving, setConfigSaving] = useState(false);
  const [error, setError] = useState(null);
  const [deals, setDeals] = useState([]);
  const [open, setOpen] = useState(false);
  const [editDeal, setEditDeal] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { enqueueSnackbar } = useSnackbar();

  // Page settings state
  const [pageConfig, setPageConfig] = useState(DEFAULT_CONFIG);

  // Products & variants lookup state
  const [availableProducts, setAvailableProducts] = useState([]);
  const [productVariantsMap, setProductVariantsMap] = useState({});
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [previewImage, setPreviewImage] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    badge: 'Festive Deal',
    priority: 0,
    isFeatured: false,
    image: null,
    imageUrl: '',
    products: [],
    startDate: '',
    endDate: '',
    status: 'active',
  });

  const [selectedProduct, setSelectedProduct] = useState({
    product: '',
    productDetails: null,
    dealPrice: '',
    dealDiscount: '',
    variant: '',
    variantDetails: null,
    originalPrice: 0,
  });

  useEffect(() => {
    fetchDeals();
    fetchProducts();
    fetchPageConfig();
  }, []);

  const fetchDeals = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAllDeals();
      const rawDeals = Array.isArray(response?.deals)
        ? response.deals
        : Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
        ? response
        : [];
      setDeals(rawDeals);
    } catch (err) {
      setError(err?.error || err?.message || 'Failed to fetch deals');
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await productApi.getAllProducts(1, 1000);
      if (response?.success && Array.isArray(response.products)) {
        setAvailableProducts(response.products);
      }
    } catch (err) {
      console.error('Error fetching products for deals:', err);
    }
  };

  const fetchPageConfig = async () => {
    try {
      setConfigLoading(true);
      const res = await getDealsPageConfig();
      if (res?.success && res.config) {
        setPageConfig({
          ...DEFAULT_CONFIG,
          ...res.config,
          stats: Array.isArray(res.config.stats) ? res.config.stats : DEFAULT_CONFIG.stats,
        });
      }
    } catch (err) {
      console.error('Error fetching deals page config:', err);
    } finally {
      setConfigLoading(false);
    }
  };

  const handleOpen = (deal = null) => {
    if (deal) {
      setEditDeal(deal);
      setFormData({
        title: deal.title || '',
        content: deal.content || '',
        badge: deal.badge || 'Festive Deal',
        priority: deal.priority ?? 0,
        isFeatured: Boolean(deal.isFeatured),
        image: null,
        imageUrl: '',
        products: (deal.products || []).map((p) => ({
          product: p.product?._id || p.product,
          productDetails: p.product && typeof p.product === 'object' ? p.product : null,
          variant: p.variant?._id || p.variant || null,
          variantDetails: p.variant && typeof p.variant === 'object' ? p.variant : null,
          dealPrice: p.dealPrice ?? '',
          dealDiscount: p.dealDiscount ?? '',
          originalPrice: p.variant?.price || p.product?.pPrice || 0,
        })),
        startDate: deal.startDate ? new Date(deal.startDate).toISOString().split('T')[0] : '',
        endDate: deal.endDate ? new Date(deal.endDate).toISOString().split('T')[0] : '',
        status: deal.status || 'active',
      });
      setPreviewImage(deal.image ? formatImageUrl(deal.image) : '');
    } else {
      const today = new Date().toISOString().split('T')[0];
      const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
      setEditDeal(null);
      setFormData({
        title: '',
        content: '',
        badge: 'Festive Deal',
        priority: 0,
        isFeatured: deals.length === 0,
        image: null,
        imageUrl: '',
        products: [],
        startDate: today,
        endDate: nextWeek,
        status: 'active',
      });
      setPreviewImage('');
    }
    setSelectedProduct({
      product: '',
      productDetails: null,
      dealPrice: '',
      dealDiscount: '',
      variant: '',
      variantDetails: null,
      originalPrice: 0,
    });
    setError(null);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditDeal(null);
    setError(null);
    setPreviewImage('');
    setSelectedProduct({
      product: '',
      productDetails: null,
      dealPrice: '',
      dealDiscount: '',
      variant: '',
      variantDetails: null,
      originalPrice: 0,
    });
  };

  const handleChange = (e) => {
    const { name, value, files, type, checked } = e.target;
    if (name === 'image' && files && files[0]) {
      const file = files[0];
      setFormData((prev) => ({
        ...prev,
        image: file,
        imageUrl: '',
      }));
      setPreviewImage(URL.createObjectURL(file));
    } else if (name === 'imageUrl') {
      setFormData((prev) => ({
        ...prev,
        imageUrl: value,
        image: value.trim() ? null : prev.image,
      }));
      if (value.trim()) {
        setPreviewImage(formatImageUrl(value.trim()));
      } else if (editDeal?.image) {
        setPreviewImage(formatImageUrl(editDeal.image));
      } else {
        setPreviewImage('');
      }
    } else if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleProductSelect = async (event, product) => {
    if (!product) {
      setSelectedProduct({
        product: '',
        productDetails: null,
        dealPrice: '',
        dealDiscount: '',
        variant: '',
        variantDetails: null,
        originalPrice: 0,
      });
      return;
    }

    const basePrice = Number(product.pPrice) || 0;
    const defaultDiscount = 20;
    const defaultDealPrice = basePrice > 0 ? Math.round(basePrice * (1 - defaultDiscount / 100)) : '';

    setSelectedProduct({
      product: product._id,
      productDetails: product,
      variant: '',
      variantDetails: null,
      originalPrice: basePrice,
      dealPrice: defaultDealPrice,
      dealDiscount: defaultDiscount,
    });

    if (!productVariantsMap[product._id]) {
      try {
        setLoadingVariants(true);
        const res = await variantApi.getProductVariants(product._id);
        if (res?.success && Array.isArray(res.variants)) {
          setProductVariantsMap((prev) => ({
            ...prev,
            [product._id]: res.variants,
          }));
        }
      } catch (e) {
        console.error('Error fetching variants:', e);
      } finally {
        setLoadingVariants(false);
      }
    }
  };

  const handleVariantSelect = (e) => {
    const variantId = e.target.value;
    const currentVariants = productVariantsMap[selectedProduct.product] || [];
    const variantObj = currentVariants.find((v) => v._id === variantId) || null;

    const refPrice = variantObj?.price
      ? Number(variantObj.price)
      : Number(selectedProduct.productDetails?.pPrice || 0);
    const discount = Number(selectedProduct.dealDiscount) || 20;
    const computedPrice = refPrice > 0 ? Math.round(refPrice * (1 - discount / 100)) : selectedProduct.dealPrice;

    setSelectedProduct((prev) => ({
      ...prev,
      variant: variantId,
      variantDetails: variantObj,
      originalPrice: refPrice,
      dealPrice: computedPrice,
    }));
  };

  const handleDealPriceChange = (e) => {
    const newPrice = e.target.value;
    const orig = Number(selectedProduct.originalPrice) || 0;
    let computedDiscount = selectedProduct.dealDiscount;

    if (orig > 0 && newPrice !== '' && !isNaN(newPrice)) {
      const p = Number(newPrice);
      if (p <= orig) {
        computedDiscount = Math.round(((orig - p) / orig) * 100);
      }
    }

    setSelectedProduct((prev) => ({
      ...prev,
      dealPrice: newPrice,
      dealDiscount: computedDiscount,
    }));
  };

  const handleDealDiscountChange = (e) => {
    const newDiscount = e.target.value;
    const orig = Number(selectedProduct.originalPrice) || 0;
    let computedPrice = selectedProduct.dealPrice;

    if (orig > 0 && newDiscount !== '' && !isNaN(newDiscount)) {
      const d = Number(newDiscount);
      if (d >= 0 && d <= 100) {
        computedPrice = Math.round(orig * (1 - d / 100));
      }
    }

    setSelectedProduct((prev) => ({
      ...prev,
      dealDiscount: newDiscount,
      dealPrice: computedPrice,
    }));
  };

  const handleAddProduct = () => {
    if (!selectedProduct.product) {
      setError('Please search and select a product first');
      return;
    }
    if (selectedProduct.dealPrice === '' || isNaN(selectedProduct.dealPrice) || Number(selectedProduct.dealPrice) < 0) {
      setError('Please enter a valid deal price');
      return;
    }
    if (
      selectedProduct.dealDiscount === '' ||
      isNaN(selectedProduct.dealDiscount) ||
      Number(selectedProduct.dealDiscount) < 0 ||
      Number(selectedProduct.dealDiscount) > 100
    ) {
      setError('Please enter a valid deal discount between 0 and 100%');
      return;
    }

    const alreadyExists = formData.products.some((p) => {
      const pId = p.product?._id || p.product;
      const vId = p.variant?._id || p.variant || null;
      const curVId = selectedProduct.variant || null;
      return pId === selectedProduct.product && vId === curVId;
    });

    if (alreadyExists) {
      setError('This product variant is already added to the deal');
      return;
    }

    setFormData((prev) => ({
      ...prev,
      products: [...prev.products, { ...selectedProduct }],
    }));

    setSelectedProduct({
      product: '',
      productDetails: null,
      dealPrice: '',
      dealDiscount: '',
      variant: '',
      variantDetails: null,
      originalPrice: 0,
    });
    setError(null);
  };

  const handleRemoveProduct = (index) => {
    setFormData((prev) => ({
      ...prev,
      products: prev.products.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);

      let productsToSave = [...formData.products];
      if (selectedProduct.product && selectedProduct.dealPrice !== '' && selectedProduct.dealDiscount !== '') {
        const alreadyExists = productsToSave.some((p) => {
          const pId = p.product?._id || p.product;
          const vId = p.variant?._id || p.variant || null;
          return pId === selectedProduct.product && vId === (selectedProduct.variant || null);
        });
        if (!alreadyExists) {
          productsToSave.push({ ...selectedProduct });
        }
      }

      if (productsToSave.length === 0) {
        setError('At least one product is required for the deal. Please select a product and enter deal price.');
        setLoading(false);
        return;
      }

      if (!formData.title?.trim()) {
        setError('Title is required');
        setLoading(false);
        return;
      }

      if (!formData.content?.trim()) {
        setError('Content / Description is required');
        setLoading(false);
        return;
      }

      if (!editDeal && !formData.image && !formData.imageUrl?.trim()) {
        setError('Please upload a banner image file or paste an image URL');
        setLoading(false);
        return;
      }

      const submitData = new FormData();
      submitData.append('title', formData.title.trim());
      submitData.append('content', formData.content.trim());
      submitData.append('badge', formData.badge?.trim() || 'Festive Deal');
      submitData.append('priority', String(Number(formData.priority) || 0));
      submitData.append('isFeatured', String(Boolean(formData.isFeatured)));
      submitData.append('startDate', formData.startDate);
      submitData.append('endDate', formData.endDate);
      submitData.append('status', formData.status || 'active');

      if (formData.image instanceof File) {
        submitData.append('image', formData.image);
      } else if (formData.imageUrl?.trim()) {
        submitData.append('imageUrl', formData.imageUrl.trim());
      }

      const formattedProducts = productsToSave.map((p) => ({
        product: p.productDetails?._id || (typeof p.product === 'object' ? p.product._id : p.product),
        variant: p.variantDetails?._id || (typeof p.variant === 'object' ? p.variant?._id : p.variant || null),
        dealPrice: Number(p.dealPrice),
        dealDiscount: Number(p.dealDiscount),
      }));

      submitData.append('products', JSON.stringify(formattedProducts));

      if (editDeal) {
        await updateDeal(editDeal._id, submitData);
        enqueueSnackbar('Deal updated successfully!', { variant: 'success' });
      } else {
        await addDeal(submitData);
        enqueueSnackbar('Exclusive deal created successfully!', { variant: 'success' });
      }

      await fetchDeals();
      handleClose();
    } catch (err) {
      console.error('Error saving deal:', err);
      const errMsg = err?.error || err?.message || 'Failed to save deal';
      setError(errMsg);
      enqueueSnackbar(errMsg, { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this deal?')) {
      try {
        setLoading(true);
        setError(null);
        await deleteDeal(id);
        enqueueSnackbar('Deal deleted successfully', { variant: 'success' });
        await fetchDeals();
      } catch (err) {
        const errMsg = err?.error || err?.message || 'Failed to delete deal';
        setError(errMsg);
        enqueueSnackbar(errMsg, { variant: 'error' });
      } finally {
        setLoading(false);
      }
    }
  };

  const handleQuickToggleStatus = async (deal) => {
    try {
      const nextStatus = deal.status === 'active' ? 'inactive' : 'active';
      await toggleDealStatus(deal._id, nextStatus);
      enqueueSnackbar(`"${deal.title}" is now ${nextStatus}`, { variant: 'success' });
      await fetchDeals();
    } catch (err) {
      const errMsg = err?.error || err?.message || 'Failed to toggle deal status';
      enqueueSnackbar(errMsg, { variant: 'error' });
    }
  };

  const handleQuickToggleFeatured = async (deal) => {
    try {
      const next = !deal.isFeatured;
      await setFeaturedDeal(deal._id, next);
      enqueueSnackbar(
        next ? `"${deal.title}" is now the Featured Spotlight on /deals` : `Removed from Featured Spotlight`,
        { variant: 'success' }
      );
      await fetchDeals();
    } catch (err) {
      const errMsg = err?.error || err?.message || 'Failed to update featured spotlight';
      enqueueSnackbar(errMsg, { variant: 'error' });
    }
  };

  const handleStatChange = (index, field, value) => {
    setPageConfig((prev) => {
      const nextStats = [...(prev.stats || [])];
      nextStats[index] = { ...nextStats[index], [field]: value };
      return { ...prev, stats: nextStats };
    });
  };

  const handleAddStat = () => {
    setPageConfig((prev) => ({
      ...prev,
      stats: [...(prev.stats || []), { value: '', label: '' }].slice(0, 6),
    }));
  };

  const handleRemoveStat = (index) => {
    setPageConfig((prev) => ({
      ...prev,
      stats: (prev.stats || []).filter((_, i) => i !== index),
    }));
  };

  const handleSavePageConfig = async () => {
    try {
      setConfigSaving(true);
      const res = await updateDealsPageConfig(pageConfig);
      if (res?.success) {
        enqueueSnackbar('Storefront /deals page settings saved!', { variant: 'success' });
        if (res.config) setPageConfig({ ...DEFAULT_CONFIG, ...res.config });
      }
    } catch (err) {
      enqueueSnackbar(err?.error || err?.message || 'Failed to save page settings', { variant: 'error' });
    } finally {
      setConfigSaving(false);
    }
  };

  const getStatusColor = (status) => {
    switch ((status || '').toLowerCase()) {
      case 'active':
        return 'success';
      case 'inactive':
        return 'error';
      case 'expired':
        return 'warning';
      default:
        return 'default';
    }
  };

  const isScheduled = (deal) =>
    deal?.status === 'active' && deal?.startDate && new Date(deal.startDate).getTime() > Date.now();

  const filteredDeals = useMemo(() => {
    const list = Array.isArray(deals) ? deals : [];
    return list.filter((deal) => {
      const q = (searchQuery || '').toLowerCase();
      const matchesSearch =
        (deal?.title || '').toLowerCase().includes(q) ||
        (deal?.content || '').toLowerCase().includes(q) ||
        (deal?.badge || '').toLowerCase().includes(q) ||
        (deal?.products || []).some(
          (p) =>
            (p?.product?.pName || '').toLowerCase().includes(q) ||
            (p?.product?.pCode || '').toLowerCase().includes(q)
        );
      const matchesStatus =
        statusFilter === 'all' || (deal?.status || '').toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [deals, searchQuery, statusFilter]);

  const totalDealsCount = (deals || []).length;
  const activeDealsCount = useMemo(
    () => (deals || []).filter((d) => (d?.status || 'active').toLowerCase() === 'active').length,
    [deals]
  );
  const inactiveDealsCount = useMemo(
    () => (deals || []).filter((d) => (d?.status || '').toLowerCase() === 'inactive').length,
    [deals]
  );
  const expiredDealsCount = useMemo(
    () => (deals || []).filter((d) => (d?.status || '').toLowerCase() === 'expired').length,
    [deals]
  );

  const paginatedDeals = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredDeals.slice(start, start + rowsPerPage);
  }, [filteredDeals, page, rowsPerPage]);

  const handleExportToExcel = () => {
    const exportData = (deals || []).map((deal) => ({
      ID: deal._id,
      'Deal Title': deal.title,
      Badge: deal.badge || 'Festive Deal',
      Featured: deal.isFeatured ? 'Yes' : 'No',
      Priority: deal.priority ?? 0,
      Content: deal.content,
      'Start Date': deal.startDate ? new Date(deal.startDate).toLocaleDateString() : '',
      'End Date': deal.endDate ? new Date(deal.endDate).toLocaleDateString() : '',
      Products: (deal.products || [])
        .map((p) => `${p.product?.pName || 'Product'} (Deal: ₹${p.dealPrice}, Disc: ${p.dealDiscount}%)`)
        .join(', '),
      Status: deal.status,
      'Created At': deal.createdAt ? new Date(deal.createdAt).toLocaleDateString() : '',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Deals');
    XLSX.writeFile(wb, `deals_list_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`);
  };

  return (
    <Box className="admin-page-container">
      <AdminPageHeader
        title="Exclusive Deals & /deals Page Control"
        subtitle="Manage limited-time offers, spotlight priority, and all live content shown on the /deals storefront page"
        icon={LocalOfferIcon}
        badges={[
          { label: `Total: ${totalDealsCount}`, color: 'default' },
          { label: `Active: ${activeDealsCount}`, color: 'success' },
          ...(expiredDealsCount > 0 ? [{ label: `Expired: ${expiredDealsCount}`, color: 'warning' }] : []),
          ...(inactiveDealsCount > 0 ? [{ label: `Inactive: ${inactiveDealsCount}`, color: 'error' }] : []),
        ]}
        onExport={activeTab === 0 ? handleExportToExcel : undefined}
        primaryAction={
          activeTab === 0
            ? {
                label: 'Add Deal',
                icon: <AddIcon />,
                onClick: () => handleOpen(),
              }
            : {
                label: configSaving ? 'Saving...' : 'Save Page Settings',
                icon: <SaveIcon />,
                onClick: handleSavePageConfig,
              }
        }
      />

      {/* Quick Action Bar + Tabs */}
      <Paper
        elevation={0}
        sx={{
          mb: 2.5,
          border: '1px solid #EDE2D2',
          borderRadius: '8px',
          px: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
          bgcolor: '#FFFFFF',
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(e, val) => setActiveTab(val)}
          sx={{
            '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, minHeight: 52 },
            '& .Mui-selected': { color: '#6D1734' },
            '& .MuiTabs-indicator': { backgroundColor: '#6D1734' },
          }}
        >
          <Tab icon={<LocalOfferIcon fontSize="small" />} iconPosition="start" label={`Manage Deals (${totalDealsCount})`} />
          <Tab icon={<TuneIcon fontSize="small" />} iconPosition="start" label="Page Content & Settings" />
        </Tabs>

        <Box sx={{ display: 'flex', gap: 1, py: 1 }}>
          <Button
            component={RouterLink}
            to="/admin/offers"
            size="small"
            variant="outlined"
            startIcon={<ConfirmationNumberIcon />}
            sx={{ textTransform: 'none', borderColor: '#D6C4B0', color: '#581126' }}
          >
            Manage Promo Coupons
          </Button>
          <Button
            component="a"
            href="/deals"
            target="_blank"
            rel="noopener noreferrer"
            size="small"
            variant="outlined"
            endIcon={<OpenInNewIcon />}
            sx={{ textTransform: 'none', borderColor: '#6D1734', color: '#6D1734' }}
          >
            View /deals
          </Button>
        </Box>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: '4px' }}>
          {error}
        </Alert>
      )}

      {/* ── TAB 0: MANAGE DEALS ── */}
      {activeTab === 0 && (
        <>
          <AdminTableToolbar
            searchPlaceholder="Search deals by title, badge, description, or product name..."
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
                  { label: 'Inactive', value: 'inactive' },
                  { label: 'Expired', value: 'expired' },
                ],
              },
            ]}
            quickFilters={{
              selected: statusFilter,
              onChange: (val) => {
                setStatusFilter(val);
                setPage(0);
              },
              options: [
                { label: 'All', value: 'all', count: totalDealsCount },
                { label: 'Active', value: 'active', count: activeDealsCount, color: 'success' },
                { label: 'Inactive', value: 'inactive', count: inactiveDealsCount, color: 'error' },
                { label: 'Expired', value: 'expired', count: expiredDealsCount, color: 'warning' },
              ],
            }}
            totalCount={totalDealsCount}
            filteredCount={filteredDeals.length}
            onResetFilters={() => {
              setSearchQuery('');
              setStatusFilter('all');
              setPage(0);
            }}
          />

          <Paper className="admin-table-paper">
            <TableContainer>
              <Table>
                <TableHead className="admin-table-head">
                  <TableRow>
                    <TableCell className="admin-table-th" width="60px" align="center">Spotlight</TableCell>
                    <TableCell className="admin-table-th" width="96px">Banner</TableCell>
                    <TableCell className="admin-table-th">Deal Title & Badge</TableCell>
                    <TableCell className="admin-table-th">Validity Period</TableCell>
                    <TableCell className="admin-table-th">Products</TableCell>
                    <TableCell className="admin-table-th" width="80px" align="center">Priority</TableCell>
                    <TableCell className="admin-table-th">Status</TableCell>
                    <TableCell className="admin-table-th" align="right" width="120px">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading && !deals.length ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                        <CircularProgress sx={{ color: '#6D1734' }} />
                      </TableCell>
                    </TableRow>
                  ) : paginatedDeals.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                        <AdminTableEmptyState
                          title="No deals found"
                          subtitle="No deals match your filter criteria. Click 'Add Deal' to publish your first live offer on /deals."
                          action={{
                            label: 'Add Deal',
                            icon: <AddIcon />,
                            onClick: () => handleOpen(),
                          }}
                          onReset={
                            searchQuery || statusFilter !== 'all'
                              ? () => {
                                  setSearchQuery('');
                                  setStatusFilter('all');
                                  setPage(0);
                                }
                              : undefined
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedDeals.map((deal) => (
                      <TableRow key={deal._id} className="admin-table-row" hover>
                        <TableCell className="admin-table-cell" align="center">
                          <Tooltip title={deal.isFeatured ? 'Featured Spotlight on /deals' : 'Set as Featured Spotlight'}>
                            <IconButton
                              size="small"
                              onClick={() => handleQuickToggleFeatured(deal)}
                              sx={{ color: deal.isFeatured ? '#C5A15A' : '#B7ADA7' }}
                            >
                              {deal.isFeatured ? <StarIcon /> : <StarBorderIcon />}
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                        <TableCell className="admin-table-cell">
                          {deal.image ? (
                            <Avatar
                              src={formatImageUrl(deal.image)}
                              alt={deal.title}
                              variant="rounded"
                              sx={{ width: 72, height: 48, border: '1px solid #EDE2D2', bgcolor: '#FAF7F2' }}
                            />
                          ) : (
                            <Avatar
                              variant="rounded"
                              sx={{ width: 72, height: 48, bgcolor: 'rgba(109,23,52,0.1)', color: '#6D1734' }}
                            >
                              <LocalOfferIcon />
                            </Avatar>
                          )}
                        </TableCell>
                        <TableCell className="admin-table-cell">
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#282321' }}>
                              {deal.title}
                            </Typography>
                            <Chip
                              label={deal.badge || 'Festive Deal'}
                              size="small"
                              sx={{ height: 20, fontSize: '0.68rem', bgcolor: '#F8EFE2', color: '#8C6A28', fontWeight: 600 }}
                            />
                          </Box>
                          {deal.content && (
                            <Typography
                              variant="body2"
                              sx={{
                                color: '#7D7571',
                                fontSize: '0.8rem',
                                mt: 0.25,
                                maxWidth: 320,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {deal.content}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell className="admin-table-cell font-number" sx={{ fontSize: '0.82rem', color: '#282321' }}>
                          {deal.startDate ? new Date(deal.startDate).toLocaleDateString() : '-'} —{' '}
                          {deal.endDate ? new Date(deal.endDate).toLocaleDateString() : '-'}
                          {isScheduled(deal) && (
                            <Chip
                              label="SCHEDULED"
                              size="small"
                              color="info"
                              sx={{ display: 'block', mt: 0.5, width: 'fit-content', height: 18, fontSize: '0.64rem', fontWeight: 700 }}
                            />
                          )}
                        </TableCell>
                        <TableCell className="admin-table-cell font-number">
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                            <Chip
                              label={`${deal.products?.length || 0} products`}
                              size="small"
                              variant="outlined"
                              sx={{ borderColor: '#EDE2D2', fontSize: '0.75rem', fontWeight: 600, width: 'fit-content' }}
                            />
                            {Array.isArray(deal.products) && deal.products.length > 0 && (
                              <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {deal.products.map((p) => p.product?.pName || 'Product').slice(0, 2).join(', ')}
                                {deal.products.length > 2 ? ` +${deal.products.length - 2} more` : ''}
                              </Typography>
                            )}
                          </Box>
                        </TableCell>
                        <TableCell className="admin-table-cell font-number" align="center">
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#581126' }}>
                            {deal.priority ?? 0}
                          </Typography>
                        </TableCell>
                        <TableCell className="admin-table-cell">
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Switch
                              size="small"
                              checked={deal.status === 'active'}
                              disabled={deal.status === 'expired'}
                              onChange={() => handleQuickToggleStatus(deal)}
                              color="success"
                            />
                            <Chip
                              label={(deal.status || 'active').toUpperCase()}
                              color={getStatusColor(deal.status)}
                              size="small"
                              sx={{ fontSize: '0.68rem', fontWeight: 700 }}
                            />
                          </Box>
                        </TableCell>
                        <TableCell className="admin-table-cell" align="right">
                          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                            <Tooltip title="Edit Deal">
                              <IconButton
                                size="small"
                                onClick={() => handleOpen(deal)}
                                sx={{ color: '#6D1734', '&:hover': { bgcolor: 'rgba(109,23,52,0.08)' } }}
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Deal">
                              <IconButton
                                size="small"
                                onClick={() => handleDelete(deal._id)}
                                sx={{ color: '#D32F2F', '&:hover': { bgcolor: 'rgba(211,47,47,0.08)' } }}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={filteredDeals.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={(e, newPage) => setPage(newPage)}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
            />
          </Paper>
        </>
      )}

      {/* ── TAB 1: /deals PAGE CONTENT & SETTINGS ── */}
      {activeTab === 1 && (
        <Paper
          elevation={0}
          sx={{ p: 3, border: '1px solid #EDE2D2', borderRadius: '8px', bgcolor: '#FFFFFF' }}
        >
          {configLoading ? (
            <Box sx={{ py: 6, textAlign: 'center' }}>
              <CircularProgress sx={{ color: '#6D1734' }} />
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#6D1734', mb: 0.5 }}>
                  Hero Banner Content
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Controls the top maroon header shown at /deals.
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Hero Eyebrow Badge"
                      value={pageConfig.heroBadge}
                      onChange={(e) => setPageConfig((p) => ({ ...p, heroBadge: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Spotlight Ribbon Text"
                      value={pageConfig.spotlightRibbon}
                      onChange={(e) => setPageConfig((p) => ({ ...p, spotlightRibbon: e.target.value }))}
                      placeholder="LIMITED EDITION"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Hero Main Title"
                      value={pageConfig.heroTitle}
                      onChange={(e) => setPageConfig((p) => ({ ...p, heroTitle: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      label="Hero Subtitle"
                      value={pageConfig.heroSubtitle}
                      onChange={(e) => setPageConfig((p) => ({ ...p, heroSubtitle: e.target.value }))}
                    />
                  </Grid>
                </Grid>
              </Box>

              <Divider />

              {/* Hero Stats Bar */}
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#6D1734' }}>
                      Hero Highlights / Stats Bar
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Up to 6 highlight items shown beneath the hero subtitle.
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<AddIcon />}
                    disabled={(pageConfig.stats || []).length >= 6}
                    onClick={handleAddStat}
                    sx={{ textTransform: 'none', borderColor: '#6D1734', color: '#6D1734' }}
                  >
                    Add Stat
                  </Button>
                </Box>
                <Grid container spacing={1.5}>
                  {(pageConfig.stats || []).map((stat, idx) => (
                    <Grid item xs={12} md={6} key={idx}>
                      <Paper
                        variant="outlined"
                        sx={{ p: 1.5, display: 'flex', gap: 1, alignItems: 'center', borderColor: '#EDE2D2' }}
                      >
                        <TextField
                          size="small"
                          label="Value"
                          value={stat.value}
                          onChange={(e) => handleStatChange(idx, 'value', e.target.value)}
                          sx={{ flex: 1 }}
                        />
                        <TextField
                          size="small"
                          label="Label"
                          value={stat.label}
                          onChange={(e) => handleStatChange(idx, 'label', e.target.value)}
                          sx={{ flex: 1 }}
                        />
                        <IconButton size="small" color="error" onClick={() => handleRemoveStat(idx)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              </Box>

              <Divider />

              {/* Section Visibility & Headings */}
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#6D1734', mb: 1.5 }}>
                  Sections & Visibility Toggles
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={Boolean(pageConfig.showSummaryCards)}
                          onChange={(e) => setPageConfig((p) => ({ ...p, showSummaryCards: e.target.checked }))}
                          color="success"
                        />
                      }
                      label="Show Active Deals Summary Cards Section"
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Summary Eyebrow"
                      value={pageConfig.summaryEyebrow}
                      onChange={(e) => setPageConfig((p) => ({ ...p, summaryEyebrow: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Summary Heading"
                      value={pageConfig.summaryHeading}
                      onChange={(e) => setPageConfig((p) => ({ ...p, summaryHeading: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Summary Subtitle"
                      value={pageConfig.summarySubtitle}
                      onChange={(e) => setPageConfig((p) => ({ ...p, summarySubtitle: e.target.value }))}
                    />
                  </Grid>

                  <Grid item xs={12} sx={{ mt: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#282321' }}>
                      Deal Products Grid Heading
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Products Eyebrow"
                      value={pageConfig.productsEyebrow}
                      onChange={(e) => setPageConfig((p) => ({ ...p, productsEyebrow: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Products Heading"
                      value={pageConfig.productsHeading}
                      onChange={(e) => setPageConfig((p) => ({ ...p, productsHeading: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Products Subtitle"
                      value={pageConfig.productsSubtitle}
                      onChange={(e) => setPageConfig((p) => ({ ...p, productsSubtitle: e.target.value }))}
                    />
                  </Grid>

                  <Grid item xs={12} sx={{ mt: 1 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={Boolean(pageConfig.showCouponsSection)}
                          onChange={(e) => setPageConfig((p) => ({ ...p, showCouponsSection: e.target.checked }))}
                          color="success"
                        />
                      }
                      label="Show Dynamic Coupons / Vouchers Section (sourced from /admin/offers)"
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Coupons Eyebrow"
                      value={pageConfig.couponsEyebrow}
                      onChange={(e) => setPageConfig((p) => ({ ...p, couponsEyebrow: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Coupons Heading"
                      value={pageConfig.couponsHeading}
                      onChange={(e) => setPageConfig((p) => ({ ...p, couponsHeading: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Coupons Subtitle"
                      value={pageConfig.couponsSubtitle}
                      onChange={(e) => setPageConfig((p) => ({ ...p, couponsSubtitle: e.target.value }))}
                    />
                  </Grid>

                  <Grid item xs={12} sx={{ mt: 1 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={Boolean(pageConfig.showGuaranteeStrip)}
                          onChange={(e) => setPageConfig((p) => ({ ...p, showGuaranteeStrip: e.target.checked }))}
                          color="success"
                        />
                      }
                      label="Show Bottom Heritage Guarantee Strip"
                    />
                  </Grid>
                </Grid>
              </Box>

              <Divider />

              {/* Empty State Content */}
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#6D1734', mb: 1.5 }}>
                  Empty State (When No Deals Are Active)
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={5}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Empty State Title"
                      value={pageConfig.emptyTitle}
                      onChange={(e) => setPageConfig((p) => ({ ...p, emptyTitle: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} md={7}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Empty State Subtitle"
                      value={pageConfig.emptySubtitle}
                      onChange={(e) => setPageConfig((p) => ({ ...p, emptySubtitle: e.target.value }))}
                    />
                  </Grid>
                </Grid>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, pt: 1 }}>
                <Button
                  variant="outlined"
                  onClick={() => setPageConfig(DEFAULT_CONFIG)}
                  sx={{ textTransform: 'none', color: '#7D7571', borderColor: '#D6C4B0' }}
                >
                  Reset Fields
                </Button>
                <Button
                  variant="contained"
                  startIcon={configSaving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                  disabled={configSaving}
                  onClick={handleSavePageConfig}
                  sx={{
                    textTransform: 'none',
                    backgroundColor: '#6D1734',
                    '&:hover': { backgroundColor: '#4A1025' },
                  }}
                >
                  Save /deals Page Settings
                </Button>
              </Box>
            </Box>
          )}
        </Paper>
      )}

      {/* ── Add / Edit Deal Dialog ── */}
      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: '8px', border: '1px solid #EDE2D2' } }}
      >
        <DialogTitle
          sx={{
            fontFamily: '"Playfair Display", Georgia, serif',
            fontWeight: 700,
            color: '#6D1734',
            borderBottom: '1px solid #EDE2D2',
            pb: 2,
          }}
        >
          {loading ? <CircularProgress size={24} /> : editDeal ? 'Edit Exclusive Deal' : 'Add Exclusive Deal'}
        </DialogTitle>
        <DialogContent>
          <Box component="form" sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {error && (
              <Alert severity="error" sx={{ mb: 1 }}>
                {error}
              </Alert>
            )}

            <Grid container spacing={2}>
              <Grid item xs={12} sm={8}>
                <TextField
                  fullWidth
                  label="Deal Title *"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g., Grand Muhurtham Silk Showcase"
                  required
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Badge Label"
                  name="badge"
                  value={formData.badge}
                  onChange={handleChange}
                  placeholder="e.g., Flash Sale"
                />
              </Grid>
            </Grid>

            <TextField
              fullWidth
              label="Deal Offer Details / Content *"
              name="content"
              value={formData.content}
              onChange={handleChange}
              multiline
              rows={2}
              placeholder="e.g., Exquisite bridal collection at weaver-direct prices with up to 25% festive reduction"
              required
            />

            <Box sx={{ p: 2, bgcolor: '#FAF7F2', borderRadius: '6px', border: '1px solid #EDE2D2' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#4A3728', display: 'block', mb: 1 }}>
                Deal Banner Image * (Upload file OR paste image URL)
              </Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={5}>
                  <input
                    type="file"
                    name="image"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={handleChange}
                    id="deal-image-input"
                    style={{ display: 'block', width: '100%' }}
                  />
                </Grid>
                <Grid item xs={12} sm={7}>
                  <TextField
                    fullWidth
                    size="small"
                    name="imageUrl"
                    label="Or Image URL"
                    value={formData.imageUrl}
                    onChange={handleChange}
                    placeholder="https://images.unsplash.com/..."
                  />
                </Grid>
              </Grid>
              {previewImage && (
                <Box sx={{ mt: 1.5, display: 'flex', alignItems: 'center', gap: 2 }}>
                  <img
                    src={previewImage}
                    alt="Preview"
                    style={{
                      width: 150,
                      height: 84,
                      objectFit: 'cover',
                      borderRadius: '6px',
                      border: '1px solid #E0D4C5',
                    }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    Banner preview
                  </Typography>
                </Box>
              )}
            </Box>

            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  label="Start Date *"
                  name="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  label="End Date *"
                  name="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select name="status" value={formData.status} onChange={handleChange} label="Status">
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                    <MenuItem value="expired">Expired</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  label="Priority"
                  name="priority"
                  type="number"
                  value={formData.priority}
                  onChange={handleChange}
                  helperText="Higher shows first"
                />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      name="isFeatured"
                      checked={Boolean(formData.isFeatured)}
                      onChange={handleChange}
                      color="warning"
                    />
                  }
                  label="Set as Featured Spotlight Banner at the top of /deals"
                />
              </Grid>
            </Grid>

            {/* Products Selector Section */}
            <Box
              sx={{
                p: 2.5,
                bgcolor: '#FAF7F2',
                border: '1px solid #EDE2D2',
                borderRadius: '8px',
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 700,
                  color: '#6D1734',
                  mb: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <LocalOfferIcon fontSize="small" /> Select Product & Set Deal Pricing
              </Typography>

              <Autocomplete
                options={availableProducts}
                getOptionLabel={(option) =>
                  option ? `${option.pName || ''} ${option.pSku || option.pCode ? `(${option.pSku || option.pCode})` : ''} - ₹${option.pPrice || 0}` : ''
                }
                value={availableProducts.find((p) => p._id === selectedProduct.product) || null}
                onChange={handleProductSelect}
                isOptionEqualToValue={(option, val) => option._id === (val?._id || val)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search & Select Product *"
                    placeholder="Type product name or SKU to search..."
                    variant="outlined"
                    fullWidth
                    helperText="Product ID and Base Price will be automatically loaded"
                  />
                )}
                renderOption={(props, option) => (
                  <Box component="li" {...props} key={option._id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}>
                    <img
                      src={formatImageUrl(option.pImage)}
                      alt={option.pName}
                      style={{
                        width: 44,
                        height: 44,
                        objectFit: 'cover',
                        borderRadius: '4px',
                        border: '1px solid #E0D4C5',
                      }}
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#2C1810' }}>
                        {option.pName}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 0.3 }}>
                        <Typography variant="caption" sx={{ color: '#800000', fontWeight: 700 }}>
                          Base Price: ₹{option.pPrice || 0}
                        </Typography>
                        {(option.pSku || option.pCode) && (
                          <Chip
                            label={option.pSku || option.pCode}
                            size="small"
                            sx={{ height: 18, fontSize: '0.65rem', bgcolor: '#F0E6D8' }}
                          />
                        )}
                      </Box>
                    </Box>
                  </Box>
                )}
              />

              {selectedProduct.product && (
                <Box sx={{ mt: 2, pt: 2, borderTop: '1px dashed #D0C4B4' }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth size="small">
                        <InputLabel id="deal-variant-label">Select Variant (Optional)</InputLabel>
                        <Select
                          labelId="deal-variant-label"
                          value={selectedProduct.variant || ''}
                          onChange={handleVariantSelect}
                          label="Select Variant (Optional)"
                          disabled={loadingVariants}
                        >
                          <MenuItem value="">
                            <em>Base Product (No specific variant) - ₹{selectedProduct.productDetails?.pPrice || 0}</em>
                          </MenuItem>
                          {(productVariantsMap[selectedProduct.product] || []).map((v) => (
                            <MenuItem key={v._id} value={v._id}>
                              {getVariantLabel(v)} — ₹{v.price || selectedProduct.productDetails?.pPrice || 0}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      {loadingVariants && (
                        <Typography variant="caption" color="text.secondary">
                          Loading variants...
                        </Typography>
                      )}
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <Box
                        sx={{
                          p: 1.2,
                          bgcolor: '#FFF',
                          borderRadius: 1,
                          border: '1px solid #EDE2D2',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                        }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          Original Price:
                        </Typography>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#2C1810' }}>
                          ₹{selectedProduct.originalPrice || 0}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Deal Price (₹) *"
                        name="dealPrice"
                        type="number"
                        value={selectedProduct.dealPrice}
                        onChange={handleDealPriceChange}
                        InputProps={{
                          startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                        }}
                        helperText="Special price customer pays during deal"
                      />
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Deal Discount (%) *"
                        name="dealDiscount"
                        type="number"
                        value={selectedProduct.dealDiscount}
                        onChange={handleDealDiscountChange}
                        InputProps={{
                          endAdornment: <InputAdornment position="end">%</InputAdornment>,
                        }}
                        helperText="Auto-computed or set discount %"
                      />
                    </Grid>

                    <Grid item xs={12}>
                      <Button
                        variant="contained"
                        onClick={handleAddProduct}
                        sx={{
                          backgroundColor: '#6D1734',
                          color: '#FFF',
                          textTransform: 'none',
                          fontWeight: 600,
                          '&:hover': { backgroundColor: '#4A1025' },
                        }}
                      >
                        + Add This Product to Deal
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              )}
            </Box>

            {/* Linked Products in Deal List */}
            <Box sx={{ mt: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#2C1810', mb: 1 }}>
                Products in this Deal ({formData.products.length})
              </Typography>
              {formData.products.length === 0 ? (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontStyle: 'italic', p: 2, bgcolor: '#F9F9F9', borderRadius: 1, textAlign: 'center' }}
                >
                  No products linked yet. Search and select a product above, set deal price, and click "+ Add This Product to Deal".
                </Typography>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {formData.products.map((item, index) => {
                    const prod =
                      item.productDetails ||
                      availableProducts.find((p) => p._id === (item.product?._id || item.product)) ||
                      (item.product && typeof item.product === 'object' ? item.product : {});
                    const varObj =
                      item.variantDetails ||
                      (productVariantsMap[item.product?._id || item.product] || []).find(
                        (v) => v._id === (item.variant?._id || item.variant)
                      ) ||
                      (item.variant && typeof item.variant === 'object' ? item.variant : null);

                    return (
                      <Paper
                        key={index}
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          bgcolor: '#FFF',
                          border: '1px solid #EDE2D2',
                          borderRadius: 1.5,
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <img
                            src={formatImageUrl(prod.pImage)}
                            alt={prod.pName || 'Product'}
                            style={{
                              width: 48,
                              height: 48,
                              objectFit: 'cover',
                              borderRadius: '4px',
                              border: '1px solid #E0D4C5',
                            }}
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                          <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#2C1810' }}>
                              {prod.pName || `Product: ${item.product}`}
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 0.3, flexWrap: 'wrap' }}>
                              {varObj && (
                                <Chip
                                  label={getVariantLabel(varObj)}
                                  size="small"
                                  sx={{
                                    height: 20,
                                    fontSize: '0.7rem',
                                    bgcolor: '#F0E6D8',
                                    color: '#6D1734',
                                    fontWeight: 600,
                                  }}
                                />
                              )}
                              <Typography variant="caption" sx={{ textDecoration: 'line-through', color: '#888' }}>
                                ₹{item.originalPrice || prod.pPrice || ''}
                              </Typography>
                              <Typography variant="caption" sx={{ fontWeight: 700, color: '#6D1734' }}>
                                ₹{item.dealPrice}
                              </Typography>
                              <Chip
                                label={`${item.dealDiscount}% OFF`}
                                size="small"
                                color="error"
                                sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }}
                              />
                            </Box>
                          </Box>
                        </Box>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleRemoveProduct(index)}
                          title="Remove from Deal"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Paper>
                    );
                  })}
                </Box>
              )}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, borderTop: '1px solid #EDE2D2', gap: 1 }}>
          <Button
            onClick={handleClose}
            sx={{
              borderRadius: 0,
              textTransform: 'uppercase',
              letterSpacing: '1px',
              color: '#7D7571',
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={loading}
            sx={{
              borderRadius: 0,
              textTransform: 'uppercase',
              letterSpacing: '1px',
              backgroundColor: '#6D1734',
              '&:hover': { backgroundColor: '#4A1025' },
            }}
          >
            {editDeal ? 'Update Deal' : 'Create Deal'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Deals;
