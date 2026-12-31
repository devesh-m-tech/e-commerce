import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Clock,
  Percent,
  ArrowRight,
  ShieldCheck,
  Check,
  Copy,
  Flame,
  ChevronRight,
  Gem,
  Store,
  CheckCircle2,
  ShoppingBag,
  Tag,
  X,
  AlertCircle,
  RefreshCw
} from "lucide-react";
import Heading from "../Heading";
import { getActiveDeals, getDealsPageConfig } from "../../APi/deals";
import { couponApi } from "../../APi/couponApi";
import { SERVER_URL } from "../../config/envConfig.js";
import "./DealsPage.css";

const DEFAULT_PAGE_CONFIG = {
  heroBadge: "Festive Weaves & Heirloom Savings • Shri Deepaalaya Silks",
  heroTitle: "Royal Handloom Offers & Festive Deals",
  heroSubtitle:
    "Authentic handwoven pure silk sarees, auspicious wedding pattu, and handcrafted temple jewellery curated with limited-edition festive privileges directly from our Vellore vaults.",
  stats: [
    { value: "Up to 25% OFF", label: "Authentic Handlooms" },
    { value: "100% Pure Silk", label: "Silk Mark Certified" },
    { value: "24–48h Dispatch", label: "From Vellore Showroom" },
    { value: "Free Insured Air", label: "On Eligible Orders" }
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
    "Our artisans are curating the next festive showcase. Explore our full collection or check back soon!"
};

const formatImageUrl = (url) => {
  if (!url) return "";
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
    return trimmed;
  }
  const clean = trimmed.replace(/\\/g, "/").replace(/^\/+/, "");
  return `${SERVER_URL}/${clean}`;
};

const formatPrice = (price) => {
  const num = Number(price);
  if (Number.isNaN(num)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(num);
};

const calculateRemaining = (endDateStr) => {
  if (!endDateStr) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: false, formattedDate: "" };
  }
  const target = new Date(endDateStr).getTime();
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: false, formattedDate: "" };
  }
  const diff = target - Date.now();
  const formattedDate = new Date(endDateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true, formattedDate };
  }

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    isExpired: false,
    formattedDate
  };
};

const getProductImage = (product, dealImg) => {
  const fallbackImg = formatImageUrl(dealImg);
  if (!product) return fallbackImg;

  const pImg = product.pImage;
  if (Array.isArray(pImg) && pImg.length > 0 && typeof pImg[0] === "string") {
    return formatImageUrl(pImg[0]) || fallbackImg;
  }
  if (typeof pImg === "string") {
    const trimmed = pImg.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed) && parsed[0]) {
          return formatImageUrl(parsed[0]) || fallbackImg;
        }
      } catch {
        // Ignore parse error and fall through
      }
    }
    const first = trimmed.split(/\s+/)[0];
    if (first) return formatImageUrl(first) || fallbackImg;
  }
  return fallbackImg;
};

