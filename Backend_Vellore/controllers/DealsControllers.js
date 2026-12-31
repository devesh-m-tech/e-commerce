import { deals } from "../models/dealsModel.js";
import productModel from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";
import { Setting } from "../models/Setting.js";

const PRODUCT_SELECT_FIELDS =
  "pName pImage pStatus pCategory pSubCategory pBrand pPrice pPreviousPrice pOffer pStock pQuantity pSku pCode";
const VARIANT_SELECT_FIELDS =
  "attributes price stock isDefault previousPrice offer min";

// Parse date-only strings cleanly so deals start at 00:00:00 and end at 23:59:59.999 local server time
const parseStartDate = (value) => {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    const [y, m, d] = value.trim().split("-").map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  const dt = new Date(value);
  return isNaN(dt.getTime()) ? null : dt;
};

const parseEndDate = (value) => {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    const [y, m, d] = value.trim().split("-").map(Number);
    return new Date(y, m - 1, d, 23, 59, 59, 999);
  }
  const dt = new Date(value);
  return isNaN(dt.getTime()) ? null : dt;
};

const toBool = (val) => val === true || val === "true" || val === 1 || val === "1";

const DEFAULT_DEALS_PAGE_CONFIG = {
  heroBadge: "Festive Weaves & Heirloom Savings • Shri Deepaalaya Silks",
  heroTitle: "Royal Handloom Offers & Festive Deals",
  heroSubtitle:
    "Authentic handwoven pure silk sarees, auspicious wedding pattu, and handcrafted temple jewellery curated with limited-edition festive privileges directly from our Vellore vaults.",
  stats: [
    { value: "Up to 25% OFF", label: "Authentic Handlooms" },
    { value: "100% Pure Silk", label: "Silk Mark Certified" },
    { value: "24–48h Dispatch", label: "From Vellore Showroom" },
    { value: "Free Insured Air", label: "On Eligible Orders" },
  ],
  spotlightRibbon: "LIMITED EDITION",
  showSummaryCards: true,
  summaryEyebrow: "CELEBRATION CATALOG",
  summaryHeading: "Active Store Offers & Collections",
  summarySubtitle:
    "Special edition packages curated by our master handloom stylists in Vellore.",
  productsEyebrow: "HANDPICKED PIECES",
  productsHeading: "Products with Exclusive Offer Pricing",
  productsSubtitle:
    "Direct weaver prices on qualifying bridal sarees and heirloom accessories.",
  showCouponsSection: true,
  couponsEyebrow: "COUPONS & COURTESIES",
  couponsHeading: "Boutique Discount Codes",
  couponsSubtitle:
    "Apply these promotional codes at checkout for instant order privileges.",
  showGuaranteeStrip: true,
  emptyTitle: "No Active Deals Right Now",
  emptySubtitle:
    "Our artisans are curating the next festive showcase. Explore our full collection or check back soon!",
};

const getOrCreateSettings = async () => {
  let settings = await Setting.findOne();
  if (!settings) {
    settings = new Setting();
    await settings.save();
  }
  return settings;
};

// Shared validator for products array
const validateAndNormalizeProducts = async (products) => {
  if (typeof products === "string") {
    try {
      products = JSON.parse(products);
    } catch {
      return { error: "Invalid products format. Expected JSON array." };
    }
  }

  if (!Array.isArray(products) || products.length === 0) {
    return { error: "At least one product is required for the deal" };
  }

  const normalized = [];
  for (const raw of products) {
    const item = { ...raw };
    if (
      !item.product ||
      item.dealPrice === undefined ||
      item.dealPrice === null ||
      item.dealDiscount === undefined ||
      item.dealDiscount === null
    ) {
      return {
        error: "Each product must have product ID, deal price, and deal discount",
      };
    }

    item.dealPrice = Number(item.dealPrice);
    item.dealDiscount = Number(item.dealDiscount);

    if (Number.isNaN(item.dealPrice) || item.dealPrice < 0) {
      return { error: "Deal price cannot be negative" };
    }

    if (
      Number.isNaN(item.dealDiscount) ||
      item.dealDiscount < 0 ||
      item.dealDiscount > 100
    ) {
      return { error: "Deal discount must be between 0 and 100" };
    }

    if (!item.variant || item.variant === "" || item.variant === "none") {
      item.variant = null;
    }

    const productExists = await productModel.findById(item.product);
    if (!productExists) {
      return { error: `Product with ID ${item.product} not found` };
    }

    if (item.variant) {
      const variantExists = await ProductVariant.findOne({
        _id: item.variant,
        productId: item.product,
      });
      if (!variantExists) {
        item.variant = null;
      }
    }

    normalized.push({
      product: item.product,
      variant: item.variant,
      dealPrice: item.dealPrice,
      dealDiscount: item.dealDiscount,
    });
  }

  return { products: normalized };
};

