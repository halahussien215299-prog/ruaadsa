import mongoose, { Schema, Document, Model } from "mongoose";

export interface IContractClause {
  title: string;
  content: string;
}

export interface IContract extends Document {
  token: string;
  docType: "contract" | "invoice" | "quote";
  quoteValidity?: string;
  docNumber: string;
  issueDate: string;
  clientName: string;
  clientPhone: string;
  clientBusiness?: string;
  clientUnifiedNumber?: string;
  clientIdNumber?: string;
  clientCity?: string;
  packageName: string;
  baseAmount: number;
  discountAmount?: number;
  vatRate: "0" | "15";
  vatAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  domainChoice: string;
  deliveryDays: string;
  salesRep?: string;
  clauses: IContractClause[];
  extraTerms: string;
  agencyStampDataUrl?: string;
  status: "pending" | "signed";
  signerName?: string;
  signatureDataUrl?: string;
  clientStampDataUrl?: string;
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
      enum: ["contract", "invoice", "quote"],
      default: "contract",
    },
    quoteValidity: { type: String, default: "7 أيام من تاريخ الإصدار" },
    docNumber: { type: String, required: true },
    issueDate: { type: String, required: true },
    clientName: { type: String, required: true, trim: true },
    clientPhone: { type: String, default: "", trim: true },
    clientBusiness: { type: String, default: "", trim: true },
    clientUnifiedNumber: { type: String, default: "", trim: true },
    clientIdNumber: { type: String, default: "", trim: true },
    clientCity: { type: String, default: "", trim: true },
    packageName: { type: String, required: true },
    baseAmount: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    vatRate: { type: String, enum: ["0", "15"], default: "0" },
    vatAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0 },
    remainingAmount: { type: Number, default: 0 },
    domainChoice: { type: String, default: ".com (مشمول)" },
    deliveryDays: { type: String, default: "3 - 5 أيام عمل" },
    salesRep: { type: String, default: "" },
    clauses: {
      type: [{ title: String, content: String }],
      default: [],
    },
    extraTerms: { type: String, default: "" },
    agencyStampDataUrl: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "signed"],
      default: "pending",
      index: true,
    },
    signerName: { type: String, default: "" },
    signatureDataUrl: { type: String, default: "" },
    clientStampDataUrl: { type: String, default: "" },
    signedAt: { type: Date },
    signerIp: { type: String, default: "" },
  },
  { timestamps: true }
);

export const ContractModel: Model<IContract> =
  mongoose.models.Contract ||
  mongoose.model<IContract>("Contract", ContractSchema);
