import { useState, useEffect, useMemo } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Chip,
  TextField,
  InputAdornment,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemText,
  Divider,
  Menu,
  MenuItem,
  Card,
  CardMedia,
  CardContent,
  Grid,
  FormControl,
  InputLabel,
  Select,
  Snackbar,
  Tooltip,
  useTheme,
  ToggleButton,
  ToggleButtonGroup,
  TablePagination,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import PrintIcon from "@mui/icons-material/Print";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import * as XLSX from "xlsx";
import AdminPageHeader from "../components/common/AdminPageHeader";
import AdminTableToolbar from "../components/common/AdminTableToolbar";
import AdminTableEmptyState from "../components/common/AdminTableEmptyState";
import { fetchOrders, updateOrderStatus, logInvoicePrintApi } from "../api/dashboardApi";
import { productApi } from "../api/productApi";
import { variantApi } from "../api/variantApi";
import { comboApi } from "../api/comboApi";
import { userApi } from "../api/userApi";
import { useOrderNotifications } from "../context/OrderNotificationContext";
import { useSnackbar } from "notistack";
import { useLocation } from "react-router-dom";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { resendOrderInvoice } from "../api/whatsappApi";

const getStatusIcon = (status) => {
  if (!status) return <ShoppingCartIcon fontSize="small" />;

  const statusUpper = status.toUpperCase();
  switch (statusUpper) {
    case "ORDER PLACED":
    case "PENDING":
      return <ShoppingCartIcon fontSize="small" />;
    case "CONFIRMED":
      return <CheckCircleIcon fontSize="small" />;
    case "DISPATCHED":
      return <LocalShippingIcon fontSize="small" />;
    case "DELIVERED":
      return <CheckCircleIcon fontSize="small" />;
    case "CANCELLED":
    case "CANCELED":
      return <CancelIcon fontSize="small" />;
    case "RETURNED":
      return <CancelIcon fontSize="small" />;
    default:
      return <ShoppingCartIcon fontSize="small" />;
  }
};

const getStatusColor = (status) => {
  if (!status) return "default";

  const statusUpper = status.toUpperCase();
  switch (statusUpper) {
    case "ORDER PLACED":
    case "PENDING":
      return "warning";
    case "CONFIRMED":
      return "info";
    case "DISPATCHED":
      return "secondary";
    case "DELIVERED":
      return "success";
    case "CANCELLED":
    case "CANCELED":
    case "RETURNED":
      return "error";
    default:
      return "default";
  }
};

const getDisplayStatus = (status) => {
  if (!status) return "N/A";

  const statusUpper = status.toUpperCase();
  switch (statusUpper) {
    case "PENDING":
      return "ORDER PLACED";
    case "CONFIRMED":
      return "CONFIRMED";
    case "CANCELLED":
    case "CANCELED":
      return "CANCELLED";
    case "RETURNED":
      return "RETURNED";
    default:
      return statusUpper;
  }
};

const getNetPayableAmount = (order) => {
  const finalAmount = Number(order?.finalAmount || 0);
  const walletUsed = Number(order?.kaitCoinsUsed || 0);
  const netAmount = finalAmount - walletUsed;
  return netAmount > 0 ? netAmount : 0;
};

// Safe helper to build variant display string
const getVariantLabel = (item, variant) => {
  if (item?.variantValue) {
    return item.variantType ? `${item.variantType}: ${item.variantValue}` : item.variantValue;
  }
  if (!variant) return "";
  if (variant.type && variant.size) return `${variant.type} - ${variant.size}`;
  if (variant.type && !variant.size) return variant.type;
  if (variant.attributes) {
    const attrs = variant.attributes;
    const parts = [];
    if (attrs.size) parts.push(`Size: ${attrs.size}`);
    if (attrs.color) parts.push(`Color: ${attrs.color}`);
    if (attrs.weight) parts.push(`Weight: ${attrs.weight}`);
    if (attrs.shoe) parts.push(`Shoe Size: ${attrs.shoe}`);
    if (attrs.belt) parts.push(`Belt Size: ${attrs.belt}`);
    if (parts.length > 0) return parts.join(", ");
  }
  if (variant.size) return variant.size;
  return "";
};

const StatusOption = ({ status, selected, onClick, disabled }) => {
  const getStatusInfo = (status) => {
    switch (status) {
      case "ORDER PLACED":
        return {
          icon: <ShoppingCartIcon />,
          color: "#ed6c02", // warning color
          description: "Order is pending admin review",
          subtext: "Awaiting admin confirmation",
        };
      case "CONFIRMED":
        return {
          icon: <CheckCircleIcon />,
          color: "#0288d1", // info color
          description: "Order confirmed by admin",
          subtext: "Ready for packing & dispatch",
        };
      case "DISPATCHED":
        return {
          icon: <LocalShippingIcon />,
          color: "#9c27b0", // secondary color
          description: "Order is ready for shipping",
          subtext: "Admin has confirmed and prepared for delivery",
        };
      case "DELIVERED":
        return {
          icon: <CheckCircleIcon />,
          color: "#2e7d32", // success color
          description: "Order completed successfully",
          subtext: "Admin has marked as delivered",
        };
      case "CANCELLED":
        return {
          icon: <CancelIcon />,
          color: "#d32f2f", // error color
          description: "Order cancelled by admin",
          subtext: "Admin has cancelled the order",
        };
      case "RETURNED":
        return {
          icon: <CancelIcon />,
          color: "#c2185b",
          description: "Order returned by customer",
          subtext: "Returned to boutique inventory",
        };
      default:
        return {
          icon: <ShoppingCartIcon />,
          color: "#757575",
          description: "Status unknown",
          subtext: "Please select a valid status",
        };
    }
  };

  const info = getStatusInfo(status);

  return (
    <Paper
      onClick={onClick}
      sx={{
        p: 2,
        cursor: disabled ? "not-allowed" : "pointer",
        border: selected ? `2px solid ${info.color}` : "2px solid transparent",
        opacity: disabled ? 0.6 : 1,
        transition: "all 0.2s ease",
        "&:hover": {
          transform: disabled ? "none" : "translateY(-2px)",
          boxShadow: disabled ? 1 : 3,
        },
        display: "flex",
        gap: 2,
        mb: 2,
      }}
    >
      <Box sx={{ color: info.color, display: "flex", alignItems: "center" }}>
        {info.icon}
      </Box>
      <Box>
        <Typography
          variant="subtitle1"
          sx={{ fontWeight: 600, color: info.color }}
        >
          {status}
        </Typography>
        <Typography variant="body2" color="text.primary">
          {info.description}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {info.subtext}
        </Typography>
      </Box>
    </Paper>
  );
};

// Add this custom component for mobile order cards
const OrderCard = ({ order, onActionClick }) => {
  return (
    <Paper sx={{ p: 2, mb: 2, borderRadius: 2 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          mb: 2,
        }}
      >
        <Box>
          <Typography variant="subtitle2" color="text.secondary">
            Order ID
          </Typography>
          <Typography variant="body1" sx={{ fontWeight: 500 }}>
            {order._id}
          </Typography>
        </Box>
        <IconButton onClick={(e) => onActionClick(e, order)} size="small">
          <MoreVertIcon />
        </IconButton>
      </Box>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={6}>
          <Typography variant="subtitle2" color="text.secondary">
            Customer
          </Typography>
          <Typography variant="body2">{order.user?.name || "N/A"}</Typography>
        </Grid>
        <Grid item xs={6}>
          <Typography variant="subtitle2" color="text.secondary">
            Date
          </Typography>
          <Typography variant="body2">
            {new Date(order.createdAt).toLocaleDateString("en-GB")}
          </Typography>
        </Grid>
        <Grid item xs={6}>
          <Typography variant="subtitle2" color="text.secondary">
            Total
          </Typography>
          <Typography variant="body2">
            ₹{getNetPayableAmount(order).toFixed(2)}
          </Typography>
        </Grid>
        <Grid item xs={6}>
          <Typography variant="subtitle2" color="text.secondary">
            Status
          </Typography>
          <Chip
            icon={getStatusIcon(order.orderStatus)}
            label={getDisplayStatus(order.orderStatus) || "N/A"}
            color={getStatusColor(order.orderStatus)}
            size="small"
            sx={{
              "& .MuiChip-icon": { color: "inherit" },
              fontWeight: 600,
              mt: 0.5,
            }}
          />
        </Grid>
      </Grid>
    </Paper>
  );
};