const DealsPage = () => {
  const navigate = useNavigate();
  const [deals, setDeals] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [pageConfig, setPageConfig] = useState(DEFAULT_PAGE_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Offers");
  const [selectedDealId, setSelectedDealId] = useState(null);
  const [copiedCode, setCopiedCode] = useState("");
  const [appliedCode, setAppliedCode] = useState(() => {
    try {
      const stored = localStorage.getItem("appliedCoupon");
      return stored ? JSON.parse(stored)?.code || "" : "";
    } catch {
      return "";
    }
  });
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false,
    formattedDate: ""
  });

  const loadPageData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dealsResult, configResult, couponsResult] = await Promise.allSettled([
        getActiveDeals(),
        getDealsPageConfig(),
        couponApi.getActiveCoupons()
      ]);

      if (dealsResult.status === "fulfilled") {
        const res = dealsResult.value;
        const rawDeals = Array.isArray(res?.deals)
          ? res.deals
          : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
          ? res
          : [];
        setDeals(rawDeals);
      } else {
        setDeals([]);
        setError("Unable to load active deals from server. Please try again.");
      }

      if (configResult.status === "fulfilled" && configResult.value?.config) {
        setPageConfig((prev) => ({
          ...prev,
          ...configResult.value.config,
          stats: Array.isArray(configResult.value.config.stats)
            ? configResult.value.config.stats
            : prev.stats
        }));
      }

      if (
        couponsResult.status === "fulfilled" &&
        couponsResult.value?.success &&
        Array.isArray(couponsResult.value.coupons)
      ) {
        const mapped = couponsResult.value.coupons.map((c) => ({
          _id: c._id,
          code: c.code,
          badge: c.badge || "Special Silk Courtesy",
          discount:
            c.title ||
            (c.discountType === "percentage"
              ? `Flat ${c.discountValue}% OFF`
              : c.discountType === "flat"
              ? `₹${Number(c.discountValue || 0).toLocaleString("en-IN")} OFF`
              : "Free Air Shipping"),
          desc:
            c.description ||
            (c.minOrderValue > 0
              ? `Valid on orders above ₹${Number(c.minOrderValue).toLocaleString("en-IN")}`
              : "Valid on all eligible orders"),
          expiry: c.endDate
            ? `Valid till ${new Date(c.endDate).toLocaleDateString("en-IN", {
                month: "short",
                day: "numeric",
                year: "numeric"
              })}`
            : "Ongoing Offer",
          discountType: c.discountType,
          discountValue: c.discountValue,
          minOrderValue: c.minOrderValue || 0
        }));
        setCoupons(mapped);
      } else {
        setCoupons([]);
      }
    } catch (err) {
      setError("Failed to load deals page. Please refresh.");
      setDeals([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    loadPageData();
  }, [loadPageData]);

  const handleApplyVoucher = (voucher) => {
    try {
      const couponObj = {
        code: voucher.code,
        discountType: voucher.discountType || "percentage",
        discountValue: voucher.discountValue || 0,
        minOrderValue: voucher.minOrderValue || 0,
        title: voucher.discount || voucher.code,
        badge: voucher.badge,
        freeShipping: voucher.discountType === "free_shipping"
      };
      localStorage.setItem("appliedCoupon", JSON.stringify(couponObj));
      setAppliedCode(voucher.code);
      window.dispatchEvent(new Event("couponUpdated"));
    } catch (e) {
      console.error("Failed to apply voucher:", e);
    }
  };

  const handleCopyCode = (code) => {
    if (!code) return;
    try {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(""), 2200);
    } catch (e) {
      console.error("Clipboard copy failed:", e);
    }
  };

  // Pick spotlight deal: explicitly featured first, else first active deal from backend order
  const heroDeal = useMemo(() => {
    if (!Array.isArray(deals) || deals.length === 0) return null;
    return deals.find((d) => d.isFeatured) || deals[0];
  }, [deals]);

  // Live countdown connected to heroDeal.endDate
  useEffect(() => {
    const targetDate = heroDeal?.endDate;
    if (!targetDate) return;

    const tick = () => setTimeLeft(calculateRemaining(targetDate));
    tick();

    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [heroDeal?.endDate]);

  // Flatten valid linked products across active deals
  const allDealProducts = useMemo(() => {
    const items = [];
    if (!Array.isArray(deals)) return items;

    deals.forEach((deal) => {
      if (!Array.isArray(deal?.products)) return;
      deal.products.forEach((dp) => {
        if (!dp || !dp.product || typeof dp.product !== "object" || !dp.product._id) {
          return;
        }
        const prod = dp.product;
        const origPrice = Number(dp.variant?.price) || Number(prod.pPrice) || Number(prod.pPreviousPrice) || 0;
        const dealPrice = Number(dp.dealPrice);
        const dealDiscount =
          dp.dealDiscount !== undefined && dp.dealDiscount !== null
            ? Number(dp.dealDiscount)
            : origPrice > 0 && dealPrice < origPrice
            ? Math.round(((origPrice - dealPrice) / origPrice) * 100)
            : 0;
        const stockCount =
          dp.variant && typeof dp.variant.stock === "number"
            ? dp.variant.stock
            : typeof prod.pStock === "number"
            ? prod.pStock
            : typeof prod.pQuantity === "number"
            ? prod.pQuantity
            : null;

        items.push({
          dealId: deal._id,
          dealTitle: deal.title,
          dealBadge: deal.badge || "Festive Deal",
          dealImage: deal.image,
          dealEndDate: deal.endDate,
          dealDiscount,
          dealPrice: Number.isFinite(dealPrice) ? dealPrice : origPrice,
          originalPrice: origPrice,
          stockCount,
          product: prod,
          variant: dp.variant || null
        });
      });
    });
    return items;
  }, [deals]);

  // Dynamically derive category filter pills from actual active deal products
  const dynamicCategories = useMemo(() => {
    const catSet = new Set();
    allDealProducts.forEach((item) => {
      const cat = String(item.product?.pCategory || "").trim();
      if (cat) catSet.add(cat);
    });
    return ["All Offers", ...Array.from(catSet)];
  }, [allDealProducts]);

  // Reset selected category if it no longer exists after refresh
  useEffect(() => {
    if (selectedCategory !== "All Offers" && !dynamicCategories.includes(selectedCategory)) {
      setSelectedCategory("All Offers");
    }
  }, [dynamicCategories, selectedCategory]);

  const filteredProducts = useMemo(() => {
    return allDealProducts.filter((item) => {
      if (selectedDealId && item.dealId !== selectedDealId) return false;
      if (selectedCategory === "All Offers") return true;
      return String(item.product?.pCategory || "").trim() === selectedCategory;
    });
  }, [allDealProducts, selectedCategory, selectedDealId]);

  const selectedDealTitle = useMemo(() => {
    if (!selectedDealId) return "";
    return deals.find((d) => d._id === selectedDealId)?.title || "";
  }, [deals, selectedDealId]);

  const handleSelectDeal = (dealId) => {
    setSelectedDealId((prev) => (prev === dealId ? null : dealId));
    setSelectedCategory("All Offers");
    const gridEl = document.getElementById("sds-products-grid");
    if (gridEl) {
      gridEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const getValidProductCount = (deal) =>
    Array.isArray(deal?.products)
      ? deal.products.filter((dp) => dp?.product && typeof dp.product === "object" && dp.product._id).length
      : 0;

  return (
    <>
      <Heading
        title={`${pageConfig.heroTitle} | Shri Deepaalaya Silks`}
        description={pageConfig.heroSubtitle}
        keywords="silk saree deals, Kanchipuram discount, bridal silk offer, Shri Deepaalaya Silks deals, pure silk offers India, temple jewellery sale"
      />

      <div className="sds-deals-page">
        {/* ── Dynamic Hero Header ── */}
        <header className="sds-deals-hero">
          <div className="sds-deals-hero-bg-overlay" />
          <div className="sds-deals-container">
            <nav className="sds-deals-breadcrumbs" aria-label="Breadcrumb">
              <Link to="/" className="sds-bc-link">Home</Link>
              <span className="sds-bc-sep">/</span>
              <span className="sds-bc-current">Exclusive Offers</span>
            </nav>

            {pageConfig.heroBadge && (
              <div className="sds-deals-badge">
                <span>{pageConfig.heroBadge}</span>
              </div>
            )}

            <h1 className="sds-deals-title">{pageConfig.heroTitle}</h1>
            {pageConfig.heroSubtitle && (
              <p className="sds-deals-subtitle">{pageConfig.heroSubtitle}</p>
            )}

            {Array.isArray(pageConfig.stats) && pageConfig.stats.length > 0 && (
              <div className="sds-deals-stats-bar">
                {pageConfig.stats.map((stat, idx) => (
                  <React.Fragment key={`${stat.label}-${idx}`}>
                    {idx > 0 && <div className="sds-dstat-div" />}
                    <div className="sds-dstat-item">
                      <span className="sds-dstat-val">{stat.value}</span>
                      <span className="sds-dstat-lbl">{stat.label}</span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* ── Main Content Container ── */}
        <main className="sds-deals-container sds-deals-main-content">
          {error && (
            <div className="sds-deals-error-banner" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
              <button type="button" onClick={loadPageData} className="sds-deals-retry-btn">
                <RefreshCw size={14} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* ── Loading Skeleton ── */}
          {loading ? (
            <section className="sds-deal-products-sec">
              <div className="sds-products-grid">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="sds-deal-prod-card sds-shimmer-card">
                    <div className="sds-shimmer-img" />
                    <div className="sds-shimmer-body">
                      <div className="sds-shimmer-line line-sm" />
                      <div className="sds-shimmer-line line-lg" />
                      <div className="sds-shimmer-line line-md" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : deals.length === 0 ? (
            /* ── Clean Admin-Controlled Empty State ── */
            <section className="sds-empty-state sds-empty-state-hero">
              <Tag size={44} className="sds-empty-icon" />
              <h2>{pageConfig.emptyTitle}</h2>
              <p>{pageConfig.emptySubtitle}</p>
              <div className="sds-spotlight-actions" style={{ justifyContent: "center" }}>
                <Link to="/products" className="sds-spotlight-btn-primary">
                  <span>Browse All Collections</span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/combo" className="sds-spotlight-btn-secondary">
                  <span>View Combos</span>
                </Link>
              </div>
            </section>
          ) : (
            <>
              {/* ── Featured Deal Spotlight Banner ── */}
              {heroDeal && (
                <section className="sds-spotlight-card" aria-label="Featured Offer Spotlight">
                  <div className="sds-spotlight-inner">
                    <div className="sds-spotlight-text">
                      <div className="sds-spotlight-tag">
                        <Flame size={14} />
                        <span>{heroDeal.badge || "Featured Festive Deal"}</span>
                      </div>
                      <h2 className="sds-spotlight-title">{heroDeal.title}</h2>
                      <p className="sds-spotlight-desc">{heroDeal.content}</p>

                      <div className="sds-countdown-wrap">
                        <span className="sds-countdown-label">
                          <Clock size={14} />
                          <span>{timeLeft.isExpired ? "Offer Ended" : "Offer Ends In:"}</span>
                        </span>
                        <div className="sds-countdown-grid">
                          <div className="sds-time-box">
                            <span className="sds-time-val">{String(timeLeft.days).padStart(2, "0")}</span>
                            <span className="sds-time-sub">Days</span>
                          </div>
                          <span className="sds-time-colon">:</span>
                          <div className="sds-time-box">
                            <span className="sds-time-val">{String(timeLeft.hours).padStart(2, "0")}</span>
                            <span className="sds-time-sub">Hours</span>
                          </div>
                          <span className="sds-time-colon">:</span>
                          <div className="sds-time-box">
                            <span className="sds-time-val">{String(timeLeft.minutes).padStart(2, "0")}</span>
                            <span className="sds-time-sub">Mins</span>
                          </div>
                          <span className="sds-time-colon">:</span>
                          <div className="sds-time-box">
                            <span className="sds-time-val">{String(timeLeft.seconds).padStart(2, "0")}</span>
                            <span className="sds-time-sub">Secs</span>
                          </div>
                        </div>
                        {timeLeft.formattedDate && (
                          <span className="sds-countdown-date-hint">
                            {timeLeft.isExpired
                              ? `(Ended on ${timeLeft.formattedDate})`
                              : `(Valid till ${timeLeft.formattedDate})`}
                          </span>
                        )}
                      </div>

                      <div className="sds-spotlight-actions">
                        <button
                          type="button"
                          onClick={() => handleSelectDeal(heroDeal._id)}
                          className="sds-spotlight-btn-primary"
                        >
                          <span>Explore Deal Products</span>
                          <ArrowRight size={16} />
                        </button>
                        <Link to="/products" className="sds-spotlight-btn-secondary">
                          <span>All Collections</span>
                        </Link>
                      </div>
                    </div>

                    <div className="sds-spotlight-media">
                      <img
                        src={formatImageUrl(heroDeal.image)}
                        alt={heroDeal.title}
                        className="sds-spotlight-img"
                      />
                      {pageConfig.spotlightRibbon && (
                        <div className="sds-spotlight-ribbon">
                          <span>{pageConfig.spotlightRibbon}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {/* ── Active Deals Summary Cards ── */}
              {pageConfig.showSummaryCards && deals.length > 0 && (
                <section className="sds-deals-summary-sec">
                  <div className="sds-sec-heading">
                    {pageConfig.summaryEyebrow && (
                      <span className="sds-sec-eyebrow">{pageConfig.summaryEyebrow}</span>
                    )}
                    <h2>{pageConfig.summaryHeading}</h2>
                    {pageConfig.summarySubtitle && <p>{pageConfig.summarySubtitle}</p>}
                  </div>

                  <div className="sds-summary-cards-grid">
                    {deals.map((d) => {
                      const validCount = getValidProductCount(d);
                      const isSelected = selectedDealId === d._id;
                      const endLabel = d.endDate
                        ? new Date(d.endDate).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                          })
                        : "";

                      return (
                        <div
                          key={d._id}
                          className={`sds-deal-summary-card ${isSelected ? "is-selected-deal" : ""}`}
                        >
                          <div className="sds-dsc-image-wrap">
                            <img
                              src={formatImageUrl(d.image)}
                              alt={d.title}
                              className="sds-dsc-img"
                            />
                            <div className="sds-dsc-badge">
                              <Percent size={13} />
                              <span>{d.badge || "Festive Deal"}</span>
                            </div>
                          </div>
                          <div className="sds-dsc-body">
                            <h3>{d.title}</h3>
                            <p>{d.content}</p>
                            {endLabel && (
                              <span className="sds-dsc-expiry">
                                <Clock size={12} />
                                <span>Valid till {endLabel}</span>
                              </span>
                            )}
                            <div className="sds-dsc-footer">
                              <span className="sds-dsc-count">
                                <Gem size={13} />
                                <span>
                                  {validCount} {validCount === 1 ? "Featured Piece" : "Featured Pieces"}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleSelectDeal(d._id)}
                                className="sds-dsc-link sds-dsc-link-btn"
                              >
                                <span>{isSelected ? "Showing Items" : "View Items"}</span>
                                <ChevronRight size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* ── Products on Deal Grid ── */}
              <section id="sds-products-grid" className="sds-deal-products-sec">
                <div className="sds-sec-heading">
                  {pageConfig.productsEyebrow && (
                    <span className="sds-sec-eyebrow">{pageConfig.productsEyebrow}</span>
                  )}
                  <h2>{pageConfig.productsHeading}</h2>
                  {pageConfig.productsSubtitle && <p>{pageConfig.productsSubtitle}</p>}
                </div>

                {/* Selected Deal Filter Indicator */}
                {selectedDealId && selectedDealTitle && (
                  <div className="sds-active-deal-chip-wrap">
                    <span className="sds-active-deal-chip">
                      <span>Showing deal: <strong>{selectedDealTitle}</strong></span>
                      <button
                        type="button"
                        onClick={() => setSelectedDealId(null)}
                        aria-label="Clear deal filter"
                      >
                        <X size={14} />
                      </button>
                    </span>
                  </div>
                )}

                {/* Dynamic Category Filter Pills */}
                {dynamicCategories.length > 1 && (
                  <div className="sds-filter-pill-bar">
                    {dynamicCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`sds-cat-pill ${selectedCategory === cat ? "is-active" : ""}`}
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                {filteredProducts.length === 0 ? (
                  <div className="sds-empty-state">
                    <Tag size={38} className="sds-empty-icon" />
                    <h3>No Products Match This Filter</h3>
                    <p>Reset filters to see all available deal products.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory("All Offers");
                        setSelectedDealId(null);
                      }}
                      className="sds-spotlight-btn-primary"
                    >
                      Show All Deal Products
                    </button>
                  </div>
                ) : (
                  <div className="sds-products-grid">
                    {filteredProducts.map((item, index) => {
                      const prod = item.product;
                      const img = getProductImage(prod, item.dealImage);
                      const savings = Math.max(0, item.originalPrice - item.dealPrice);
                      const isOutOfStock = item.stockCount !== null && item.stockCount <= 0;

                      return (
                        <div key={`${item.dealId}-${prod._id}-${index}`} className="sds-deal-prod-card">
                          <div className="sds-prod-img-box">
                            <img src={img} alt={prod.pName} className="sds-prod-img" />
                            {item.dealDiscount > 0 && (
                              <span className="sds-prod-discount-badge">{item.dealDiscount}% OFF</span>
                            )}
                            {isOutOfStock && (
                              <span className="sds-prod-oos-badge">Out of Stock</span>
                            )}
                            <div className="sds-prod-deal-tag">{item.dealTitle}</div>
                          </div>

                          <div className="sds-prod-details">
                            <span className="sds-prod-category">
                              {prod.pCategory || "Collection"}
                            </span>
                            <h4 className="sds-prod-title">
                              <Link to={`/product/${prod._id}`}>{prod.pName}</Link>
                            </h4>

                            <div className="sds-prod-pricing">
                              <div className="sds-price-stack">
                                <span className="sds-deal-price">{formatPrice(item.dealPrice)}</span>
                                {item.originalPrice > item.dealPrice && (
                                  <span className="sds-orig-price">{formatPrice(item.originalPrice)}</span>
                                )}
                              </div>
                              {savings > 0 && (
                                <span className="sds-savings-badge">Save {formatPrice(savings)}</span>
                              )}
                            </div>

                            <div className="sds-prod-actions">
                              <Link to={`/product/${prod._id}`} className="sds-prod-view-btn">
                                <span>{isOutOfStock ? "View Details" : "View Piece"}</span>
                                <ArrowRight size={14} />
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {/* ── Dynamic Coupons / Vouchers Section ── */}
          {pageConfig.showCouponsSection && coupons.length > 0 && (
            <section className="sds-vouchers-section" aria-label="Discount Vouchers">
              <div className="sds-sec-heading">
                {pageConfig.couponsEyebrow && (
                  <span className="sds-sec-eyebrow">{pageConfig.couponsEyebrow}</span>
                )}
                <h2>{pageConfig.couponsHeading}</h2>
                {pageConfig.couponsSubtitle && <p>{pageConfig.couponsSubtitle}</p>}
              </div>

              <div className="sds-vouchers-grid">
                {coupons.map((v) => {
                  const isCopied = copiedCode === v.code;
                  const isApplied = appliedCode === v.code;
                  return (
                    <div key={v.code} className="sds-voucher-card">
                      <div className="sds-voucher-left">
                        <div className="sds-voucher-badge">{v.badge}</div>
                        <div className="sds-voucher-discount">{v.discount}</div>
                        <p className="sds-voucher-desc">{v.desc}</p>
                        <div className="sds-voucher-meta-row">
                          <span className="sds-voucher-expiry">
                            <Clock size={12} />
                            <span>{v.expiry}</span>
                          </span>
                          {v.minOrderValue > 0 && (
                            <span className="sds-voucher-min-pill">
                              Min Order ₹{Number(v.minOrderValue).toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="sds-voucher-divider">
                        <div className="sds-voucher-notch-top" />
                        <div className="sds-voucher-dash-line" />
                        <div className="sds-voucher-notch-bottom" />
                      </div>

                      <div className="sds-voucher-right">
                        <span className="sds-code-label">PROMO CODE</span>
                        <div className="sds-code-val">{v.code}</div>
                        <div className="sds-voucher-btns">
                          <button
                            type="button"
                            className={`sds-copy-btn ${isCopied ? "is-copied" : ""}`}
                            onClick={() => handleCopyCode(v.code)}
                          >
                            {isCopied ? (
                              <>
                                <Check size={14} />
                                <span>COPIED!</span>
                              </>
                            ) : (
                              <>
                                <Copy size={14} />
                                <span>COPY CODE</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            className={`sds-apply-voucher-btn ${isApplied ? "is-applied" : ""}`}
                            onClick={() => {
                              if (isApplied) {
                                navigate("/cart");
                              } else {
                                handleApplyVoucher(v);
                              }
                            }}
                          >
                            {isApplied ? (
                              <>
                                <CheckCircle2 size={14} />
                                <span>APPLIED (CART &rarr;)</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag size={14} />
                                <span>APPLY IN CART</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── Showroom Heritage Guarantee Strip ── */}
          {pageConfig.showGuaranteeStrip && (
            <section className="sds-guarantee-card">
              <div className="sds-guarantee-grid">
                <div className="sds-g-item">
                  <div className="sds-g-icon-box"><Gem size={22} /></div>
                  <div className="sds-g-info">
                    <strong>100% Pure Silk Mark</strong>
                    <span>Every saree comes with authentic national Silk Mark certification tag.</span>
                  </div>
                </div>
                <div className="sds-g-item">
                  <div className="sds-g-icon-box"><ShieldCheck size={22} /></div>
                  <div className="sds-g-info">
                    <strong>Direct Weaver Pricing</strong>
                    <span>Authentic Kanchipuram master weavers with zero intermediary markups.</span>
                  </div>
                </div>
                <div className="sds-g-item">
                  <div className="sds-g-icon-box"><Store size={22} /></div>
                  <div className="sds-g-info">
                    <strong>Vellore Flagship Vaults</strong>
                    <span>Inspected, steamed, and dispatched directly from Gandhi Road, Vellore.</span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </>
  );
};

export default DealsPage;
