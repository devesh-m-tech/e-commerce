import React, { useState, useEffect, useMemo } from 'react';
import { shippingApi } from '../api/shippApi';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Alert,
  Snackbar,
  Chip,
  Tooltip,
  TablePagination,
  CircularProgress,
  Autocomplete,
  DialogContentText,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  LocalShipping as ShippingIcon,
  LocationCity as CityIcon,
  Public as StateIcon,
} from '@mui/icons-material';
import * as XLSX from 'xlsx';
import AdminPageHeader from '../components/common/AdminPageHeader';
import AdminTableToolbar from '../components/common/AdminTableToolbar';
import AdminTableEmptyState from '../components/common/AdminTableEmptyState';
import { INDIAN_STATES_LIST, getDistrictsForState } from '../constants/indiaLocations';

const Shipping = () => {
  const [deliveryData, setDeliveryData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [searchQuery, setSearchQuery] = useState('');
  const [feeFilter, setFeeFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Form state for new/edit delivery info
  const [formData, setFormData] = useState({
    state: '',
    district: '',
    productdeliveryfee: '',
    combodeliveryfee: '',
    above500_deliveryfee: ''
  });

  // Dynamic districts based on selected state in the form
  const availableDistricts = useMemo(() => {
    return getDistrictsForState(formData.state);
  }, [formData.state]);

  // Fetch delivery data on component mount
  useEffect(() => {
    fetchDeliveryData();
  }, []);

  const fetchDeliveryData = async () => {
    try {
      setLoading(true);
      const response = await shippingApi.getAllDeliveryInfo();
      const rawData = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
        ? response
        : [];
      setDeliveryData(rawData);
    } catch (error) {
      showSnackbar(error.message || 'Failed to fetch delivery data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (data = null) => {
    if (data) {
      // Edit mode
      setEditingItem(data);
      setFormData({
        state: data.state || '',
        district: data.district || '',
        productdeliveryfee: data.productdeliveryfee !== undefined ? data.productdeliveryfee.toString() : '',
        combodeliveryfee: data.combodeliveryfee !== undefined ? data.combodeliveryfee.toString() : '',
        above500_deliveryfee: data.above500_deliveryfee !== undefined ? data.above500_deliveryfee.toString() : ''
      });
    } else {
      // Add mode - default state to Tamil Nadu for instant ease of use
      setEditingItem(null);
      setFormData({
        state: 'Tamil Nadu',
        district: '',
        productdeliveryfee: '',
        combodeliveryfee: '',
        above500_deliveryfee: '0'
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingItem(null);
    setFormData({
      state: '',
      district: '',
      productdeliveryfee: '',
      combodeliveryfee: '',
      above500_deliveryfee: ''
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      
      // Validate form data
      if (!formData.state || formData.productdeliveryfee === '' || 
          formData.combodeliveryfee === '' || formData.above500_deliveryfee === '') {
        showSnackbar('State, Product Fee, Combo Fee, and Above ₹500 Fee are required', 'error');
        setLoading(false);
        return;
      }

      const cleanDistrict = (formData.district || '').trim();
      const submitData = {
        state: formData.state.trim(),
        district: cleanDistrict === 'All Districts (Default for entire State)' ? '' : cleanDistrict,
        productdeliveryfee: parseFloat(formData.productdeliveryfee) || 0,
        combodeliveryfee: parseFloat(formData.combodeliveryfee) || 0,
        above500_deliveryfee: parseFloat(formData.above500_deliveryfee) || 0
      };

      if (editingItem) {
        // Update existing by ID or state
        const targetIdentifier = editingItem._id || editingItem.state;
        await shippingApi.updateDeliveryInfo(targetIdentifier, submitData);
        showSnackbar('Delivery tariff updated successfully', 'success');
      } else {
        // Create new
        await shippingApi.createDeliveryInfo(submitData);
        showSnackbar('Delivery tariff created successfully', 'success');
      }

      handleCloseDialog();
      fetchDeliveryData();
    } catch (error) {
      showSnackbar(error.message || 'Operation failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog.item) return;
    try {
      setLoading(true);
      const targetId = deleteDialog.item._id || deleteDialog.item.state;
      await shippingApi.deleteDeliveryInfo(targetId);
      showSnackbar('Delivery tariff removed successfully', 'success');
      setDeleteDialog({ open: false, item: null });
      fetchDeliveryData();
    } catch (error) {
      showSnackbar(error.message || 'Failed to delete tariff', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const formatCurrency = (amount) => {
    return `₹${parseFloat(amount || 0).toFixed(2)}`;
  };

  // Distinct states in the dataset for filtering
  const distinctStates = useMemo(() => {
    const list = Array.isArray(deliveryData) ? deliveryData : [];
    const s = new Set(list.map((d) => d.state).filter(Boolean));
    return Array.from(s).sort();
  }, [deliveryData]);

  const filteredDeliveryData = useMemo(() => {
    const list = Array.isArray(deliveryData) ? deliveryData : [];
    return list.filter((item) => {
      const q = (searchQuery || '').toLowerCase();
      const stateMatch = (item?.state || '').toLowerCase().includes(q);
      const districtMatch = (item?.district || '').toLowerCase().includes(q);
      const matchesSearch = stateMatch || districtMatch;

      const isFree = Number(item?.productdeliveryfee || 0) === 0;
      const matchesFee =
        feeFilter === 'all' ||
        (feeFilter === 'free' && isFree) ||
        (feeFilter === 'paid' && !isFree);

      const matchesStateFilter =
        stateFilter === 'all' || item?.state === stateFilter;

      return matchesSearch && matchesFee && matchesStateFilter;
    });
  }, [deliveryData, searchQuery, feeFilter, stateFilter]);

  const paginatedDeliveryData = useMemo(() => {
    const startIndex = page * rowsPerPage;
    return filteredDeliveryData.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredDeliveryData, page, rowsPerPage]);

  const totalTariffsCount = (deliveryData || []).length;
  const districtSpecificCount = useMemo(
    () => (deliveryData || []).filter((d) => d.district && d.district.trim() !== '').length,
    [deliveryData]
  );
  const freeTariffsCount = useMemo(
    () => (deliveryData || []).filter((d) => Number(d.productdeliveryfee || 0) === 0).length,
    [deliveryData]
  );
  const paidTariffsCount = totalTariffsCount - freeTariffsCount;

  const handleExportToExcel = () => {
    const exportData = (deliveryData || []).map((row) => ({
      State: row.state,
      'District / Place': row.district || 'All Districts (Default)',
      'Product Delivery Fee': row.productdeliveryfee,
      'Combo Delivery Fee': row.combodeliveryfee,
      'Above 500 Delivery Fee': row.above500_deliveryfee || 0,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ShippingTariffs');
    XLSX.writeFile(wb, `shipping_tariffs_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`);
  };

  return (
    <Box className="admin-page-container">
      <AdminPageHeader
        title="Shipping & Regional Delivery Tariffs"
        subtitle="Configure state-wide and district-specific logistics charges applied dynamically during checkout"
        icon={ShippingIcon}
        badges={[
          { label: `Total Rates: ${totalTariffsCount}`, color: 'default' },
          { label: `District Specific: ${districtSpecificCount}`, color: 'primary' },
          { label: `Free Delivery: ${freeTariffsCount}`, color: 'success' },
          { label: `Paid Rates: ${paidTariffsCount}`, color: 'default' },
        ]}
        onExport={handleExportToExcel}
        primaryAction={{
          label: 'Add Place / District Tariff',
          icon: <AddIcon />,
          onClick: () => handleOpenDialog(),
        }}
      />

      <AdminTableToolbar
        searchPlaceholder="Search by State (e.g. Tamil Nadu) or District (e.g. Vellore, Chennai)..."
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(0);
        }}
        filters={[
          {
            id: 'stateFilter',
            label: 'Filter by State',
            value: stateFilter,
            onChange: (val) => {
              setStateFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All States', value: 'all' },
              ...distinctStates.map((st) => ({ label: st, value: st })),
            ],
          },
          {
            id: 'feeFilter',
            label: 'Tariff Type',
            value: feeFilter,
            onChange: (val) => {
              setFeeFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All Tariffs', value: 'all' },
              { label: 'Free Delivery (₹0)', value: 'free' },
              { label: 'Standard Paid Rates', value: 'paid' },
            ],
          },
        ]}
        quickFilters={{
          selected: feeFilter,
          onChange: (val) => {
            setFeeFilter(val);
            setPage(0);
          },
          options: [
            { label: 'All', value: 'all', count: totalTariffsCount },
            { label: 'District Specific', value: 'districts', count: districtSpecificCount },
            { label: 'Free Delivery', value: 'free', count: freeTariffsCount, color: 'success' },
            { label: 'Paid Rates', value: 'paid', count: paidTariffsCount },
          ],
        }}
        totalCount={totalTariffsCount}
        filteredCount={filteredDeliveryData.length}
        onResetFilters={() => {
          setSearchQuery('');
          setFeeFilter('all');
          setStateFilter('all');
          setPage(0);
        }}
      />

      <Paper className="admin-table-paper">
        <TableContainer>
          <Table>
            <TableHead className="admin-table-head">
              <TableRow>
                <TableCell className="admin-table-th">State / Region</TableCell>
                <TableCell className="admin-table-th">District / Place</TableCell>
                <TableCell className="admin-table-th" align="right">Standard Delivery Fee</TableCell>
                <TableCell className="admin-table-th" align="right">Combo Delivery Fee</TableCell>
                <TableCell className="admin-table-th" align="right">Above ₹500 Delivery Fee</TableCell>
                <TableCell className="admin-table-th" align="center" width="120px">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && deliveryData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <CircularProgress sx={{ color: '#6D1734' }} />
                  </TableCell>
                </TableRow>
              ) : paginatedDeliveryData.length === 0 ? (
                <AdminTableEmptyState
                  colSpan={6}
                  title="No shipping tariffs found"
                  subtitle="No regional tariffs match your search criteria. Click 'Add Place / District Tariff' to create one."
                  onReset={() => {
                    setSearchQuery('');
                    setFeeFilter('all');
                    setStateFilter('all');
                    setPage(0);
                  }}
                />
              ) : (
                paginatedDeliveryData.map((row) => (
                  <TableRow key={row._id || `${row.state}-${row.district}`} className="admin-table-row" hover>
                    <TableCell className="admin-table-cell">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <StateIcon sx={{ fontSize: 16, color: '#C5A15A' }} />
                        <Typography sx={{ fontWeight: 700, fontSize: '0.85rem', color: '#282321' }}>
                          {row.state}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell className="admin-table-cell">
                      {row.district && row.district.trim() !== '' ? (
                        <Chip
                          icon={<CityIcon style={{ fontSize: 14, color: '#6D1734' }} />}
                          label={row.district}
                          size="small"
                          sx={{
                            borderRadius: '4px',
                            borderColor: '#C5A15A',
                            color: '#6D1734',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            backgroundColor: '#FFFDF8',
                            border: '1px solid #E6D2AB'
                          }}
                        />
                      ) : (
                        <Chip
                          label="All Districts (Statewide Default)"
                          size="small"
                          sx={{
                            borderRadius: '4px',
                            color: '#7D7571',
                            fontWeight: 600,
                            fontSize: '0.75rem',
                            backgroundColor: '#F5F2EC'
                          }}
                        />
                      )}
                    </TableCell>
                    <TableCell className="admin-table-cell font-number" align="right" sx={{ fontWeight: 600, color: Number(row.productdeliveryfee) === 0 ? '#2e7d32' : '#282321' }}>
                      {Number(row.productdeliveryfee) === 0 ? 'FREE' : formatCurrency(row.productdeliveryfee)}
                    </TableCell>
                    <TableCell className="admin-table-cell font-number" align="right" sx={{ fontWeight: 600, color: '#282321' }}>
                      {formatCurrency(row.combodeliveryfee)}
                    </TableCell>
                    <TableCell className="admin-table-cell font-number" align="right" sx={{ color: Number(row.above500_deliveryfee || 0) === 0 ? '#2e7d32' : '#6b5f5a', fontWeight: Number(row.above500_deliveryfee || 0) === 0 ? 700 : 500 }}>
                      {Number(row.above500_deliveryfee || 0) === 0 ? 'FREE (₹0)' : formatCurrency(row.above500_deliveryfee || 0)}
                    </TableCell>
                    <TableCell className="admin-table-cell" align="center">
                      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5 }}>
                        <Tooltip title="Edit Tariff">
                          <IconButton
                            size="small"
                            onClick={() => handleOpenDialog(row)}
                            sx={{ color: '#6D1734' }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Tariff">
                          <IconButton
                            size="small"
                            onClick={() => setDeleteDialog({ open: true, item: row })}
                            sx={{ color: '#d32f2f' }}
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
          component="div"
          count={filteredDeliveryData.length}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[10, 25, 50]}
          className="admin-pagination font-number"
        />
      </Paper>

      {/* Add/Edit Dialog with Automatic District Dropdown */}
      <Dialog 
        open={openDialog} 
        onClose={handleCloseDialog} 
        maxWidth="sm" 
        fullWidth
        PaperProps={{ sx: { borderRadius: 2, border: '1px solid #EDE2D2' } }}
      >
        <DialogTitle sx={{ 
          fontFamily: '"Playfair Display", Georgia, serif', 
          fontWeight: 700, 
          color: '#6D1734',
          borderBottom: '1px solid #EDE2D2',
          pb: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 1
        }}>
          <ShippingIcon sx={{ color: '#C5A15A' }} />
          {editingItem ? `Edit Delivery Tariff — ${editingItem.state} ${editingItem.district ? `(${editingItem.district})` : ''}` : 'Configure Regional Delivery Tariff'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
            {/* State Selection */}
            <Grid item xs={12} sm={6}>
              <Autocomplete
                freeSolo
                options={INDIAN_STATES_LIST}
                value={formData.state}
                onChange={(event, newValue) => {
                  setFormData(prev => ({
                    ...prev,
                    state: newValue || '',
                    district: '' // Reset district when state changes
                  }));
                }}
                onInputChange={(event, newInputValue) => {
                  setFormData(prev => ({
                    ...prev,
                    state: newInputValue || ''
                  }));
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    fullWidth
                    label="State / Union Territory"
                    placeholder="Choose State (e.g. Tamil Nadu)"
                    required
                    helperText="Selecting state auto-loads its districts"
                  />
                )}
              />
            </Grid>

            {/* District Selection (Auto-populated from selected state) */}
            <Grid item xs={12} sm={6}>
              <Autocomplete
                freeSolo
                options={[
                  'All Districts (Default for entire State)',
                  ...availableDistricts
                ]}
                value={formData.district || 'All Districts (Default for entire State)'}
                onChange={(event, newValue) => {
                  const val = newValue === 'All Districts (Default for entire State)' ? '' : (newValue || '');
                  setFormData(prev => ({
                    ...prev,
                    district: val
                  }));
                }}
                onInputChange={(event, newInputValue) => {
                  const val = newInputValue === 'All Districts (Default for entire State)' ? '' : (newInputValue || '');
                  setFormData(prev => ({
                    ...prev,
                    district: val
                  }));
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    fullWidth
                    label="District / Place (மாவட்டம்)"
                    placeholder="Select or type district"
                    helperText={
                      availableDistricts.length > 0
                        ? `${availableDistricts.length} districts loaded for ${formData.state || 'selected state'}`
                        : "Select state first or type custom district"
                    }
                  />
                )}
              />
            </Grid>

            {/* Rates Info Banner */}
            <Grid item xs={12}>
              <Box sx={{ p: 1.5, bgcolor: '#FAF7F2', borderRadius: 1.5, border: '1px solid #E8DECE' }}>
                <Typography variant="caption" sx={{ color: '#6D1734', fontWeight: 600, display: 'block' }}>
                  📌 Shipping Rate Matching Rule:
                </Typography>
                <Typography variant="caption" sx={{ color: '#555' }}>
                  When customer enters an address during checkout, if a specific tariff exists for their district (e.g. <strong>{formData.district || 'Vellore'}</strong>), that rate is applied. Otherwise, the default state-wide tariff applies.
                </Typography>
              </Box>
            </Grid>

            {/* Product Delivery Fee */}
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Product Delivery Fee (₹)"
                name="productdeliveryfee"
                type="number"
                value={formData.productdeliveryfee}
                onChange={handleInputChange}
                placeholder="e.g. 50 (0 for Free)"
                inputProps={{ min: 0, step: 0.01 }}
                required
                helperText="Standard delivery fee for single sarees"
              />
            </Grid>

            {/* Combo Delivery Fee */}
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Combo Delivery Fee (₹)"
                name="combodeliveryfee"
                type="number"
                value={formData.combodeliveryfee}
                onChange={handleInputChange}
                placeholder="e.g. 50 (0 for Free)"
                inputProps={{ min: 0, step: 0.01 }}
                required
                helperText="Delivery fee when cart contains combo offers"
              />
            </Grid>

            {/* Above 500 Delivery Fee */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Above ₹500 Delivery Fee (₹)"
                name="above500_deliveryfee"
                type="number"
                value={formData.above500_deliveryfee}
                onChange={handleInputChange}
                placeholder="e.g. 0 (Free above ₹500)"
                inputProps={{ min: 0, step: 0.01 }}
                required
                helperText="Discounted delivery fee for orders above ₹500 (Set 0 for Free Delivery)"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, borderTop: '1px solid #EDE2D2', gap: 1 }}>
          <Button 
            onClick={handleCloseDialog} 
            disabled={loading}
            sx={{
              borderRadius: 1,
              textTransform: 'uppercase',
              letterSpacing: '1px',
              color: '#7D7571'
            }}
          >
            <CancelIcon sx={{ mr: 1, fontSize: 18 }} />
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={loading}
            startIcon={loading ? null : <SaveIcon />}
            sx={{
              borderRadius: 1,
              textTransform: 'uppercase',
              letterSpacing: '1px',
              backgroundColor: '#6D1734',
              '&:hover': { backgroundColor: '#4A1025' }
            }}
          >
            {loading ? 'Saving...' : (editingItem ? 'Update Tariff' : 'Save Tariff')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, item: null })}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#d32f2f' }}>
          Delete Shipping Tariff?
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete the shipping tariff for{' '}
            <strong>
              {deleteDialog.item?.state}
              {deleteDialog.item?.district ? ` - ${deleteDialog.item?.district}` : ' (Statewide)'}
            </strong>? Orders to this location will fall back to standard fallback rates.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setDeleteDialog({ open: false, item: null })}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDelete}
            color="error"
            variant="contained"
            disabled={loading}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Shipping;
