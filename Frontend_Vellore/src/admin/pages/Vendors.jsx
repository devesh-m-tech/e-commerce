import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import {
  Box,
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
  IconButton,
  TextField,
  TablePagination,
  CircularProgress,
  Chip,
  Button,
  Grid,
  DialogActions,
  Divider,
  Avatar,
  Card,
  Tooltip,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import BusinessIcon from '@mui/icons-material/Business';
import PersonIcon from '@mui/icons-material/Person';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import DescriptionIcon from '@mui/icons-material/Description';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BlockIcon from '@mui/icons-material/Block';
import CloseIcon from '@mui/icons-material/Close';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import PaymentsIcon from '@mui/icons-material/Payments';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import HistoryIcon from '@mui/icons-material/History';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SaveIcon from '@mui/icons-material/Save';
import HandymanIcon from '@mui/icons-material/Handyman';
import * as XLSX from 'xlsx';

import {
  fetchVendors,
  addVendor,
  updateVendor,
  deleteVendor,
  updateVendorStatus,
  addVendorPayout
} from '../redux/slices/vendorSlice';
import { vendorApi } from '../api/vendorApi';
import AdminPageHeader from '../components/common/AdminPageHeader';
import AdminTableToolbar from '../components/common/AdminTableToolbar';
import AdminTableEmptyState from '../components/common/AdminTableEmptyState';

const initialVendorFormData = {
  vendorName: '',
  email: '',
  phoneNumber: '',
  password: '',
  businessName: '',
  businessType: 'Master Weaver / Artisan',
  productCategory: 'Pure Silk Sarees & Ethnic Wear',
  craftSpeciality: '',
  experienceYears: '',
  commissionRate: '',
  address: '',
  city: 'Vellore',
  state: 'Tamil Nadu',
  pincode: '',
  bankName: '',
  accountNumber: '',
  accountHolderName: '',
  ifscCode: '',
  branch: '',
  upiId: '',
  status: 'active',
  isVerified: true,
};

const initialPayoutFormData = {
  amount: '',
  paymentDate: new Date().toISOString().split('T')[0],
  paymentMode: 'upi',
  referenceNumber: '',
  status: 'completed',
  notes: '',
};

const Vendors = () => {
  const dispatch = useDispatch();
  const { enqueueSnackbar } = useSnackbar();

  // Redux state
  const { vendors, loading, error } = useSelector((state) => state.vendors);

  // Table & Filters
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Dialogs
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [detailsDialog, setDetailsDialog] = useState(false);
  const [detailsTab, setDetailsTab] = useState(0);

  // Add / Edit Vendor Modal
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [vendorFormData, setVendorFormData] = useState(initialVendorFormData);
  const [vendorFormErrors, setVendorFormErrors] = useState({});
  const [savingVendor, setSavingVendor] = useState(false);

  // Payout Modal
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [payoutTargetVendor, setPayoutTargetVendor] = useState(null);
  const [payoutFormData, setPayoutFormData] = useState(initialPayoutFormData);
  const [savingPayout, setSavingPayout] = useState(false);

  // Fetch vendors on component mount
  useEffect(() => {
    dispatch(fetchVendors());
  }, [dispatch]);

  // Show error notifications
  useEffect(() => {
    if (error) {
      enqueueSnackbar(error.message || 'An error occurred', { variant: 'error' });
    }
  }, [error, enqueueSnackbar]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const safeVendors = Array.isArray(vendors) ? vendors : [];
  const filteredVendors = useMemo(() => {
    return safeVendors.filter((vendor) => {
      const q = (searchQuery || '').toLowerCase();
      const matchesSearch =
        (vendor?.vendorName || '').toLowerCase().includes(q) ||
        (vendor?.businessInfo?.businessName || '').toLowerCase().includes(q) ||
        (vendor?.businessInfo?.craftSpeciality || '').toLowerCase().includes(q) ||
        (vendor?.businessInfo?.city || '').toLowerCase().includes(q) ||
        (vendor?.email || '').toLowerCase().includes(q) ||
        (vendor?.phoneNumber || '').toLowerCase().includes(q);

      const isVerified = Boolean(vendor?.isVerified);
      const matchesVerif =
        verificationFilter === 'all' ||
        (verificationFilter === 'verified' && isVerified) ||
        (verificationFilter === 'pending' && !isVerified);

      const status = (vendor?.status || 'active').toLowerCase();
      const matchesStatus =
        statusFilter === 'all' || status === statusFilter.toLowerCase();

      return matchesSearch && matchesVerif && matchesStatus;
    });
  }, [safeVendors, searchQuery, verificationFilter, statusFilter]);

  const totalVendorsCount = safeVendors.length;
  const verifiedCount = useMemo(() => safeVendors.filter((v) => v.isVerified).length, [safeVendors]);
  const pendingCount = totalVendorsCount - verifiedCount;
  const inactiveCount = useMemo(
    () => safeVendors.filter((v) => (v.status || '').toLowerCase() === 'inactive').length,
    [safeVendors]
  );

  // Total Payouts across all vendors
  const totalPayoutsAmount = useMemo(() => {
    return safeVendors.reduce((total, v) => {
      const vendorPayouts = v.payouts || [];
      const sum = vendorPayouts
        .filter((p) => p.status === 'completed')
        .reduce((s, p) => s + (p.amount || 0), 0);
      return total + sum;
    }, 0);
  }, [safeVendors]);

  // Export to Excel
  const handleExportToExcel = () => {
    const exportData = safeVendors.map((v) => {
      const totalPaid = (v.payouts || [])
        .filter((p) => p.status === 'completed')
        .reduce((s, p) => s + (p.amount || 0), 0);
      return {
        ID: v._id,
        'Artisan Name': v.vendorName,
        'Guild / Workshop': v.businessInfo?.businessName || '',
        'Craft Speciality': v.businessInfo?.craftSpeciality || '',
        City: v.businessInfo?.city || '',
        Email: v.email,
        Phone: v.phoneNumber,
        'Total Paid (₹)': totalPaid,
        'Payout Count': (v.payouts || []).length,
        'Bank Name': v.bankDetails?.bankName || '',
        'Account Number': v.bankDetails?.accountNumber || '',
        'IFSC Code': v.bankDetails?.ifscCode || '',
        'UPI ID': v.bankDetails?.upiId || '',
        'Verification Status': v.isVerified ? 'Verified' : 'Pending',
        'Account Status': v.status || 'Active',
        Enrolled: v.createdAt ? new Date(v.createdAt).toLocaleDateString() : '',
      };
    });
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Artisans');
    XLSX.writeFile(wb, `artisan_partners_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`);
  };

  // Open Add Vendor Modal
  const handleOpenAddModal = () => {
    setIsEditMode(false);
    setSelectedVendor(null);
    setVendorFormData({
      ...initialVendorFormData,
      password: 'Artisan@' + Math.floor(100 + Math.random() * 900),
    });
    setVendorFormErrors({});
    setVendorModalOpen(true);
  };

  // Open Edit Vendor Modal
  const handleOpenEditModal = (vendor) => {
    setIsEditMode(true);
    setSelectedVendor(vendor);
    setVendorFormData({
      vendorName: vendor.vendorName || '',
      email: vendor.email || '',
      phoneNumber: vendor.phoneNumber || '',
      password: '',
      businessName: vendor.businessInfo?.businessName || '',
      businessType: vendor.businessInfo?.businessType || 'Master Weaver / Artisan',
      productCategory: vendor.businessInfo?.productCategory || 'Pure Silk Sarees & Ethnic Wear',
      craftSpeciality: vendor.businessInfo?.craftSpeciality || '',
      experienceYears: vendor.businessInfo?.experienceYears || '',
      commissionRate: vendor.commissionRate || '',
      address: vendor.businessInfo?.address || '',
      city: vendor.businessInfo?.city || 'Vellore',
      state: vendor.businessInfo?.state || 'Tamil Nadu',
      pincode: vendor.businessInfo?.pincode || '',
      bankName: vendor.bankDetails?.bankName || '',
      accountNumber: vendor.bankDetails?.accountNumber || '',
      accountHolderName: vendor.bankDetails?.accountHolderName || '',
      ifscCode: vendor.bankDetails?.ifscCode || '',
      branch: vendor.bankDetails?.branch || '',
      upiId: vendor.bankDetails?.upiId || '',
      status: vendor.status || 'active',
      isVerified: vendor.isVerified !== undefined ? vendor.isVerified : true,
    });
    setVendorFormErrors({});
    setVendorModalOpen(true);
  };

  // Validate Vendor Form
  const validateVendorForm = () => {
    const errs = {};
    if (!vendorFormData.vendorName.trim()) errs.vendorName = 'Artisan/Vendor name is required';
    if (!vendorFormData.email.trim()) errs.email = 'Email address is required';
    if (!vendorFormData.phoneNumber.trim()) errs.phoneNumber = 'Phone number is required';
    if (!vendorFormData.businessName.trim()) errs.businessName = 'Workshop/Guild name is required';
    setVendorFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Handle Save Vendor
  const handleSaveVendor = async () => {
    if (!validateVendorForm()) return;
    try {
      setSavingVendor(true);
      if (isEditMode && selectedVendor) {
        await dispatch(updateVendor({ id: selectedVendor._id, vendorData: vendorFormData })).unwrap();
        enqueueSnackbar('Artisan profile updated successfully', { variant: 'success' });
      } else {
        await dispatch(addVendor(vendorFormData)).unwrap();
        enqueueSnackbar('New Artisan partner enrolled successfully', { variant: 'success' });
      }
      setVendorModalOpen(false);
      dispatch(fetchVendors());
    } catch (err) {
      enqueueSnackbar(err.message || 'Operation failed', { variant: 'error' });
    } finally {
      setSavingVendor(false);
    }
  };

  // View Details Dialog
  const handleViewDetails = (vendor, defaultTab = 0) => {
    setSelectedVendor(vendor);
    setDetailsTab(defaultTab);
    setDetailsDialog(true);
  };

  const handleCloseDetails = () => {
    setDetailsDialog(false);
    setSelectedVendor(null);
  };

  // Open Record Payout Modal
  const handleOpenPayoutModal = (vendor) => {
    setPayoutTargetVendor(vendor);
    setPayoutFormData({
      ...initialPayoutFormData,
      notes: `Batch Settlement for ${vendor.businessInfo?.businessName || vendor.vendorName}`,
    });
    setPayoutModalOpen(true);
  };

  // Save Payout
  const handleSavePayout = async () => {
    if (!payoutFormData.amount || Number(payoutFormData.amount) <= 0) {
      enqueueSnackbar('Please enter a valid payout amount', { variant: 'error' });
      return;
    }
    try {
      setSavingPayout(true);
      const res = await dispatch(
        addVendorPayout({
          id: payoutTargetVendor._id,
          payoutData: payoutFormData,
        })
      ).unwrap();

      enqueueSnackbar(
        `Payout of ₹${Number(payoutFormData.amount).toLocaleString('en-IN')} recorded successfully!`,
        { variant: 'success' }
      );
      setPayoutModalOpen(false);
      dispatch(fetchVendors());

      // If details dialog is open for this vendor, update the selectedVendor state
      if (selectedVendor && selectedVendor._id === payoutTargetVendor._id && res.payouts) {
        setSelectedVendor({
          ...selectedVendor,
          payouts: res.payouts,
        });
      }
    } catch (err) {
      enqueueSnackbar(err.message || 'Failed to record payout', { variant: 'error' });
    } finally {
      setSavingPayout(false);
    }
  };

  // Delete Payout
  const handleDeletePayout = async (vendorId, payoutId) => {
    if (window.confirm('Are you sure you want to delete this payment record?')) {
      try {
        const res = await vendorApi.deleteVendorPayout(vendorId, payoutId);
        enqueueSnackbar('Payment record deleted', { variant: 'success' });
        if (selectedVendor && selectedVendor._id === vendorId) {
          setSelectedVendor({
            ...selectedVendor,
            payouts: res.payouts,
          });
        }
        dispatch(fetchVendors());
      } catch (err) {
        enqueueSnackbar(err.message || 'Failed to delete payment record', { variant: 'error' });
      }
    }
  };

  // Delete Vendor
  const handleDeleteVendor = async (vendorId) => {
    if (window.confirm('Are you sure you want to delete this artisan? This action cannot be undone.')) {
      try {
        await dispatch(deleteVendor(vendorId)).unwrap();
        enqueueSnackbar('Artisan deleted successfully', { variant: 'success' });
        if (detailsDialog) handleCloseDetails();
        dispatch(fetchVendors());
      } catch (error) {
        enqueueSnackbar(error.message || 'Failed to delete artisan', { variant: 'error' });
      }
    }
  };

  // Status updates
  const handleUpdateStatus = async (vendorId, newStatus) => {
    try {
      await dispatch(
        updateVendorStatus({
          id: vendorId,
          status: {
            adminApprovalStatus: newStatus,
            adminMessage:
              newStatus === 'approved'
                ? 'Your registration has been approved. You can now start using your account.'
                : 'Your registration has been rejected. Please contact support.',
          },
        })
      ).unwrap();

      enqueueSnackbar(
        newStatus === 'approved' ? 'Vendor has been approved' : 'Vendor has been rejected',
        { variant: 'success' }
      );
      if (detailsDialog) handleCloseDetails();
      dispatch(fetchVendors());
    } catch (error) {
      enqueueSnackbar(error.message || 'Failed to update vendor status', { variant: 'error' });
    }
  };

  const handleUpdateVendorStatus = async (vendorId, isActive) => {
    try {
      await dispatch(
        updateVendorStatus({
          id: vendorId,
          status: {
            vendorStatus: isActive ? 'active' : 'inactive',
          },
        })
      ).unwrap();

      enqueueSnackbar(isActive ? 'Vendor activated' : 'Vendor deactivated', { variant: 'success' });
      if (detailsDialog) handleCloseDetails();
      dispatch(fetchVendors());
    } catch (error) {
      enqueueSnackbar(error.message || 'Failed to update vendor status', { variant: 'error' });
    }
  };

  const getStatusChipColor = (status, adminApproval) => {
    if (adminApproval?.status === 'pending') return 'warning';
    if (adminApproval?.status === 'rejected') return 'error';
    if (status === 'active') return 'success';
    return 'default';
  };

  const getStatusLabel = (status, adminApproval) => {
    if (adminApproval?.status === 'pending') return 'Pending Approval';
    if (adminApproval?.status === 'rejected') return 'Rejected';
    return status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Active';
  };

  return (
    <Box className="admin-page-container">
      <AdminPageHeader
        title="Master Weavers & Artisans"
        subtitle="Manage certified handloom weavers, guild partners, jewellery craftsmen, and payout transactions"
        icon={StorefrontIcon}
        badges={[
          { label: `Total Partners: ${totalVendorsCount}`, color: 'default' },
          { label: `Verified: ${verifiedCount}`, color: 'success' },
          { label: `Total Paid: ₹${totalPayoutsAmount.toLocaleString('en-IN')}`, color: 'primary' },
          ...(pendingCount > 0 ? [{ label: `Pending: ${pendingCount}`, color: 'warning' }] : []),
          ...(inactiveCount > 0 ? [{ label: `Inactive: ${inactiveCount}`, color: 'error' }] : []),
        ]}
        onExport={handleExportToExcel}
        exportLabel="Export to Excel"
        onPrimaryAction={handleOpenAddModal}
        primaryActionLabel="Add Weaver / Artisan"
        primaryActionIcon={AddIcon}
      />

      <AdminTableToolbar
        searchPlaceholder="Search weavers by name, loom guild, craft, city, email or phone..."
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(0);
        }}
        filters={[
          {
            id: 'verificationFilter',
            label: 'Verification',
            value: verificationFilter,
            onChange: (val) => {
              setVerificationFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All Verification', value: 'all' },
              { label: 'Verified Partners', value: 'verified' },
              { label: 'Pending Approval', value: 'pending' },
            ],
          },
          {
            id: 'statusFilter',
            label: 'Account Status',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All Statuses', value: 'all' },
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
            ],
          },
        ]}
        quickFilters={{
          selected: verificationFilter !== 'all' ? verificationFilter : statusFilter,
          onChange: (val) => {
            if (val === 'verified' || val === 'pending') {
              setVerificationFilter(val);
              setStatusFilter('all');
            } else if (val === 'inactive') {
              setStatusFilter('inactive');
              setVerificationFilter('all');
            } else {
              setVerificationFilter('all');
              setStatusFilter('all');
            }
            setPage(0);
          },
          options: [
            { label: 'All', value: 'all', count: totalVendorsCount },
            { label: 'Verified', value: 'verified', count: verifiedCount, color: 'success' },
            { label: 'Pending', value: 'pending', count: pendingCount, color: 'warning' },
            { label: 'Inactive', value: 'inactive', count: inactiveCount, color: 'error' },
          ],
        }}
        totalCount={totalVendorsCount}
        filteredCount={filteredVendors.length}
        onResetFilters={() => {
          setSearchQuery('');
          setVerificationFilter('all');
          setStatusFilter('all');
          setPage(0);
        }}
      />

      {/* Vendors Table Section */}
      <Paper className="admin-table-paper">
        <TableContainer>
          <Table>
            <TableHead className="admin-table-head">
              <TableRow>
                <TableCell>ARTISAN / WEAVER</TableCell>
                <TableCell>GUILD / WORKSHOP</TableCell>
                <TableCell>CONTACT</TableCell>
                <TableCell>PAYOUTS (TOTAL PAID)</TableCell>
                <TableCell>VERIFICATION</TableCell>
                <TableCell>ACCOUNT</TableCell>
                <TableCell>ENROLLED</TableCell>
                <TableCell align="right">ACTIONS</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && safeVendors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={36} sx={{ color: '#800020' }} />
                    <Typography variant="body2" sx={{ mt: 1.5, color: '#666' }}>
                      Loading master weavers and artisans...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : filteredVendors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <AdminTableEmptyState
                      icon={StorefrontIcon}
                      title="No artisans or weavers found"
                      description={
                        searchQuery || verificationFilter !== 'all' || statusFilter !== 'all'
                          ? 'No guild partners match your search or filter criteria.'
                          : 'You have not added any master weavers or artisan partners yet.'
                      }
                      actionLabel="Add Weaver / Artisan"
                      onAction={handleOpenAddModal}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                filteredVendors
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((vendor) => {
                    const vendorPayouts = vendor.payouts || [];
                    const totalPaid = vendorPayouts
                      .filter((p) => p.status === 'completed')
                      .reduce((s, p) => s + (p.amount || 0), 0);

                    return (
                      <TableRow key={vendor._id} hover className="admin-table-row">
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Avatar
                              sx={{
                                bgcolor: '#6D1734',
                                color: '#FFF9F0',
                                width: 40,
                                height: 40,
                                fontSize: '1rem',
                                fontWeight: 700,
                              }}
                            >
                              {vendor.vendorName?.charAt(0) || 'A'}
                            </Avatar>
                            <Box>
                              <Typography sx={{ fontWeight: 700, color: '#282321', fontSize: '0.95rem' }}>
                                {vendor.vendorName}
                              </Typography>
                              {vendor.businessInfo?.craftSpeciality && (
                                <Typography
                                  variant="caption"
                                  sx={{
                                    display: 'inline-block',
                                    color: '#800020',
                                    bgcolor: '#FFF9F0',
                                    px: 0.8,
                                    py: 0.2,
                                    borderRadius: 0.5,
                                    border: '1px solid #E5D5C5',
                                    fontWeight: 600,
                                    mt: 0.3,
                                  }}
                                >
                                  {vendor.businessInfo.craftSpeciality}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ color: '#282321', fontWeight: 600 }}>
                            {vendor.businessInfo?.businessName || '—'}
                          </Typography>
                          {vendor.businessInfo?.city && (
                            <Typography variant="caption" sx={{ color: '#7D7571', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <LocationOnIcon sx={{ fontSize: 13 }} />
                              {vendor.businessInfo.city}, {vendor.businessInfo?.state || 'TN'}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                            <Typography variant="body2" sx={{ color: '#6D1734', fontWeight: 600 }}>
                              {vendor.email}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#7D7571' }} className="font-number">
                              {vendor.phoneNumber}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography
                              className="font-number"
                              sx={{ fontWeight: 800, color: totalPaid > 0 ? '#2e7d32' : '#888', fontSize: '0.95rem' }}
                            >
                              ₹{totalPaid.toLocaleString('en-IN')}
                            </Typography>
                            <Chip
                              label={`${vendorPayouts.length} Payouts`}
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                bgcolor: '#F7F3E9',
                                color: '#6D1734',
                              }}
                            />
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={vendor.isVerified ? 'VERIFIED' : 'PENDING'}
                            color={vendor.isVerified ? 'success' : 'warning'}
                            size="small"
                            sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={vendor.status === 'active' ? 'ACTIVE' : 'INACTIVE'}
                            color={vendor.status === 'active' ? 'success' : 'default'}
                            size="small"
                            sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ color: '#7D7571', fontSize: '0.85rem' }} className="font-number">
                            {vendor.createdAt ? new Date(vendor.createdAt).toLocaleDateString('en-GB') : '-'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.8 }}>
                            <Tooltip title="Record Payment / Payout">
                              <IconButton
                                size="small"
                                onClick={() => handleOpenPayoutModal(vendor)}
                                sx={{
                                  bgcolor: '#e8f5e9',
                                  color: '#2e7d32',
                                  border: '1px solid #c8e6c9',
                                  '&:hover': { bgcolor: '#2e7d32', color: 'white' },
                                }}
                              >
                                <CurrencyRupeeIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="View Profile & Payments">
                              <IconButton
                                size="small"
                                onClick={() => handleViewDetails(vendor, 1)}
                                sx={{
                                  bgcolor: '#FFF9F0',
                                  color: '#6D1734',
                                  border: '1px solid #EDE2D2',
                                  '&:hover': { bgcolor: '#6D1734', color: 'white' },
                                }}
                              >
                                <PaymentsIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit Artisan">
                              <IconButton
                                size="small"
                                onClick={() => handleOpenEditModal(vendor)}
                                sx={{
                                  bgcolor: '#f5f5f5',
                                  color: '#555',
                                  border: '1px solid #ddd',
                                  '&:hover': { bgcolor: '#1976d2', color: 'white' },
                                }}
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Artisan">
                              <IconButton
                                size="small"
                                onClick={() => handleDeleteVendor(vendor._id)}
                                sx={{
                                  bgcolor: '#ffebee',
                                  color: '#c62828',
                                  border: '1px solid #ffcdd2',
                                  '&:hover': { bgcolor: '#c62828', color: 'white' },
                                }}
                              >
                                <DeleteIcon fontSize="small" />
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
        </TableContainer>
        <TablePagination
          rowsPerPageOptions={[10, 25, 50]}
          component="div"
          count={filteredVendors.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          className="admin-pagination font-number"
        />
      </Paper>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* ADD / EDIT ARTISAN MODAL                                     */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Dialog
        open={vendorModalOpen}
        onClose={() => setVendorModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            border: '2px solid #800020',
            boxShadow: '0 16px 48px rgba(109,23,52,0.25)',
          },
        }}
      >
        <DialogTitle
          sx={{
            backgroundColor: '#800020',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
            <HandymanIcon sx={{ color: '#C5A15A' }} />
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff' }}>
              {isEditMode ? 'Edit Master Weaver & Artisan Partner' : 'Enroll New Master Weaver & Artisan Partner'}
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setVendorModalOpen(false)} sx={{ color: 'white' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3, bgcolor: '#FAF7F2' }}>
          <Grid container spacing={2.5}>
            {/* 1. Basic Info */}
            <Grid item xs={12}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#800020', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <PersonIcon fontSize="small" sx={{ color: '#C5A15A' }} /> 1. Artisan Personal Details
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Artisan / Master Weaver Name"
                value={vendorFormData.vendorName}
                onChange={(e) => setVendorFormData({ ...vendorFormData, vendorName: e.target.value })}
                error={!!vendorFormErrors.vendorName}
                helperText={vendorFormErrors.vendorName}
                placeholder="e.g. K. Sundaramoorthy"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="email"
                label="Email Address"
                value={vendorFormData.email}
                disabled={isEditMode}
                onChange={(e) => setVendorFormData({ ...vendorFormData, email: e.target.value })}
                error={!!vendorFormErrors.email}
                helperText={vendorFormErrors.email || (isEditMode ? 'Email cannot be changed' : '')}
                placeholder="artisan@deepaalaya.com"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Primary Mobile Number"
                value={vendorFormData.phoneNumber}
                onChange={(e) => setVendorFormData({ ...vendorFormData, phoneNumber: e.target.value })}
                error={!!vendorFormErrors.phoneNumber}
                helperText={vendorFormErrors.phoneNumber}
                placeholder="+91 94432 18920"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label={isEditMode ? 'Change Password (Leave blank to keep current)' : 'Account Password'}
                value={vendorFormData.password}
                onChange={(e) => setVendorFormData({ ...vendorFormData, password: e.target.value })}
                placeholder="e.g. Artisan@123"
              />
            </Grid>

            {/* 2. Loom Guild & Craft Details */}
            <Grid item xs={12} sx={{ mt: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#800020', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <BusinessIcon fontSize="small" sx={{ color: '#C5A15A' }} /> 2. Loom Guild & Craft Speciality
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Loom Guild / Workshop / Brand Name"
                value={vendorFormData.businessName}
                onChange={(e) => setVendorFormData({ ...vendorFormData, businessName: e.target.value })}
                error={!!vendorFormErrors.businessName}
                helperText={vendorFormErrors.businessName}
                placeholder="e.g. Kanchipuram Pitloom Heritage Guild"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Business / Producer Type</InputLabel>
                <Select
                  value={vendorFormData.businessType}
                  label="Business / Producer Type"
                  onChange={(e) => setVendorFormData({ ...vendorFormData, businessType: e.target.value })}
                >
                  <MenuItem value="Master Weaver / Artisan">Master Weaver / Artisan</MenuItem>
                  <MenuItem value="Handloom Atelier">Handloom Atelier</MenuItem>
                  <MenuItem value="Silk Weavers Cooperative">Silk Weavers Cooperative</MenuItem>
                  <MenuItem value="Heirloom Jewellery Craftsman">Heirloom Jewellery Craftsman</MenuItem>
                  <MenuItem value="Ethnic Wear Manufacturer">Ethnic Wear Manufacturer</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Craft Speciality / Handloom Technique"
                value={vendorFormData.craftSpeciality}
                onChange={(e) => setVendorFormData({ ...vendorFormData, craftSpeciality: e.target.value })}
                placeholder="e.g. Pure Zari Korvai Silk Sarees"
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                type="number"
                label="Experience (Years)"
                value={vendorFormData.experienceYears}
                onChange={(e) => setVendorFormData({ ...vendorFormData, experienceYears: e.target.value })}
                placeholder="e.g. 25"
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                type="number"
                label="Commission Rate (%)"
                value={vendorFormData.commissionRate}
                onChange={(e) => setVendorFormData({ ...vendorFormData, commissionRate: e.target.value })}
                placeholder="e.g. 10"
              />
            </Grid>

            {/* 3. Location */}
            <Grid item xs={12} sx={{ mt: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#800020', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocationOnIcon fontSize="small" sx={{ color: '#C5A15A' }} /> 3. Workshop / Guild Address
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Street / Atelier Address"
                value={vendorFormData.address}
                onChange={(e) => setVendorFormData({ ...vendorFormData, address: e.target.value })}
                placeholder="e.g. 14, Gandhi Road, Weavers Colony"
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                label="City / Loom Cluster"
                value={vendorFormData.city}
                onChange={(e) => setVendorFormData({ ...vendorFormData, city: e.target.value })}
                placeholder="e.g. Kanchipuram / Vellore"
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                label="Pincode"
                value={vendorFormData.pincode}
                onChange={(e) => setVendorFormData({ ...vendorFormData, pincode: e.target.value })}
                placeholder="631501"
              />
            </Grid>

            {/* 4. Bank Details & UPI */}
            <Grid item xs={12} sx={{ mt: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#800020', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <AccountBalanceIcon fontSize="small" sx={{ color: '#C5A15A' }} /> 4. Settlement & Payout Details
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Bank Name"
                value={vendorFormData.bankName}
                onChange={(e) => setVendorFormData({ ...vendorFormData, bankName: e.target.value })}
                placeholder="e.g. State Bank of India"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Account Holder Name"
                value={vendorFormData.accountHolderName}
                onChange={(e) => setVendorFormData({ ...vendorFormData, accountHolderName: e.target.value })}
                placeholder="Name as per bank passbook"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Bank Account Number"
                value={vendorFormData.accountNumber}
                onChange={(e) => setVendorFormData({ ...vendorFormData, accountNumber: e.target.value })}
                placeholder="Account Number"
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                label="IFSC Code"
                value={vendorFormData.ifscCode}
                onChange={(e) => setVendorFormData({ ...vendorFormData, ifscCode: e.target.value.toUpperCase() })}
                placeholder="SBIN0001234"
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                label="UPI ID (GPay / PhonePe)"
                value={vendorFormData.upiId}
                onChange={(e) => setVendorFormData({ ...vendorFormData, upiId: e.target.value })}
                placeholder="artisan@upi"
              />
            </Grid>

            {/* 5. Status & Verification */}
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Account Status</InputLabel>
                <Select
                  value={vendorFormData.status}
                  label="Account Status"
                  onChange={(e) => setVendorFormData({ ...vendorFormData, status: e.target.value })}
                >
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="inactive">Inactive</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Verification Status</InputLabel>
                <Select
                  value={vendorFormData.isVerified ? 'verified' : 'pending'}
                  label="Verification Status"
                  onChange={(e) => setVendorFormData({ ...vendorFormData, isVerified: e.target.value === 'verified' })}
                >
                  <MenuItem value="verified">Verified & Certified Partner</MenuItem>
                  <MenuItem value="pending">Pending Approval</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, bgcolor: '#FFF9F0', borderTop: '1px solid #EDE2D2' }}>
          <Button onClick={() => setVendorModalOpen(false)} sx={{ color: '#666', fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveVendor}
            disabled={savingVendor}
            startIcon={savingVendor ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
            sx={{
              bgcolor: '#800020',
              color: 'white',
              fontWeight: 700,
              px: 3,
              '&:hover': { bgcolor: '#5c0017' },
            }}
          >
            {savingVendor ? 'Saving...' : isEditMode ? 'Update Artisan' : 'Enroll Artisan'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* RECORD PAYOUT MODAL                                           */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Dialog
        open={payoutModalOpen}
        onClose={() => setPayoutModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            border: '2px solid #2e7d32',
            boxShadow: '0 16px 48px rgba(46,125,50,0.25)',
          },
        }}
      >
        <DialogTitle
          sx={{
            backgroundColor: '#2e7d32',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CurrencyRupeeIcon sx={{ color: '#fff' }} />
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff' }}>
              Record Payment / Payout
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setPayoutModalOpen(false)} sx={{ color: 'white' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3, bgcolor: '#FAF7F2' }}>
          {payoutTargetVendor && (
            <Box sx={{ mb: 2.5, p: 2, bgcolor: '#e8f5e9', borderRadius: 1.5, border: '1px solid #c8e6c9' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#1b5e20' }}>
                Paying Artisan: {payoutTargetVendor.vendorName}
              </Typography>
              <Typography variant="body2" sx={{ color: '#2e7d32' }}>
                Guild: {payoutTargetVendor.businessInfo?.businessName || '—'}
              </Typography>
              {(payoutTargetVendor.bankDetails?.accountNumber || payoutTargetVendor.bankDetails?.upiId) && (
                <Typography variant="caption" sx={{ color: '#333', display: 'block', mt: 0.5 }}>
                  Bank A/C: {payoutTargetVendor.bankDetails?.accountNumber || '—'} | IFSC: {payoutTargetVendor.bankDetails?.ifscCode || '—'} | UPI: {payoutTargetVendor.bankDetails?.upiId || '—'}
                </Typography>
              )}
            </Box>
          )}

          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                type="number"
                label="Payment Amount (₹)"
                value={payoutFormData.amount}
                onChange={(e) => setPayoutFormData({ ...payoutFormData, amount: e.target.value })}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                }}
                placeholder="e.g. 25000"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="date"
                label="Payment Date"
                value={payoutFormData.paymentDate}
                onChange={(e) => setPayoutFormData({ ...payoutFormData, paymentDate: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Payment Mode</InputLabel>
                <Select
                  value={payoutFormData.paymentMode}
                  label="Payment Mode"
                  onChange={(e) => setPayoutFormData({ ...payoutFormData, paymentMode: e.target.value })}
                >
                  <MenuItem value="upi">UPI / GPay / PhonePe</MenuItem>
                  <MenuItem value="bank_transfer">Bank Transfer (IMPS)</MenuItem>
                  <MenuItem value="neft">NEFT / RTGS</MenuItem>
                  <MenuItem value="cheque">Cheque</MenuItem>
                  <MenuItem value="cash">Cash Settlement</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Reference / UTR / Transaction No."
                value={payoutFormData.referenceNumber}
                onChange={(e) => setPayoutFormData({ ...payoutFormData, referenceNumber: e.target.value })}
                placeholder="e.g. UTR2026112489012"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Payment Status</InputLabel>
                <Select
                  value={payoutFormData.status}
                  label="Payment Status"
                  onChange={(e) => setPayoutFormData({ ...payoutFormData, status: e.target.value })}
                >
                  <MenuItem value="completed">Completed / Settled</MenuItem>
                  <MenuItem value="pending">Pending Transfer</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="Settlement Notes / Remarks"
                value={payoutFormData.notes}
                onChange={(e) => setPayoutFormData({ ...payoutFormData, notes: e.target.value })}
                placeholder="e.g. Advance payment for upcoming Diwali wedding saree collection"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#FFF9F0', borderTop: '1px solid #EDE2D2' }}>
          <Button onClick={() => setPayoutModalOpen(false)} sx={{ color: '#666', fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSavePayout}
            disabled={savingPayout}
            startIcon={savingPayout ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
            sx={{
              bgcolor: '#2e7d32',
              color: 'white',
              fontWeight: 700,
              px: 3,
              '&:hover': { bgcolor: '#1b5e20' },
            }}
          >
            {savingPayout ? 'Recording...' : 'Record Payment'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* VENDOR DETAILS & PAYMENT HISTORY DIALOG                       */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Dialog
        open={detailsDialog}
        onClose={handleCloseDetails}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            border: '2px solid #6D1734',
            boxShadow: '0 16px 48px rgba(109,23,52,0.25)',
          },
        }}
      >
        <DialogTitle
          sx={{
            backgroundColor: '#6D1734',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
            <Avatar sx={{ bgcolor: '#C5A15A', color: '#6D1734', fontWeight: 800 }}>
              {selectedVendor?.vendorName?.charAt(0) || 'A'}
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
                {selectedVendor?.vendorName}
              </Typography>
              <Typography variant="caption" sx={{ color: '#FFF9F0', opacity: 0.85 }}>
                {selectedVendor?.businessInfo?.businessName} • {selectedVendor?.businessInfo?.city || 'Vellore'}
              </Typography>
            </Box>
          </Box>
          <IconButton size="small" onClick={handleCloseDetails} sx={{ color: 'white' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#FFF9F0' }}>
          <Tabs
            value={detailsTab}
            onChange={(e, val) => setDetailsTab(val)}
            textColor="inherit"
            indicatorColor="primary"
            sx={{
              '& .MuiTab-root': { fontWeight: 700, textTransform: 'none', fontSize: '0.95rem' },
              '& .Mui-selected': { color: '#800020' },
            }}
          >
            <Tab icon={<PersonIcon fontSize="small" />} iconPosition="start" label="Artisan Profile" />
            <Tab
              icon={<HistoryIcon fontSize="small" />}
              iconPosition="start"
              label={`Payment History (${(selectedVendor?.payouts || []).length})`}
            />
          </Tabs>
        </Box>

        <DialogContent dividers sx={{ p: 3, bgcolor: '#FAF7F2' }}>
          {selectedVendor && detailsTab === 0 && (
            <Grid container spacing={2.5}>
              {/* Profile Card */}
              <Grid item xs={12}>
                <Paper sx={{ p: 2.5, bgcolor: '#fff', border: '1px solid #EDE2D2', borderRadius: 1.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#800020', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <PersonIcon fontSize="small" sx={{ color: '#C5A15A' }} /> Contact & Identity
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>ARTISAN NAME</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#282321' }}>{selectedVendor.vendorName}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>EMAIL</Typography>
                      <Typography sx={{ fontWeight: 600, color: '#6D1734' }}>{selectedVendor.email}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>PHONE NUMBER</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#282321' }} className="font-number">{selectedVendor.phoneNumber}</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              {/* Guild Card */}
              <Grid item xs={12}>
                <Paper sx={{ p: 2.5, bgcolor: '#fff', border: '1px solid #EDE2D2', borderRadius: 1.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#800020', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <BusinessIcon fontSize="small" sx={{ color: '#C5A15A' }} /> Loom Guild & Craft
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>GUILD / WORKSHOP</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#282321' }}>{selectedVendor.businessInfo?.businessName || '—'}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>CRAFT SPECIALITY</Typography>
                      <Typography sx={{ fontWeight: 600, color: '#800020' }}>{selectedVendor.businessInfo?.craftSpeciality || 'Pure Silk Sarees'}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>EXPERIENCE</Typography>
                      <Typography sx={{ fontWeight: 600, color: '#282321' }}>{selectedVendor.businessInfo?.experienceYears || '15+'} Years</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>LOCATION</Typography>
                      <Typography sx={{ fontWeight: 600, color: '#282321' }}>
                        {selectedVendor.businessInfo?.address ? `${selectedVendor.businessInfo.address}, ` : ''}
                        {selectedVendor.businessInfo?.city || 'Vellore'}, {selectedVendor.businessInfo?.state || 'Tamil Nadu'}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>COMMISSION RATE</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#2e7d32' }}>{selectedVendor.commissionRate || 0}%</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>VERIFICATION</Typography>
                      <Box sx={{ mt: 0.5 }}>
                        <Chip
                          label={selectedVendor.isVerified ? 'VERIFIED' : 'PENDING'}
                          color={selectedVendor.isVerified ? 'success' : 'warning'}
                          size="small"
                          sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                        />
                      </Box>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              {/* Banking & Settlement Card */}
              <Grid item xs={12}>
                <Paper sx={{ p: 2.5, bgcolor: '#fff', border: '1px solid #EDE2D2', borderRadius: 1.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#800020', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AccountBalanceIcon fontSize="small" sx={{ color: '#C5A15A' }} /> Settlement & Bank Account
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>BANK NAME</Typography>
                      <Typography sx={{ fontWeight: 600, color: '#282321' }}>{selectedVendor.bankDetails?.bankName || '—'}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>ACCOUNT NUMBER</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#282321', fontFamily: 'monospace' }}>{selectedVendor.bankDetails?.accountNumber || '—'}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>IFSC CODE</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#282321', fontFamily: 'monospace' }}>{selectedVendor.bankDetails?.ifscCode || '—'}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>ACCOUNT HOLDER</Typography>
                      <Typography sx={{ fontWeight: 600, color: '#282321' }}>{selectedVendor.bankDetails?.accountHolderName || selectedVendor.vendorName}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 600 }}>UPI ID</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#6D1734' }}>{selectedVendor.bankDetails?.upiId || '—'}</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>

              {/* Quick Actions */}
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                  <Button
                    variant="contained"
                    color={selectedVendor.status === 'active' ? 'warning' : 'success'}
                    onClick={() => handleUpdateVendorStatus(selectedVendor._id, selectedVendor.status !== 'active')}
                    startIcon={selectedVendor.status === 'active' ? <BlockIcon /> : <CheckCircleIcon />}
                  >
                    {selectedVendor.status === 'active' ? 'Deactivate Artisan' : 'Activate Artisan'}
                  </Button>
                  <Button
                    variant="contained"
                    color={selectedVendor.isVerified ? 'inherit' : 'success'}
                    onClick={() => handleUpdateStatus(selectedVendor._id, selectedVendor.isVerified ? 'rejected' : 'approved')}
                    startIcon={<CheckCircleIcon />}
                  >
                    {selectedVendor.isVerified ? 'Revoke Verification' : 'Approve & Verify'}
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<EditIcon />}
                    onClick={() => {
                      handleCloseDetails();
                      handleOpenEditModal(selectedVendor);
                    }}
                  >
                    Edit Profile
                  </Button>
                  <Button
                    variant="contained"
                    sx={{ bgcolor: '#2e7d32', color: 'white', '&:hover': { bgcolor: '#1b5e20' } }}
                    startIcon={<CurrencyRupeeIcon />}
                    onClick={() => handleOpenPayoutModal(selectedVendor)}
                  >
                    Record Payment
                  </Button>
                </Box>
              </Grid>
            </Grid>
          )}

          {selectedVendor && detailsTab === 1 && (
            <Box>
              {/* Payouts Summary Banner */}
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  mb: 3,
                  bgcolor: '#FFF9F0',
                  border: '1.5px solid #C5A15A',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="caption" sx={{ color: '#7D7571', fontWeight: 700, textTransform: 'uppercase' }}>
                    Total Payouts Settled
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, color: '#800020' }} className="font-number">
                    ₹
                    {(selectedVendor.payouts || [])
                      .filter((p) => p.status === 'completed')
                      .reduce((s, p) => s + (p.amount || 0), 0)
                      .toLocaleString('en-IN')}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#666', mt: 0.5 }}>
                    {(selectedVendor.payouts || []).length} payment transaction(s) recorded
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  startIcon={<CurrencyRupeeIcon />}
                  onClick={() => handleOpenPayoutModal(selectedVendor)}
                  sx={{
                    bgcolor: '#2e7d32',
                    color: 'white',
                    fontWeight: 700,
                    px: 3,
                    py: 1.2,
                    borderRadius: 1.5,
                    '&:hover': { bgcolor: '#1b5e20' },
                  }}
                >
                  + Record New Payment
                </Button>
              </Paper>

              {/* Payouts Table */}
              {(selectedVendor.payouts || []).length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 6, bgcolor: '#fff', borderRadius: 2, border: '1px dashed #EDE2D2' }}>
                  <AccountBalanceWalletIcon sx={{ fontSize: 48, color: '#C5A15A', mb: 1.5 }} />
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#282321' }}>
                    No payment history recorded yet
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#777', mb: 2 }}>
                    Record payments made to this artisan for purchased handloom saree batches.
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<CurrencyRupeeIcon />}
                    onClick={() => handleOpenPayoutModal(selectedVendor)}
                    sx={{ bgcolor: '#2e7d32', color: 'white', fontWeight: 700 }}
                  >
                    Record First Payment
                  </Button>
                </Box>
              ) : (
                <TableContainer component={Paper} sx={{ borderRadius: 1.5, border: '1px solid #EDE2D2' }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#F7F3E9' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>PAYOUT ID</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>DATE</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>AMOUNT</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>PAYMENT MODE</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>REFERENCE / UTR</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>STATUS</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>REMARKS</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>ACTION</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(selectedVendor.payouts || []).map((payout) => (
                        <TableRow key={payout.payoutId || payout._id} hover>
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#6D1734', fontSize: '0.8rem' }}>
                            {payout.payoutId || 'PO-' + payout._id?.slice(-6)}
                          </TableCell>
                          <TableCell className="font-number" sx={{ fontSize: '0.85rem' }}>
                            {payout.paymentDate ? new Date(payout.paymentDate).toLocaleDateString('en-GB') : '-'}
                          </TableCell>
                          <TableCell className="font-number" sx={{ fontWeight: 800, color: '#800020', fontSize: '0.95rem' }}>
                            ₹{Number(payout.amount).toLocaleString('en-IN')}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={payout.paymentMode?.toUpperCase().replace('_', ' ') || 'UPI'}
                              size="small"
                              sx={{
                                fontWeight: 700,
                                fontSize: '0.65rem',
                                bgcolor: payout.paymentMode === 'upi' ? '#e3f2fd' : '#e8f5e9',
                                color: payout.paymentMode === 'upi' ? '#1565c0' : '#2e7d32',
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#555' }}>
                            {payout.referenceNumber || '—'}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={payout.status?.toUpperCase() || 'COMPLETED'}
                              size="small"
                              color={payout.status === 'completed' ? 'success' : 'warning'}
                              sx={{ fontWeight: 700, fontSize: '0.65rem' }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontSize: '0.8rem', color: '#666', maxWidth: 200 }}>
                            {payout.notes || '—'}
                          </TableCell>
                          <TableCell align="right">
                            <IconButton
                              size="small"
                              onClick={() => handleDeletePayout(selectedVendor._id, payout.payoutId || payout._id)}
                              sx={{ color: '#c62828' }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#FAF7F2', borderTop: '1px solid #EDE2D2' }}>
          <Button onClick={handleCloseDetails} sx={{ color: '#666', fontWeight: 600 }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Vendors;
