export interface MethodRow {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
  price?: number;
  isPickup?: boolean;
}
