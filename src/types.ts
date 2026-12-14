export type Category = string;

export interface Task {
  id: string;
  time: string;
  title: string;
  place: string;
  note: string;
  tag: Category;
  ko?: string;
  wishId?: string;
}

export interface Level {
  id: string;
  day: number;
  date: string;
  title: string;
  subtitle: string;
  tasks: Task[];
  rev?: number;
}

export interface Hotel {
  id: string;
  name: string;
  dates: string;
}

export interface TripInfo {
  title: string;
  dateRange: string;
  hotels: Hotel[];
  flightOut: string;
  flightBack: string;
  transport: string[];
}

export interface Wish {
  id: string;
  name: string;
  category: Category;
  area: string;
  suggestedLevel: number | null;
  note: string;
  booked: boolean;
  mapQuery: string;
  ko?: string;
}

export type DoneMap = Record<string, boolean>;

export interface SharedState {
  trip: TripInfo;
  levels: Level[];
}

export interface PersonalState {
  wishes: Wish[];
  categories: Category[];
  done: DoneMap;
}

export interface AppState extends SharedState, PersonalState {
  version: 1;
  ready?: ReadyState;
}

export interface HistoryEntry {
  id: string;
  ts: number;
  uid: string;
  name: string;
  summary: string;
  target: 'trip' | 'level';
  levelId?: string;
  before: TripInfo | Level;
}

export type Currency = 'KRW' | 'TWD';
export type PaymentMethod = 'cash' | 'card' | 'wowpass' | 'tmoney';
export type SplitMode = 'none' | 'equal' | 'custom';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  currency: Currency;
  category: string;
  dayKey: string; // 'pre' | 'lv1'..'lv5' | 'other'
  payment: PaymentMethod;
  note: string;
  splitMode: SplitMode;
  splitPeople?: number;
  splitOwed?: number;
  splitWith?: string;
  settled?: boolean;
  taskId?: string;
  createdAt: number;
}

export interface CoinSettings {
  krwPerTwd: number;
  budgetTwd: number | null;
  categories: string[];
}

export type ReadyKind = 'prep' | 'pack';
export type PrepStage = 'before' | 'soon' | 'day';
export type BagType = 'carry' | 'checked' | '';

export interface ReadyItem {
  id: string;
  kind: ReadyKind;
  title: string;
  category: string;
  done: boolean;
  note: string;
  createdAt: number;
  stage?: PrepStage;
  important?: boolean;
  qty?: number;
  bag?: BagType;
}

export interface ReadyState {
  items: ReadyItem[];
  prepCategories: string[];
  packCategories: string[];
}
