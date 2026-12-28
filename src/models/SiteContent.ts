import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISiteContent extends Document {
  key: string;
  contact: {
    phone: string;
    phoneFormatted: string;
    whatsapp: string;
    whatsappFormatted: string;
    email: string;
    workingHours: string;
    city: string;
  };
  hero: {
    badgeText: string;
    headlinePrefix: string;
    supportingText: string;
  };
  promo: {
    showTopBar: boolean;
    showSpotlightPopup: boolean;
    topBarMessages: {
      badge: string;
      text: string;
      cta: string;
      action: "raqmana" | "pricing" | "store-pricing";
    }[];
  };
  faqs: {
    question: string;
    answer: string;
  }[];
  portfolio: {
    id: string;
    name: string;
    category: "company" | "ecommerce" | "medical_legal" | "industry";
    categoryLabel: string;
    url: string;
    description: string;
    badge?: string;
    location?: string;
    isActive?: boolean;
  }[];
  updatedAt: Date;
}

const SiteContentSchema: Schema = new Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "main",
    },
    contact: {
      phone: { type: String, default: "" },
      phoneFormatted: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
      whatsappFormatted: { type: String, default: "" },
      email: { type: String, default: "" },
      workingHours: { type: String, default: "" },
      city: { type: String, default: "" },
    },
    hero: {
      badgeText: { type: String, default: "" },
      headlinePrefix: { type: String, default: "" },
      supportingText: { type: String, default: "" },
    },
    promo: {
      showTopBar: { type: Boolean, default: true },
      showSpotlightPopup: { type: Boolean, default: true },
      topBarMessages: {
        type: [
          {
            badge: String,
            text: String,
            cta: String,
            action: {
              type: String,
              enum: ["raqmana", "pricing", "store-pricing"],
              default: "pricing",
            },
          },
        ],
        default: [],
      },
    },
    faqs: {
      type: [
        {
          question: String,
          answer: String,
        },
      ],
      default: [],
    },
    portfolio: {
      type: [
        {
          id: String,
          name: String,
          category: {
            type: String,
            enum: ["company", "ecommerce", "medical_legal", "industry"],
            default: "company",
          },
          categoryLabel: String,
          url: String,
          description: String,
          badge: String,
          location: String,
          isActive: { type: Boolean, default: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export const SiteContentModel: Model<ISiteContent> =
  mongoose.models.SiteContent ||
  mongoose.model<ISiteContent>("SiteContent", SiteContentSchema);
