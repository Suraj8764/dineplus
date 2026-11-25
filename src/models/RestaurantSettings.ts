import mongoose, { Schema, Document, Model, Types } from "mongoose";

export type ThemePreset =
  | "veloute-ivory"
  | "noir-charcoal"
  | "tuscan-clay"
  | "kyoto-minimal";

export interface IRestaurantSettings extends Document {
  restaurantId: Types.ObjectId;
  themePreset: ThemePreset;
  primaryColor: string;
  surfaceColor: string;
  botanicalColor: string;
  cardFinish: "pure-white" | "subtle-cream" | "warm-clay";
  fontPairing: "playfair-jakarta" | "grotesk-inter" | "cinzel-outfit";
  cardRadius: "sharp" | "elegant" | "pill";
  photoFormat: "1-1" | "16-9" | "row-thumb";
  headerMode: "icon-text" | "wordmark" | "minimal-crest";
  standMaterial: "walnut" | "brass" | "frosted-glass";
  embedMedallion: boolean;
  sequentialNumbers: boolean;
  includeWifiPasscode: boolean;
  wifiSsid: string;
  wifiPasscode: string;
  enableSommelierPairings: boolean;
  enableDietaryFilter: boolean;
  enableWaiterBeacon: boolean;
  enableSplitBill: boolean;
  enableGratuity: boolean;
  audioChimeEnabled: boolean;
  defaultDarkMode: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RestaurantSettingsSchema = new Schema<IRestaurantSettings>(
  {
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      unique: true,
      index: true,
    },
    themePreset: {
      type: String,
      enum: ["veloute-ivory", "noir-charcoal", "tuscan-clay", "kyoto-minimal"],
      default: "veloute-ivory",
    },
    primaryColor: { type: String, default: "#C24B18" },
    surfaceColor: { type: String, default: "#FFF9ED" },
    botanicalColor: { type: String, default: "#4D7B5E" },
    cardFinish: {
      type: String,
      enum: ["pure-white", "subtle-cream", "warm-clay"],
      default: "pure-white",
    },
    fontPairing: {
      type: String,
      enum: ["playfair-jakarta", "grotesk-inter", "cinzel-outfit"],
      default: "playfair-jakarta",
    },
    cardRadius: {
      type: String,
      enum: ["sharp", "elegant", "pill"],
      default: "elegant",
    },
    photoFormat: {
      type: String,
      enum: ["1-1", "16-9", "row-thumb"],
      default: "1-1",
    },
    headerMode: {
      type: String,
      enum: ["icon-text", "wordmark", "minimal-crest"],
      default: "icon-text",
    },
    standMaterial: {
      type: String,
      enum: ["walnut", "brass", "frosted-glass"],
      default: "walnut",
    },
    embedMedallion: { type: Boolean, default: true },
    sequentialNumbers: { type: Boolean, default: true },
    includeWifiPasscode: { type: Boolean, default: true },
    wifiSsid: { type: String, default: "Veloute_Guest_5G" },
    wifiPasscode: { type: String, default: "Atelier1924" },
    enableSommelierPairings: { type: Boolean, default: true },
    enableDietaryFilter: { type: Boolean, default: true },
    enableWaiterBeacon: { type: Boolean, default: true },
    enableSplitBill: { type: Boolean, default: false },
    enableGratuity: { type: Boolean, default: true },
    audioChimeEnabled: { type: Boolean, default: true },
    defaultDarkMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const RestaurantSettings: Model<IRestaurantSettings> =
  mongoose.models.RestaurantSettings ||
  mongoose.model<IRestaurantSettings>("RestaurantSettings", RestaurantSettingsSchema);
