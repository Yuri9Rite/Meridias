export type Interest =
  | "history" | "beaches" | "food" | "hiking"
  | "nightlife" | "museums" | "shopping" | "nature";

export type Transportation = "car" | "train" | "bus" | "plane";
export type Accommodation = "hostel" | "hotel" | "boutique" | "resort" | "apartment";
export type ActivityLevel = "relaxed" | "moderate" | "intense";
export type DataSource = "live" | "ai_estimate" | "mixed";
export type LanguageCode =
  | "en" | "es" | "fr" | "de" | "it" | "pt" | "ru" | "uk"
  | "pl" | "no" | "ja" | "zh" | "ar";

export interface TripInput {
  departure_country: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  budget: number;
  travelers: number;
  interests: Interest[];
  transportation: Transportation;
  accommodation: Accommodation;
  activity_level: ActivityLevel;
  /** Output language (UI locale). Defaults to "en" server-side. */
  language?: LanguageCode;
  /** User-preferred display currency ISO code. */
  display_currency?: string;
}

export interface Coordinates { lat: number; lng: number }
export type PriceTier = "budget" | "mid-range" | "premium" | "luxury";
export type ConfidenceLevel = "low" | "medium" | "high";

export interface PriceRange {
  min: number;
  max: number;
  currency: string; // ISO code, e.g. "USD"
  confidence: ConfidenceLevel;
  note?: string;
}

export interface ItineraryDay {
  day: number;
  date: string;
  city: string;
  title: string;
  activities: { time: string; title: string; description: string; type: string }[];
  travel_time_minutes?: number;
  walking_distance_km?: number;
}

export interface BudgetBreakdown {
  accommodation: number;
  food: number;
  transportation: number;
  activities: number;
  misc: number;
  total: number;
  flights?: number;
  insurance?: number;
  emergency_reserve?: number;
  min_total?: number;
  comfortable_total?: number;
  currency?: string;
}

export interface Attraction {
  name: string;
  city: string;
  note: string;
  coordinates?: Coordinates;
  visit_duration_minutes?: number;
  ticket_price?: PriceRange;
  category?: string;
  best_time?: string;
  source?: DataSource;
  website?: string;
  wikipedia?: string;
  opening_hours?: string;
}
export interface Restaurant {
  name: string;
  city: string;
  cuisine: string;
  coordinates?: Coordinates;
  average_meal_price?: PriceRange;
  why?: string;
  source?: DataSource;
  website?: string;
  opening_hours?: string;
  rating?: number;
}
export interface Hotel {
  name: string;
  city: string;
  type: string;
  coordinates?: Coordinates;
  area?: string;
  nightly_price?: PriceRange;
  tier?: PriceTier;
  review_score?: number;
  why?: string;
  source?: DataSource;
  website?: string;
  stars?: number;
}
export interface TransportLeg {
  from: string;
  to: string;
  mode: string;          // walking | metro | bus | train | high-speed-rail | taxi | ferry | flight | etc.
  duration_minutes?: number;
  price?: PriceRange;
  reason?: string;
}
export interface FlightEstimate {
  origin: string;
  destination: string;
  round_trip_price: PriceRange;
  stops?: number;
  duration_hours?: number;
  note?: string;
  source?: DataSource;
  airline?: string;
}
export interface CityNode {
  name: string;
  country?: string;
  coordinates?: Coordinates;
}

export interface GeneratedItinerary {
  summary: string;
  cities: string[];
  city_nodes?: CityNode[];
  days: ItineraryDay[];
  budget: BudgetBreakdown;
  attractions: Attraction[];
  restaurants: Restaurant[];
  hotels: Hotel[];
  transportation_suggestions: string[];
  transport_legs?: TransportLeg[];
  flights?: FlightEstimate[];
  packing_checklist: string[];
  travel_tips: string[];
  safety_advice?: string[];
  weather_expectations?: string[];
  local_currency?: string;
  best_time_advice?: string;
}