import mongoose, { Schema, Document, Model } from "mongoose";

export interface IContract extends Document {
  token: string;
  docType: "contract" | "invoice";
  docNumber: string;
  issueDate: string;
  clientName: string;
  clientPhone: string;
  clientBusiness?: string;
  packageName: string;
  baseAmount: number;
  vatRate: "0" | "15";
  vatAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  domainChoice: string;
  deliveryDays: string;
  salesRep?: string;
  extraTerms: string;
  status: "pending" | "signed";
  signerName?: string;
  signatureDataUrl?: string;
  signedAt?: Date;
  signerIp?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ContractSchema: Schema = new Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    docType: {
      type: String,
      enum: ["contract", "invoice"],
      default: "contract",
    },
    docNumber: { type: String, required: true },
    issueDate: { type: String, required: true },
    clientName: { type: String, required: true, trim: true },
    clientPhone: { type: String, default: "", trim: true },
    clientBusiness: { type: String, default: "", trim: true },
    packageName: { type: String, required: true },
    baseAmount: { type: Number, required: true, min: 0 },
    vatRate: { type: String, enum: ["0", "15"], default: "0" },
    vatAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0 },
    remainingAmount: { type: Number, default: 0 },
    domainChoice: { type: String, default: ".com (مشمول)" },
    deliveryDays: { type: String, default: "3 - 5 أيام عمل" },
    salesRep: { type: String, default: "" },
    extraTerms: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "signed"],
      default: "pending",
      index: true,
    },
    signerName: { type: String, default: "" },
    signatureDataUrl: { type: String, default: "" },
    signedAt: { type: Date },
    signerIp: { type: String, default: "" },
  },
  { timestamps: true }
);

export const ContractModel: Model<IContract> =
  mongoose.models.Contract ||
  mongoose.model<IContract>("Contract", ContractSchema);
