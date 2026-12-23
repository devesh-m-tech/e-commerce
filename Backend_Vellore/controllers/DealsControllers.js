import mongoose from "mongoose";
import { deals } from "../models/dealsModel.js";
import productModel from "../models/Product.js";
import ProductVariant from "../models/ProductVariant.js";

// deals management
export const adddeals = async (req, res) => {
  try {
    let { title, content, products, startDate, endDate, status } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "Image is required",
      });
    }

    if (!title || !content || !products || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error:
          "Title, content, products, start date, and end date are required",
      });
    }

    // Parse products if sent as a JSON string via multipart/form-data
    if (typeof products === "string") {
      try {
        products = JSON.parse(products);
      } catch (err) {
        return res.status(400).json({
          success: false,
          error: "Invalid products format. Expected JSON array.",
        });
      }
    }

    // Validate products array
    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        success: false,
        error: "At least one product is required for the deal",
      });
    }

    // Validate each product and its variant
    for (const product of products) {
      if (!product.product || product.dealPrice === undefined || product.dealPrice === null || product.dealDiscount === undefined || product.dealDiscount === null) {
        return res.status(400).json({
          success: false,
          error:
            "Each product must have product ID, deal price, and deal discount",
        });
      }

      product.dealPrice = Number(product.dealPrice);
      product.dealDiscount = Number(product.dealDiscount);

      // Clean empty or none variant
      if (!product.variant || product.variant === "" || product.variant === "none") {
        product.variant = null;
      }

      // Check if product exists
      const productExists = await productModel.findById(product.product);
      if (!productExists) {
        return res.status(400).json({
          success: false,
          error: `Product with ID ${product.product} not found`,
        });
      }

      // If variant is provided, check if it exists and belongs to the product
      if (product.variant) {
        const variantExists = await ProductVariant.findOne({
          _id: product.variant,
          productId: product.product,
        });
        if (!variantExists) {
          product.variant = null;
        }
      }

      // Validate deal price and discount
      if (product.dealPrice < 0) {
        return res.status(400).json({
          success: false,
          error: "Deal price cannot be negative",
        });
      }

      if (product.dealDiscount < 0 || product.dealDiscount > 100) {
        return res.status(400).json({
          success: false,
          error: "Deal discount must be between 0 and 100",
        });
      }
    }

    // Validate dates: allow today as start date
    const start = new Date(startDate);
    const end = new Date(endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startCompare = new Date(startDate);
    startCompare.setHours(0, 0, 0, 0);

    if (startCompare < today) {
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

    const newDeal = new deals({
      title,
      content,
      image: req.file.path,
      products,
      startDate: start,
      endDate: end,
      status: status || "active",
    });

    await newDeal.save();

    res.status(201).json({
      success: true,
      message: "Deal added successfully",
      deals: newDeal,
    });
  } catch (error) {
    console.error("Error adding deal:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add deal: " + error.message,
    });
  }
};

// get all deals
export const getAlldeals = async (req, res) => {
  try {
    const now = new Date();
    // Auto-update status of deals whose endDate has passed
    await deals.updateMany(
      { endDate: { $lt: now }, status: "active" },
      { status: "expired" }
    );

    const allDeals = await deals
      .find()
      .populate({
        path: "products.product",
        select: "pName pImage pStatus pCategory pBrand pPrice pCode",
      })
      .populate({
        path: "products.variant",
        select: "attributes price stock isDefault previousPrice offer min",
      })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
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

// get deals by id
export const getdealsById = async (req, res) => {
  try {
    const deal = await deals
      .findById(req.params.dealsId)
      .populate({
        path: "products.product",
        select: "pName pImage pStatus pCategory pBrand pPrice pCode",
      })
      .populate({
        path: "products.variant",
        select: "attributes price stock isDefault previousPrice offer min",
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

// update deals
export const updatedeals = async (req, res) => {
  try {
    let { title, content, products, startDate, endDate, status } = req.body;
    const updateData = {};
    if (title) updateData.title = title;
    if (content) updateData.content = content;
    if (status) updateData.status = status;

    // If new image is uploaded, update the image path
    if (req.file) {
      updateData.image = req.file.path;
    }

    // Validate products if provided
    if (products !== undefined) {
      if (typeof products === "string") {
        try {
          products = JSON.parse(products);
        } catch (err) {
          return res.status(400).json({
            success: false,
            error: "Invalid products format. Expected JSON array.",
          });
        }
      }

      if (!Array.isArray(products) || products.length === 0) {
        return res.status(400).json({
          success: false,
          error: "At least one product is required for the deal",
        });
      }

      for (const product of products) {
        if (!product.product || product.dealPrice === undefined || product.dealPrice === null || product.dealDiscount === undefined || product.dealDiscount === null) {
          return res.status(400).json({
            success: false,
            error:
              "Each product must have product ID, deal price, and deal discount",
          });
        }

        product.dealPrice = Number(product.dealPrice);
        product.dealDiscount = Number(product.dealDiscount);

        if (!product.variant || product.variant === "" || product.variant === "none") {
          product.variant = null;
        }

        const productExists = await productModel.findById(product.product);
        if (!productExists) {
          return res.status(400).json({
            success: false,
            error: `Product with ID ${product.product} not found`,
          });
        }

        if (product.variant) {
          const variantExists = await ProductVariant.findOne({
            _id: product.variant,
            productId: product.product,
          });
          if (!variantExists) {
            product.variant = null;
          }
        }

        if (product.dealPrice < 0) {
          return res.status(400).json({
            success: false,
            error: "Deal price cannot be negative",
          });
        }

        if (product.dealDiscount < 0 || product.dealDiscount > 100) {
          return res.status(400).json({
            success: false,
            error: "Deal discount must be between 0 and 100",
          });
        }
      }
      updateData.products = products;
    }

    // Validate dates if provided
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (end < start) {
        return res.status(400).json({
          success: false,
          error: "End date must be on or after start date",
        });
      }

      updateData.startDate = start;
      updateData.endDate = end;
    }

    // Validate status if provided
    if (status && !["active", "inactive", "expired"].includes(status)) {
      return res.status(400).json({
        success: false,
        error: "Status must be one of: active, inactive, expired",
      });
    }

    const updatedDeal = await deals
      .findByIdAndUpdate(req.params.dealsId, updateData, {
        new: true,
        runValidators: true,
      })
      .populate({
        path: "products.product",
        select: "pName pImage pStatus pCategory pBrand pPrice pCode",
      })
      .populate({
        path: "products.variant",
        select: "attributes price stock isDefault previousPrice offer min",
      });

    if (!updatedDeal) {
      return res.status(404).json({
        success: false,
        error: "Deal not found",
      });
    }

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

// delete deals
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
