import mongoose from "mongoose";

const settingSchema = new mongoose.Schema(
  {
    storeDetails: {
      storeName: { type: String, default: "Shri Deepaalaya Silks" },
      legalName: { type: String, default: "Shri Deepaalaya Silks Pvt Ltd" },
      tagline: { type: String, default: "Heritage of Pure Silk & Traditional Weaves" },
      gstin: { type: String, default: "33AAECS1234F1Z8" },
      pan: { type: String, default: "AAECS1234F" },
      phone: { type: String, default: "+91 94432 18920" },
      whatsapp: { type: String, default: "+91 98423 45678" },
      email: { type: String, default: "support@shrideepaalayasilks.com" },
      address: {
        street: { type: String, default: "No. 42, Katpadi Main Road, Silk Paradise Complex" },
        city: { type: String, default: "Vellore" },
        state: { type: String, default: "Tamil Nadu" },
        pincode: { type: String, default: "632004" },
        country: { type: String, default: "India" }
      },
      supportHours: { type: String, default: "Mon - Sat: 9:30 AM - 8:30 PM (IST)" }
    },
    orderRules: {
      minOrderAmount: { type: Number, default: 499 },
      freeShippingThreshold: { type: Number, default: 2999 },
      standardShippingFee: { type: Number, default: 120 },
      expressShippingFee: { type: Number, default: 250 },
      enableCod: { type: Boolean, default: true },
      maxCodLimit: { type: Number, default: 25000 },
      codHandlingFee: { type: Number, default: 50 },
      autoCancelUnpaidHours: { type: Number, default: 24 }
    },
    exchangePolicy: {
      enableExchange: { type: Boolean, default: false },
      exchangeWindowDays: { type: Number, default: 0 },
      requireUnboxingVideo: { type: Boolean, default: false },
      policyNotice: {
        type: String,
        default: "Strict No-Return & No-Exchange Policy. Every authentic handloom creation is carefully inspected and untouched."
      }
    },
    taxCurrency: {
      currencySymbol: { type: String, default: "₹" },
      currencyCode: { type: String, default: "INR" },
      silkGstRate: { type: Number, default: 5 },
      apparelGstRate: { type: Number, default: 12 },
      pricesInclusiveOfTax: { type: Boolean, default: true }
    },
    loyaltyWallet: {
      enabled: { type: Boolean, default: true },
      coinsRewardRatePercent: { type: Number, default: 1 },
      welcomeBonusCoins: { type: Number, default: 100 },
      coinRedemptionValueInr: { type: Number, default: 1 },
      maxRedemptionPercent: { type: Number, default: 20 },
      coinExpiryDays: { type: Number, default: 365 }
    },
    inventoryAlerts: {
      lowStockThreshold: { type: Number, default: 5 },
      allowBackorders: { type: Boolean, default: false },
      showUrgencyStockBadge: { type: Boolean, default: true }
    },
    invoicingAndNotifications: {
      invoicePrefix: { type: String, default: "SDS-INV-" },
      invoiceFooterNote: {
        type: String,
        default: "Pure Silk Mark Certified Genuine Handloom. Thank you for celebrating South Indian heritage with Shri Deepaalaya Silks!"
      },
      orderConfirmationSms: { type: Boolean, default: true },
      dispatchNotificationSms: { type: Boolean, default: true },
      deliveryConfirmationSms: { type: Boolean, default: true }
    },
    whatsappSettings: {
      enabled: { type: Boolean, default: true },
      provider: { type: String, default: "cloud_api" },
      businessPhoneNumber: { type: String, default: "+91 94432 18920" },
      ownerPhoneNumbers: { type: [String], default: ["+91 94432 18920"] },
      marketingEnabled: { type: Boolean, default: false },
      events: {
        orderConfirmationInvoice: {
          enabled: { type: Boolean, default: true },
          templateName: { type: String, default: "order_confirmation_invoice" },
          status: { type: String, default: "approved" },
        },
        orderShipped: {
          enabled: { type: Boolean, default: true },
          templateName: { type: String, default: "order_shipped" },
          status: { type: String, default: "approved" },
        },
        orderDelivered: {
          enabled: { type: Boolean, default: true },
          templateName: { type: String, default: "order_delivered" },
          status: { type: String, default: "approved" },
        },
        orderCancelled: {
          enabled: { type: Boolean, default: true },
          templateName: { type: String, default: "order_cancelled" },
          status: { type: String, default: "approved" },
        },
        refundProcessed: {
          enabled: { type: Boolean, default: true },
          templateName: { type: String, default: "refund_processed" },
          status: { type: String, default: "approved" },
        },
        ownerNewOrderAlert: {
          enabled: { type: Boolean, default: true },
          templateName: { type: String, default: "owner_new_order_alert" },
          status: { type: String, default: "approved" },
        },
      },
    },
    storeOperations: {
      maintenanceMode: { type: Boolean, default: false },
      maintenanceNotice: {
        type: String,
        default: "We are curating our newest bridal silk collection. Storefront will be back online shortly!"
      },
      announcementBarEnabled: { type: Boolean, default: true },
      announcementBarText: {
        type: String,
        default: "✨ Festive Silk Utsav: Get complimentary Pure Silk Mark pouch & free shipping on orders above ₹2,999!"
      },
      heroSection: {
        enableCustomBg: { type: Boolean, default: true },
        bgImage: {
          type: String,
          default: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1920&q=85"
        },
        title: { type: String, default: "Nice Summer Collection" },
        subtitle: { type: String, default: "A Good Looking, Comfortable Traditional Collection" },
        tag: { type: String, default: "Handloom Heritage" }
      }
    },
    dealsPage: {
      heroBadge: { type: String, default: "Festive Weaves & Heirloom Savings • Shri Deepaalaya Silks" },
      heroTitle: { type: String, default: "Royal Handloom Offers & Festive Deals" },
      heroSubtitle: {
        type: String,
        default: "Authentic handwoven pure silk sarees, auspicious wedding pattu, and handcrafted temple jewellery curated with limited-edition festive privileges directly from our Vellore vaults."
      },
      stats: {
        type: [
          {
            value: { type: String, default: "" },
            label: { type: String, default: "" }
          }
        ],
        default: [
          { value: "Up to 25% OFF", label: "Authentic Handlooms" },
          { value: "100% Pure Silk", label: "Silk Mark Certified" },
          { value: "24–48h Dispatch", label: "From Vellore Showroom" },
          { value: "Free Insured Air", label: "On Eligible Orders" }
        ]
      },
      spotlightRibbon: { type: String, default: "LIMITED EDITION" },
      showSummaryCards: { type: Boolean, default: true },
      summaryEyebrow: { type: String, default: "CELEBRATION CATALOG" },
      summaryHeading: { type: String, default: "Active Store Offers & Collections" },
      summarySubtitle: { type: String, default: "Special edition packages curated by our master handloom stylists in Vellore." },
      productsEyebrow: { type: String, default: "HANDPICKED PIECES" },
      productsHeading: { type: String, default: "Products with Exclusive Offer Pricing" },
      productsSubtitle: { type: String, default: "Direct weaver prices on qualifying bridal sarees and heirloom accessories." },
      showCouponsSection: { type: Boolean, default: true },
      couponsEyebrow: { type: String, default: "COUPONS & COURTESIES" },
      couponsHeading: { type: String, default: "Boutique Discount Codes" },
      couponsSubtitle: { type: String, default: "Apply these promotional codes at checkout for instant order privileges." },
      showGuaranteeStrip: { type: Boolean, default: true },
      emptyTitle: { type: String, default: "No Active Deals Right Now" },
      emptySubtitle: { type: String, default: "Our artisans are curating the next festive showcase. Explore our full collection or check back soon!" }
    },
    updatedBy: {
      adminId: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
      adminName: { type: String },
      updatedAt: { type: Date, default: Date.now }
    }
  },
  { timestamps: true }
);

export const Setting = mongoose.model("Setting", settingSchema);
export default Setting;
