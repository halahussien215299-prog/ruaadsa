import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPackage extends Document {
  id: string;
  serviceType: "website" | "store" | "social";
  name: string;
  badge?: string;
  isRecommended: boolean;
  price: number;
  originalPrice?: number;
  currency: string;
  description: string;
  targetAudience: string;
  features: string[];
  pagesCount: string;
  deliveryDays: string;
  revisionRounds: string;
  supportDuration: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const PackageSchema: Schema = new Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    serviceType: {
      type: String,
      enum: ["website", "store", "social"],
      required: true,
      default: "website",
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    badge: {
      type: String,
      trim: true,
      default: "",
    },
    isRecommended: {
      type: Boolean,
      default: false,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      default: "ريال",
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    targetAudience: {
      type: String,
      default: "",
      trim: true,
    },
    features: {
      type: [String],
      default: [],
    },
    pagesCount: {
      type: String,
      default: "",
      trim: true,
    },
    deliveryDays: {
      type: String,
      default: "",
      trim: true,
    },
    revisionRounds: {
      type: String,
      default: "",
      trim: true,
    },
    supportDuration: {
      type: String,
      default: "",
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const PackageModel: Model<IPackage> =
  mongoose.models.Package || mongoose.model<IPackage>("Package", PackageSchema);
