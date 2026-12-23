import { useState, useRef, useEffect, useMemo } from "react";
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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  Avatar,
  Chip,
  InputAdornment,
  TablePagination,
  Tooltip,
  CircularProgress,
  Grid,
  Stack,
  Checkbox,
  FormControlLabel,
  Autocomplete,
  Rating,
} from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { getAllBrands } from "../api/brandApi";
import ImageIcon from "@mui/icons-material/Image";
import InventoryIcon from "@mui/icons-material/Inventory";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import SearchIcon from "@mui/icons-material/Search";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import InfoIcon from "@mui/icons-material/Info";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import WarningIcon from "@mui/icons-material/Warning";
import AddPhotoAlternateIcon from "@mui/icons-material/AddPhotoAlternate";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import CloseIcon from "@mui/icons-material/Close";
import SaveIcon from "@mui/icons-material/Save";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import * as XLSX from "xlsx";
import { useSnackbar } from "notistack";
import "../styles/Products.css";
import AdminPageHeader from "../components/common/AdminPageHeader";
import AdminTableToolbar from "../components/common/AdminTableToolbar";
import AdminTableEmptyState from "../components/common/AdminTableEmptyState";
import { productApi } from "../api/productApi";
import { categoryApi } from "../api/categoryApi";
import { variantApi } from "../api/variantApi";
import { useLocation } from "react-router-dom";
import usePermissions from "../hooks/usePermissions";
import { PERMISSIONS, ACTIONS } from "../constants/permissions";
import { transformImageUrl } from "../../APi/utils";