// ── GET /api/deals/config (Public) ──
export const getDealsPageConfig = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const raw = settings.dealsPage?.toObject ? settings.dealsPage.toObject() : settings.dealsPage;
    const merged = {
      ...DEFAULT_DEALS_PAGE_CONFIG,
      ...(raw || {}),
      stats:
        Array.isArray(raw?.stats) && raw.stats.length > 0
          ? raw.stats
          : DEFAULT_DEALS_PAGE_CONFIG.stats,
    };

    return res.status(200).json({
      success: true,
      config: merged,
    });
  } catch (error) {
    console.error("Error fetching deals page config:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to fetch deals page configuration",
    });
  }
};

// ── PUT /api/deals/config (Admin) ──
export const updateDealsPageConfig = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const current = settings.dealsPage?.toObject
      ? settings.dealsPage.toObject()
      : { ...DEFAULT_DEALS_PAGE_CONFIG };

    const allowedKeys = Object.keys(DEFAULT_DEALS_PAGE_CONFIG);
    const nextConfig = { ...current };

    for (const key of allowedKeys) {
      if (req.body[key] !== undefined) {
        if (key === "stats") {
          const incomingStats = Array.isArray(req.body.stats) ? req.body.stats : [];
          nextConfig.stats = incomingStats
            .slice(0, 6)
            .map((s) => ({
              value: String(s?.value || "").trim(),
              label: String(s?.label || "").trim(),
            }))
            .filter((s) => s.value || s.label);
        } else if (
          key === "showSummaryCards" ||
          key === "showCouponsSection" ||
          key === "showGuaranteeStrip"
        ) {
          nextConfig[key] = toBool(req.body[key]);
        } else {
          nextConfig[key] = String(req.body[key]).trim();
        }
      }
    }

    settings.dealsPage = nextConfig;
    if (req.user) {
      settings.updatedBy = {
        adminId: req.user._id,
        adminName: req.user.name || req.user.email || "Admin",
        updatedAt: new Date(),
      };
    }

    await settings.save();

    return res.status(200).json({
      success: true,
      message: "Deals page settings updated successfully",
      config: settings.dealsPage,
    });
  } catch (error) {
    console.error("Error updating deals page config:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to update deals page settings: " + error.message,
    });
  }
};

// ── POST /api/add/deals (Admin) ──
export const adddeals = async (req, res) => {
  try {
    const {
      title,
      content,
      products,
      startDate,
      endDate,
      status,
      badge,
      isFeatured,
      priority,
      imageUrl,
    } = req.body;

    const finalImage = req.file?.path || (typeof imageUrl === "string" ? imageUrl.trim() : "");
    if (!finalImage) {
      return res.status(400).json({
        success: false,
        error: "Banner image file or image URL is required",
      });
    }

    if (!title?.trim() || !content?.trim() || !products || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: "Title, content, products, start date, and end date are required",
      });
    }

    const { products: validProducts, error: productsError } =
      await validateAndNormalizeProducts(products);
    if (productsError) {
      return res.status(400).json({ success: false, error: productsError });
    }

    const start = parseStartDate(startDate);
    const end = parseEndDate(endDate);
    if (!start || !end) {
      return res.status(400).json({
        success: false,
        error: "Please provide valid start and end dates",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
      return res.status(400).json({
        success: false,
        error: "Start date cannot be in the past",
      });
    }

    if (end < start) {
      return res.status(400).json({
        success: false,
        error: "End date must be on or after start date",
      });
    }

    const safeStatus =
      status && ["active", "inactive", "expired"].includes(status) ? status : "active";
    const featuredFlag = toBool(isFeatured);

    if (featuredFlag) {
      await deals.updateMany({}, { isFeatured: false });
    }

    const newDeal = new deals({
      title: title.trim(),
      content: content.trim(),
      image: finalImage,
      badge: badge?.trim() || "Festive Deal",
      isFeatured: featuredFlag,
      priority: Number.isFinite(Number(priority)) ? Number(priority) : 0,
      products: validProducts,
      startDate: start,
      endDate: end,
      status: safeStatus,
    });

    await newDeal.save();

    const populated = await deals
      .findById(newDeal._id)
      .populate({ path: "products.product", select: PRODUCT_SELECT_FIELDS })
      .populate({ path: "products.variant", select: VARIANT_SELECT_FIELDS });

    res.status(201).json({
      success: true,
      message: "Deal added successfully",
      deals: populated,
    });
  } catch (error) {
    console.error("Error adding deal:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add deal: " + error.message,
    });
  }
};

