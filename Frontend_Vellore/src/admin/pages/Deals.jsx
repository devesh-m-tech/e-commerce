import { useState, useEffect, useMemo } from 'react';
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
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import SearchIcon from '@mui/icons-material/Search';
import * as XLSX from 'xlsx';
import { useSnackbar } from 'notistack';
import { getAllDeals, addDeal, updateDeal, deleteDeal } from '../api/dealsApi';
import { productApi } from '../api/productApi';
import { variantApi } from '../api/variantApi';
import { SERVER_URL } from '../../config/envConfig.js';
import AdminPageHeader from '../components/common/AdminPageHeader';
import AdminTableToolbar from '../components/common/AdminTableToolbar';
import AdminTableEmptyState from '../components/common/AdminTableEmptyState';

const formatImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const cleanUrl = url.replace(/\\/g, '/').replace(/^\/+/, '');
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

const Deals = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deals, setDeals] = useState([]);
  const [open, setOpen] = useState(false);
  const [editDeal, setEditDeal] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { enqueueSnackbar } = useSnackbar();

  // Products & variants lookup state
  const [availableProducts, setAvailableProducts] = useState([]);
  const [productVariantsMap, setProductVariantsMap] = useState({});
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [previewImage, setPreviewImage] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    image: null,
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
      setError(err.message || 'Failed to fetch deals');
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

  const handleOpen = (deal = null) => {
    if (deal) {
      setEditDeal(deal);
      setFormData({
        title: deal.title || '',
        content: deal.content || '',
        image: null,
        products: (deal.products || []).map((p) => ({
          product: p.product?._id || p.product,
          productDetails: p.product && typeof p.product === 'object' ? p.product : null,
          variant: p.variant?._id || p.variant || null,
          variantDetails: p.variant && typeof p.variant === 'object' ? p.variant : null,
          dealPrice: p.dealPrice || '',
          dealDiscount: p.dealDiscount || '',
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
        image: null,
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
    const { name, value, files } = e.target;
    if (name === 'image' && files && files[0]) {
      const file = files[0];
      setFormData((prev) => ({
        ...prev,
        image: file,
      }));
      setPreviewImage(URL.createObjectURL(file));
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

    // Fetch variants if not yet cached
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

      // Auto-include pending selectedProduct if user filled it but forgot to click "+ Add This Product to Deal"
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

      if (!editDeal && !formData.image) {
        setError('Please choose a banner image for the deal');
        setLoading(false);
        return;
      }

      const submitData = new FormData();
      submitData.append('title', formData.title.trim());
      submitData.append('content', formData.content.trim());
      submitData.append('startDate', formData.startDate);
      submitData.append('endDate', formData.endDate);
      submitData.append('status', formData.status || 'active');

      if (formData.image instanceof File) {
        submitData.append('image', formData.image);
      }

      const formattedProducts = productsToSave.map((p) => ({
        product: p.productDetails?._id || (typeof p.product === 'object' ? p.product._id : p.product),
        variant: p.variantDetails?._id || (typeof p.variant === 'object' ? p.variant?._id : (p.variant || null)),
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

  const filteredDeals = useMemo(() => {
    const list = Array.isArray(deals) ? deals : [];
    return list.filter((deal) => {
      const q = (searchQuery || '').toLowerCase();
      const matchesSearch =
        (deal?.title || '').toLowerCase().includes(q) ||
        (deal?.content || '').toLowerCase().includes(q) ||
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
      Content: deal.content,
      'Start Date': deal.startDate ? new Date(deal.startDate).toLocaleDateString() : '',
      'End Date': deal.endDate ? new Date(deal.endDate).toLocaleDateString() : '',
      Products: (deal.products || [])
        .map(
          (p) =>
            `${p.product?.pName || 'Product'} (Deal: ₹${p.dealPrice}, Disc: ${p.dealDiscount}%)`
        )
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
        title="Exclusive Deals & Promotions"
        subtitle="Curate limited-time bridal showcases, festive offers, and heirloom silk bundles"
        icon={LocalOfferIcon}
        badges={[
          { label: `Total: ${totalDealsCount}`, color: 'default' },
          { label: `Active: ${activeDealsCount}`, color: 'success' },
          ...(expiredDealsCount > 0 ? [{ label: `Expired: ${expiredDealsCount}`, color: 'warning' }] : []),
          ...(inactiveDealsCount > 0 ? [{ label: `Inactive: ${inactiveDealsCount}`, color: 'error' }] : []),
        ]}
        onExport={handleExportToExcel}
        primaryAction={{
          label: 'Add Deal',
          icon: <AddIcon />,
          onClick: () => handleOpen(),
        }}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: '4px' }}>
          {error}
        </Alert>
      )}

      <AdminTableToolbar
        searchPlaceholder="Search deals by title, description, or product name..."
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
                <TableCell className="admin-table-th" width="100px">Banner</TableCell>
                <TableCell className="admin-table-th">Deal Title & Offer Details</TableCell>
                <TableCell className="admin-table-th">Validity Period</TableCell>
                <TableCell className="admin-table-th">Products Linked</TableCell>
                <TableCell className="admin-table-th">Status</TableCell>
                <TableCell className="admin-table-th" align="right" width="120px">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && !deals.length ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <CircularProgress sx={{ color: '#6D1734' }} />
                  </TableCell>
                </TableRow>
              ) : paginatedDeals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <AdminTableEmptyState
                      title="No deals found"
                      subtitle="No deals match your filter criteria. Click 'Add Deal' to create your first promotion."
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
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#282321' }}>
                        {deal.title}
                      </Typography>
                      {deal.content && (
                        <Typography
                          variant="body2"
                          sx={{
                            color: '#7D7571',
                            fontSize: '0.8rem',
                            mt: 0.25,
                            maxWidth: 360,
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
                          <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {deal.products.map((p) => p.product?.pName || 'Product').slice(0, 2).join(', ')}
                            {deal.products.length > 2 ? ` +${deal.products.length - 2} more` : ''}
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell className="admin-table-cell">
                      <Chip
                        label={(deal.status || 'active').toUpperCase()}
                        color={getStatusColor(deal.status)}
                        size="small"
                        sx={{ fontSize: '0.7rem', fontWeight: 700 }}
                      />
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

      {/* Add / Edit Deal Dialog */}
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

            <TextField
              fullWidth
              label="Deal Title *"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Grand Muhurtham Silk Showcase"
              required
            />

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

            <Box>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#4A3728', display: 'block', mb: 0.5 }}>
                Deal Banner Image *
              </Typography>
              <input
                type="file"
                name="image"
                accept="image/*"
                onChange={handleChange}
                id="deal-image-input"
                style={{ display: 'block', marginBottom: '8px' }}
              />
              {previewImage && (
                <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
                  <img
                    src={previewImage}
                    alt="Preview"
                    style={{
                      width: 140,
                      height: 80,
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

            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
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
              <Grid item xs={12} sm={4}>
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
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select name="status" value={formData.status} onChange={handleChange} label="Status">
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                    <MenuItem value="expired">Expired</MenuItem>
                  </Select>
                </FormControl>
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

              {/* Product Autocomplete Picker */}
              <Autocomplete
                options={availableProducts}
                getOptionLabel={(option) =>
                  option ? `${option.pName || ''} ${option.pCode ? `(${option.pCode})` : ''} - ₹${option.pPrice || 0}` : ''
                }
                value={availableProducts.find((p) => p._id === selectedProduct.product) || null}
                onChange={handleProductSelect}
                isOptionEqualToValue={(option, val) => option._id === (val?._id || val)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search & Select Product *"
                    placeholder="Type product name or code to search..."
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
                        {option.pCode && (
                          <Chip
                            label={option.pCode}
                            size="small"
                            sx={{ height: 18, fontSize: '0.65rem', bgcolor: '#F0E6D8' }}
                          />
                        )}
                      </Box>
                    </Box>
                  </Box>
                )}
              />

              {/* When a Product is Selected: show Variant dropdown, Deal Price, Deal Discount */}
              {selectedProduct.product && (
                <Box sx={{ mt: 2, pt: 2, borderTop: '1px dashed #D0C4B4' }}>
                  <Grid container spacing={2} alignItems="center">
                    {/* Variant Dropdown */}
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

                    {/* Reference Original Price */}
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

                    {/* Deal Price */}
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

                    {/* Deal Discount (%) */}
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
                              <Typography
                                variant="caption"
                                sx={{ textDecoration: 'line-through', color: '#888' }}
                              >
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