const Products = () => {
  const fileInputRef1 = useRef(null);
  const fileInputRef2 = useRef(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const { canWrite, canDelete } = usePermissions();
  const { enqueueSnackbar } = useSnackbar();
  const location = useLocation();
  const selectedCategory = location.state?.selectedCategory;
  const [categoryFilter, setCategoryFilter] = useState(selectedCategory || "all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalProducts, setTotalProducts] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [imagePreviews, setImagePreviews] = useState([]);
  const imageInputRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ];
  const [formData, setFormData] = useState({
    name: "",
    shortDescription: "",
    description: "",
    category: "",
    status: "active",
    brand: "",
    images: [],
    imagesToDelete: [],
    pSubCategory: "",
    pNestedSubCategory: "",
    pPrice: "",
    pPreviousPrice: "",
    pOffer: "",
    pStock: "",
    tax: "5",
    return: "no",
    returnDays: "",
    pType: "product",
    pSku: "",
    pVideo: "",
    lowStockThreshold: 10,
    pMetaTitle: "",
    pMetaKeywords: "",
    pMetaDescription: "",
    pCanonicalUrl: "",
    pUrl: "",
    schemaMarkup: "",
    pis_voucher_50: false,
    pis_voucher_100: false,
    freeshipping: false,
    pRating: 0,
    pReviewCount: "",
  });
  const [errors, setErrors] = useState({});
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [newCategory, setNewCategory] = useState({
    name: "",
    description: "",
    image: "",
    status: "active",
  });
  const categoryImageRef = useRef(null);
  const [categoryPreviewImage, setCategoryPreviewImage] = useState("");
  const [categoryErrors, setCategoryErrors] = useState({});
  const [imagePreviewDialog, setImagePreviewDialog] = useState(false);
  const [selectedImages, setSelectedImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [stockDialogOpen, setStockDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [stockToAdd, setStockToAdd] = useState("");
  const [stockError, setStockError] = useState("");
  const [subcategories, setSubcategories] = useState([]);
  const [selectedSubCategory, setSelectedSubCategory] = useState(null);
  const [nestedSubCategories, setNestedSubCategories] = useState([]);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [type, setType] = useState("");
  const [options, setOptions] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [variantDialogOpen, setVariantDialogOpen] = useState(false);
  const [selectedProductForVariant, setSelectedProductForVariant] =
    useState(null);
  const [variants, setVariants] = useState([]);
  const [variantLoading, setVariantLoading] = useState(false);
  const [variantFormData, setVariantFormData] = useState({
    attributes: [{ type: "size", value: [] }], // Array of { type, value } objects
    stock: "",
    price: "",
    previousPrice: "",
    offer: "",
    status: "active",
    pvCanonicalUrl: "",
    pvSchemaMarkup: "",
    isDefault: false,
    min: 1,
  });
  const [variantErrors, setVariantErrors] = useState({});
  const [variantStockDialog, setVariantStockDialog] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [productVariantType, setProductVariantType] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteVariantConfirmOpen, setDeleteVariantConfirmOpen] =
    useState(false);
  const [variantToDelete, setVariantToDelete] = useState(null);
  const [deleteVariantLoading, setDeleteVariantLoading] = useState(false);
  const [editVariantDialog, setEditVariantDialog] = useState(false);
  const [editVariantData, setEditVariantData] = useState(null);
  const [addVariantLoading, setAddVariantLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const typeOptions = {
    size: ["XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "40 / 6","41 / 7", "42 / 8", "43 / 9", "44 / 10", "45 / 11" ,"Free Size", 
      "29'' x 43''(adjustable)", "36'' x 46''(adjustable)",  "36'' x 47''(adjustable)", "34'' x 49''(adjustable)", "38'' x 48''(adjustable)", "40'' x 50''(adjustable)"
    ],
    color: [
      "Black",
      "White",
      "Red",
      "Tan",
      "Blue",
      "Green",
      "Yellow",
      "Purple",
      "Pink",
      "Orange",
      "Brown",
      "Grey",
      "Navy",
    ],
    weight: [
      "25g",
      "50g",
      "100g",
      "180g",
      "200g",
      "250g",
      "300g",
      "500g",
      "700g",
      "750g",
      "1kg",
      "2kg",
      "3kg",
      "4kg",
      "5kg",
      "10kg",
      "50ml",
      "100ml",
      "150ml",
      "200ml",
      "250ml",
      "300ml",
      "400ml",
      "700ml",
      "500ml",
    ],
    hex: [
      "#000000",
      "#FFFFFF",
      "#FF0000",
      "#00FF00",
      "#0000FF",
      "#FFFF00",
      "#FFA500",
      "#800080",
      "#FFC0CB",
      "#808080",
    ],
    length: ["Free Size"],
  };

  useEffect(() => {
    if (location.state?.fromCategories && selectedCategory) {
      setCategoryFilter(selectedCategory);
    }
  }, [location.state, selectedCategory]);

  const fetchSubcategories = async (categoryName) => {
    try {
      const category = categories.find((cat) => cat.cName === categoryName);
      if (!category) {
        setSubcategories([]);
        return;
      }

      const response = await categoryApi.getSubCategories(category._id);
      if (response.success) {
        setSubcategories(response.subCategories || []);
      }
    } catch (error) {
      console.error("Error fetching subcategories:", error);
      setSubcategories([]);
    }
  };

  const fetchNestedSubCategories = async (categoryId, subCategoryId) => {
    try {
      const response = await categoryApi.getNestedSubCategories(
        categoryId,
        subCategoryId
      );
      if (response.success) {
        setNestedSubCategories(response.subCategories || []);
      } else {
        setNestedSubCategories([]);
      }
    } catch (error) {
      console.error("Error fetching nested subcategories:", error);
      enqueueSnackbar(error.message || "Failed to fetch nested subcategories", {
        variant: "error",
      });
      setNestedSubCategories([]);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await productApi.getAllProducts(1, 9999);
      const rawProducts = Array.isArray(response?.Products)
        ? response.Products
        : Array.isArray(response?.products)
        ? response.products
        : Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
        ? response
        : [];
      setAllProducts(rawProducts);
      setTotalProducts(rawProducts.length);
      updateDisplayedProducts(rawProducts);
    } catch (error) {
      console.error("Error fetching products:", error);
      enqueueSnackbar(error.message || "Failed to fetch products", {
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await categoryApi.getAllCategories();
      const catList = Array.isArray(response)
        ? response
        : Array.isArray(response?.categories)
        ? response.categories
        : [];
      setCategories(catList);
    } catch (error) {
      console.error("Error fetching categories:", error);
      setCategories([]);
      enqueueSnackbar(error.message || "Failed to fetch categories", {
        variant: "error",
      });
    }
  };

  const fetchBrands = async () => {
    try {
      const data = await getAllBrands();
      const brandList = Array.isArray(data)
        ? data
        : Array.isArray(data?.brands)
        ? data.brands
        : [];
      setBrands(brandList);
    } catch (error) {
      console.error("Error fetching brands:", error);
      setBrands([]);
      enqueueSnackbar("Error fetching brands", { variant: "error" });
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchBrands();
  }, []);

  // Handle URL query parameters from Global Search (?search=...&edit=...)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const searchParam = params.get('search');
    const editId = params.get('edit');
    if (searchParam && searchParam !== searchQuery) {
      setSearchQuery(searchParam);
    }
    if (editId && products.length > 0) {
      const target = products.find((p) => p._id === editId);
      if (target) {
        handleOpen(target);
      }
    }
  }, [location.search, products]);

  useEffect(() => {
    updateDisplayedProducts();
  }, [page, rowsPerPage, searchQuery, categoryFilter, statusFilter, typeFilter]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    setPage(0);
  };

  const updateDisplayedProducts = (productsToFilter = allProducts) => {
    const safeList = Array.isArray(productsToFilter) ? productsToFilter : [];
    const filtered = safeList.filter((product) => {
      const q = (searchQuery || "").toLowerCase().trim();
      const matchesSearch = !q ||
        (product.pName?.toLowerCase() || "").includes(q) ||
        (product.pShortDescription?.toLowerCase() || "").includes(q) ||
        (product.pDescription?.toLowerCase() || "").includes(q) ||
        (product.pSku?.toLowerCase() || "").includes(q) ||
        (product.pCategory?.toLowerCase() || "").includes(q) ||
        (product.pSubCategory?.toLowerCase() || "").includes(q) ||
        (product.pNestedSubCategory?.toLowerCase() || "").includes(q) ||
        (product.pBrand?.toLowerCase() || "").includes(q);

      const matchesCategory =
        !categoryFilter || categoryFilter === "all" || product.pCategory === categoryFilter;

      const pStatus = (product.pStatus || "active").toLowerCase();
      const stock = Number(product.pStock ?? product.pQuantity ?? 0);
      const lowThresh = Number(product.lowStockThreshold || 10);
      let matchesStatus = true;
      if (statusFilter === "active") {
        matchesStatus = pStatus === "active";
      } else if (statusFilter === "inactive") {
        matchesStatus = pStatus === "inactive";
      } else if (statusFilter === "low_stock") {
        matchesStatus = stock <= lowThresh && stock > 0;
      } else if (statusFilter === "out_of_stock") {
        matchesStatus = stock === 0;
      }

      let matchesType = true;
      if (typeFilter !== "all") {
        const pType = (product.pType || "product").toLowerCase();
        matchesType = pType === typeFilter.toLowerCase();
      }

      return matchesSearch && matchesCategory && matchesStatus && matchesType;
    });

    setTotalProducts(filtered.length);
    const start = page * rowsPerPage;
    const paginatedProducts = filtered.slice(start, start + rowsPerPage);
    setProducts(paginatedProducts);
  };

  const totalProductsCount = (allProducts || []).length;
  const activeCount = useMemo(() => (allProducts || []).filter(p => (p.pStatus || "active").toLowerCase() === "active").length, [allProducts]);
  const lowStockCount = useMemo(() => (allProducts || []).filter(p => {
    const s = Number(p.pStock ?? p.pQuantity ?? 0);
    const th = Number(p.lowStockThreshold || 10);
    return s <= th && s > 0;
  }).length, [allProducts]);
  const outOfStockCount = useMemo(() => (allProducts || []).filter(p => Number(p.pStock ?? p.pQuantity ?? 0) === 0).length, [allProducts]);

  const categoryFilterOptions = useMemo(() => {
    const opts = [{ label: "All Categories", value: "all" }];
    (categories || []).forEach(cat => {
      if (cat.cName) {
        opts.push({ label: cat.cName, value: cat.cName });
      }
    });
    return opts;
  }, [categories]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setStatusFilter("all");
    setTypeFilter("all");
    setPage(0);
  };

  useEffect(() => {
    if (
      formData.pCategory &&
      !categories.some((cat) => cat.name === formData.pCategory)
    ) {
      setFormData((prev) => ({
        ...prev,
        pCategory: "",
      }));
    }
  }, [categories, formData.pCategory]);

  const handleOpen = async (product = null) => {
    if (product && !canWrite(PERMISSIONS.PRODUCTS)) {
      enqueueSnackbar("You do not have permission to edit products", {
        variant: "error",
      });
      return;
    }

    if (product) {
      // console.log('Product data received:', product);
      // console.log('Freeshipping value:', product.freeshipping, typeof product.freeshipping);
      setEditProduct(product);
      setFormData({
        name: product.pName || "",
        shortDescription: product.pShortDescription || "",
        description: product.pDescription || "",
        category: product.pCategory || "",
        status: product.pStatus || "active",
        brand: product.pBrand || "",
        images: product.pImage || [],
        imagesToDelete: [],
        pSubCategory: product.pSubCategory || "",
        pNestedSubCategory: product.pNestedSubCategory || "",
        pPrice: product.pPrice !== undefined && product.pPrice !== null ? String(product.pPrice) : "",
        pPreviousPrice: product.pPreviousPrice !== undefined && product.pPreviousPrice !== null ? String(product.pPreviousPrice) : "",
        pOffer: product.pOffer !== undefined && product.pOffer !== null ? String(product.pOffer) : "",
        pStock: product.pStock !== undefined && product.pStock !== null ? String(product.pStock) : (product.pQuantity !== undefined && product.pQuantity !== null ? String(product.pQuantity) : ""),
        tax: product.pTax || "5",
        return: product.pReturn || "no",
        returnDays: product.pReturnDays || "",
        pType: product.pType || "product",
        pSku: product.pSku || "",
        pVideo: product.pVideo || "",
        lowStockThreshold: product.lowStockThreshold ?? 10,
        pMetaTitle: product.pMetaTitle || "",
        pMetaKeywords: product.pMetaKeywords || "",
        pMetaDescription: product.pMetaDescription || "",
        pCanonicalUrl: product.pCanonicalUrl || "", 
        pUrl: product.pUrl || "",
        schemaMarkup: product.schemaMarkup || "",
        pis_voucher_50: Boolean(product.pis_voucher_50) || false,
        pis_voucher_100: Boolean(product.pis_voucher_100) || false,
        freeshipping: Boolean(product.freeshipping),
        pRating: product.pRating !== undefined && product.pRating !== null ? Number(product.pRating) : 0,
        pReviewCount: product.pReviewCount !== undefined && product.pReviewCount !== null ? String(product.pReviewCount) : "",
      });
      // console.log('FormData freeshipping set to:', Boolean(product.freeshipping));
      setImagePreviews(product.pImage || []);

      if (product.pCategory) {
        fetchSubcategories(product.pCategory);

        if (product.pSubCategory) {
          const category = categories.find(
            (cat) => cat.cName === product.pCategory
          );
          const subcategory = category?.subCategories?.find(
            (sub) => sub.name === product.pSubCategory
          );
          if (category && subcategory) {
            fetchNestedSubCategories(category._id, subcategory._id);
          }
        }
      }
    } else {
      let nextCode = "";
      try {
        nextCode = await productApi.getNextProductCode();
      } catch (err) {
        console.warn("Could not fetch next product code:", err);
      }

      setEditProduct(null);
      setFormData({
        name: "",
        shortDescription: "",
        description: "",
        category: "",
        status: "active",
        brand: "",
        images: [],
        imagesToDelete: [],
        pSubCategory: "",
        pNestedSubCategory: "",
        pPrice: "",
        pPreviousPrice: "",
        pOffer: "",
        pStock: "",
        tax: "5",
        return: "no",
        returnDays: "",
        pType: "product",
        pSku: nextCode || "",
        pVideo: "",
        lowStockThreshold: 10,
        pMetaTitle: "",
        pMetaKeywords: "",
        pMetaDescription: "",
        pCanonicalUrl: "",
        pUrl: "",
        schemaMarkup: "",
        pis_voucher_50: false,
        pis_voucher_100: false,
        freeshipping: false,
        pRating: 0,
        pReviewCount: "",
      });
      setImagePreviews([]);
      setSubcategories([]);
      setNestedSubCategories([]);
    }
    setErrors({});
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditProduct(null);
    setFormData({
      name: "",
      shortDescription: "",
      description: "",
      category: "",
      status: "active",
      brand: "",
      pMetaTitle: "",
      pMetaKeywords: "",
      pMetaDescription: "",
      pCanonicalUrl: "",
      pUrl: "",
      schemaMarkup: "",
      images: [],
      imagesToDelete: [],
      pSubCategory: "",
      pNestedSubCategory: "",
      tax: "5",
      return: "no",
      returnDays: "",
      pType: "product",
      pis_voucher_50: false,
      pis_voucher_100: false,
      freeshipping: false,
    });
    setImagePreviews([]);
    setSubcategories([]);
    setNestedSubCategories([]);
    setErrors({});
  };

  const handleImageUpload = async (e, index) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10000000) {
        // 10MB limit
        setErrors((prev) => ({
          ...prev,
          images: "Image size should be less than 10MB",
        }));
        return;
      }

      // Show message about minimum image requirement if less than 3 images
      // const currentValidImages = formData.images.filter(img => img);
      // if (currentValidImages.length < 2) {
      //   enqueueSnackbar(`Please upload at least ${3 - currentValidImages.length} more images`, {
      //     variant: 'info'
      //   });
      // }

      // Check if maximum images limit is reached
      const currentValidImages = formData.images.filter((img) => img);
      if (currentValidImages.length >= 15) {
        enqueueSnackbar(
          "Maximum 15 images reached. Please remove some images before adding new ones.",
          {
            variant: "warning",
          }
        );
        return;
      }

      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressedImage = await compressImage(reader.result);

          // Store the old image filename if it exists
          const oldImage = formData.images[index];
          const isOldImageFromServer =
            oldImage &&
            typeof oldImage === "string" &&
            !oldImage.startsWith("data:");

          // Update image previews
          setImagePreviews((prev) => {
            const newPreviews = [...prev];
            newPreviews[index] = compressedImage;
            return newPreviews;
          });

          // Update form data images and track deleted images
          setFormData((prev) => {
            const newImages = [...prev.images];
            newImages[index] = compressedImage;

            // Track the old image for deletion if it exists
            const imagesToDelete = [...(prev.imagesToDelete || [])];
            if (isOldImageFromServer) {
              const filename = oldImage.startsWith("http")
                ? oldImage.split("/").pop()
                : oldImage;
              if (!imagesToDelete.includes(filename)) {
                imagesToDelete.push(filename);
              }
            }

            return {
              ...prev,
              images: newImages,
              imagesToDelete,
            };
          });

          setErrors((prev) => ({ ...prev, images: undefined }));
        } catch (error) {
          console.error("Error compressing image:", error);
          setErrors((prev) => ({
            ...prev,
            images: "Error processing image. Please try again.",
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  
  const handleRemoveImage = async (index) => {
    try {
      const imageToRemove = formData.images[index];

      // Check if removing this image would result in less than 3 images
      // const currentValidImages = formData.images.filter(img => img);
      // if (currentValidImages.length <= 3) {
      //   enqueueSnackbar('Minimum 3 images are required. Cannot remove more images.', {
      //     variant: 'warning'
      //   });
      //   return;
      // }

      if (editProduct && imageToRemove) {
        // If it's an existing image from server (has a URL), call delete API
        if (
          typeof imageToRemove === "string" &&
          !imageToRemove.startsWith("data:image")
        ) {
          const response = await productApi.deleteProductImage(
            editProduct._id,
            imageToRemove
          );
          if (response.success) {
            enqueueSnackbar("Image deleted successfully", {
              variant: "success",
            });

            // Update form data with new image array
            setFormData((prev) => ({
              ...prev,
              images: prev.images.filter((_, i) => i !== index),
            }));

            // Update image previews
            setImagePreviews((prev) => prev.filter((_, i) => i !== index));
          }
        } else {
          // If it's a new image (base64), just remove it from state
          setFormData((prev) => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index),
          }));
          setImagePreviews((prev) => prev.filter((_, i) => i !== index));
        }
      } else {
        // If not editing or no image, just remove from state
        setFormData((prev) => ({
          ...prev,
          images: prev.images.filter((_, i) => i !== index),
        }));
        setImagePreviews((prev) => prev.filter((_, i) => i !== index));
      }
    } catch (error) {
      console.error("Error removing image:", error);
      enqueueSnackbar(error.message || "Failed to delete image", {
        variant: "error",
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setLoading(true);
      setUploadProgress(0);

      // Show progress for image processing
      const validImages = formData.images.filter((img) => img);
      if (validImages.length > 0) {
        enqueueSnackbar(`Processing ${validImages.length} images...`, {
          variant: "info",
        });
      }
      const priceNum = Number(formData.pPrice) || 0;
      const prevPriceNum = Number(formData.pPreviousPrice) || 0;
      let offerNum = Number(formData.pOffer) || 0;
      if (!offerNum && prevPriceNum > priceNum && prevPriceNum > 0) {
        offerNum = Math.round(((prevPriceNum - priceNum) / prevPriceNum) * 100);
      }
      const stockNum = Number(formData.pStock) || 0;

      const productData = {
        pName: formData.name,
        pMetaTitle: formData.pMetaTitle,
        pMetaKeywords: formData.pMetaKeywords,
        pMetaDescription: formData.pMetaDescription,
        pCanonicalUrl: formData.pCanonicalUrl,
        pUrl: formData.pUrl,
        schemaMarkup: formData.schemaMarkup,
        pBrand: formData.brand,
        pCategory: formData.category,
        pShortDescription: formData.shortDescription,
        pDescription: formData.description,
        pPrice: priceNum,
        pPreviousPrice: prevPriceNum,
        pOffer: offerNum,
        pStock: stockNum,
        pQuantity: stockNum,
        pTax: formData.tax || "5",
        pStatus: formData.status || "active",
        pSubCategory: formData.pSubCategory || "",
        pNestedSubCategory: formData.pNestedSubCategory || "",
        pReturn: formData.return,
        pReturnDays:
          formData.return === "yes" ? Number(formData.returnDays) : 0,
        pType: formData.pType || "product",
        pSku: formData.pSku || "",
        pVideo: formData.pVideo || "",
        lowStockThreshold: Number(formData.lowStockThreshold) || 10,
        pis_voucher_50: formData.pis_voucher_50 || false,
        pis_voucher_100: formData.pis_voucher_100 || false,
        freeshipping: formData.freeshipping || false,
        pRating: Number(formData.pRating) || 0,
        pReviewCount: formData.pReviewCount !== "" && !isNaN(Number(formData.pReviewCount))
          ? Number(formData.pReviewCount)
          : (Number(formData.pRating) > 0 ? 1 : 0),
        images: formData.images,
        imagesToDelete: formData.imagesToDelete,
      };

      console.log("Submitting product data:", productData); // Add logging to debug

      const response = editProduct
        ? await productApi.updateProduct(editProduct._id, productData)
        : await productApi.createProduct(productData);

      if (response.success) {
        enqueueSnackbar(
          editProduct
            ? "Product updated successfully"
            : "Product added successfully",
          { variant: "success" }
        );
        handleClose();
        fetchProducts();

        // Open variant dialog after product creation
        if (!editProduct) {
          handleVariantDialogOpen(response.product);
        }
      }
    } catch (error) {
      console.error("Error submitting product:", error);

      // Handle timeout errors specifically
      if (error.message && error.message.includes("timeout")) {
        enqueueSnackbar(
          "Upload timed out. Please try again with fewer images or check your internet connection.",
          {
            variant: "error",
            autoHideDuration: 6000,
          }
        );
      } else {
        enqueueSnackbar(error.message || "Failed to submit product", {
          variant: "error",
        });
      }
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.shortDescription.trim())
      newErrors.shortDescription = "Short description is required";
    if (!formData.description.trim())
      newErrors.description = "Full description is required";
    if (!formData.category) newErrors.category = "Category is required";
    if (formData.pPrice === "" || isNaN(Number(formData.pPrice)) || Number(formData.pPrice) < 0) {
      newErrors.pPrice = "Valid selling price is required";
    }
    if (formData.pStock === "" || isNaN(Number(formData.pStock)) || Number(formData.pStock) < 0) {
      newErrors.pStock = "Stock quantity is required";
    }

    // Validate minimum 3 images requirement
    const validImages = formData.images.filter((img) => img);
    if (!validImages || validImages.length < 3) {
      newErrors.images = "At least 3 images are required";
      enqueueSnackbar("At least 3 images are required", { variant: "warning" });
    }

    // Validate maximum 15 images requirement
    if (validImages.length > 15) {
      newErrors.images = "Maximum 15 images are allowed";
      enqueueSnackbar("Maximum 15 images are allowed", { variant: "warning" });
    }

    // Tax validation (optional field but must be valid if provided)
    if (
      formData.tax &&
      (isNaN(formData.tax) ||
        parseFloat(formData.tax) < 0 ||
        parseFloat(formData.tax) > 100)
    ) {
      newErrors.tax = "Tax must be between 0 and 100";
    }

    // Return days validation
    if (
      formData.return === "yes" &&
      (!formData.returnDays ||
        isNaN(formData.returnDays) ||
        parseInt(formData.returnDays) < 1)
    ) {
      newErrors.returnDays = "Return days must be at least 1";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleDelete = async (id) => {
    try {
      const response = await productApi.deleteProduct(id);
      if (response.success) {
        enqueueSnackbar(
          response.message || "Product and its variants deleted successfully",
          {
            variant: "success",
            autoHideDuration: 3000,
          }
        );
        fetchProducts(); // Refresh the products list
      } else {
        throw new Error(response.message || "Failed to delete product");
      }
    } catch (error) {
      console.error("Error deleting product:", error);
      enqueueSnackbar(
        error.message || "Failed to delete product and its variants",
        {
          variant: "error",
          autoHideDuration: 3000,
        }
      );
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "success";
      case "inactive":
        return "error";
      case "out_of_stock":
        return "warning";
      default:
        return "default";
    }
  };

  const getFinalPrice = (price, offer, tax) => {
    const discountedPrice = price - price * (offer / 100);
    const finalPrice = discountedPrice + discountedPrice * (tax / 100);
    return finalPrice.toFixed(2);
  };

  const compressImage = (base64String) => {
    // If it's not a base64 image, return as is
    if (!base64String?.startsWith("data:image")) {
      return base64String;
    }

    // Create temporary image for compression
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64String;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 600; // Reduced from 800 to 600 for better compression
        const MAX_HEIGHT = 600;

        let width = img.width;
        let height = img.height;

        // Calculate new dimensions
        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        // Compress to JPEG with 0.6 quality for better compression
        resolve(canvas.toDataURL("image/jpeg", 0.6));
      };
    });
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === "category") {
      if (value === "add_new_category") {
        setCategoryDialog(true);
        return;
      }
      setFormData((prev) => ({
        ...prev,
        category: value,
        pSubCategory: "", // Reset subcategory when category changes
        pNestedSubCategory: "", // Reset nested subcategory
      }));
      if (value) {
        fetchSubcategories(value);
      } else {
        setSubcategories([]);
        setNestedSubCategories([]); // Clear nested subcategories
      }
      return;
    }

    // Handle subcategory selection
    if (name === "pSubCategory") {
      setFormData((prev) => ({
        ...prev,
        pSubCategory: value,
        pNestedSubCategory: "", // Reset nested subcategory when subcategory changes
      }));

      // Fetch nested subcategories when a subcategory is selected
      if (value) {
        const category = categories.find(
          (cat) => cat.cName === formData.category
        );
        if (category) {
          const subcategory = category.subCategories?.find(
            (sub) => sub.name === value
          );
          if (subcategory) {
            fetchNestedSubCategories(category._id, subcategory._id);
                        }
                      }
                    } else {
                      setNestedSubCategories([]);
                    }
      return;
    }

    // Handle nested subcategory selection
    if (name === "pNestedSubCategory") {
      setFormData((prev) => ({
        ...prev,
        pNestedSubCategory: value,
      }));
      return;
    }

    // Auto-calculate offer when price or previousPrice change
    if (name === "pPrice" || name === "pPreviousPrice") {
      const nextPrice = name === "pPrice" ? value : formData.pPrice;
      const nextPrevPrice = name === "pPreviousPrice" ? value : formData.pPreviousPrice;
      const priceNum = Number(nextPrice);
      const prevPriceNum = Number(nextPrevPrice);
      let calculatedOffer = formData.pOffer;
      if (prevPriceNum > 0 && priceNum > 0 && prevPriceNum > priceNum) {
        calculatedOffer = String(Math.round(((prevPriceNum - priceNum) / prevPriceNum) * 100));
      }
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        pOffer: calculatedOffer,
      }));
      return;
    }

    // Handle numeric fields
    if (["tax"].includes(name)) {
      const numValue = value === "" ? "" : Number(value);
      if (!isNaN(numValue)) {
        setFormData((prev) => ({
          ...prev,
          [name]: value,
        }));
      }
      return;
    }

    // Handle checkbox inputs
    if (type === "checkbox") {
      setFormData((prev) => ({
        ...prev,
        [name]: checked,
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCategoryImageUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5000000) {
        setCategoryErrors((prev) => ({
          ...prev,
          image: "Image size should be less than 5MB",
        }));
        return;
      }

      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressedImage = await compressImage(reader.result);
          setCategoryPreviewImage(compressedImage);
          setNewCategory((prev) => ({
            ...prev,
            image: compressedImage,
          }));
          setCategoryErrors((prev) => ({ ...prev, image: undefined }));
        } catch (error) {
          console.error("Error processing category image:", error);
          setCategoryErrors((prev) => ({
            ...prev,
            image: "Error processing image. Please try again.",
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const validateCategoryForm = () => {
    const errors = {};
    if (!newCategory.name.trim()) errors.name = "Category name is required";
    setCategoryErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddNewCategory = async () => {
    if (!validateCategoryForm()) return;

    try {
      setLoading(true);

      if (formData.category && formData.pSubCategory) {
        // Creating a nested subcategory
        const parentCategory = categories.find(
          (cat) => cat.cName === formData.category
        );
        if (!parentCategory) {
          throw new Error("Parent category not found");
        }

        const subcategory = parentCategory.subCategories.find(
          (sub) => sub.name === formData.pSubCategory
        );
        if (!subcategory) {
          throw new Error("Parent subcategory not found");
        }

        const response = await categoryApi.createNestedSubCategory(
          parentCategory._id,
          subcategory._id,
          {
            name: newCategory.name,
            description: newCategory.description,
            status: newCategory.status,
            image: newCategory.image,
          }
        );

        if (response.success) {
          enqueueSnackbar("Nested subcategory added successfully", {
            variant: "success",
          });
          await fetchNestedSubCategories(parentCategory._id, subcategory._id);
        }
      } else if (formData.category) {
        // Creating a subcategory
        const parentCategory = categories.find(
          (cat) => cat.cName === formData.category
        );
        if (!parentCategory) {
          throw new Error("Parent category not found");
        }

        const response = await categoryApi.createSubCategory(
          parentCategory._id,
          {
            name: newCategory.name,
            description: newCategory.description,
            status: newCategory.status,
            image: newCategory.image,
          }
        );

        if (response.success) {
          enqueueSnackbar("Subcategory added successfully", {
            variant: "success",
          });
          await fetchSubcategories(formData.category);
        }
      } else {
        // Creating a main category
        const response = await categoryApi.createCategory(newCategory);

        if (response.success) {
          enqueueSnackbar("Category added successfully", {
            variant: "success",
          });
          await fetchCategories();
          setFormData((prev) => ({
            ...prev,
            category: newCategory.name,
          }));
        }
      }

      // Reset form
      setCategoryDialog(false);
      setNewCategory({
        name: "",
        description: "",
        image: "",
        status: "active",
      });
      setCategoryPreviewImage("");
      setCategoryErrors({});
    } catch (error) {
      console.error("Error adding category:", error);
      enqueueSnackbar(error.message || "Failed to add category", {
        variant: "error",
      });
      setCategoryErrors((prev) => ({
        ...prev,
        submit: "Failed to add category. Please try again.",
      }));
    } finally {
      setLoading(false);
    }
  };

  // Add CSS for proper image display
  const styles = {
    productImage: {
      width: "60px",
      height: "60px",
      objectFit: "cover",
      borderRadius: "4px",
      border: "1px solid #eee",
    },
    productImages: {
      display: "flex",
      gap: "8px",
      alignItems: "center",
    },
  };

  const handleImageClick = (images) => {
    setSelectedImages(images);
    setCurrentImageIndex(0);
    setImagePreviewDialog(true);
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % selectedImages.length);
  };

  const handlePrevImage = () => {
    setCurrentImageIndex(
      (prev) => (prev - 1 + selectedImages.length) % selectedImages.length
    );
  };

  // Add function to calculate total stock
  const calculateTotalStock = (variants) => {
    return variants.reduce(
      (total, variant) => total + (parseInt(variant.stock) || 0),
      0
    );
  };

  // Add function to count low stock items
  const getLowStockCount = () => {
    return products.filter((product) => product.pQuantity <= 10).length;
  };

  // Add function to handle stock update
  const handleAddStock = (product) => {
    setSelectedProduct(product);
    setStockToAdd("");
    setStockError("");
    setStockDialogOpen(true);
  };

  // Add function to save new stock
  const handleStockSubmit = async () => {
    if (!stockToAdd || isNaN(stockToAdd) || parseInt(stockToAdd) <= 0) {
      setStockError("Please enter a valid positive number");
      return;
    }

    try {
      const stockToAddNum = parseInt(stockToAdd);
      const currentStock = parseInt(selectedProduct.pStock ?? selectedProduct.pQuantity ?? 0);
      const newStock = currentStock + stockToAddNum;

      await productApi.updateStock(selectedProduct._id, newStock);

      setProducts((prevProducts) =>
        prevProducts.map((p) => {
          if (p._id === selectedProduct._id) {
            return {
              ...p,
              pQuantity: newStock,
              pStock: newStock,
            };
          }
          return p;
        })
      );

      enqueueSnackbar(`Stock for "${selectedProduct.pName}" updated to ${newStock}`, {
        variant: "success",
      });
      setStockDialogOpen(false);
      setSelectedProduct(null);
      setStockToAdd("");
    } catch (error) {
      setStockError(error.message || "Failed to update stock in inventory");
    }
  };

  const handleExportToExcel = () => {
    // Prepare the data for export
    const exportData = products.map((product) => ({
      ID: product._id,
      "Product Name": product.pName,
      "Short Description": product.pShortDescription,
      Description: product.pDescription,
      Category: product.pCategory,
      Subcategory: product.pSubCategory || "-",
      "Nested Subcategory": product.pNestedSubCategory || "-",
      Brand: product.pBrand,
      Price: product.pPrice,
      Stock: product.pStock,
      Quantity: product.pQuantity,
      variants: product.variants ? product.variants.length : 0,
      pis_voucher_100: product.pis_voucher_100 ? "Yes" : "No",
      pis_voucher_50: product.pis_voucher_50 ? "Yes" : "No",
      Tax: product.pTax + "%",
      Status: product.pStatus,
      "Created At": new Date(product.createdAt).toLocaleDateString(),
    }));

    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(exportData);

    // Create workbook
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");

    // Generate Excel file and trigger download
    XLSX.writeFile(
      wb,
      `products_list_${new Date()
        .toLocaleDateString()
        .replace(/\//g, "-")}.xlsx`
    );
  };

  // Add a clear filter function
  const handleClearFilter = () => {
    setCategoryFilter("");
    setSearchQuery("");
  };

  const handleProductSubmit = async (formData) => {
    try {
      // Make sure the nested subcategory ID is included in the form data
      const productData = new FormData();
      // ... other form fields ...
      if (formData.nestedSubCategory) {
        productData.append(
          "pNestedSubCategory",
          formData.nestedSubCategory._id
        );
      }
      // ... submit product ...
    } catch (error) {
      console.error("Error creating product:", error);
    }
  };

  const handleDeleteClick = (product) => {
    if (!canDelete(PERMISSIONS.PRODUCTS)) {
      enqueueSnackbar("You do not have permission to delete products", {
        variant: "error",
      });
      return;
    }
    setProductToDelete(product);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (productToDelete) {
      try {
        setDeleteLoading(true);
        await handleDelete(productToDelete._id);
      } catch (error) {
        console.error("Error deleting product:", error);
        enqueueSnackbar(
          error.message || "Failed to delete product and its variants",
          {
            variant: "error",
            autoHideDuration: 3000,
          }
        );
      } finally {
        setDeleteLoading(false);
        setDeleteConfirmOpen(false);
        setProductToDelete(null);
      }
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirmOpen(false);
    setProductToDelete(null);
  };

  // Handle type change
  const handleTypeChange = (event) => {
    const selectedType = event.target.value;
    setType(selectedType);
    setOptions(typeOptions[selectedType] || []);
  };

  // Add this function to handle variant dialog open
  const handleVariantDialogOpen = (product) => {
    setSelectedProductForVariant(product);
    setVariantDialogOpen(true);
    // Reset form data when opening dialog
    setVariantFormData({
      attributes: [{ type: "size", value: [] }],
      stock: "",
      price: "",
      previousPrice: "",
      offer: "",
      status: "active",
      pvCanonicalUrl: "",
      pvSchemaMarkup: "",
      isDefault: false,
      min: 1,
    });
    fetchProductVariants(product._id);
  };

  // Add function to add new attribute field
  const handleAddAttribute = () => {
    setVariantFormData((prev) => ({
      ...prev,
      attributes: [...prev.attributes, { type: "size", value: [] }],
    }));
  };

  // Add function to remove attribute field
  const handleRemoveAttribute = (index) => {
    if (variantFormData.attributes.length > 1) {
      setVariantFormData((prev) => ({
        ...prev,
        attributes: prev.attributes.filter((_, i) => i !== index),
      }));
    }
  };

  // Add function to update attribute
  const handleAttributeChange = (index, field, value) => {
    setVariantFormData((prev) => {
      const newAttributes = [...prev.attributes];
      newAttributes[index] = {
        ...newAttributes[index],
        [field]: value,
      };
      // Reset value when type changes
      if (field === "type") {
        newAttributes[index].value = value === "size" ? [] : "";
      }
      return {
        ...prev,
        attributes: newAttributes,
      };
    });
  };

  // Helper function to determine variant type from attributes
  const getVariantTypeFromAttributes = (attributes) => {
    if (attributes?.size) return "size";
    if (attributes?.color) return "color";
    if (attributes?.weight) return "weight";
    if (attributes?.hex) return "hex";
    return "size"; // default
  };

  // Helper function to get variant value from attributes
  const getVariantValueFromAttributes = (attributes) => {
    if (!attributes) return "";
    const values = [];
    if (attributes.size) values.push(`Size: ${attributes.size}`);
    if (attributes.color) values.push(`Color: ${attributes.color}`);
    if (attributes.weight) values.push(`Weight: ${attributes.weight}`);
    if (attributes.hex) values.push(`Hex: ${attributes.hex}`);
    return values.length > 0 ? values.join(", ") : "";
  };

  // Helper function to get variant display value (just the values, no labels)
  const getVariantDisplayValue = (attributes) => {
    if (!attributes) return "-";
    const values = [];
    if (attributes.size) values.push(attributes.size);
    if (attributes.color) values.push(attributes.color);
    if (attributes.weight) values.push(attributes.weight);
    if (attributes.hex) values.push(attributes.hex);
    return values.length > 0 ? values.join(" / ") : "-";
  };

  // Helper function to get variant type display (all types used)
  const getVariantTypeDisplay = (attributes) => {
    if (!attributes) return "-";
    const types = [];
    if (attributes.size) types.push("Size");
    if (attributes.color) types.push("Color");
    if (attributes.weight) types.push("Weight");
    if (attributes.hex) types.push("Hex");
    return types.length > 0 ? types.join(" + ") : "-";
  };

  // Update the fetchProductVariants function with loading state, sorting, and better error handling
  const fetchProductVariants = async (productId) => {
    try {
      setVariantLoading(true);
      const response = await variantApi.getProductVariants(productId);
      if (response.success) {
        // Sort variants ascending (by size, then color, then weight)
        const sortVariantsAscending = (variantList = []) => {
          const getSortKey = (v) => {
            const attrs = v?.attributes || {};
            const size = (attrs.size || v.size || "").toString();
            const color = (attrs.color || v.color || "").toString();
            const weight = (attrs.weight || v.weight || "").toString();
            const hex = (attrs.hex || v.hex || "").toString();
            return `${size}||${color}||${weight}||${hex}`;
          };

          return [...variantList].sort((a, b) => {
            const keyA = getSortKey(a).toLowerCase();
            const keyB = getSortKey(b).toLowerCase();
            if (keyA < keyB) return -1;
            if (keyA > keyB) return 1;
            return 0;
          });
        };

        const sortedVariants = sortVariantsAscending(response.variants || []);
        setVariants(sortedVariants);
        // Set the product's variant type based on existing variants
        if (sortedVariants && sortedVariants.length > 0) {
          const firstVariantType = getVariantTypeFromAttributes(
            sortedVariants[0].attributes
          );
          setProductVariantType(firstVariantType);
          // Don't lock the form if variants exist - allow combinations
        } else {
          setProductVariantType(null);
        }
      } else {
        setVariants([]);
        setProductVariantType(null);
        enqueueSnackbar(response.message || "Failed to fetch variants", {
          variant: "error",
        });
      }
    } catch (error) {
      console.error("Error fetching variants:", error);
      setVariants([]);
      setProductVariantType(null);
      enqueueSnackbar(error.message || "Failed to fetch variants", {
        variant: "error",
      });
    } finally {
      setVariantLoading(false);
    }
  };

  // Add this function to handle variant form submission
  const handleVariantSubmit = async (e) => {
    e.preventDefault();
    try {
      setAddVariantLoading(true);

      // Build attributes object from attributes array (supporting multiple sizes)
      const baseAttributes = {};
      let hasValidAttribute = false;
      let selectedSizes = [];

      variantFormData.attributes.forEach((attr) => {
        if (attr.type === "size") {
          const sizes = Array.isArray(attr.value)
            ? attr.value.filter((s) => s && String(s).trim() !== "")
            : (attr.value && String(attr.value).trim() !== "" ? [String(attr.value).trim()] : []);
          if (sizes.length > 0) {
            hasValidAttribute = true;
            selectedSizes = sizes;
          }
        } else if (attr.value && String(attr.value).trim() !== "") {
          hasValidAttribute = true;
          if (attr.type === "color") baseAttributes.color = String(attr.value).trim();
          else if (attr.type === "weight") baseAttributes.weight = String(attr.value).trim();
          else if (attr.type === "hex") baseAttributes.hex = String(attr.value).trim();
        }
      });

      // Validate that we have at least one attribute with a value
      if (!hasValidAttribute) {
        enqueueSnackbar("Please select at least one size or attribute value", {
          variant: "error",
        });
        setAddVariantLoading(false);
        return;
      }

      // Validate that each attribute type is used only once
      const usedTypes = variantFormData.attributes
        .filter((attr) =>
          Array.isArray(attr.value)
            ? attr.value.length > 0
            : Boolean(attr.value && String(attr.value).trim() !== "")
        )
        .map((attr) => attr.type);
      const uniqueTypes = [...new Set(usedTypes)];
      if (usedTypes.length !== uniqueTypes.length) {
        enqueueSnackbar("Each attribute type (size, color, weight, hex) can only be used once", {
          variant: "error",
        });
        setAddVariantLoading(false);
        return;
      }

      const mrp = Number(variantFormData.previousPrice) || 0;
      const offerPrice = Number(variantFormData.price) || mrp;
      const calculatedOffer = mrp > offerPrice ? Number((((mrp - offerPrice) / mrp) * 100).toFixed(2)) : 0;
      const offerPercent = Number(variantFormData.offer) || calculatedOffer;

      // Generate variant payloads (multi-size bulk creation)
      let variantsToCreate = [];
      if (selectedSizes.length > 0) {
        variantsToCreate = selectedSizes.map((sz, idx) => ({
          productId: selectedProductForVariant._id,
          attributes: {
            ...baseAttributes,
            size: sz,
          },
          stock: Number(variantFormData.stock),
          price: offerPrice,
          previousPrice: mrp,
          offer: offerPercent,
          status: variantFormData.status || "active",
          pvCanonicalUrl: variantFormData.pvCanonicalUrl || "",
          pvSchemaMarkup: variantFormData.pvSchemaMarkup || "",
          isDefault: idx === 0 && Boolean(variantFormData.isDefault),
          ...(variantFormData.min && variantFormData.min !== "" ? { min: Number(variantFormData.min) } : {}),
        }));
      } else {
        variantsToCreate = [
          {
            productId: selectedProductForVariant._id,
            attributes: baseAttributes,
            stock: Number(variantFormData.stock),
            price: offerPrice,
            previousPrice: mrp,
            offer: offerPercent,
            status: variantFormData.status || "active",
            pvCanonicalUrl: variantFormData.pvCanonicalUrl || "",
            pvSchemaMarkup: variantFormData.pvSchemaMarkup || "",
            isDefault: Boolean(variantFormData.isDefault),
            ...(variantFormData.min && variantFormData.min !== "" ? { min: Number(variantFormData.min) } : {}),
          },
        ];
      }

      console.log("Variant data being sent:", variantsToCreate);

      const response = await variantApi.createProductVariants(variantsToCreate);
      if (response.success) {
        const successMsg =
          variantsToCreate.length > 1
            ? `${variantsToCreate.length} variants added successfully (${selectedSizes.join(", ")})`
            : "Variant added successfully";
        enqueueSnackbar(successMsg, { variant: "success" });
        fetchProductVariants(selectedProductForVariant._id);
        setVariantFormData({
          attributes: [{ type: productVariantType || "size", value: [] }],
          stock: "",
          price: "",
          previousPrice: "",
          offer: "",
          pvSchemaMarkup: "",
          pvCanonicalUrl: "",
          status: "active",
          isDefault: false,
          min: 1,
        });
      }
    } catch (error) {
      console.error("Error creating variant:", error);
      enqueueSnackbar(error.message || "Failed to create variant", {
        variant: "error",
      });
    } finally {
      setAddVariantLoading(false);
    }
  };

  // Add this function to handle variant deletion
  const handleDeleteVariant = async (variantId) => {
    try {
      const response = await variantApi.deleteProductVariant(variantId);
      if (response.success) {
        enqueueSnackbar("Variant deleted successfully", { variant: "success" });
        fetchProductVariants(selectedProductForVariant._id);
      }
    } catch (error) {
      console.error("Error deleting variant:", error);
      enqueueSnackbar(error.message || "Failed to delete variant", {
        variant: "error",
      });
    }
  };

  const handleVariantStockDialogOpen = (variant) => {
    setSelectedVariant(variant);
    setStockToAdd("");
    setStockError("");
    setVariantStockDialog(true);
  };

  const handleVariantStockSubmit = async () => {
    if (!stockToAdd || isNaN(stockToAdd) || parseInt(stockToAdd) <= 0) {
      setStockError("Please enter a valid positive number");
      return;
    }

    try {
      const response = await variantApi.updateProductVariant(
        selectedVariant._id,
        {
          stock: parseInt(selectedVariant.stock) + parseInt(stockToAdd),
          totalStock:
            parseInt(selectedVariant.totalStock) + parseInt(stockToAdd),
        }
      );

      if (response.success) {
        enqueueSnackbar("Stock updated successfully", { variant: "success" });
        fetchProductVariants(selectedProductForVariant._id);
        setVariantStockDialog(false);
        setSelectedVariant(null);
        setStockToAdd("");
      }
    } catch (error) {
      console.error("Error updating variant stock:", error);
      enqueueSnackbar(error.message || "Failed to update stock", {
        variant: "error",
      });
    }
  };

  // Add this function to handle variant edit dialog open
  const handleEditVariantOpen = (variant) => {
    setEditVariantData(variant);
    
    // Convert attributes object to array format
    const attributesArray = [];
    if (variant.attributes) {
      if (variant.attributes.size) {
        attributesArray.push({ type: "size", value: variant.attributes.size });
      }
      if (variant.attributes.color) {
        attributesArray.push({ type: "color", value: variant.attributes.color });
      }
      if (variant.attributes.weight) {
        attributesArray.push({ type: "weight", value: variant.attributes.weight });
      }
      if (variant.attributes.hex) {
        attributesArray.push({ type: "hex", value: variant.attributes.hex });
      }
    }
    
    // If no attributes found, add default
    if (attributesArray.length === 0) {
      attributesArray.push({ type: "size", value: "" });
    }
    
    setVariantFormData({
      attributes: attributesArray,
      stock: variant.stock || "",
      price: variant.price || "",
      previousPrice: variant.previousPrice || variant.price || "",
      offer: variant.offer || "",
      status: variant.status || "active",
      isDefault: variant.isDefault || false,
      min: variant.min || 1,
      pvCanonicalUrl: variant.pvCanonicalUrl || "",
      pvSchemaMarkup: variant.pvSchemaMarkup || "",
    });
    setEditVariantDialog(true);
  };

  // Add this function to handle variant edit submission
  const handleEditVariantSubmit = async (e) => {
    e.preventDefault();

    // Validate all required fields
    const errors = {};
    const hasValidAttribute = variantFormData.attributes.some(
      (attr) => attr.value && attr.value.trim() !== ""
    );
    if (!hasValidAttribute) {
      errors.attributes = "At least one attribute value is required";
    }
    
    // Validate that each attribute type is used only once
    const usedTypes = variantFormData.attributes
      .filter((attr) => attr.value && attr.value.trim() !== "")
      .map((attr) => attr.type);
    const uniqueTypes = [...new Set(usedTypes)];
    if (usedTypes.length !== uniqueTypes.length) {
      errors.attributes = "Each attribute type (size, color, weight, hex) can only be used once";
    }
    if (!variantFormData.stock || parseInt(variantFormData.stock) < 0) {
      errors.stock = "Valid stock value is required";
    }
    if (
      variantFormData.price !== "" &&
      variantFormData.price !== null &&
      typeof variantFormData.price !== "undefined" &&
      parseFloat(variantFormData.price) < 0
    ) {
      errors.price = "Valid price value is required";
    }
    if (
      variantFormData.previousPrice &&
      variantFormData.price &&
      parseFloat(variantFormData.previousPrice) < parseFloat(variantFormData.price)
    ) {
      errors.previousPrice =
        "MRP price must be greater than or equal to Offer price";
    }

    // If there are validation errors, show them and stop submission
    if (Object.keys(errors).length > 0) {
      setVariantErrors(errors);
      return;
    }

    try {
      // Build attributes object from attributes array
      const attributes = {};
      variantFormData.attributes.forEach((attr) => {
        if (attr.value && attr.value.trim() !== "") {
          if (attr.type === "size") {
            attributes.size = attr.value;
          } else if (attr.type === "color") {
            attributes.color = attr.value;
          } else if (attr.type === "weight") {
            attributes.weight = attr.value;
          } else if (attr.type === "hex") {
            attributes.hex = attr.value;
          }
        }
      });

      const mrp = Number(variantFormData.previousPrice) || 0;
      const offerPrice = Number(variantFormData.price) || mrp;
      const calculatedOffer = mrp > offerPrice ? Number((((mrp - offerPrice) / mrp) * 100).toFixed(2)) : 0;
      const offerPercent = Number(variantFormData.offer) || calculatedOffer;

      const updatedData = {
        attributes,
        stock: Number(variantFormData.stock),
        price: offerPrice,
        previousPrice: mrp,
        offer: offerPercent,
        status: variantFormData.status || "active",
        isDefault: variantFormData.isDefault || false,
        pvCanonicalUrl: variantFormData.pvCanonicalUrl || "",  
        pvSchemaMarkup: variantFormData.pvSchemaMarkup || "",
      };

      // Add optional fields only if they have values
      if (variantFormData.min && variantFormData.min !== "") {
        updatedData.min = Number(variantFormData.min);
      }

      const response = await variantApi.updateProductVariant(
        editVariantData._id,
        updatedData
      );
      if (response.success) {
        enqueueSnackbar("Variant updated successfully", { variant: "success" });
        fetchProductVariants(selectedProductForVariant._id);
        setEditVariantDialog(false);
        setEditVariantData(null);
        setVariantFormData({
          attributes: [{ type: productVariantType || "size", value: "" }],
          stock: "",
          price: "",
          previousPrice: "",
          offer: "",
          pvSchemaMarkup: "",
          pvCanonicalUrl: "",
          status: "active",
          isDefault: false,
          min: 1,
        });
      }
    } catch (error) {
      console.error("Error updating variant:", error);
      enqueueSnackbar(error.message || "Failed to update variant", {
        variant: "error",
      });
    }
  };

  // Update the delete variant function to open confirmation dialog
  const handleVariantDeleteClick = (variant) => {
    setVariantToDelete(variant);
    setDeleteVariantConfirmOpen(true);
  };

  // Add function to confirm variant deletion
  const handleConfirmDeleteVariant = async () => {
    if (variantToDelete) {
      try {
        setDeleteVariantLoading(true);
        const response = await variantApi.deleteProductVariant(
          variantToDelete._id
        );
        if (response.success) {
          enqueueSnackbar("Variant deleted successfully", {
            variant: "success",
          });
          fetchProductVariants(selectedProductForVariant._id);
        }
      } catch (error) {
        console.error("Error deleting variant:", error);
        enqueueSnackbar(error.message || "Failed to delete variant", {
          variant: "error",
        });
      } finally {
        setDeleteVariantLoading(false);
        setDeleteVariantConfirmOpen(false);
        setVariantToDelete(null);
      }
    }
  };

  // Add function to cancel variant deletion
  const handleCancelDeleteVariant = () => {
    setDeleteVariantConfirmOpen(false);
    setVariantToDelete(null);
  };

  // Add this function to calculate offer percentage from price and previous price
  const calculateOfferPercentage = (price, previousPrice) => {
    if (
      !previousPrice ||
      previousPrice <= 0 ||
      !price ||
      price <= 0 ||
      previousPrice <= price
    ) {
      return 0;
    }
    return Math.round(((previousPrice - price) / previousPrice) * 100);
  };

  // Update the useEffect hooks to handle the case where there's no previous price
  useEffect(() => {
    // Calculate offer when price or previousPrice changes for new variants
    if (
      !variantFormData.previousPrice ||
      parseFloat(variantFormData.previousPrice) <= 0
    ) {
      // If no previous price or invalid previous price, set offer to 0
      setVariantFormData((prev) => ({
        ...prev,
        offer: "0",
      }));
    } else if (
      variantFormData.price &&
      parseFloat(variantFormData.previousPrice) >
        parseFloat(variantFormData.price)
    ) {
      // Calculate offer only when previous price is greater than current price
      const prevPrice = parseFloat(variantFormData.previousPrice);
      const currentPrice = parseFloat(variantFormData.price);
      const calculatedOffer = calculateOfferPercentage(currentPrice, prevPrice);
      setVariantFormData((prev) => ({
        ...prev,
        offer: calculatedOffer.toString(),
      }));
    } else {
      // If previous price exists but isn't greater than current price, set offer to 0
      setVariantFormData((prev) => ({
        ...prev,
        offer: "0",
      }));
    }
  }, [variantFormData.price, variantFormData.previousPrice]);

  // Update the edit variant useEffect similarly
  useEffect(() => {
    if (editVariantData) {
      if (
        !variantFormData.previousPrice ||
        parseFloat(variantFormData.previousPrice) <= 0
      ) {
        // If no previous price or invalid previous price, set offer to 0
        setVariantFormData((prev) => ({
          ...prev,
          offer: "0",
        }));
      } else if (
        variantFormData.price &&
        parseFloat(variantFormData.previousPrice) >
          parseFloat(variantFormData.price)
      ) {
        // Calculate offer only when previous price is greater than current price
        const prevPrice = parseFloat(variantFormData.previousPrice);
        const currentPrice = parseFloat(variantFormData.price);
        const calculatedOffer = calculateOfferPercentage(
          currentPrice,
          prevPrice
        );
        setVariantFormData((prev) => ({
          ...prev,
          offer: calculatedOffer.toString(),
        }));
      } else {
        // If previous price exists but isn't greater than current price, set offer to 0
        setVariantFormData((prev) => ({
          ...prev,
          offer: "0",
        }));
      }
    }
  }, [editVariantData, variantFormData.price, variantFormData.previousPrice]);

  return (
    <Box className="admin-page-container">
      <AdminPageHeader
        title="Products Catalog"
        subtitle="Manage luxury pure silk sarees, bridal collections, product codes, and inventory"
        icon={InventoryIcon}
        badges={[
          { label: 'Total Products', count: totalProductsCount },
          { label: 'Active', count: activeCount, color: 'success' },
          { label: 'Low Stock', count: lowStockCount, color: 'warning' },
          { label: 'Out of Stock', count: outOfStockCount, color: 'error' }
        ]}
        onExport={handleExportToExcel}
        exportLabel="Export to Excel"
        onPrimaryAction={() => handleOpen()}
        primaryActionLabel="Add Product"
        primaryActionIcon={AddIcon}
      />

      <AdminTableToolbar
        searchPlaceholder="Search products by title, product code, category, brand, or description..."
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(0);
        }}
        filters={[
          {
            id: 'status',
            label: 'Status / Stock',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All Statuses', value: 'all' },
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
              { label: 'Low Stock', value: 'low_stock' },
              { label: 'Out of Stock', value: 'out_of_stock' }
            ]
          },
          {
            id: 'category',
            label: 'Category',
            value: categoryFilter,
            onChange: (val) => {
              setCategoryFilter(val);
              setPage(0);
            },
            options: categoryFilterOptions
          },
          {
            id: 'type',
            label: 'Product Type',
            value: typeFilter,
            onChange: (val) => {
              setTypeFilter(val);
              setPage(0);
            },
            options: [
              { label: 'All Types', value: 'all' },
              { label: 'Standard Product', value: 'product' },
              { label: 'Combo Pack', value: 'combo' }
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
            { label: 'All', value: 'all', count: totalProductsCount },
            { label: 'Active', value: 'active', count: activeCount, color: 'success' },
            { label: 'Low Stock', value: 'low_stock', count: lowStockCount, color: 'warning' },
            { label: 'Out of Stock', value: 'out_of_stock', count: outOfStockCount, color: 'error' }
          ]
        }}
        totalCount={totalProductsCount}
        filteredCount={totalProducts}
        onResetFilters={handleResetFilters}
      />

      <Paper className="admin-table-paper">
        <TableContainer>
          <Table>
            <TableHead className="admin-table-head">
              <TableRow>
                <TableCell className="admin-table-th" width="25%">Product Details</TableCell>
                <TableCell className="admin-table-th" width="15%">Images</TableCell>
                <TableCell className="admin-table-th" width="15%">Category Info</TableCell>
                <TableCell className="admin-table-th" width="10%">Type</TableCell>
                <TableCell className="admin-table-th" width="10%">Status</TableCell>
                <TableCell className="admin-table-th" width="25%" align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <CircularProgress sx={{ color: '#6D1734' }} />
                  </TableCell>
                </TableRow>
              ) : products.length === 0 ? (
                <AdminTableEmptyState
                  colSpan={6}
                  title="No products found"
                  subtitle="No products match your search or filter criteria."
                  onReset={handleResetFilters}
                />
              ) : (
                products.map((product) => (
                  <TableRow key={product._id} className="admin-table-row" hover>
                    <TableCell className="admin-table-cell">
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 1,
                        }}
                      >
                        <Typography
                          variant="subtitle1"
                          sx={{ fontWeight: 600, color: "#2C1810" }}
                        >
                          {product.pName}
                        </Typography>
                        {product.pSku && (
                          <Typography variant="caption" className="font-number" sx={{ color: "#6D1734", fontWeight: 700, bgcolor: "#FDF8F0", px: 1, py: 0.3, borderRadius: 1, border: "1px solid #E5D5C5", display: "inline-block", width: "fit-content" }}>
                            Product Code: {product.pSku}
                          </Typography>
                        )}
                        <Typography variant="body2" sx={{ color: "#800020", fontWeight: 700 }} className="font-number">
                          Price: ₹{product.pPrice ?? 0}
                          {Number(product.pPreviousPrice) > Number(product.pPrice) && (
                            <span style={{ textDecoration: 'line-through', color: '#888', marginLeft: 8, fontSize: '0.85em', fontWeight: 400 }}>
                              ₹{product.pPreviousPrice}
                            </span>
                          )}
                          {Number(product.pOffer) > 0 && (
                            <span style={{ color: '#2e7d32', marginLeft: 6, fontSize: '0.85em', fontWeight: 600 }}>
                              ({product.pOffer}% off)
                            </span>
                          )}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" className="font-number">
                          Stock: <strong>{product.pStock ?? product.pQuantity ?? 0} pcs</strong>
                        </Typography>
                        {(product.pStock ?? product.pQuantity ?? 0) <= (product.lowStockThreshold || 10) && (
                          <Chip
                            label={`Low Stock (≤ ${product.lowStockThreshold || 10})`}
                            color="error"
                            size="small"
                            className="font-number"
                            sx={{ width: "fit-content", fontWeight: 600, fontSize: "0.7rem", height: 20 }}
                          />
                        )}
                        <Typography variant="body2" color="text.secondary">
                          Brand: {product.pBrand}
                        </Typography>
                      </Box>
                    </TableCell>

                    <TableCell className="admin-table-cell">
                      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                        {(product.pImage || [])
                          .slice(0, 5)
                          .map((image, index) => (
                            <Box
                              key={index}
                              sx={{
                                position: "relative",
                                width: 50,
                                height: 50,
                                cursor: "pointer",
                              }}
                            >
                              <img
                                src={image}
                                alt={`${product.pName} - ${index + 1}`}
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                  borderRadius: "4px",
                                }}
                                onClick={() => handleImageClick(product.pImage)}
                                onError={(e) => {
                                  e.target.src =
                                    "https://via.placeholder.com/50?text=No+Image";
                                }}
                              />
                              {index === 4 && product.pImage.length > 5 && (
                                <Box
                                  sx={{
                                    position: "absolute",
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    bgcolor: "rgba(0,0,0,0.5)",
                                    color: "white",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    borderRadius: "4px",
                                    fontSize: "10px",
                                  }}
                                >
                                  +{product.pImage.length - 5}
                                </Box>
                              )}
                            </Box>
                          ))}
                      </Box>
                    </TableCell>

                    <TableCell className="admin-table-cell">
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 1,
                        }}
                      >
                        <Chip
                          label={product.pCategory}
                          color="primary"
                          size="small"
                          sx={{ fontWeight: 600 }}
                        />
                        {product.pSubCategory && (
                          <Chip
                            label={product.pSubCategory}
                            variant="outlined"
                            size="small"
                            sx={{ borderColor: '#EDE2D2' }}
                          />
                        )}
                        {product.pNestedSubCategory && (
                          <Chip
                            label={product.pNestedSubCategory}
                            variant="outlined"
                            size="small"
                            color="secondary"
                          />
                        )}
                      </Box>
                    </TableCell>

                    <TableCell className="admin-table-cell">
                      <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                        {product.pType || "product"}
                      </Typography>
                    </TableCell>

                    <TableCell className="admin-table-cell">
                      <Chip
                        label={product.pStatus ? (product.pStatus.charAt(0).toUpperCase() + product.pStatus.slice(1)) : 'Active'}
                        color={getStatusColor(product.pStatus)}
                        size="small"
                        sx={{
                          fontWeight: 600,
                          ...(product.pStatus === 'active' ? {
                            backgroundColor: '#e6f4ea',
                            color: '#1e4620',
                            border: '1px solid #b7e1cd'
                          } : {})
                        }}
                      />
                    </TableCell>

                    <TableCell className="admin-table-cell" align="right">
                      <Stack direction="row" spacing={1} alignItems="center" justifyContent="flex-end">
                        <Tooltip title="Edit Product">
                          <span>
                            <IconButton
                              onClick={() => handleOpen(product)}
                              color="primary"
                              size="small"
                              disabled={!canWrite(PERMISSIONS.PRODUCTS)}
                              sx={{ color: '#6D1734' }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>

                        <Tooltip title="Delete Product">
                          <span>
                            <IconButton
                              onClick={() => handleDeleteClick(product)}
                              color="error"
                              size="small"
                              disabled={!canDelete(PERMISSIONS.PRODUCTS)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>

                        <Tooltip title="Manage Variants">
                          <IconButton
                            onClick={() => handleVariantDialogOpen(product)}
                            color="secondary"
                            size="small"
                            sx={{ color: '#C5A15A' }}
                          >
                            <AddCircleIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Quick Restock">
                          <IconButton
                            onClick={() => handleAddStock(product)}
                            color="warning"
                            size="small"
                          >
                            <InventoryIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip
                          title={
                            <Box>
                              <Typography variant="body2">
                                Created by: {product.createdBy || "super admin"}
                              </Typography>
                              <Typography variant="body2">
                                Created on:{" "}
                                {new Date(product.createdAt).toLocaleString()}
                              </Typography>
                              <Typography variant="body2">
                                Edited by: {product.editedBy || "Not Edited"}
                              </Typography>
                              {product.updatedAt &&
                                product.updatedAt !== product.createdAt && (
                                  <Typography variant="body2">
                                    Last edited on:{" "}
                                    {new Date(
                                      product.updatedAt
                                    ).toLocaleString()}
                                  </Typography>
                                )}
                            </Box>
                          }
                        >
                          <IconButton color="info" size="small">
                            <InfoIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          className="admin-pagination font-number"
          count={totalProducts}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Paper>

      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle className="dialog-title" sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: "#2c1810" }}>
              {editProduct ? `Edit Product: ${formData.name || editProduct.pName || ""}` : "Add New Product"}
            </Typography>
            {editProduct && (
              <Chip
                label={`Current Rate: ₹${formData.pPrice || 0} | Stock: ${formData.pStock || 0}`}
                size="small"
                sx={{ bgcolor: "#800020", color: "#fff", fontWeight: 700, fontSize: "0.8rem" }}
              />
            )}
          </DialogTitle>
          <DialogContent className="dialog-content">
            <Box className="form-grid">
              {/* 1. Basic Name & SKU */}
              <Grid container spacing={2}>
                <Grid item xs={12} sm={8}>
                  <TextField
                    className="form-field"
                    fullWidth
                    label="Product Name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    error={!!errors.name}
                    helperText={errors.name}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    className="form-field"
                    fullWidth
                    label="Product Code"
                    name="pSku"
                    value={formData.pSku}
                    onChange={handleChange}
                    placeholder="e.g. PID-001"
                    helperText="Auto-generated unique code (e.g. PID-001)"
                  />
                </Grid>
              </Grid>

              {/* 2. Product Rate, MRP & Stock (PROMINENT AT TOP) */}
              <Box sx={{ p: 2.5, bgcolor: "#fffdf9", borderRadius: 2, border: "2px solid #C5A15A", my: 1.5, boxShadow: "0 2px 10px rgba(197, 161, 90, 0.15)" }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#800020", mb: 2, display: "flex", alignItems: "center", gap: 1 }}>
                  <CurrencyRupeeIcon fontSize="small" sx={{ color: "#C5A15A" }} /> Product Rate & Pricing Details (Rate / விலை & Stock)
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      className="form-field"
                      fullWidth
                      required
                      type="number"
                      label="Product Rate / Selling Price (₹)"
                      name="pPrice"
                      value={formData.pPrice}
                      onChange={handleChange}
                      error={!!errors.pPrice}
                      helperText={errors.pPrice || "Final selling rate to customer"}
                      InputProps={{
                        startAdornment: <InputAdornment position="start" sx={{ fontWeight: 700, color: "#800020" }}>₹</InputAdornment>,
                        inputProps: { min: 0, step: "any" },
                      }}
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          fontWeight: 700,
                          fontSize: "1.05rem",
                          bgcolor: "#ffffff"
                        }
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      className="form-field"
                      fullWidth
                      type="number"
                      label="Original MRP Rate (₹)"
                      name="pPreviousPrice"
                      value={formData.pPreviousPrice}
                      onChange={handleChange}
                      helperText="Original strike-through MRP"
                      InputProps={{
                        startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                        inputProps: { min: 0, step: "any" },
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      className="form-field"
                      fullWidth
                      type="number"
                      label="Discount / Offer (%)"
                      name="pOffer"
                      value={formData.pOffer}
                      onChange={handleChange}
                      helperText={
                        formData.pPreviousPrice && formData.pPrice && Number(formData.pPreviousPrice) > Number(formData.pPrice)
                          ? `Auto calculated: ${Math.round(((Number(formData.pPreviousPrice) - Number(formData.pPrice)) / Number(formData.pPreviousPrice)) * 100)}% off`
                          : "Discount percentage"
                      }
                      InputProps={{
                        endAdornment: <InputAdornment position="end">%</InputAdornment>,
                        inputProps: { min: 0, max: 100 },
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      className="form-field"
                      fullWidth
                      required
                      type="number"
                      label="Available Stock (Units)"
                      name="pStock"
                      value={formData.pStock}
                      onChange={handleChange}
                      error={!!errors.pStock}
                      helperText={errors.pStock || "Units in inventory"}
                      InputProps={{
                        startAdornment: <InputAdornment position="start"><InventoryIcon fontSize="small" /></InputAdornment>,
                        inputProps: { min: 0 },
                      }}
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          fontWeight: 600,
                          bgcolor: "#ffffff"
                        }
                      }}
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* Product Rating & Social Proof */}
              <Box sx={{ p: 2, bgcolor: "#fffdf0", borderRadius: 2, border: "1px dashed #C5A15A", my: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#800020", mb: 1.5, display: "flex", alignItems: "center", gap: 1 }}>
                  <StarIcon fontSize="small" sx={{ color: "#C5A15A" }} /> Storefront Star Rating & Reviews (நட்சத்திர மதிப்பீடு & Reviews)
                </Typography>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} sm={6}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, bgcolor: "#fff", p: 1.5, borderRadius: 1.5, border: "1px solid #e0d8c3" }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: "#555" }}>
                        Stars:
                      </Typography>
                      <Rating
                        name="product-rating"
                        value={Number(formData.pRating || 0)}
                        precision={0.5}
                        onChange={(event, newValue) => {
                          setFormData((prev) => ({ ...prev, pRating: newValue || 0 }));
                        }}
                        sx={{
                          color: "#C5A15A",
                          "& .MuiRating-iconFilled": { color: "#C5A15A" },
                          "& .MuiRating-iconHover": { color: "#A88338" },
                        }}
                      />
                      <Typography variant="body2" sx={{ fontWeight: 700, color: "#800020", minWidth: 40 }}>
                        {Number(formData.pRating || 0).toFixed(1)} ★
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      className="form-field"
                      fullWidth
                      type="number"
                      size="small"
                      label="Review Count (எத்தனை Reviews)"
                      name="pReviewCount"
                      value={formData.pReviewCount}
                      onChange={handleChange}
                      placeholder="e.g. 15"
                      helperText="Optional: Leave empty to auto-set 1 if rating > 0"
                      InputProps={{
                        inputProps: { min: 0 },
                      }}
                      sx={{ bgcolor: "#fff" }}
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* 3. Product Images */}
              <Grid item xs={12}>
                <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 600, mt: 1 }}>
                  Product Images
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  Upload 3-15 images for your product. Minimum 3 images
                  required. Images are automatically compressed for faster
                  upload.
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(
                    (index) => (
                      <Box
                        key={index}
                        sx={{
                          position: "relative",
                          width: 120,
                          height: 120,
                          border: "2px dashed #ccc",
                          borderRadius: 2,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          overflow: "hidden",
                          "&:hover .delete-icon": {
                            opacity: 1,
                          },
                        }}
                      >
                        {imagePreviews[index] ? (
                          <>
                            <img
                              src={
                                imagePreviews[index].startsWith("http")
                                  ? imagePreviews[index]
                                  : imagePreviews[index]
                              }
                              alt={`Product ${index + 1}`}
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                            <IconButton
                              className="delete-icon"
                              sx={{
                                position: "absolute",
                                top: 5,
                                right: 5,
                                backgroundColor: "rgba(0, 0, 0, 0.5)",
                                color: "white",
                                opacity: 0,
                                transition: "opacity 0.2s",
                                "&:hover": {
                                  backgroundColor: "rgba(0, 0, 0, 0.7)",
                                },
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveImage(index);
                              }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </>
                        ) : (
                          <Box
                            onClick={() =>
                              imageInputRefs[index].current.click()
                            }
                            sx={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: 0.5,
                            }}
                          >
                            <AddCircleOutlineIcon
                              sx={{ fontSize: 32, color: "text.secondary" }}
                            />
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ fontSize: "0.75rem" }}
                            >
                              Add Image
                            </Typography>
                          </Box>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          ref={imageInputRefs[index]}
                          style={{ display: "none" }}
                          onChange={(e) => handleImageUpload(e, index)}
                        />
                      </Box>
                    )
                  )}
                </Box>
                {errors.images && (
                  <Typography color="error" variant="caption" sx={{ mt: 1 }}>
                    {errors.images}
                  </Typography>
                )}
              </Grid>

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    className="form-field"
                    fullWidth
                    type="number"
                    label="Low Stock Alert Threshold"
                    name="lowStockThreshold"
                    value={formData.lowStockThreshold}
                    onChange={handleChange}
                    inputProps={{ min: 1 }}
                    helperText="Triggers low-stock alerts when stock drops to or below this (default 10)"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    className="form-field"
                    fullWidth
                    label="Product Video URL (MP4 / Web Video)"
                    name="pVideo"
                    value={formData.pVideo}
                    onChange={handleChange}
                    placeholder="https://.../video.mp4"
                    helperText="Displayed alongside photos on customer website"
                  />
                </Grid>
              </Grid>

              <TextField
                className="form-field"
                fullWidth
                label="Short Description"
                name="shortDescription"
                value={formData.shortDescription}
                onChange={handleChange}
                required
                error={!!errors.shortDescription}
                helperText={
                  errors.shortDescription ||
                  "Brief summary (max 200 characters)"
                }
                inputProps={{ maxLength: 200 }}
              />

              <TextField
                className="form-field"
                fullWidth
                label="Full Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                multiline
                rows={4}
                required
                error={!!errors.description}
                helperText={
                  errors.description || "Detailed product description"
                }
              />

              <FormControl
                className="form-field"
                fullWidth
                required
                error={!!errors.brand}
              >
                <InputLabel>Brand</InputLabel>
                <Select
                  name="brand"
                  value={formData.brand}
                  onChange={handleChange}
                  label="Brand"
                >
                  {!Array.isArray(brands) || brands.length === 0 ? (
                    <MenuItem value="" disabled>
                      No brands available
                    </MenuItem>
                  ) : (
                    brands.map((brand) => (
                      <MenuItem key={brand._id} value={brand.name}>
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                        >
                          {brand.logo && (
                            <img
                              src={brand.logo}
                              alt={brand.name}
                              style={{
                                width: 24,
                                height: 24,
                                objectFit: "contain",
                              }}
                            />
                          )}
                          <Typography>{brand.name}</Typography>
                        </Box>
                      </MenuItem>
                    ))
                  )}
                  <MenuItem
                    value=""
                    sx={{
                      borderTop: "1px solid",
                      borderColor: "divider",
                      color: "primary.main",
                    }}
                    onClick={() => (window.location.href = "/brands")}
                  >
                    <AddIcon sx={{ mr: 1 }} />
                    Manage Brands
                  </MenuItem>
                </Select>
                {errors.brand && (
                  <FormHelperText error>{errors.brand}</FormHelperText>
                )}
              </FormControl>

              <FormControl className="form-field" fullWidth required>
                <InputLabel>Product Type</InputLabel>
                <Select
                  name="pType"
                  value={formData.pType}
                  onChange={handleChange}
                  label="Product Type"
                >
                  <MenuItem value="product">Product</MenuItem>
                  <MenuItem value="combo">Combo</MenuItem>
                </Select>
              </FormControl>

              <FormControl
                className="form-field"
                fullWidth
                required
                error={!!errors.category}
              >
                <InputLabel>Category</InputLabel>
                <Select
                  name="category"
                  value={formData.category || ""}
                  onChange={handleChange}
                  label="Category"
                >
                  {!Array.isArray(categories) || categories.length === 0 ? (
                    <MenuItem value="" disabled>
                      No categories available
                    </MenuItem>
                  ) : (
                    categories
                      .filter((category) => category && (category.cStatus === "active" || category.cStatus === 1))
                      .map((category) => (
                        <MenuItem key={category._id} value={category.cName}>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            {category.cImage && (
                              <Avatar
                                src={transformImageUrl(Array.isArray(category.cImage) ? category.cImage[0] : category.cImage)}
                                alt={category.cName}
                                sx={{ width: 24, height: 24 }}
                              />
                            )}
                            <Typography>{category.cName}</Typography>
                          </Box>
                        </MenuItem>
                      ))
                  )}
                  <MenuItem
                    value="add_new_category"
                    sx={{
                      borderTop: "1px solid",
                      borderColor: "divider",
                      color: "primary.main",
                    }}
                  >
                    <AddCircleOutlineIcon sx={{ mr: 1 }} />
                    Add New Category
                  </MenuItem>
                </Select>
                {errors.category && (
                  <Typography className="error-text">
                    {errors.category}
                  </Typography>
                )}
              </FormControl>

              <FormControl fullWidth margin="normal">
                <InputLabel>Subcategory</InputLabel>
                <Select
                  value={formData.pSubCategory || ""}
                  name="pSubCategory"
                  label="Subcategory"
                  onChange={(e) => {
                    const value = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      pSubCategory: value,
                      pNestedSubCategory: "", // Reset nested subcategory when subcategory changes
                    }));

                    // Fetch nested subcategories when a subcategory is selected
                    if (value && Array.isArray(categories)) {
                      const category = categories.find(
                        (cat) => cat.cName === formData.category
                      );
                      if (category) {
                        const subcategory = category.subCategories?.find(
                          (sub) => sub.name === value
                        );
                        if (subcategory) {
                          fetchNestedSubCategories(
                            category._id,
                            subcategory._id
                          );
                        }
                      }
                    } else {
                      setNestedSubCategories([]);
                    }
                  }}
                >
                  <MenuItem value="">None</MenuItem>
                  {Array.isArray(subcategories) && subcategories.map((subcat) => (
                    <MenuItem key={subcat._id} value={subcat.name}>
                      {subcat.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth margin="normal">
                <InputLabel>Nested Subcategory</InputLabel>
                <Select
                  value={formData.pNestedSubCategory || ""}
                  name="pNestedSubCategory"
                  label="Nested Subcategory"
                  onChange={handleChange}
                  disabled={!formData.pSubCategory}
                >
                  <MenuItem value="">None</MenuItem>
                  {Array.isArray(nestedSubCategories) && nestedSubCategories.map((nestedSubcat) => (
                    <MenuItem key={nestedSubcat._id} value={nestedSubcat.name}>
                      {nestedSubcat.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                className="form-field"
                fullWidth
                label="Tax (%)"
                name="tax"
                type="number"
                value={formData.tax}
                onChange={handleChange}
                required
                InputProps={{
                  inputProps: { min: 0, max: 100 },
                }}
              />

              <TextField
                className="form-field"
                fullWidth
                label="Meta title"
                name="pMetaTitle"
                type="string"
                value={formData.pMetaTitle}
                onChange={handleChange}
                // required
                InputProps={{
                  inputProps: { min: 0, max: 100 },
                }}
              />
              <TextField
                className="form-field"
                fullWidth
                label="Meta keywords"
                name="pMetaKeywords"
                type="string"
                value={formData.pMetaKeywords}
                onChange={handleChange}
                // required
                InputProps={{
                  inputProps: { min: 0, max: 100 },
                }}
              />
              <TextField
                className="form-field"
                fullWidth
                label="Meta description"
                name="pMetaDescription"
                type="string"
                value={formData.pMetaDescription}
                onChange={handleChange}
                // required
                InputProps={{
                  inputProps: { min: 0, max: 100 },
                }}
              />
              <TextField
                className="form-field"
                fullWidth
                label="Canonical URL"
                name="pCanonicalUrl"
                type="string"
                value={formData.pCanonicalUrl}
                onChange={handleChange}
                // required 
                InputProps={{
                  inputProps: { min: 0, max: 100 },
                }}
              />
              <TextField
                className="form-field"
                fullWidth
                label="URL"
                name="pUrl"
                type="string"
                value={formData.pUrl}
                onChange={handleChange}
                // required 
                InputProps={{
                  inputProps: { min: 0, max: 100 },
                }}
              />
              <TextField
                className="form-field"
                fullWidth
                label="Schema Markup"
                name="schemaMarkup"
                type="string"
                value={formData.schemaMarkup}
                onChange={handleChange}
                // required 
                InputProps={{
                  inputProps: { min: 0, max: 100 },
                }}
              />


              <FormControl className="form-field" fullWidth required>
                <InputLabel>Status</InputLabel>
                <Select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  label="Status"
                >
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="inactive">Inactive</MenuItem>
                  <MenuItem value="out_of_stock">Out of Stock</MenuItem>
                </Select>
              </FormControl>

              <FormControl className="form-field" fullWidth required>
                <InputLabel>Return Policy</InputLabel>
                <Select
                  name="return"
                  value={formData.return}
                  onChange={handleChange}
                  label="Return Policy"
                >
                  <MenuItem value="no">No Return</MenuItem>
                  <MenuItem value="yes">Return Allowed</MenuItem>
                </Select>
              </FormControl>

              {formData.return === "yes" && (
                <TextField
                  className="form-field"
                  fullWidth
                  label="Return Days"
                  name="returnDays"
                  type="number"
                  value={formData.returnDays}
                  onChange={handleChange}
                  required
                  InputProps={{
                    inputProps: { min: 1 },
                  }}
                  error={!!errors.returnDays}
                  helperText={errors.returnDays || "Number of days for return"}
                />
              )}

              <Box className="form-field">
                {/* <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                  Voucher Options
                </Typography> */}
                {/* <FormControlLabel
                  control={
                    <Checkbox
                      name="pis_voucher_50"
                      checked={formData.pis_voucher_50}
                      onChange={handleChange}
                    />
                  }
                  label="50 Voucher"
                /> */}
                {/* <FormControlLabel
                  control={
                    <Checkbox
                        name="pis_voucher_100"
                      checked={formData.pis_voucher_100}
                      onChange={handleChange}
                    />
                  }
                  label="100 Voucher"
                /> */}
                <FormControlLabel
                  control={
                    <Checkbox
                      name="freeshipping"
                      checked={formData.freeshipping}
                      onChange={handleChange}
                    />
                  }
                  label="Free Shipping"
                />
              </Box>
            </Box>
          </DialogContent>
          <DialogActions className="dialog-actions">
            <Button
              className="dialog-button"
              onClick={handleClose}
              variant="outlined"
            >
              Cancel
            </Button>
            <Button
              className="dialog-button dialog-button-save"
              type="submit"
              variant="contained"
              startIcon={<SaveIcon />}
              disabled={categories.length === 0 || loading}
              sx={{
                backgroundColor: "#800020",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "0.95rem",
                px: 3.5,
                py: 1,
                borderRadius: "8px",
                boxShadow: "0 4px 14px rgba(128, 0, 32, 0.35)",
                "&:hover": {
                  backgroundColor: "#5c0017",
                  boxShadow: "0 6px 18px rgba(128, 0, 32, 0.5)",
                },
                "&.Mui-disabled": {
                  backgroundColor: "#cccccc",
                  color: "#666666",
                },
              }}
            >
              {loading ? (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <CircularProgress size={20} color="inherit" />
                  <Typography variant="body2" sx={{ color: "inherit", fontWeight: 700 }}>
                    {editProduct ? "Saving Changes..." : "Saving Product..."}
                  </Typography>
                </Box>
              ) : editProduct ? (
                "Save Changes"
              ) : (
                "Save Product"
              )}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Add Category Dialog */}
      <Dialog
        open={categoryDialog}
        onClose={() => {
          setCategoryDialog(false);
          setCategoryPreviewImage("");
          setNewCategory({
            name: "",
            description: "",
            image: "",
            status: "active",
          });
          setCategoryErrors({});
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle className="dialog-title">Add New Category</DialogTitle>
        <DialogContent className="dialog-content">
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
            <Box
              className={`image-upload-container ${
                categoryErrors.image ? "has-error" : ""
              }`}
              onClick={() => categoryImageRef.current && categoryImageRef.current.click()}
              sx={{
                backgroundImage: categoryPreviewImage
                  ? `url(${categoryPreviewImage})`
                  : "none",
                backgroundSize: "cover",
                backgroundPosition: "center",
                cursor: "pointer",
                height: 160,
                width: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                border: "2px dashed",
                borderColor: categoryErrors.image ? "error.main" : "#c5a15a",
                borderRadius: 2,
                backgroundColor: "#faf7f2",
                "&:hover": {
                  borderColor: "#800020",
                  opacity: 0.9,
                },
              }}
            >
              {!categoryPreviewImage ? (
                <>
                  <CloudUploadIcon sx={{ fontSize: 40, color: "#800020", mb: 1 }} />
                  <Typography variant="body2" sx={{ fontWeight: 600, color: "#2c1810" }}>
                    Click to upload category image (Optional)
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    PNG, JPG, or WEBP up to 5MB
                  </Typography>
                </>
              ) : (
                <Typography
                  variant="caption"
                  sx={{
                    bgcolor: "rgba(0,0,0,0.6)",
                    color: "white",
                    px: 1.5,
                    py: 0.5,
                    borderRadius: 1,
                  }}
                >
                  Click to replace image
                </Typography>
              )}
            </Box>
            <input
              type="file"
              accept="image/*"
              ref={categoryImageRef}
              style={{ display: "none" }}
              onChange={handleCategoryImageUpload}
            />

            <TextField
              fullWidth
              required
              label="Category Name"
              value={newCategory.name}
              onChange={(e) =>
                setNewCategory((prev) => ({ ...prev, name: e.target.value }))
              }
              error={!!categoryErrors.name}
              helperText={categoryErrors.name || "Enter category name"}
            />

            <TextField
              fullWidth
              multiline
              rows={2}
              label="Description (Optional)"
              value={newCategory.description}
              onChange={(e) =>
                setNewCategory((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              helperText="Brief summary for this category"
            />

            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={newCategory.status}
                label="Status"
                onChange={(e) =>
                  setNewCategory((prev) => ({
                    ...prev,
                    status: e.target.value,
                  }))
                }
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button
            onClick={() => {
              setCategoryDialog(false);
              setCategoryPreviewImage("");
              setNewCategory({
                name: "",
                description: "",
                image: "",
                status: "active",
              });
              setCategoryErrors({});
            }}
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            onClick={handleAddNewCategory}
            variant="contained"
            disabled={loading || !newCategory.name.trim()}
            startIcon={<SaveIcon />}
            sx={{
              backgroundColor: "#800020",
              color: "#ffffff",
              fontWeight: 700,
              "&:hover": {
                backgroundColor: "#5c0017",
              },
            }}
          >
            {loading ? "Saving..." : "Save Category"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={imagePreviewDialog}
        onClose={() => setImagePreviewDialog(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            minHeight: "60vh",
          },
        }}
      >
        <DialogTitle
          className="dialog-title"
          sx={{
            borderBottom: "1px solid",
            borderColor: "divider",
            pb: 2,
          }}
        >
          <Typography variant="h6" component="span">
            Product Images
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
            {`${currentImageIndex + 1} of ${selectedImages.length}`}
          </Typography>
        </DialogTitle>
        <DialogContent
          className="dialog-content"
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            p: 4,
          }}
        >
          <Box
            className="image-preview-container"
            sx={{
              position: "relative",
              marginTop: "10px",
              width: "100%",
              height: "300px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <IconButton
              sx={{
                position: "absolute",
                left: 0,
                backgroundColor: "rgba(0,0,0,0.1)",
                "&:hover": {
                  backgroundColor: "rgba(0,0,0,0.2)",
                },
              }}
              onClick={handlePrevImage}
            >
              <NavigateBeforeIcon />
            </IconButton>
            <img
              src={selectedImages[currentImageIndex]}
              alt="Product"
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
                borderRadius: 8,
              }}
            />
            <IconButton
              sx={{
                position: "absolute",
                right: 0,
                backgroundColor: "rgba(0,0,0,0.1)",
                "&:hover": {
                  backgroundColor: "rgba(0,0,0,0.2)",
                },
              }}
              onClick={handleNextImage}
            >
              <NavigateNextIcon />
            </IconButton>
          </Box>
        </DialogContent>
        <DialogActions
          className="dialog-actions"
          sx={{
            borderTop: "1px solid",
            borderColor: "divider",
            p: 2,
            gap: 1,
          }}
        >
          <Button
            variant="outlined"
            onClick={() => setImagePreviewDialog(false)}
            startIcon={<CloseIcon />}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={stockDialogOpen}
        onClose={() => setStockDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle className="dialog-title">Add Stock</DialogTitle>
        <DialogContent className="dialog-content">
          <Box className="form-grid">
            <TextField
              className="form-field"
              fullWidth
              label="Stock to Add"
              name="stockToAdd"
              type="number"
              value={stockToAdd}
              onChange={(e) => setStockToAdd(e.target.value)}
              required
              error={!!stockError}
              helperText={stockError}
            />
          </Box>
        </DialogContent>
        <DialogActions className="dialog-actions">
          <Button
            className="dialog-button"
            onClick={() => setStockDialogOpen(false)}
          >
            Cancel
          </Button>
          <Button className="dialog-button" onClick={handleStockSubmit}>
            Add Stock
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteConfirmOpen} onClose={handleCancelDelete}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the product "
            {productToDelete?.pName}"? This will also delete all associated
            variants.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleCancelDelete}
            color="primary"
            disabled={deleteLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            color="error"
            startIcon={
              deleteLoading ? <CircularProgress size={20} /> : <DeleteIcon />
            }
            disabled={deleteLoading}
          >
            {deleteLoading ? "Deleting..." : "Delete Product & Variants"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Variant Dialog */}
      <Dialog
        open={variantDialogOpen}
        onClose={() => setVariantDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Product Variants - {selectedProductForVariant?.pName}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="h6" gutterBottom>
              Total Available Stock: {calculateTotalStock(variants)}
            </Typography>
<form onSubmit={handleVariantSubmit}>
  <Grid container spacing={3}>
    {/* Attributes Section */}
    <Grid item xs={12}>
      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
        Variant Attributes
      </Typography>
      {variantFormData.attributes.map((attr, index) => {
        const availableTypes = ["size", "color", "weight", "hex"];
        const usedTypes = variantFormData.attributes
          .map((a, i) =>
            i !== index &&
            (Array.isArray(a.value)
              ? a.value.length > 0
              : Boolean(a.value && String(a.value).trim() !== ""))
              ? a.type
              : null
          )
          .filter(Boolean);
        const availableTypesForThis = availableTypes.filter(
          (type) => !usedTypes.includes(type)
        );

        return (
          <Grid container spacing={2} key={index} sx={{ mb: 2 }}>
            <Grid item xs={12} sm={4} md={3}>
              <FormControl fullWidth>
                <InputLabel>Attribute Type</InputLabel>
                <Select
                  value={attr.type}
                  onChange={(e) => handleAttributeChange(index, "type", e.target.value)}
                  label="Attribute Type"
                >
                  {availableTypesForThis.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={7} md={6}>
              {attr.type === "size" ? (
                <Box>
                  <Autocomplete
                    multiple
                    freeSolo
                    options={typeOptions.size || []}
                    value={Array.isArray(attr.value) ? attr.value : (attr.value ? [attr.value] : [])}
                    onChange={(event, newValue) =>
                      handleAttributeChange(index, "value", newValue || [])
                    }
                    renderTags={(tagValue, getTagProps) =>
                      tagValue.map((option, tagIndex) => (
                        <Chip
                          key={option + tagIndex}
                          variant="filled"
                          size="small"
                          label={option}
                          {...getTagProps({ index: tagIndex })}
                          sx={{
                            backgroundColor: "#6D1734",
                            color: "#ffffff",
                            fontWeight: 600,
                            m: 0.3,
                            "& .MuiChip-deleteIcon": {
                              color: "rgba(255, 255, 255, 0.85)",
                              "&:hover": { color: "#ffffff" },
                            },
                          }}
                        />
                      ))
                    }
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        fullWidth
                        label="Size Values (Multi-Select)"
                        placeholder="Click to select multiple sizes..."
                      />
                    )}
                  />
                  <Box sx={{ mt: 0.8, display: "flex", gap: 0.6, flexWrap: "wrap", alignItems: "center" }}>
                    <Typography variant="caption" sx={{ color: "text.secondary", fontSize: "0.72rem", fontWeight: 600 }}>
                      Quick Add:
                    </Typography>
                    <Chip
                      label="+ S, M, L, XL"
                      size="small"
                      variant="outlined"
                      onClick={() => {
                        const curr = Array.isArray(attr.value) ? attr.value : [];
                        const next = Array.from(new Set([...curr, "S", "M", "L", "XL"]));
                        handleAttributeChange(index, "value", next);
                      }}
                      sx={{ cursor: "pointer", fontSize: "0.72rem", height: 24, borderColor: "#6D1734", color: "#6D1734", fontWeight: 600 }}
                    />
                    <Chip
                      label="+ XS to XXL"
                      size="small"
                      variant="outlined"
                      onClick={() => {
                        const curr = Array.isArray(attr.value) ? attr.value : [];
                        const next = Array.from(new Set([...curr, "XS", "S", "M", "L", "XL", "XXL"]));
                        handleAttributeChange(index, "value", next);
                      }}
                      sx={{ cursor: "pointer", fontSize: "0.72rem", height: 24, borderColor: "#6D1734", color: "#6D1734", fontWeight: 600 }}
                    />
                    <Chip
                      label="+ Free Size"
                      size="small"
                      variant="outlined"
                      onClick={() => {
                        handleAttributeChange(index, "value", ["Free Size"]);
                      }}
                      sx={{ cursor: "pointer", fontSize: "0.72rem", height: 24, borderColor: "#C5A15A", color: "#8B6B23", fontWeight: 600 }}
                    />
                    {Array.isArray(attr.value) && attr.value.length > 0 && (
                      <Chip
                        label="Clear All"
                        size="small"
                        color="error"
                        variant="outlined"
                        onClick={() => handleAttributeChange(index, "value", [])}
                        sx={{ cursor: "pointer", fontSize: "0.72rem", height: 24 }}
                      />
                    )}
                  </Box>
                </Box>
              ) : (
                <Autocomplete
                  freeSolo
                  options={typeOptions[attr.type] || []}
                  value={typeof attr.value === "string" ? attr.value : ""}
                  onChange={(event, newValue) =>
                    handleAttributeChange(index, "value", newValue || "")
                  }
                  onInputChange={(event, newInputValue) =>
                    handleAttributeChange(index, "value", newInputValue || "")
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      label={`${
                        attr.type.charAt(0).toUpperCase() + attr.type.slice(1)
                      } Value`}
                    />
                  )}
                />
              )}
            </Grid>
            <Grid item xs={12} sm={2} md={2}>
              <Box sx={{ display: "flex", gap: 1, alignItems: "center", height: "100%" }}>
                {variantFormData.attributes.length > 1 && (
                  <IconButton
                    color="error"
                    onClick={() => handleRemoveAttribute(index)}
                    size="small"
                  >
                    <DeleteIcon />
                  </IconButton>
                )}
                {index === variantFormData.attributes.length - 1 && (
                  <IconButton
                    color="primary"
                    onClick={handleAddAttribute}
                    size="small"
                    title="Add another attribute"
                  >
                    <AddIcon />
                  </IconButton>
                )}
              </Box>
            </Grid>
          </Grid>
        );
      })}
      {variantErrors.attributes && (
        <Typography color="error" variant="caption" sx={{ mt: 1, display: "block" }}>
          {variantErrors.attributes}
        </Typography>
      )}
    </Grid>

    {/* Stock */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Stock"
        type="number"
        value={variantFormData.stock}
        onChange={(e) =>
          setVariantFormData((prev) => ({
            ...prev,
            stock: e.target.value,
          }))
        }
        required
        inputProps={{ min: 0 }}
      />
    </Grid>

    {/* Minimum Quantity */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Minimum Quantity"
        type="number"
        value={variantFormData.min}
        onChange={(e) =>
          setVariantFormData((prev) => ({
            ...prev,
            min: e.target.value,
          }))
        }
        inputProps={{ min: 1 }}
        // helperText="Optional; backend default will be used if left empty"
      />
    </Grid>

    {/* MRP */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="MRP"
        name="previousPrice"
        type="number"
        value={variantFormData.previousPrice}
        onChange={(e) => {
          const newPrev = parseFloat(e.target.value);
          const curr = parseFloat(variantFormData.price);

          setVariantFormData((prev) => ({
            ...prev,
            previousPrice: newPrev,
            offer:
              curr && newPrev > curr
                ? (((newPrev - curr) / newPrev) * 100).toFixed(2)
                : 0,
          }));
        }}
        inputProps={{ min: 0 }}
        required
      />
    </Grid>

    {/* Offer Price */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Offer Price"
        type="number"
        value={variantFormData.price}
        onChange={(e) => {
          const newPrice = parseFloat(e.target.value);
          const prev = parseFloat(variantFormData.previousPrice);

          setVariantFormData((prevState) => ({
            ...prevState,
            price: newPrice,
            offer:
              prev && newPrice < prev
                ? (((prev - newPrice) / prev) * 100).toFixed(2)
                : 0,
          }));
        }}
        inputProps={{ min: 0 }}
      />
    </Grid>

    {/* Offer (%) */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Offer (%)"
        name="offer"
        value={variantFormData.offer}
        disabled
        type="number"
        InputProps={{
          inputProps: { min: 0, max: 100 },
        }}
        helperText="Calculated automatically"
      />
    </Grid>

    {/* Status */}
    <Grid item xs={12} sm={6} md={4}>
      <FormControl fullWidth>
        <InputLabel>Status</InputLabel>
        <Select
          value={variantFormData.status}
          onChange={(e) =>
            setVariantFormData((prev) => ({
              ...prev,
              status: e.target.value,
            }))
          }
          label="Status"
        >
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="inactive">Inactive</MenuItem>
        </Select>
      </FormControl>

      <FormControlLabel
        control={
          <Checkbox
            checked={variantFormData.isDefault}
            onChange={(e) =>
              setVariantFormData((prev) => ({
                ...prev,
                isDefault: e.target.checked,
              }))
            }
          />
        }
        label="Offer this variant as default"
      />
    </Grid>

    {/* SEO Meta Fields Section */}
    <Grid item xs={12}>
      <Typography variant="h6" sx={{ mt: 2, mb: 1, borderBottom: '1px solid #eee', pb: 1 }}>
        Variant SEO & Meta Information
      </Typography>
    </Grid>


    {/* Canonical URL */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Canonical URL"
        name="pvCanonicalUrl"
        value={variantFormData.pvCanonicalUrl || ''}
        onChange={(e) =>
          setVariantFormData((prev) => ({
            ...prev,
            pvCanonicalUrl: e.target.value,
          }))
        }
        type="text"
        helperText="Preferred URL for this variant"
      />
    </Grid>
    
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Schema"
        name="pvSchemaMarkup"
        value={variantFormData.pvSchemaMarkup || ''}
        onChange={(e) =>
          setVariantFormData((prev) => ({
            ...prev,
            pvSchemaMarkup: e.target.value,
          }))
        }
        type="text"
        helperText="Preferred schema for this variant"
      />
      
    </Grid>

    {/* Submit */}
    <Grid item xs={12}>
      <Button
        type="submit"
        variant="contained"
        fullWidth
        disabled={addVariantLoading}
        startIcon={
          addVariantLoading ? <CircularProgress size={20} /> : null
        }
      >
        {addVariantLoading ? "Adding..." : "Add Variant"}
      </Button>
    </Grid>
  </Grid>
</form>
            {/* Variants List */}
            <TableContainer component={Paper} sx={{ mt: 4 }}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Attributes</TableCell>
                    <TableCell>Types</TableCell>
                    <TableCell>Stock</TableCell>
                    {/* <TableCell>Total Stock</TableCell> */}
                    <TableCell>Offer Price</TableCell>
                    <TableCell>MRP Price</TableCell>
                    <TableCell>Offer (%)</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {variantLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : variants.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        No variants found
                      </TableCell>
                    </TableRow>
                  ) : (
                    variants.map((variant) => {
                      const variantDisplayValue = getVariantDisplayValue(variant.attributes);
                      const variantTypeDisplay = getVariantTypeDisplay(variant.attributes);
                      return (
                        <TableRow key={variant._id}>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {variantDisplayValue}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={variantTypeDisplay}
                              size="small"
                              color="primary"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell className="font-number">{variant.stock || 0}</TableCell>
                          {/* <TableCell>{variant.totalStock}</TableCell> */}
                          <TableCell className="font-number" sx={{ fontWeight: 600, color: '#2e7d32' }}>
                            ₹{variant.price || 0}
                          </TableCell>
                          <TableCell className="font-number" sx={{ color: '#6b5f5a', textDecoration: (variant.previousPrice && Number(variant.previousPrice) > Number(variant.price)) ? 'line-through' : 'none' }}>
                            ₹{variant.previousPrice ? variant.previousPrice : (variant.price || 0)}
                          </TableCell>
                          <TableCell className="font-number">{variant.offer || 0}%</TableCell>
                          <TableCell>
                            <Chip
                              label={variant.status || "active"}
                              color={
                                variant.status === "active" ? "success" : "error"
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={1}>
                              <Tooltip title="Edit Variant">
                                <IconButton
                                  color="primary"
                                  size="small"
                                  onClick={() => handleEditVariantOpen(variant)}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete Variant">
                                <IconButton
                                  color="error"
                                  size="small"
                                  onClick={() =>
                                    handleVariantDeleteClick(variant)
                                  }
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVariantDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Variant Stock Dialog */}
      <Dialog
        open={variantStockDialog}
        onClose={() => setVariantStockDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add Stock to Variant</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Variant: {getVariantTypeDisplay(selectedVariant?.attributes)} - {getVariantDisplayValue(selectedVariant?.attributes)}
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Current Stock: {selectedVariant?.stock}
            </Typography>
            <TextField
              fullWidth
              label="Stock to Add"
              type="number"
              value={stockToAdd}
              onChange={(e) => setStockToAdd(e.target.value)}
              error={!!stockError}
              helperText={stockError}
              sx={{ mt: 2 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVariantStockDialog(false)}>Cancel</Button>
          <Button
            onClick={handleVariantStockSubmit}
            variant="contained"
            color="primary"
          >
            Add Stock
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Variant Edit Dialog */}
      <Dialog
        open={editVariantDialog}
        onClose={() => {
          setEditVariantDialog(false);
          setEditVariantData(null);
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Edit Variant</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
<form onSubmit={handleEditVariantSubmit}>
  <Grid container spacing={3}>
    {/* Attributes Section for Edit */}
    <Grid item xs={12}>
      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
        Variant Attributes
      </Typography>
      {variantFormData.attributes.map((attr, index) => {
        const availableTypes = ["size", "color", "weight", "hex"];
        const usedTypes = variantFormData.attributes
          .map((a, i) => i !== index && (typeof a.value === "string" ? a.value.trim() : a.value) ? a.type : null)
          .filter(Boolean);
        const availableTypesForThis = availableTypes.filter(
          (type) => !usedTypes.includes(type)
        );

        return (
          <Grid container spacing={2} key={index} sx={{ mb: 2 }}>
            <Grid item xs={12} sm={4} md={3}>
              <FormControl fullWidth>
                <InputLabel>Attribute Type</InputLabel>
                <Select
                  value={attr.type}
                  onChange={(e) => handleAttributeChange(index, "type", e.target.value)}
                  label="Attribute Type"
                >
                  {availableTypesForThis.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <Autocomplete
                freeSolo
                options={typeOptions[attr.type] || []}
                value={typeof attr.value === "string" ? attr.value : (Array.isArray(attr.value) ? attr.value[0] || "" : "")}
                onChange={(event, newValue) =>
                  handleAttributeChange(index, "value", newValue || "")
                }
                onInputChange={(event, newInputValue) =>
                  handleAttributeChange(index, "value", newInputValue || "")
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    fullWidth
                    label={`${
                      attr.type.charAt(0).toUpperCase() + attr.type.slice(1)
                    } Value`}
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={2} md={2}>
              <Box sx={{ display: "flex", gap: 1, alignItems: "center", height: "100%" }}>
                {variantFormData.attributes.length > 1 && (
                  <IconButton
                    color="error"
                    onClick={() => handleRemoveAttribute(index)}
                    size="small"
                  >
                    <DeleteIcon />
                  </IconButton>
                )}
                {index === variantFormData.attributes.length - 1 && (
                  <IconButton
                    color="primary"
                    onClick={handleAddAttribute}
                    size="small"
                    title="Add another attribute"
                  >
                    <AddIcon />
                  </IconButton>
                )}
              </Box>
            </Grid>
          </Grid>
        );
      })}
      {variantErrors.attributes && (
        <Typography color="error" variant="caption" sx={{ mt: 1, display: "block" }}>
          {variantErrors.attributes}
        </Typography>
      )}
    </Grid>

    {/* Stock */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Stock"
        type="number"
        value={variantFormData.stock}
        onChange={(e) =>
          setVariantFormData((prev) => ({
            ...prev,
            stock: e.target.value,
          }))
        }
        inputProps={{ min: 0 }}
        required
      />
    </Grid>

    {/* Minimum Quantity */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Minimum Quantity"
        type="number"
        value={variantFormData.min}
        onChange={(e) =>
          setVariantFormData((prev) => ({
            ...prev,
            min: e.target.value,
          }))
        }
        inputProps={{ min: 1 }}
        helperText="Optional; backend default will be used if left empty"
      />
    </Grid>

    {/* Offer Price / Rate */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        required
        label="Variant Rate / Selling Price (₹) *"
        type="number"
        value={variantFormData.price}
        onChange={(e) => {
          const newPrice = parseFloat(e.target.value);
          const prev = parseFloat(variantFormData.previousPrice);

          setVariantFormData((prevState) => ({
            ...prevState,
            price: newPrice,
            offer:
              prev && newPrice < prev
                ? (((prev - newPrice) / prev) * 100).toFixed(2)
                : 0,
          }));
        }}
        inputProps={{ min: 0 }}
      />
    </Grid>

    {/* MRP */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="MRP Rate (₹)"
        type="number"
        value={variantFormData.previousPrice}
        onChange={(e) => {
          const prev = parseFloat(e.target.value);
          const price = parseFloat(variantFormData.price);
          setVariantFormData((prevState) => ({
            ...prevState,
            previousPrice: prev,
            offer:
              price && prev > price
                ? (((prev - price) / prev) * 100).toFixed(2)
                : 0,
          }));
        }}
        inputProps={{ min: 0 }}
      />
    </Grid>

    {/* Offer (%) */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Offer (%)"
        name="offer"
        value={variantFormData.offer}
        disabled
        type="number"
        InputProps={{
          inputProps: { min: 0, max: 100 },
        }}
        helperText="Calculated automatically"
      />
    </Grid>

    {/* Status */}
    <Grid item xs={12} sm={6} md={4}>
      <FormControl fullWidth>
        <InputLabel>Status</InputLabel>
        <Select
          value={variantFormData.status}
          onChange={(e) =>
            setVariantFormData((prev) => ({
              ...prev,
              status: e.target.value,
            }))
          }
          label="Status"
        >
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="inactive">Inactive</MenuItem>
        </Select>
      </FormControl>
    </Grid>

    {/* Default Checkbox */}
    <Grid item xs={12} sm={6} md={4}>
      <FormControlLabel
        control={
          <Checkbox
            checked={variantFormData.isDefault}
            onChange={(e) =>
              setVariantFormData((prev) => ({
                ...prev,
                isDefault: e.target.checked,
              }))
            }
          />
        }
        label="Is Default Variant"
      />
    </Grid>

    {/* SEO Meta Fields Section */}
    <Grid item xs={12}>
      <Typography variant="h6" sx={{ mt: 2, mb: 1, borderBottom: '1px solid #eee', pb: 1 }}>
        Variant SEO & Meta Information
      </Typography>
    </Grid>



    {/* Canonical URL */}
    <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Canonical URL"
        name="pvCanonicalUrl"
        value={variantFormData.pvCanonicalUrl || ''}
        onChange={(e) =>
          setVariantFormData((prev) => ({
            ...prev,
            pvCanonicalUrl: e.target.value,
          }))
        }
        type="text"
        helperText="Preferred URL for this variant"
      />
    </Grid>

        <Grid item xs={12} sm={6} md={4}>
      <TextField
        fullWidth
        label="Schema Markup"
        name="pvSchemaMarkup"
        value={variantFormData.pvSchemaMarkup || ''}
        onChange={(e) =>
          setVariantFormData((prev) => ({
            ...prev,
            pvSchemaMarkup: e.target.value,
          }))
        }
        type="text"
        helperText="Preferred schema for this variant"
      />
    </Grid>

    {/* Buttons */}
    <Grid item xs={12}>
      <Box sx={{ display: "flex", gap: 2, justifyContent: "flex-end" }}>
        <Button
          variant="outlined"
          onClick={() => {
            setEditVariantDialog(false);
            setEditVariantData(null);
          }}
        >
          Cancel
        </Button>
        <Button type="submit" variant="contained">
          Update Variant
        </Button>
      </Box>
    </Grid>
  </Grid>
</form>

          </Box>
        </DialogContent>
      </Dialog>

      {/* Add Variant Delete Confirmation Dialog */}
      <Dialog
        open={deleteVariantConfirmOpen}
        onClose={handleCancelDeleteVariant}
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the variant "{getVariantDisplayValue(variantToDelete?.attributes)}
            " ({getVariantTypeDisplay(variantToDelete?.attributes)})?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleCancelDeleteVariant}
            color="primary"
            disabled={deleteVariantLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDeleteVariant}
            color="error"
            startIcon={
              deleteVariantLoading ? (
                <CircularProgress size={20} />
              ) : (
                <DeleteIcon />
              )
            }
            disabled={deleteVariantLoading}
          >
            {deleteVariantLoading ? "Deleting..." : "Delete Variant"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Products;