// ── GET /api/all/deals (Supports ?activeOnly=true&status=active) ──
export const getAlldeals = async (req, res) => {
  try {
    const now = new Date();
    // Auto-update status of deals whose endDate has passed
    await deals.updateMany(
      { endDate: { $lt: now }, status: "active" },
      { status: "expired" }
    );

    const { activeOnly, status } = req.query;
    const filter = {};

    if (activeOnly === "true" || activeOnly === "1") {
      filter.status = "active";
      filter.startDate = { $lte: now };
      filter.endDate = { $gte: now };
    } else if (status && ["active", "inactive", "expired"].includes(status)) {
      filter.status = status;
    }

    const allDeals = await deals
      .find(filter)
      .populate({
        path: "products.product",
        select: PRODUCT_SELECT_FIELDS,
      })
      .populate({
        path: "products.variant",
        select: VARIANT_SELECT_FIELDS,
      })
      .sort({ isFeatured: -1, priority: -1, createdAt: -1 });

    res.json({
      success: true,
      count: allDeals.length,
      deals: allDeals,
    });
  } catch (error) {
    console.error("Error getting deals:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch deals. Please try again.",
    });
  }
};

// ── GET /api/deals/:dealsId ──
export const getdealsById = async (req, res) => {
  try {
    const deal = await deals
      .findById(req.params.dealsId)
      .populate({
        path: "products.product",
        select: PRODUCT_SELECT_FIELDS,
      })
      .populate({
        path: "products.variant",
        select: VARIANT_SELECT_FIELDS,
      });

    if (!deal) {
      return res.status(404).json({
        success: false,
        error: "Deal not found",
      });
    }

    res.json({
      success: true,
      deals: deal,
    });
  } catch (error) {
    console.error("Error getting deal:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch deal. Please try again.",
    });
  }
};

// ── PUT /api/update/deals/:dealsId (Admin) ──
export const updatedeals = async (req, res) => {
  try {
    const existing = await deals.findById(req.params.dealsId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: "Deal not found",
      });
    }

    const {
      title,
      content,
      products,
      startDate,
      endDate,
      status,
      badge,
      isFeatured,
      priority,
      imageUrl,
    } = req.body;

    const updateData = {};
    if (title !== undefined && title.trim()) updateData.title = title.trim();
    if (content !== undefined && content.trim()) updateData.content = content.trim();
    if (badge !== undefined) updateData.badge = badge.trim() || "Festive Deal";
    if (priority !== undefined && priority !== "") {
      updateData.priority = Number.isFinite(Number(priority)) ? Number(priority) : 0;
    }

    if (status !== undefined) {
      if (!["active", "inactive", "expired"].includes(status)) {
        return res.status(400).json({
          success: false,
          error: "Status must be one of: active, inactive, expired",
        });
      }
      updateData.status = status;
    }

    if (isFeatured !== undefined) {
      const featuredFlag = toBool(isFeatured);
      if (featuredFlag) {
        await deals.updateMany(
          { _id: { $ne: existing._id } },
          { isFeatured: false }
        );
      }
      updateData.isFeatured = featuredFlag;
    }

    if (req.file?.path) {
      updateData.image = req.file.path;
    } else if (typeof imageUrl === "string" && imageUrl.trim()) {
      updateData.image = imageUrl.trim();
    }

    if (products !== undefined) {
      const { products: validProducts, error: productsError } =
        await validateAndNormalizeProducts(products);
      if (productsError) {
        return res.status(400).json({ success: false, error: productsError });
      }
      updateData.products = validProducts;
    }

    // Support updating either startDate, endDate, or both
    const nextStart = startDate ? parseStartDate(startDate) : existing.startDate;
    const nextEnd = endDate ? parseEndDate(endDate) : existing.endDate;

    if ((startDate && !nextStart) || (endDate && !nextEnd)) {
      return res.status(400).json({
        success: false,
        error: "Please provide valid start and end dates",
      });
    }

    if (startDate || endDate) {
      if (nextEnd < nextStart) {
        return res.status(400).json({
          success: false,
          error: "End date must be on or after start date",
        });
      }
      updateData.startDate = nextStart;
      updateData.endDate = nextEnd;
    }

    const updatedDeal = await deals
      .findByIdAndUpdate(req.params.dealsId, updateData, {
        new: true,
        runValidators: true,
      })
      .populate({
        path: "products.product",
        select: PRODUCT_SELECT_FIELDS,
      })
      .populate({
        path: "products.variant",
        select: VARIANT_SELECT_FIELDS,
      });

    res.json({
      success: true,
      message: "Deal updated successfully",
      deals: updatedDeal,
    });
  } catch (error) {
    console.error("Error updating deal:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update deal. Please try again.",
    });
  }
};