const Orders = () => {
  const theme = useTheme();
  const { newOrdersCount, resetNewOrdersCount } = useOrderNotifications();
  const { enqueueSnackbar } = useSnackbar();
  const [searchQuery, setSearchQuery] = useState("");
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const searchParam = params.get('search');
    if (searchParam) {
      setSearchQuery(searchParam);
    }
  }, [location.search]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasShownNewOrderNotification, setHasShownNewOrderNotification] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [users, setUsers] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedOrderForMenu, setSelectedOrderForMenu] = useState(null);
  const [productDetails, setProductDetails] = useState({});
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [openStatusDialog, setOpenStatusDialog] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [statusLoading, setStatusLoading] = useState(false);
  const [openTrackingDialog, setOpenTrackingDialog] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [dateFilter, setDateFilter] = useState("all"); // 'all', 'week', 'month', 'year'
  const [statusFilter, setStatusFilter] = useState("all"); // 'all', 'ORDER PLACED', 'DISPATCHED', 'DELIVERED', 'CANCELLED'
  const [paymentFilter, setPaymentFilter] = useState("all"); // 'all', 'online', 'cod'
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [variantDetails, setVariantDetails] = useState({});

  // Define order status options
  const orderStatusOptions = [
    "ORDER PLACED",
    "CONFIRMED",
    "DISPATCHED",
    "DELIVERED",
    "CANCELLED",
  ];

  useEffect(() => {
    loadOrders();
    // Reset notification count when user visits the orders page
    resetNewOrdersCount();
    setHasShownNewOrderNotification(false);
  }, []);

  // Show notification when new orders arrive
  useEffect(() => {
    if (newOrdersCount > 0 && !hasShownNewOrderNotification) {
      enqueueSnackbar(
        `${newOrdersCount} new order${newOrdersCount > 1 ? 's' : ''} ${newOrdersCount > 1 ? 'have' : 'has'} been placed!`,
        {
          variant: 'info',
          autoHideDuration: 5000,
          anchorOrigin: {
            vertical: 'top',
            horizontal: 'right',
          },
        }
      );
      setHasShownNewOrderNotification(true);
    }
  }, [newOrdersCount, hasShownNewOrderNotification, enqueueSnackbar]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetchOrders();
      const rawOrders = Array.isArray(response?.orders)
        ? response.orders
        : Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
        ? response
        : [];
      setOrders(rawOrders);
    } catch (err) {
      setError("Failed to load orders. Please try again later.");
      console.error("Error loading orders:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleMenuClick = (event, order) => {
    setAnchorEl(event.currentTarget);
    setSelectedOrderForMenu(order);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedOrderForMenu(null);
  };

  const handleViewOrder = async (order) => {
    setSelectedOrder(order);
    setLoadingProducts(true);
    try {
      const items = Array.isArray(order?.items) ? order.items : [];
      const productDetailsMap = {};
      const variantDetailsMap = {};

      // Initialize with any already embedded product or variant details from backend
      items.forEach((item) => {
        if (!item) return;
        const prodId = typeof item.product === 'object' && item.product !== null
          ? (item.product._id ? String(item.product._id) : '')
          : String(item.product || '');
        if (prodId && item.productDetails) {
          productDetailsMap[prodId] = item.productDetails;
        }
        const vId = item.variantId?._id || item.variantId || item.variant?._id || item.variant;
        if (vId && item.variantDetails) {
          variantDetailsMap[String(vId)] = item.variantDetails;
        }
      });

      // Fetch details for any products not already populated
      const productDetailsPromises = items.map(async (item) => {
        if (!item?.product) return null;

        const prodId = typeof item.product === 'object' && item.product !== null
          ? (item.product._id ? String(item.product._id) : '')
          : String(item.product || '');

        if (!prodId || productDetailsMap[prodId]) {
          return { id: prodId, data: productDetailsMap[prodId] || null };
        }

        const isCombo = Boolean(item.isCombo || prodId.startsWith("combo-") || item.variantType === "combo");

        try {
          if (isCombo) {
            const response = await comboApi.getComboById(prodId);
            return { id: prodId, data: response?.combo || null };
          } else {
            const response = await productApi.getProductById(prodId);
            return { id: prodId, data: response?.product || null };
          }
        } catch (error) {
          console.error("Error fetching product details for", prodId, error);
          return { id: prodId, data: null };
        }
      });

      const details = await Promise.all(productDetailsPromises);
      details.forEach((res) => {
        if (res && res.data && res.id) {
          productDetailsMap[res.id] = res.data;
        }
      });

      // Fetch variant details for any item with variantId not already populated
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const prodId = typeof item.product === 'object' && item.product !== null
          ? (item.product._id ? String(item.product._id) : '')
          : String(item.product || '');
        const isCombo = Boolean(item.isCombo || prodId.startsWith("combo-") || item.variantType === "combo");

        const targetVariantId = item.variantId?._id || item.variantId || item.variant?._id || item.variant;
        const vIdStr = targetVariantId ? String(targetVariantId) : '';

        if (vIdStr && !isCombo && !variantDetailsMap[vIdStr]) {
          try {
            const variantResponse = await variantApi.getVariantById(vIdStr);
            if (variantResponse && (variantResponse.success || variantResponse.variant)) {
              variantDetailsMap[vIdStr] = variantResponse.variant || variantResponse;
            }
          } catch (error) {
            console.error("Error fetching variant details for", vIdStr, error);
          }
        }
      }

      setProductDetails(productDetailsMap);
      setVariantDetails(variantDetailsMap);
    } catch (err) {
      console.error("Error fetching product details:", err);
      setSnackbar({
        open: true,
        message: "Error loading some product details",
        severity: "error",
      });
    } finally {
      setLoadingProducts(false);
      setOpenDialog(true);
      handleMenuClose();
    }
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedOrder(null);
    setProductDetails({});
  };

  // Open status change dialog
  const handleOpenStatusDialog = (order) => {
    setSelectedOrder(order);
    setNewStatus(order.orderStatus || "");
    setOpenStatusDialog(true);
    handleMenuClose();
  };

  // Close status change dialog
  const handleCloseStatusDialog = () => {
    setOpenStatusDialog(false);
    setSelectedOrder(null);
    setNewStatus("");
  };

  // Open tracking dialog
  const handleOpenTrackingDialog = (order) => {
    setSelectedOrder(order);
    setNewStatus("DISPATCHED");
    setTrackingNumber("");
    setOpenTrackingDialog(true);
    handleMenuClose();
  };

  // Close tracking dialog
  const handleCloseTrackingDialog = () => {
    setOpenTrackingDialog(false);
    setSelectedOrder(null);
    setNewStatus("");
    setTrackingNumber("");
  };

  // Handle status change
  const handleStatusChange = async () => {
    if (!selectedOrder || !newStatus) return;

    setStatusLoading(true);
    try {
      const response = await updateOrderStatus(selectedOrder._id, newStatus);

      // Update local state to reflect the change
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order._id === selectedOrder._id
            ? { ...order, orderStatus: newStatus }
            : order
        )
      );

      setSnackbar({
        open: true,
        message: `Order status updated to ${newStatus}`,
        severity: "success",
      });

      // Refresh orders list to ensure we have the latest data
      loadOrders();

      handleCloseStatusDialog();
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.message || "Failed to update order status",
        severity: "error",
      });
    } finally {
      setStatusLoading(false);
    }
  };

  // Handle tracking status change
  const handleTrackingStatusChange = async () => {
    if (!selectedOrder || !trackingNumber.trim()) {
      setSnackbar({
        open: true,
        message: "Please enter a tracking number",
        severity: "error",
      });
      return;
    }

    setTrackingLoading(true);
    try {
      const response = await updateOrderStatus(
        selectedOrder._id,
        "DISPATCHED",
        trackingNumber.trim()
      );

      // Update local state to reflect the change
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order._id === selectedOrder._id
            ? {
                ...order,
                orderStatus: "DISPATCHED",
                trackingInfo: { trackingNumber: trackingNumber.trim() },
              }
            : order
        )
      );

      setSnackbar({
        open: true,
        message: `Order status updated to DISPATCHED with tracking number: ${trackingNumber}`,
        severity: "success",
      });

      // Refresh orders list to ensure we have the latest data
      loadOrders();

      handleCloseTrackingDialog();
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.message || "Failed to update order status",
        severity: "error",
      });
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  const getStatusDescription = (status) => {
    const statusUpper = status?.toUpperCase();
    switch (statusUpper) {
      case "ORDER PLACED":
      case "PENDING":
        return "Order has been placed and is being reviewed";
      case "CONFIRMED":
        return "Order has been confirmed and is ready for dispatch";
      case "DISPATCHED":
        return "Order is on the way to delivery";
      case "DELIVERED":
        return "Order has been successfully delivered";
      case "CANCELLED":
      case "CANCELED":
        return "Order has been canceled";
      // case 'RETURNED':
      //   return 'Order has been returned';
      default:
        return "Status unknown";
    }
  };

  // Date filter functions
  const isWithinDateRange = (date, range) => {
    const orderDate = new Date(date);
    const now = new Date();

    switch (range) {
      case "week":
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return orderDate >= weekAgo;
      case "month":
        const monthAgo = new Date(
          now.getFullYear(),
          now.getMonth() - 1,
          now.getDate()
        );
        return orderDate >= monthAgo;
      case "year":
        const yearAgo = new Date(
          now.getFullYear() - 1,
          now.getMonth(),
          now.getDate()
        );
        return orderDate >= yearAgo;
      default:
        return true;
    }
  };

  const handleDateFilterChange = (event, newFilter) => {
    if (newFilter !== null) {
      setDateFilter(newFilter);
      setPage(0);
    }
  };

  const handleStatusFilterChange = (event) => {
    setStatusFilter(event.target.value);
    setPage(0);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const filteredOrders = useMemo(() => {
    return (Array.isArray(orders) ? orders : []).filter((order) => {
      // Apply status filter
      if (statusFilter !== "all") {
        const orderStatus = (order.orderStatus || "").toUpperCase();
        const filterStatus = statusFilter.toUpperCase();

        if (filterStatus === "ORDER PLACED" && (orderStatus === "ORDER PLACED" || orderStatus === "PENDING")) {
          // match
        } else if (orderStatus !== filterStatus) {
          return false;
        }
      }

      // Apply payment filter
      if (paymentFilter !== "all") {
        const pm = (order.paymentMethod || "").toLowerCase();
        if (paymentFilter === "cod" && !pm.includes("cod") && !pm.includes("cash")) {
          return false;
        }
        if (paymentFilter === "online" && (pm.includes("cod") || pm.includes("cash"))) {
          return false;
        }
      }

      // Apply date filter
      if (!isWithinDateRange(order.createdAt, dateFilter)) {
        return false;
      }

      // Apply search filter
      if (!searchQuery) return true;

      const searchFields = [
        order._id,
        order.user?.name,
        order.user?.email,
        order.shippingAddress?.contact,
        order.orderStatus,
        order.paymentMethod,
        order.paymentStatus,
        order.finalAmount?.toString(),
        order.shippingAddress?.address,
        order.shippingAddress?.city,
        order.shippingAddress?.state,
        order.shippingAddress?.pincode,
      ];

      const searchTermLower = searchQuery.toLowerCase().trim();
      return searchFields.some(
        (field) =>
          field && field.toString().toLowerCase().includes(searchTermLower)
      );
    });
  }, [orders, statusFilter, paymentFilter, dateFilter, searchQuery]);

  const totalOrdersCount = (orders || []).length;
  const placedCount = useMemo(() => (orders || []).filter(o => ['ORDER PLACED', 'PENDING'].includes((o.orderStatus || '').toUpperCase())).length, [orders]);
  const confirmedCount = useMemo(() => (orders || []).filter(o => (o.orderStatus || '').toUpperCase() === 'CONFIRMED').length, [orders]);
  const dispatchedCount = useMemo(() => (orders || []).filter(o => (o.orderStatus || '').toUpperCase() === 'DISPATCHED').length, [orders]);
  const deliveredCount = useMemo(() => (orders || []).filter(o => (o.orderStatus || '').toUpperCase() === 'DELIVERED').length, [orders]);
  const cancelledCount = useMemo(() => (orders || []).filter(o => ['CANCELLED', 'CANCELED'].includes((o.orderStatus || '').toUpperCase())).length, [orders]);

  const handleExportToExcel = () => {
    const exportData = (Array.isArray(filteredOrders) ? filteredOrders : []).map(order => ({
      'Order ID': order._id || '',
      'Date': order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-GB') : '',
      'Customer Name': order.shippingAddress?.name || order.user?.name || '',
      'Customer Email': order.user?.email || '',
      'Phone': order.shippingAddress?.contact || order.user?.mobile || '',
      'Items Count': (order.items || []).length,
      'Final Amount': Number(order.finalAmount || 0),
      'Kait Coins Used': Number(order.kaitCoinsUsed || 0),
      'Net Paid': getNetPayableAmount(order),
      'Payment Method': order.paymentMethod || 'Online',
      'Payment Status': order.paymentStatus || 'Pending',
      'Order Status': getDisplayStatus(order.orderStatus),
      'Shipping Address': [
        order.shippingAddress?.address,
        order.shippingAddress?.city,
        order.shippingAddress?.state,
        order.shippingAddress?.pincode
      ].filter(Boolean).join(', ')
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    XLSX.writeFile(wb, `orders_report_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`);
  };

  // Add responsive styles to print functions
  const getResponsivePrintStyles = () => `
    @media screen and (max-width: 600px) {
      body { margin: 10px; }
      .header { margin-bottom: 20px; }
      .header h1 { font-size: 24px; }
      .section-title { font-size: 16px; }
      table { font-size: 14px; }
      th, td { padding: 6px; }
      .info-row { flex-direction: column; gap: 4px; }
      .info-row .label { margin-bottom: 2px; }
    }
  `;

  // Modify handleBulkPrint and handlePrint to include responsive styles
  const handleBulkPrint = () => {
    const printWindow = window.open("", "_blank");
    const now = new Date().toLocaleDateString("en-GB");

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Orders Report - ${dateFilter.toUpperCase()}</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            * { box-sizing: border-box; }
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
              margin: 0; 
              padding: 20px; 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
            }
            .container {
              max-width: 1200px;
              margin: 0 auto;
              background: white;
              border-radius: 12px;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
              overflow: hidden;
            }
            .header { 
              background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
              color: white;
              padding: 30px;
              text-align: center;
              position: relative;
            }
            .logo {
              position: absolute;
              left: 30px;
              top: 50%;
              transform: translateY(-50%);
              width: 60px;
              height: 60px;
              background: white;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            }
            .logo img {
              width: 40px;
              height: 40px;
              object-fit: contain;
            }
            .header h1 { 
              margin: 0; 
              font-size: 2.5rem; 
              font-weight: 700;
              text-shadow: 0 2px 4px rgba(0,0,0,0.3);
            }
            .header p { 
              margin: 10px 0 0 0; 
              font-size: 1.1rem; 
              opacity: 0.9;
            }
            .content { padding: 30px; }
            .section { 
              margin-bottom: 30px; 
              page-break-inside: avoid; 
            }
            .section-title { 
              color: #2c3e50; 
              font-size: 1.4rem; 
              font-weight: 600; 
              margin-bottom: 20px; 
              padding-bottom: 10px; 
              border-bottom: 3px solid #3498db;
              position: relative;
            }
            .section-title::after {
              content: '';
              position: absolute;
              bottom: -3px;
              left: 0;
              width: 50px;
              height: 3px;
              background: #e74c3c;
            }
            .info-row { 
              display: flex; 
              justify-content: space-between; 
              margin-bottom: 12px; 
              padding: 8px 0;
              border-bottom: 1px solid #ecf0f1;
            }
            .label { 
              color: #7f8c8d; 
              font-weight: 500;
            }
            .value { 
              font-weight: 600; 
              color: #2c3e50;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin-top: 15px; 
              border-radius: 8px;
              overflow: hidden;
              box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            }
            th, td { 
              border: none; 
              padding: 15px 12px; 
              text-align: left; 
            }
            th { 
              background: linear-gradient(135deg, #3498db, #2980b9);
              color: white;
              font-weight: 600;
              text-transform: uppercase;
              font-size: 0.9rem;
              letter-spacing: 0.5px;
            }
            tr:nth-child(even) { background-color: #f8f9fa; }
            tr:hover { background-color: #e8f4f8; }
            .order-card { 
              border: none;
              border-radius: 12px;
              padding: 25px; 
              margin-bottom: 25px; 
              page-break-inside: avoid; 
              background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
              box-shadow: 0 4px 15px rgba(0,0,0,0.08);
              position: relative;
              overflow: hidden;
            }
            .order-card::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              right: 0;
              height: 4px;
              background: linear-gradient(90deg, #ff6b6b, #4ecdc4, #45b7d1, #96ceb4);
            }
            .status-chip { 
              padding: 8px 16px; 
              border-radius: 25px; 
              display: inline-block; 
              font-weight: 600;
              font-size: 0.9rem;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .summary-box { 
              border: none;
              border-radius: 12px;
              padding: 25px; 
              margin-bottom: 30px; 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              box-shadow: 0 8px 25px rgba(102, 126, 234, 0.3);
            }
            .summary-box .section-title {
              color: white;
              border-bottom-color: rgba(255,255,255,0.3);
            }
            .summary-box .section-title::after {
              background: #ffd700;
            }
            .summary-box .label { color: rgba(255,255,255,0.8); }
            .summary-box .value { color: white; font-size: 1.1rem; }
            .shipping-info {
              background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
              padding: 20px;
              border-radius: 8px;
              margin: 15px 0;
            }
            .shipping-info h4 {
              margin: 0 0 10px 0;
              color: #2c3e50;
              font-size: 1.1rem;
            }
            .shipping-info p {
              margin: 5px 0;
              color: #34495e;
            }
            .tracking-info {
              background: #e8f5e8;
              padding: 10px 15px;
              border-radius: 6px;
              border-left: 4px solid #27ae60;
              margin-top: 10px;
            }
            .tracking-info strong {
              color: #27ae60;
            }
            @media print {
              body { 
                background: white; 
                margin: 0; 
                padding: 0;
              }
              .container {
                box-shadow: none;
                border-radius: 0;
              }
              .no-print { display: none; }
              .page-break { page-break-before: always; }
            }
            ${getResponsivePrintStyles()}
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">
                <h2 style="font-family: 'Playfair Display', serif; color: #6D1734; margin: 0; font-size: 22px; letter-spacing: 1px;">Shri Deepaalaya Silks</h2>
              </div>
              <h1 style="font-size: 18px; margin-top: 8px;">Orders Report</h1>
              <p>Period: ${dateFilter.toUpperCase()}</p>
              <p>Generated on: ${now}</p>
            </div>

            <div class="content">
              <div class="summary-box">
                <div class="section-title">Summary</div>
                <div class="info-row">
                  <span class="label">Total Orders:</span>
                  <span class="value">${filteredOrders.length}</span>
                </div>
                <div class="info-row">
                  <span class="label">Total Amount:</span>
                  <span class="value">₹${filteredOrders
                    .reduce((sum, order) => sum + (order.finalAmount || 0), 0)
                    .toFixed(2)}</span>
                </div>
              </div>

              ${filteredOrders
                .map(
                  (order, index) => `
                ${index > 0 ? '<div class="page-break"></div>' : ""}
                <div class="order-card">
                  <div class="section-title">Order #${order._id}</div>
                  
                  <div class="info-row">
                    <span class="label">Date:</span>
                    <span class="value">${new Date(
                      order.createdAt
                    ).toLocaleDateString("en-GB")}</span>
                  </div>
                  
                  <div class="info-row">
                    <span class="label">Customer:<strong> ${
                      order.user?.name || "N/A"
                    }</strong></span>
                  </div>
                  
                  <div class="info-row">
                    <span class="label">Status:</span>
                    <span class="status-chip" style="background-color: ${
                      theme.palette[getStatusColor(order.orderStatus)].light
                    }; color: ${
                    theme.palette[getStatusColor(order.orderStatus)].dark
                  }">
                      ${getDisplayStatus(order.orderStatus)}
                    </span>
                  </div>

                  ${
                    order.shippingAddress
                      ? `
                  <div class="shipping-info">
                    <h4>Shipping Address</h4>
                    <p><strong>${order.shippingAddress.name}</strong></p>
                    <p>${order.shippingAddress.address}</p>
                    <p>${order.shippingAddress.city}, ${
                          order.shippingAddress.state
                        } - ${order.shippingAddress.pincode}</p>
                    <p>Contact: ${order.shippingAddress.contact || "N/A"}</p>
                    ${
                      order.trackingInfo?.trackingNumber
                        ? `
                    <div class="tracking-info">
                      <strong>Tracking ID:</strong> ${order.trackingInfo.trackingNumber}
                    </div>
                    `
                        : ""
                    }
                  </div>
                  `
                      : ""
                  }

                  <div class="section" style="margin-top: 20px;">
                    <table>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Quantity</th>
                          <th>Price</th>
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${(order.items || [])
                          .map((item) => {
                            const prodId = typeof item.product === 'object' && item.product !== null 
                              ? (item.product._id ? String(item.product._id) : '') 
                              : String(item.product || '');
                            const productDetail = productDetails[prodId] || productDetails[item.product] || item.productDetails || (typeof item.product === 'object' ? item.product : null);
                            const isCombo = Boolean(item.isCombo || prodId.startsWith("combo-") || item.variantType === "combo");
                            const productName = productDetail
                              ? isCombo
                                ? productDetail.comboName || item.comboName || "Combo Package"
                                : productDetail.pName || item.pName || "Product"
                              : isCombo
                              ? item.comboName || "Combo Package"
                              : item.pName || "Silk Saree";

                            return `
                            <tr>
                              <td>${productName}</td>
                              <td>${item.quantity}</td>
                              <td>₹${item.price}</td>
                              <td>₹${item.price * item.quantity}</td>
                            </tr>
                          `;
                          })
                          .join("")}
                      </tbody>
                    </table>
                  </div>

                  <div style="margin-top: 20px;">
                    <div class="info-row">
                      <span class="label">Subtotal:</span>
                      <span class="value">₹${order.totalAmount}</span>
                    </div>
                    <div class="info-row">
                      <span class="label">Platform Fee:</span>
                      <span class="value">₹${order.tax}</span>
                    </div>
                    <div class="info-row">
                      <span class="label">Shipping:</span>
                      <span class="value">₹${order.shippingCharges}</span>
                    </div>
                    ${
                      order.kaitCoinsUsed > 0
                        ? `
                    <div class="info-row">
                      <span class="label">Wallet Used:</span>
                      <span class="value" style="color: #e74c3c">-₹${order.kaitCoinsUsed}</span>
                    </div>
                    `
                        : ""
                    }
                    <div class="info-row" style="margin-top: 15px; font-size: 1.2rem; border-top: 2px solid #3498db; padding-top: 10px;">
                      <span class="label"><strong>Total:</strong></span>
                      <span class="value"><strong>₹${
                        order.finalAmount
                      }</strong></span>
                    </div>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  const [waSending, setWaSending] = useState(false);

  const handleResendWhatsApp = async (order) => {
    if (!order) return;
    const targetPhone = order.shippingAddress?.contact || order.shippingAddress?.mobile;
    setWaSending(true);
    try {
      const res = await resendOrderInvoice(order._id);
      if (res.success) {
        enqueueSnackbar(`WhatsApp invoice queued for delivery to ${targetPhone || 'customer'}!`, { variant: "success" });
      } else {
        enqueueSnackbar(res.message || "Failed to send WhatsApp invoice", { variant: "error" });
      }
    } catch (err) {
      enqueueSnackbar(err.message || "Error dispatching WhatsApp invoice", { variant: "error" });
    } finally {
      setWaSending(false);
    }
  };

  // Modify handlePrint to include responsive styles and duplicate prevention
  const handlePrint = () => {
    if (!selectedOrder) return;
    const isReprint = Boolean(selectedOrder.invoicePrinted || (selectedOrder.invoicePrintCount && selectedOrder.invoicePrintCount > 0));
    const reprintNum = (selectedOrder.invoicePrintCount || 0) + 1;

    // Log print to backend
    logInvoicePrintApi(selectedOrder._id);
    setSelectedOrder(prev => prev ? { ...prev, invoicePrinted: true, invoicePrintCount: reprintNum } : prev);
    setOrders(prev => prev.map(o => o._id === selectedOrder._id ? { ...o, invoicePrinted: true, invoicePrintCount: reprintNum } : o));

    const printWindow = window.open("", "_blank");
    const orderDate = new Date(selectedOrder.createdAt).toLocaleDateString(
      "en-GB"
    );

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice - ${selectedOrder.invoiceNumber || selectedOrder._id}</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            * { box-sizing: border-box; }
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
              margin: 0; 
              padding: 20px; 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
            }
            .container {
              max-width: 1000px;
              margin: 0 auto;
              background: white;
              border-radius: 12px;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
              overflow: hidden;
            }
            .header { 
              background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
              color: white;
              padding: 30px;
              text-align: center;
              position: relative;
            }
            .logo {
              position: absolute;
              left: 30px;
              top: 50%;
              transform: translateY(-50%);
              width: 60px;
              height: 60px;
              background: white;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            }
            .logo img {
              width: 40px;
              height: 40px;
              object-fit: contain;
            }
            .header h1 { 
              margin: 0; 
              font-size: 2.5rem; 
              font-weight: 700;
              text-shadow: 0 2px 4px rgba(0,0,0,0.3);
            }
            .header p { 
              margin: 10px 0 0 0; 
              font-size: 1.1rem; 
              opacity: 0.9;
            }
            .content { padding: 30px; }
            .section { 
              margin-bottom: 30px; 
              page-break-inside: avoid; 
            }
            .section-title { 
              color: #2c3e50; 
              font-size: 1.4rem; 
              font-weight: 600; 
              margin-bottom: 20px; 
              padding-bottom: 10px; 
              border-bottom: 3px solid #3498db;
              position: relative;
            }
            .section-title::after {
              content: '';
              position: absolute;
              bottom: -3px;
              left: 0;
              width: 50px;
              height: 3px;
              background: #e74c3c;
            }
            .info-row { 
              display: flex; 
              justify-content: space-between; 
              margin-bottom: 12px; 
              padding: 8px 0;
              border-bottom: 1px solid #ecf0f1;
            }
            .label { 
              color: #7f8c8d; 
              font-weight: 500;
            }
            .value { 
              font-weight: 600; 
              color: #2c3e50;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin-top: 15px; 
              border-radius: 8px;
              overflow: hidden;
              box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            }
            th, td { 
              border: none; 
              padding: 15px 12px; 
              text-align: left; 
            }
            th { 
              background: linear-gradient(135deg, #3498db, #2980b9);
              color: white;
              font-weight: 600;
              text-transform: uppercase;
              font-size: 0.9rem;
              letter-spacing: 0.5px;
            }
            tr:nth-child(even) { background-color: #f8f9fa; }
            tr:hover { background-color: #e8f4f8; }
            .status-chip { 
              padding: 8px 16px; 
              border-radius: 25px; 
              display: inline-block; 
              font-weight: 600;
              font-size: 0.9rem;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .from-section { 
              background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
              padding: 25px; 
              border-radius: 12px; 
              margin-bottom: 25px;
              box-shadow: 0 4px 15px rgba(0,0,0,0.08);
            }
            .from-section h3 {
              color: #2c3e50;
              margin: 0 0 15px 0;
              font-size: 1.3rem;
              font-weight: 600;
            }
            .from-section p {
              margin: 8px 0;
              color: #34495e;
              font-weight: 500;
            }
            .shipping-info {
              background: linear-gradient(135deg, #ffeaa7 0%, #fab1a0 100%);
              padding: 20px;
              border-radius: 8px;
              margin: 15px 0;
            }
            .shipping-info h4 {
              margin: 0 0 10px 0;
              color: #2c3e50;
              font-size: 1.1rem;
            }
            .shipping-info p {
              margin: 5px 0;
              color: #34495e;
            }
            .tracking-info {
              background: #e8f5e8;
              padding: 10px 15px;
              border-radius: 6px;
              border-left: 4px solid #27ae60;
              margin-top: 10px;
            }
            .tracking-info strong {
              color: #27ae60;
            }
            .total-section { 
              margin-top: 30px; 
              background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
              padding: 25px;
              border-radius: 12px;
              box-shadow: 0 4px 15px rgba(0,0,0,0.08);
            }
            .total-section .info-row:last-child {
              border-top: 2px solid #3498db;
              padding-top: 15px;
              margin-top: 15px;
              font-size: 1.2rem;
            }
            @media print {
              body { 
                background: white; 
                margin: 0; 
                padding: 0;
              }
              .container {
                box-shadow: none;
                border-radius: 0;
              }
              .no-print { display: none; }
            }
            ${getResponsivePrintStyles()}
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">
                <h2 style="font-family: 'Playfair Display', serif; color: #6D1734; margin: 0; font-size: 24px; letter-spacing: 1px;">Shri Deepaalaya Silks</h2>
              </div>
              <h1 style="font-size: 20px; margin-top: 8px;">Tax Invoice</h1>
              <p>Invoice No: <strong>${selectedOrder.invoiceNumber || ('SDS-INV-' + selectedOrder._id.slice(-6).toUpperCase())}</strong></p>
              <p>Order ID: ${selectedOrder._id}</p>
              <p>Date: ${orderDate}</p>
            </div>

            ${isReprint ? `
              <div style="background: #fee2e2; border: 2px dashed #dc2626; color: #991b1b; padding: 10px; margin: 15px auto; text-align: center; border-radius: 6px; font-weight: bold; font-size: 15px; letter-spacing: 2px;">
                *** DUPLICATE INVOICE / REPRINT (Copy #${reprintNum}) ***
              </div>
            ` : ''}

            <div class="content">
              <div class="from-section">
                <h3>From</h3>
                <p><strong>Shri Deepaalaya Silks</strong></p>
                <p>Handpicked Silk Sarees & Heirloom Jewellery</p>
                <p>Tamil Nadu, India</p>
                <p>Email: care@shrideepaalayasilks.com</p>
              </div>

              <div class="section">
                <div class="section-title">Customer Information</div>
                <div class="info-row">
                  <span class="label">Name: <strong>${
                    selectedOrder.user?.name || "N/A"
                  }</strong></span>
                </div>
              </div>

              <div class="section">
                <div class="section-title">Shipping Address</div>
                <div class="shipping-info">
                  <h4>Delivery Address</h4>
                  <p><strong>${
                    selectedOrder.shippingAddress?.name || "N/A"
                  }</strong></p>
                  <p>${selectedOrder.shippingAddress?.address || "N/A"}</p>
                  <p>${selectedOrder.shippingAddress?.city || "N/A"}, ${
      selectedOrder.shippingAddress?.state || "N/A"
    } - ${selectedOrder.shippingAddress?.pincode || "N/A"}</p>
                  <p>Contact: ${
                    selectedOrder.shippingAddress?.contact || "N/A"
                  }</p>
                  ${
                    selectedOrder.trackingInfo?.trackingNumber
                      ? `
                  <div class="tracking-info">
                    <strong>Tracking ID:</strong> ${selectedOrder.trackingInfo.trackingNumber}
                  </div>
                  `
                      : ""
                  }
                </div>
              </div>

              <div class="section">
                <div class="section-title">Order Status</div>
                <div class="info-row">
                  <span class="label">Status:</span>
                  <span class="status-chip" style="background-color: ${
                    theme.palette[getStatusColor(selectedOrder.orderStatus)]
                      .light
                  }; color: ${
      theme.palette[getStatusColor(selectedOrder.orderStatus)].dark
    }">
                    ${getDisplayStatus(selectedOrder.orderStatus)}
                  </span>
                </div>
              </div>

              <div class="section">
                <div class="section-title">Products</div>
                <table>
                  <thead>
                    <tr>
                      <th style="width: 60px; text-align: center;">Image</th>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Price</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                  ${(selectedOrder.items || [])
                    .map((item) => {
                      const prodId = typeof item.product === 'object' && item.product !== null 
                        ? (item.product._id ? String(item.product._id) : '') 
                        : String(item.product || '');
                      const product = productDetails[prodId] || productDetails[item.product] || item.productDetails || (typeof item.product === 'object' ? item.product : null);
                      const isCombo = Boolean(item.isCombo || prodId.startsWith("combo-") || item.variantType === "combo");
                      const vId = item.variantId?._id || item.variantId || item.variant?._id || item.variant;
                      const variant = variantDetails[String(vId)] || item.variantDetails;
                      const variantText = getVariantLabel(item, variant);
                      const rawImg = product?.pImage?.[0] || product?.image || item.pImage?.[0] || item.pImage || "";
                      const img = typeof rawImg === "string" ? rawImg : rawImg?.url || "";

                      return `
                      <tr>
                        <td style="text-align: center; vertical-align: middle;">
                          ${
                            img
                              ? `<img src="${img}" alt="" style="width: 44px; height: 44px; object-fit: cover; border-radius: 4px; border: 1px solid #e2e8f0; display: block; margin: 0 auto;" onerror="this.style.display='none';" />`
                              : `<div style="width: 44px; height: 44px; background: #f1f5f9; border-radius: 4px; margin: 0 auto; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #94a3b8;">No img</div>`
                          }
                        </td>
                        <td>
                          ${
                            isCombo
                              ? product?.comboName || item.comboName || "Combo Package"
                              : product?.pName || item.pName || "Silk Saree"
                          }
                          ${variantText ? `<br><small style="color: #7f8c8d;">Variant: ${variantText}</small>` : ""}
                          ${
                            isCombo && product?.products
                              ? `<br><small style="color: #7f8c8d;">Includes: ${product.products
                                  .map(
                                    (p) =>
                                      `${p.quantity}x ${
                                        p.product?.pName || "Product"
                                      }`
                                  )
                                  .join(", ")}</small>`
                              : ""
                          }
                        </td>
                        <td>${item.quantity}</td>
                        <td>₹${item.price}</td>
                        <td>₹${item.price * item.quantity}</td>
                      </tr>
                    `;
                    })
                    .join("")}
                  </tbody>
                </table>
              </div>

              <div class="section total-section">
                <div class="section-title">Order Summary</div>
                <div class="info-row">
                  <span class="label">Subtotal:</span>
                  <span class="value">₹${
                    selectedOrder.totalAmount?.toFixed(2) || "0.00"
                  }</span>
                </div>
                <div class="info-row">
                  <span class="label">Platform Fee:</span>
                  <span class="value">₹${
                    selectedOrder.tax?.toFixed(2) || "8.00"
                  }</span>
                </div>
                <div class="info-row">
                  <span class="label">Shipping Charges:</span>
                  <span class="value">₹${
                    selectedOrder.shippingCharges?.toFixed(2) || "0.00"
                  }</span>
                </div>
                ${
                  selectedOrder.kaitCoinsUsed > 0
                    ? `
                <div class="info-row">
                  <span class="label">Wallet Used:</span>
                  <span class="value" style="color: #e74c3c">-₹${
                    selectedOrder.kaitCoinsUsed?.toFixed(2) || "0.00"
                  }</span>
                </div>
                `
                    : ""
                }
                <div class="info-row">
                  <span class="label"><strong>Total Amount:</strong></span>
                  <span class="value"><strong>₹${
                    getNetPayableAmount(selectedOrder).toFixed(2)
                  }</strong></span>
                </div>
              </div>
            </div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  // Thermal Printer Support (ESC/POS 80mm format)
  const handleThermalPrint = () => {
    if (!selectedOrder) return;
    const isReprint = Boolean(selectedOrder.invoicePrinted || (selectedOrder.invoicePrintCount && selectedOrder.invoicePrintCount > 0));
    const reprintNum = (selectedOrder.invoicePrintCount || 0) + 1;

    // Log print to backend for duplicate invoice prevention
    logInvoicePrintApi(selectedOrder._id);
    setSelectedOrder(prev => prev ? { ...prev, invoicePrinted: true, invoicePrintCount: reprintNum } : prev);
    setOrders(prev => prev.map(o => o._id === selectedOrder._id ? { ...o, invoicePrinted: true, invoicePrintCount: reprintNum } : o));

    const printWindow = window.open("", "_blank");
    const orderDate = new Date(selectedOrder.createdAt).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    const thermalContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt - ${selectedOrder.invoiceNumber || selectedOrder._id}</title>
          <meta charset="utf-8">
          <style>
            @page {
              size: 80mm auto;
              margin: 0;
            }
            * {
              box-sizing: border-box;
              font-family: 'Courier New', Courier, monospace;
            }
            body {
              width: 78mm;
              margin: 0 auto;
              padding: 8px 4px;
              color: #000;
              background: #fff;
              font-size: 12px;
              line-height: 1.3;
            }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .header-title { font-size: 15px; font-weight: 900; letter-spacing: 1px; margin-bottom: 2px; }
            .subtitle { font-size: 10px; margin-bottom: 3px; }
            .divider { border-top: 1px dashed #000; margin: 6px 0; }
            .double-divider { border-top: 2px solid #000; margin: 6px 0; }
            .reprint-banner {
              border: 2px solid #000;
              padding: 4px;
              font-size: 12px;
              font-weight: 900;
              text-align: center;
              margin: 6px 0;
            }
            .items-table {
              width: 100%;
              border-collapse: collapse;
            }
            .items-table th {
              text-align: left;
              border-bottom: 1px solid #000;
              padding: 3px 0;
              font-size: 11px;
            }
            .items-table td {
              padding: 3px 0;
              vertical-align: top;
              font-size: 11px;
            }
            .right { text-align: right; }
            .totals-row { display: flex; justify-content: space-between; margin: 2px 0; font-size: 11px; }
            .grand-total { font-size: 13px; font-weight: 900; }
            .footer { font-size: 9px; text-align: center; margin-top: 10px; }
            @media print {
              body { width: 100%; }
            }
          </style>
        </head>
        <body>
          <div class="center">
            <div class="header-title">SHRI DEEPAALAYA SILKS</div>
            <div class="subtitle">Handcrafted Kanchipuram Silks & Sarees</div>
            <div class="subtitle">Vellore, Tamil Nadu | Ph: +91 94432 12345</div>
            <div class="subtitle">care@shrideepaalayasilks.com</div>
          </div>

          ${isReprint ? `
            <div class="reprint-banner">
              *** DUPLICATE / REPRINT #${reprintNum} ***
            </div>
          ` : ''}

          <div class="divider"></div>
          <div><strong>Inv No:</strong> ${selectedOrder.invoiceNumber || ('SDS-INV-' + selectedOrder._id.slice(-6).toUpperCase())}</div>
          <div><strong>Order ID:</strong> ${selectedOrder._id}</div>
          <div><strong>Date:</strong> ${orderDate}</div>
          <div><strong>Customer:</strong> ${selectedOrder.shippingAddress?.name || selectedOrder.user?.name || "Customer"}</div>
          <div><strong>Phone:</strong> ${selectedOrder.shippingAddress?.contact || selectedOrder.user?.mobile || "N/A"}</div>
          <div><strong>Payment:</strong> ${(selectedOrder.paymentMethod || 'ONLINE').toUpperCase()} (${selectedOrder.paymentStatus || 'PAID'})</div>

          <div class="divider"></div>
          <table class="items-table">
            <thead>
              <tr>
                <th style="width: 50%;">Item</th>
                <th style="width: 15%; text-align: center;">Qty</th>
                <th style="width: 35%; text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${(selectedOrder.items || []).map(item => {
                const prodId = typeof item.product === 'object' && item.product !== null 
                  ? (item.product._id ? String(item.product._id) : '') 
                  : String(item.product || '');
                const prod = productDetails[prodId] || productDetails[item.product] || item.productDetails || (typeof item.product === 'object' ? item.product : null);
                const name = prod?.pName || prod?.comboName || item.pName || item.comboName || 'Silk Saree';
                return `
                  <tr>
                    <td>${name.slice(0, 22)}</td>
                    <td style="text-align: center;">${item.quantity}</td>
                    <td class="right">₹${((item.price || 0) * (item.quantity || 1)).toFixed(2)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>

          <div class="divider"></div>
          <div class="totals-row"><span>Subtotal:</span><span>₹${(selectedOrder.totalAmount || 0).toFixed(2)}</span></div>
          <div class="totals-row"><span>Shipping:</span><span>₹${(selectedOrder.shippingCharges || 0).toFixed(2)}</span></div>
          ${selectedOrder.discount > 0 ? `<div class="totals-row"><span>Discount:</span><span>-₹${selectedOrder.discount.toFixed(2)}</span></div>` : ''}
          <div class="double-divider"></div>
          <div class="totals-row grand-total"><span>TOTAL:</span><span>₹${getNetPayableAmount(selectedOrder).toFixed(2)}</span></div>
          <div class="double-divider"></div>

          <div class="footer">
            <div class="bold">All prices inclusive of taxes.</div>
            <div>* STRICT NO-RETURN POLICY *</div>
            <div>Exchange within 7 days with unbox video proof.</div>
            <div style="margin-top: 5px;">*** Thank you for shopping with us! ***</div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(thermalContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };
  // return print code
  // ${selectedOrder.orderStatus === 'RETURNED' && `
  //   <div class="section">
  //     <div class="section-title">Return Information</div>
  //     <div class="info-row">
  //       <span class="label">Return Date:</span>
  //       <span class="value">${selectedOrder.returnDate ? new Date(selectedOrder.returnDate).toLocaleDateString() : 'N/A'}</span>
  //     </div>
  //     <div class="info-row">
  //       <span class="label">Return Reason:</span>
  //       <span class="value">${selectedOrder.returnReason || 'N/A'}</span>
  //     </div>
  //   </div>
  // `}
  const productTotal =
    selectedOrder?.items?.reduce(
      (acc, item) => acc + item.price * item.quantity,
      0
    ) || 0;

  return (
    <Box className="admin-page-container">
      <AdminPageHeader
        title="Orders Management"
        subtitle="Track, manage, and dispatch customer purchases and print invoices"
        icon={ShoppingCartIcon}
        badges={[
          { label: 'Total Orders', count: totalOrdersCount },
          { label: 'New / Pending', count: placedCount, color: 'warning' },
          ...(confirmedCount > 0 ? [{ label: 'Confirmed', count: confirmedCount, color: 'primary' }] : []),
          { label: 'Dispatched', count: dispatchedCount, color: 'info' },
          { label: 'Delivered', count: deliveredCount, color: 'success' },
          ...(cancelledCount > 0 ? [{ label: 'Cancelled', count: cancelledCount, color: 'error' }] : [])
        ]}
        onExport={handleExportToExcel}
        exportLabel="Export to Excel"
        onPrimaryAction={handleBulkPrint}
        primaryActionLabel={`Print ${dateFilter !== 'all' ? dateFilter : ''} Report`}
        primaryActionIcon={PrintIcon}
      />

      <AdminTableToolbar
        searchPlaceholder="Search by order ID, customer name, email, phone, city, or status..."
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(0);
        }}
        filters={[
          {
            id: 'status',
            label: 'Order Status',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All Statuses', value: 'all' },
              { label: 'Order Placed', value: 'ORDER PLACED' },
              { label: 'Confirmed', value: 'CONFIRMED' },
              { label: 'Dispatched', value: 'DISPATCHED' },
              { label: 'Delivered', value: 'DELIVERED' },
              { label: 'Cancelled', value: 'CANCELLED' }
            ]
          },
          {
            id: 'payment',
            label: 'Payment Method',
            value: paymentFilter,
            onChange: (val) => {
              setPaymentFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All Methods', value: 'all' },
              { label: 'Online Payment', value: 'online' },
              { label: 'Cash on Delivery', value: 'cod' }
            ]
          },
          {
            id: 'date',
            label: 'Date Range',
            value: dateFilter,
            onChange: (val) => {
              setDateFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All Dates', value: 'all' },
              { label: 'Past Week', value: 'week' },
              { label: 'Past Month', value: 'month' },
              { label: 'Past Year', value: 'year' }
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
            { label: 'All Orders', value: 'all', count: totalOrdersCount },
            { label: 'New Orders', value: 'ORDER PLACED', count: placedCount, color: 'warning' },
            ...(confirmedCount > 0 ? [{ label: 'Confirmed', value: 'CONFIRMED', count: confirmedCount, color: 'primary' }] : []),
            { label: 'Dispatched', value: 'DISPATCHED', count: dispatchedCount, color: 'info' },
            { label: 'Delivered', value: 'DELIVERED', count: deliveredCount, color: 'success' }
          ]
        }}
        totalCount={totalOrdersCount}
        filteredCount={filteredOrders.length}
        onResetFilters={() => {
          setSearchQuery('');
          setStatusFilter('all');
          setPaymentFilter('all');
          setDateFilter('all');
          setPage(0);
        }}
      />

      <Paper className="admin-table-paper">
        <TableContainer>
          {loading ? (
            <Box sx={{ p: 5, textAlign: 'center' }}>
              <CircularProgress sx={{ color: '#6D1734' }} />
            </Box>
          ) : error ? (
            <Alert severity="error" sx={{ m: 3 }}>
              {error}
            </Alert>
          ) : (
            <Table>
              <TableHead className="admin-table-head">
                <TableRow>
                  <TableCell className="admin-table-th">Order ID</TableCell>
                  <TableCell className="admin-table-th">Date</TableCell>
                  <TableCell className="admin-table-th">Customer</TableCell>
                  <TableCell className="admin-table-th">Total Amount</TableCell>
                  <TableCell className="admin-table-th">Wallet Used</TableCell>
                  <TableCell className="admin-table-th">Net Paid</TableCell>
                  <TableCell className="admin-table-th">Status</TableCell>
                  <TableCell className="admin-table-th" align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredOrders.length === 0 ? (
                  <AdminTableEmptyState
                    colSpan={8}
                    title="No orders found"
                    subtitle="No orders match your search or filter criteria."
                    onReset={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                      setPaymentFilter('all');
                      setDateFilter('all');
                      setPage(0);
                    }}
                  />
                ) : (
                  filteredOrders
                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                    .map((order) => (
                      <TableRow 
                        key={order._id}
                        className="admin-table-row"
                        hover
                      >
                        <TableCell className="admin-table-cell font-number" sx={{ fontWeight: 600, color: '#6D1734' }}>
                          #{order._id.slice(-8).toUpperCase()}
                        </TableCell>
                        <TableCell className="admin-table-cell font-number" sx={{ color: '#666' }}>
                          {new Date(order.createdAt).toLocaleDateString("en-GB")}
                        </TableCell>
                        <TableCell className="admin-table-cell">
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#2C1810' }}>
                            {order.shippingAddress?.name || order.user?.name || "Customer"}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" className="font-number">
                            {order.shippingAddress?.contact || order.user?.phone || order.user?.email || "—"}
                          </Typography>
                        </TableCell>
                        <TableCell className="admin-table-cell font-number" sx={{ fontWeight: 600 }}>
                          ₹{Number(order.finalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="admin-table-cell font-number" sx={{ color: '#666' }}>
                          {order.kaitCoinsUsed > 0 
                            ? `₹${Number(order.kaitCoinsUsed).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` 
                            : "₹0.00"}
                        </TableCell>
                        <TableCell className="admin-table-cell font-number" sx={{ fontWeight: 700, color: '#2C1810' }}>
                          ₹{getNetPayableAmount(order).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="admin-table-cell">
                          <Chip
                            icon={getStatusIcon(order.orderStatus)}
                            label={getDisplayStatus(order.orderStatus) || "N/A"}
                            color={getStatusColor(order.orderStatus)}
                            size="small"
                            sx={{
                              "& .MuiChip-icon": { color: "inherit" },
                              fontWeight: 600,
                            }}
                          />
                        </TableCell>
                        <TableCell className="admin-table-cell" align="right">
                          <IconButton onClick={(e) => handleMenuClick(e, order)} sx={{ color: '#6D1734' }}>
                            <MoreVertIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                )}
              </TableBody>
            </Table>
          )}
        </TableContainer>
        <TablePagination
          component="div"
          className="admin-pagination font-number"
          count={filteredOrders.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[10, 25, 50]}
        />
      </Paper>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => handleViewOrder(selectedOrderForMenu)}>
          <VisibilityIcon sx={{ mr: 1 }} /> View Details
        </MenuItem>
        {selectedOrderForMenu &&
          !["CANCELLED", "DELIVERED", "RETURNED"].includes(
            selectedOrderForMenu.orderStatus?.toUpperCase()
          ) && (
            <MenuItem
              onClick={() => handleOpenStatusDialog(selectedOrderForMenu)}
            >
              <LocalShippingIcon sx={{ mr: 1 }} /> Change Status
            </MenuItem>
          )}
        {selectedOrderForMenu &&
          ["ORDER PLACED", "CONFIRMED", "PENDING"].includes(
            (selectedOrderForMenu.orderStatus || "").toUpperCase()
          ) && (
            <MenuItem
              onClick={() => handleOpenTrackingDialog(selectedOrderForMenu)}
            >
              <LocalShippingIcon sx={{ mr: 1 }} /> Dispatch Order
            </MenuItem>
          )}
        {selectedOrderForMenu &&
          ["ORDER PLACED", "PENDING", "CONFIRMED"].includes(
            (selectedOrderForMenu.orderStatus || "").toUpperCase()
          ) && (
            <MenuItem
              onClick={() => {
                handleMenuClose();
                if (
                  window.confirm("Are you sure you want to cancel this order?")
                ) {
                  updateOrderStatus(selectedOrderForMenu._id, "CANCELLED")
                    .then(() => {
                      setSnackbar({
                        open: true,
                        message: "Order canceled successfully",
                        severity: "success",
                      });
                      loadOrders();
                    })
                    .catch((err) => {
                      setSnackbar({
                        open: true,
                        message: err.message || "Failed to cancel order",
                        severity: "error",
                      });
                    });
                }
              }}
            >
              <EditIcon sx={{ mr: 1 }} /> Cancel Order
            </MenuItem>
          )}
        {selectedOrderForMenu && (
          <MenuItem
            onClick={() => {
              const ord = selectedOrderForMenu;
              handleMenuClose();
              handleResendWhatsApp(ord);
            }}
          >
            <WhatsAppIcon sx={{ mr: 1, color: "#25D366" }} /> Send WhatsApp Invoice
          </MenuItem>
        )}
      </Menu>

      {/* Order Details Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
            "& .MuiDialogTitle-root": {
              borderBottom: "1px solid",
              borderColor: "divider",
              pb: 2,
            },
          },
        }}
      >
        <DialogTitle>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              Order Details
            </Typography>
            <Chip
              icon={getStatusIcon(selectedOrder?.orderStatus)}
              label={getDisplayStatus(selectedOrder?.orderStatus) || "N/A"}
              color={getStatusColor(selectedOrder?.orderStatus)}
              sx={{
                "& .MuiChip-icon": { color: "inherit" },
                fontWeight: 600,
                px: 1,
              }}
            />
          </Box>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          {selectedOrder && (
            <Box>
              <Grid container spacing={3}>
                {/* Order Information */}
                <Grid item xs={12} md={6}>
                  <Paper sx={{ p: 3, height: "100%", bgcolor: "#f8fafc" }}>
                    <Typography
                      variant="h6"
                      gutterBottom
                      sx={{ color: "primary.main", fontWeight: 600 }}
                    >
                      Order Information
                    </Typography>
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 1.5,
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Typography color="text.secondary">Order ID</Typography>
                        <Typography sx={{ fontWeight: 500 }}>
                          {selectedOrder._id}
                        </Typography>
                      </Box>
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Typography color="text.secondary">Customer</Typography>
                        <Typography sx={{ fontWeight: 500 }}>
                          {selectedOrder.user?.name || "N/A"}
                        </Typography>
                      </Box>
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Typography color="text.secondary">Date</Typography>
                        <Typography sx={{ fontWeight: 500 }}>
                          {new Date(selectedOrder.createdAt).toLocaleDateString(
                            "en-GB"
                          )}
                        </Typography>
                      </Box>
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Typography color="text.secondary">
                          Payment Method
                        </Typography>
                        <Typography sx={{ fontWeight: 500 }}>
                          {selectedOrder.paymentMethod}
                        </Typography>
                      </Box>
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Typography color="text.secondary">
                          Payment Status
                        </Typography>
                        <Chip
                          label={selectedOrder.paymentStatus}
                          color={
                            selectedOrder.paymentStatus === "PAID"
                              ? "success"
                              : "warning"
                          }
                          size="small"
                        />
                      </Box>
                      {selectedOrder.useKaitCoins &&
                        selectedOrder.kaitCoinsUsed > 0 && (
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <Typography color="text.secondary">
                              Wallet Used
                            </Typography>
                            <Typography sx={{ fontWeight: 500 }}>
                              ₹{Number(selectedOrder.kaitCoinsUsed).toFixed(2)}
                            </Typography>
                          </Box>
                        )}
                    </Box>
                  </Paper>
                </Grid>

                {/* Shipping Information */}
                {selectedOrder.shippingAddress && (
                  <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3, height: "100%", bgcolor: "#f8fafc" }}>
                      <Typography
                        variant="h6"
                        gutterBottom
                        sx={{ color: "primary.main", fontWeight: 600 }}
                      >
                        Shipping Address
                      </Typography>
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 1,
                        }}
                      >
                        <Typography>
                          {selectedOrder.shippingAddress.name}
                        </Typography>
                        <Typography sx={{ fontWeight: 500 }}>
                          {selectedOrder.shippingAddress.address}
                        </Typography>

                        <Typography>
                          {selectedOrder.shippingAddress.city},{" "}
                          {selectedOrder.shippingAddress.state}
                        </Typography>
                        <Typography>
                          {selectedOrder.shippingAddress.contact || "N/A"}
                        </Typography>
                        <Typography>
                          {selectedOrder.shippingAddress.pincode}
                        </Typography>
                        <Typography>
                          Tracking ID:{" "}
                          {selectedOrder.trackingInfo?.trackingNumber || "N/A"}
                        </Typography>
                      </Box>
                    </Paper>
                  </Grid>
                )}

                {/* Products Section */}
                <Grid item xs={12}>
                  <Typography
                    variant="h6"
                    gutterBottom
                    sx={{ color: "primary.main", fontWeight: 600, mt: 2 }}
                  >
                    Products
                  </Typography>
                  {loadingProducts ? (
                    <Box display="flex" justifyContent="center" my={4}>
                      <CircularProgress />
                    </Box>
                  ) : (
                    <Grid container spacing={2}>
                      {(selectedOrder.items || []).map((item, index) => {
                        const prodId = typeof item.product === 'object' && item.product !== null 
                          ? (item.product._id ? String(item.product._id) : '') 
                          : String(item.product || '');
                        const productDetail = productDetails[prodId] || productDetails[item.product] || item.productDetails || (typeof item.product === 'object' ? item.product : null);
                        const isCombo = Boolean(item.isCombo || prodId.startsWith("combo-") || item.variantType === "combo");
                        const vId = item.variantId?._id || item.variantId || item.variant?._id || item.variant;
                        const variant = variantDetails[String(vId)] || item.variantDetails;
                        const variantText = getVariantLabel(item, variant);

                        const pName = isCombo
                          ? productDetail?.comboName || item.comboName || "Combo Package"
                          : productDetail?.pName || item.pName || "Product";

                        const rawImg = productDetail?.pImage?.[0] || productDetail?.image || item.pImage?.[0] || item.pImage || "";
                        const imgUrl = typeof rawImg === "string" ? rawImg : rawImg?.url || "";

                        return (
                          <Grid item xs={12} key={index}>
                            <Card
                              sx={{
                                display: "flex",
                                borderRadius: 2,
                                overflow: "hidden",
                                boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                              }}
                            >
                              <Box
                                sx={{
                                  width: 140,
                                  minWidth: 140,
                                  height: 140,
                                  position: "relative",
                                  bgcolor: "#f8fafc",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                {imgUrl ? (
                                  <CardMedia
                                    component="img"
                                    image={imgUrl}
                                    alt={pName}
                                    sx={{
                                      width: "100%",
                                      height: "100%",
                                      objectFit: "contain",
                                    }}
                                  />
                                ) : (
                                  <Typography variant="caption" color="text.secondary">
                                    No Image
                                  </Typography>
                                )}
                                {!isCombo && productDetail?.pOffer > 0 && (
                                  <Chip
                                    label={`${productDetail.pOffer}% OFF`}
                                    color="error"
                                    size="small"
                                    sx={{
                                      position: "absolute",
                                      top: 8,
                                      right: 8,
                                      fontWeight: 600,
                                    }}
                                  />
                                )}
                              </Box>
                              <Box
                                sx={{
                                  flex: 1,
                                  display: "flex",
                                  flexDirection: "column",
                                }}
                              >
                                <CardContent sx={{ flex: "1 0 auto", pb: 1 }}>
                                  <Typography
                                    variant="h6"
                                    sx={{ fontWeight: 600, mb: 0.5, fontSize: "1.05rem" }}
                                  >
                                    {pName}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    gutterBottom
                                  >
                                    {isCombo
                                      ? "Combo Package"
                                      : productDetail?.pShortDescription || productDetail?.pCategory || ""}
                                  </Typography>

                                  {isCombo ? (
                                    <Box sx={{ mt: 1 }}>
                                      <Typography
                                        variant="subtitle2"
                                        color="text.secondary"
                                        gutterBottom
                                      >
                                        Includes:
                                      </Typography>
                                      <List dense sx={{ py: 0 }}>
                                        {(productDetail?.products || []).map(
                                          (comboItem, comboIndex) => (
                                            <ListItem
                                              key={comboIndex}
                                              sx={{ py: 0.5 }}
                                            >
                                              <ListItemText
                                                primary={`${
                                                  comboItem.quantity
                                                }x ${
                                                  comboItem.product?.pName ||
                                                  "Product"
                                                }`}
                                                primaryTypographyProps={{
                                                  variant: "body2",
                                                }}
                                              />
                                            </ListItem>
                                          )
                                        )}
                                      </List>
                                    </Box>
                                  ) : (
                                    <Grid container spacing={2} sx={{ mt: 0.5 }}>
                                      <Grid item xs={6} md={3}>
                                        <Typography
                                          color="text.secondary"
                                          variant="body2"
                                        >
                                          Quantity
                                        </Typography>
                                        <Typography
                                          variant="body1"
                                          sx={{ fontWeight: 600 }}
                                        >
                                          {item.quantity}
                                        </Typography>
                                      </Grid>
                                      <Grid item xs={6} md={3}>
                                        <Typography
                                          color="text.secondary"
                                          variant="body2"
                                        >
                                          Price
                                        </Typography>
                                        <Typography
                                          variant="body1"
                                          sx={{ fontWeight: 600 }}
                                        >
                                          ₹{item.price} × {item.quantity} = ₹
                                          {item.price * item.quantity}
                                        </Typography>
                                      </Grid>
                                      {(vId || item.variantValue || variantText) && (
                                        <Grid item xs={6} md={3}>
                                          <Typography
                                            color="text.secondary"
                                            variant="body2"
                                          >
                                            Variant
                                          </Typography>
                                          <Typography variant="body1" sx={{ fontWeight: 600, color: '#6D1734' }}>
                                            {variantText || "Selected Option"}
                                          </Typography>
                                        </Grid>
                                      )}
                                      {(productDetail?.pBrand || item.pBrand) && !isCombo && (
                                        <Grid item xs={6} md={3}>
                                          <Typography
                                            color="text.secondary"
                                            variant="body2"
                                          >
                                            Brand
                                          </Typography>
                                          <Typography
                                            variant="body1"
                                            sx={{ fontWeight: 500 }}
                                          >
                                            {productDetail?.pBrand || item.pBrand}
                                          </Typography>
                                        </Grid>
                                      )}
                                    </Grid>
                                  )}
                                </CardContent>
                              </Box>
                            </Card>
                          </Grid>
                        );
                      })}
                    </Grid>
                  )}
                </Grid>

                {/* Order Summary */}
                <Grid item xs={12}>
                  <Paper sx={{ p: 3, mt: 2, bgcolor: "#f8fafc" }}>
                    <Typography
                      variant="h6"
                      gutterBottom
                      sx={{ color: "primary.main", fontWeight: 600 }}
                    >
                      Order Summary
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <Box
                          sx={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 1.5,
                          }}
                        >
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                            }}
                          >
                            <Typography color="text.secondary">
                              product Total
                            </Typography>
                            <Typography>₹{productTotal.toFixed(2)}</Typography>
                          </Box>

                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                            }}
                          >
                            <Typography color="text.secondary">
                              Platform Fee
                            </Typography>
                            <Typography>
                              ₹{selectedOrder.tax?.toFixed(2) || "8.00"}
                            </Typography>
                          </Box>
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                            }}
                          >
                            <Typography color="text.secondary">
                              Subtotal
                            </Typography>
                            <Typography>
                              ₹{selectedOrder.totalAmount?.toFixed(2) || "0.00"}
                            </Typography>
                          </Box>

                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                            }}
                          >
                            <Typography color="text.secondary">
                              Shipping Charges
                            </Typography>
                            <Typography>
                              ₹
                              {selectedOrder.shippingCharges?.toFixed(2) ||
                                "0.00"}
                            </Typography>
                          </Box>
                          {/* <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                            }}
                          >
                            <Typography color="text.secondary">
                              Discount
                            </Typography>
                            <Typography color="error.main">
                              -₹{selectedOrder.discount?.toFixed(2) || "0.00"}
                            </Typography>
                          </Box> */}
                          {selectedOrder.useKaitCoins &&
                            selectedOrder.kaitCoinsUsed > 0 && (
                              <Box
                                sx={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                }}
                              >
                                <Typography color="text.secondary">
                                  Wallet Used
                                </Typography>
                                <Typography color="error.main">
                                  -₹
                                  {Number(selectedOrder.kaitCoinsUsed).toFixed(
                                    2
                                  )}
                                </Typography>
                              </Box>
                            )}
                          <Divider sx={{ my: 1 }} />
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                            }}
                          >
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                              Total Amount (INR)
                            </Typography>
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                              ₹{getNetPayableAmount(selectedOrder).toFixed(2)}
                            </Typography>
                          </Box>
                        </Box>
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>

                {selectedOrder.orderStatus === "RETURNED" && (
                  <Grid item xs={12}>
                    <Paper sx={{ p: 3, mt: 2, bgcolor: "#fef2f2" }}>
                      <Typography
                        variant="h6"
                        gutterBottom
                        sx={{ color: "#991b1b", fontWeight: 600 }}
                      >
                        Return Information
                      </Typography>
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 1.5,
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Typography color="text.secondary">
                            Return Date
                          </Typography>
                          <Typography sx={{ fontWeight: 500 }}>
                            {selectedOrder.returnDate
                              ? new Date(
                                  selectedOrder.returnDate
                                ).toLocaleDateString("en-GB")
                              : "N/A"}
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Typography color="text.secondary">
                            Return Reason
                          </Typography>
                          <Typography sx={{ fontWeight: 500 }}>
                            {selectedOrder.returnReason || "N/A"}
                          </Typography>
                        </Box>
                      </Box>
                    </Paper>
                  </Grid>
                )}
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          {/* Return Products Button - Commented out
          {selectedOrder && !['CANCELLED', 'RETURNED'].includes(selectedOrder.orderStatus?.toUpperCase()) && (
            <Button
              onClick={handleOpenReturnDialog}
              variant="outlined"
              color="error"
              startIcon={<CancelIcon />}
              sx={{ mr: 1, borderRadius: 2 }}
            >
              Return Products
            </Button>
          )}
          */}
          {selectedOrder?.invoicePrintCount > 0 && (
            <Chip
              label={`Printed ${selectedOrder.invoicePrintCount}x (Reprint)`}
              color="warning"
              variant="outlined"
              size="small"
              sx={{ mr: "auto", fontWeight: 600 }}
            />
          )}
          <Button
            onClick={handleThermalPrint}
            variant="contained"
            color="primary"
            startIcon={<ReceiptLongIcon />}
            sx={{ mr: 1, borderRadius: 2, textTransform: "none" }}
          >
            Thermal Receipt (80mm)
          </Button>
          <Button
            onClick={handlePrint}
            variant="outlined"
            startIcon={<PrintIcon />}
            sx={{ mr: 1, borderRadius: 2, textTransform: "none" }}
          >
            Invoice (A4)
          </Button>
          <Button
            onClick={() => handleResendWhatsApp(selectedOrder)}
            disabled={waSending}
            variant="outlined"
            startIcon={<WhatsAppIcon sx={{ color: "#25D366" }} />}
            sx={{
              mr: 1,
              borderRadius: 2,
              textTransform: "none",
              borderColor: "#25D366",
              color: "#128C7E",
              fontWeight: 600,
              "&:hover": { borderColor: "#128C7E", bgcolor: "rgba(37, 211, 102, 0.08)" },
            }}
          >
            {waSending ? "Sending..." : "WhatsApp Invoice"}
          </Button>
          <Button
            onClick={handleCloseDialog}
            variant="outlined"
            sx={{ borderRadius: 2, textTransform: "none" }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Status Change Dialog */}
      <Dialog
        open={openStatusDialog}
        onClose={handleCloseStatusDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6">Change Order Status</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Select the new status for this order
          </Typography>
        </DialogTitle>
        <DialogContent>
          {selectedOrder && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ mb: 3 }}>
                <Typography
                  variant="subtitle2"
                  color="text.secondary"
                  gutterBottom
                >
                  Current Status
                </Typography>
                <Chip
                  icon={getStatusIcon(selectedOrder.orderStatus)}
                  label={getDisplayStatus(selectedOrder.orderStatus) || "N/A"}
                  color={getStatusColor(selectedOrder.orderStatus)}
                  size="small"
                  sx={{
                    "& .MuiChip-icon": {
                      color: "inherit",
                    },
                    fontWeight: 600,
                    borderRadius: "8px",
                    px: 1,
                    "& .MuiChip-label": {
                      px: 1,
                    },
                    boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
                  }}
                />
              </Box>

              <Divider sx={{ my: 2 }} />

              <Typography
                variant="subtitle2"
                color="text.secondary"
                gutterBottom
              >
                Select New Status
              </Typography>

              <Box sx={{ mt: 2 }}>
                {orderStatusOptions.map((status) => {
                  const currentStatus = (selectedOrder.orderStatus || "").toUpperCase();
                  const targetStatus = status.toUpperCase();

                  let isDisabled = false;
                  if (["DELIVERED", "CANCELLED", "CANCELED"].includes(currentStatus)) {
                    isDisabled = true;
                  } else if (targetStatus === currentStatus) {
                    isDisabled = false;
                  } else if (targetStatus === "ORDER PLACED" && currentStatus !== "ORDER PLACED") {
                    isDisabled = true;
                  } else if (targetStatus === "DELIVERED" && currentStatus !== "DISPATCHED") {
                    isDisabled = true;
                  }

                  return (
                    <StatusOption
                      key={status}
                      status={status}
                      selected={newStatus === status}
                      onClick={() => !isDisabled && setNewStatus(status)}
                      disabled={isDisabled}
                    />
                  );
                })}

                {selectedOrder.orderStatus === "ORDER PLACED" && (
                  <Box
                    sx={{ mt: 2, p: 2, bgcolor: "info.light", borderRadius: 1 }}
                  >
                    <Typography variant="body2" color="info.dark">
                      💡 <strong>Tip:</strong> To dispatch an order with
                      tracking information, use the "Dispatch Order" option from
                      the actions menu instead.
                    </Typography>
                  </Box>
                )}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={handleCloseStatusDialog}
            disabled={statusLoading}
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={handleStatusChange}
            variant="contained"
            color="primary"
            disabled={
              statusLoading ||
              !newStatus ||
              newStatus === selectedOrder?.orderStatus
            }
            startIcon={statusLoading ? <CircularProgress size={20} /> : null}
          >
            {statusLoading ? "Updating..." : "Update Status"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Tracking Dialog */}
      <Dialog
        open={openTrackingDialog}
        onClose={handleCloseTrackingDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6">Dispatch Order</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Enter tracking information to dispatch this order
          </Typography>
        </DialogTitle>
        <DialogContent>
          {selectedOrder && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ mb: 3 }}>
                <Typography
                  variant="subtitle2"
                  color="text.secondary"
                  gutterBottom
                >
                  Order Information
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Order ID: {selectedOrder._id}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Customer: {selectedOrder.user?.name || "N/A"}
                </Typography>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Typography
                variant="subtitle2"
                color="text.secondary"
                gutterBottom
              >
                Tracking Information
              </Typography>

              <TextField
                fullWidth
                label="Tracking Number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Enter tracking number"
                variant="outlined"
                sx={{ mt: 2 }}
                helperText="Enter the courier tracking number for this order"
                required
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={handleCloseTrackingDialog}
            disabled={trackingLoading}
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={handleTrackingStatusChange}
            variant="contained"
            color="primary"
            disabled={trackingLoading || !trackingNumber.trim()}
            startIcon={trackingLoading ? <CircularProgress size={20} /> : null}
          >
            {trackingLoading ? "Dispatching..." : "Dispatch Order"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Orders;
