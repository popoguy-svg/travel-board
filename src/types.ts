export type Category = string;

export interface Task {
  id: string;
  time: string;
  title: string;
  place: string;
  note: string;
  tag: Category;
  ko?: string;
  done: boolean;
  wishId?: string;
}

export interface Level {
  id: string;
  day: number;
  date: string;
  title: string;
  subtitle: string;
  tasks: Task[];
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

export interface AppState {
  version: 1;
  trip: TripInfo;
  levels: Level[];
  wishes: Wish[];
  categories: Category[];
}