// ── PATCH /api/deals/:dealsId/toggle-status (Admin) ──
export const toggleDealStatus = async (req, res) => {
  try {
    const deal = await deals.findById(req.params.dealsId);
    if (!deal) {
      return res.status(404).json({ success: false, error: "Deal not found" });
    }

    const requested = req.body?.status;
    let nextStatus;
    if (requested && ["active", "inactive", "expired"].includes(requested)) {
      nextStatus = requested;
    } else {
      nextStatus = deal.status === "active" ? "inactive" : "active";
    }

    if (nextStatus === "active" && deal.endDate < new Date()) {
      return res.status(400).json({
        success: false,
        error: "Cannot activate an expired deal. Please extend its end date first.",
      });
    }

    deal.status = nextStatus;
    await deal.save();

    const populated = await deals
      .findById(deal._id)
      .populate({ path: "products.product", select: PRODUCT_SELECT_FIELDS })
      .populate({ path: "products.variant", select: VARIANT_SELECT_FIELDS });

    res.json({
      success: true,
      message: `Deal marked as ${nextStatus}`,
      deals: populated,
    });
  } catch (error) {
    console.error("Error toggling deal status:", error);
    res.status(500).json({ success: false, error: "Failed to toggle deal status" });
  }
};

// ── PATCH /api/deals/:dealsId/featured (Admin) ──
export const setFeaturedDeal = async (req, res) => {
  try {
    const deal = await deals.findById(req.params.dealsId);
    if (!deal) {
      return res.status(404).json({ success: false, error: "Deal not found" });
    }

    const nextFeatured =
      req.body?.isFeatured !== undefined ? toBool(req.body.isFeatured) : !deal.isFeatured;

    if (nextFeatured) {
      await deals.updateMany({ _id: { $ne: deal._id } }, { isFeatured: false });
    }

    deal.isFeatured = nextFeatured;
    await deal.save();

    const populated = await deals
      .findById(deal._id)
      .populate({ path: "products.product", select: PRODUCT_SELECT_FIELDS })
      .populate({ path: "products.variant", select: VARIANT_SELECT_FIELDS });

    res.json({
      success: true,
      message: nextFeatured
        ? "Deal set as Featured Spotlight on /deals"
        : "Deal removed from Featured Spotlight",
      deals: populated,
    });
  } catch (error) {
    console.error("Error updating featured deal:", error);
    res.status(500).json({ success: false, error: "Failed to update featured deal" });
  }
};

// ── DELETE /api/delete/deals/:dealsId (Admin) ──
export const deletedeals = async (req, res) => {
  try {
    const deal = await deals.findById(req.params.dealsId);

    if (!deal) {
      return res.status(404).json({
        success: false,
        error: "Deal not found",
      });
    }

    await deals.findByIdAndDelete(req.params.dealsId);

    res.json({
      success: true,
      message: "Deal deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting deal:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete deal. Please try again.",
    });
  }
};
