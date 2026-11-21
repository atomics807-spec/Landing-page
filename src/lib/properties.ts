export interface Property {
  id: string;
  title: string;
  description: string;
  property_type: string;
  status: string;
  price: number;
  currency: string;
  location: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  area_sqm: number;
  features: string[];
  images: string[];
  is_featured: boolean;
  is_active: boolean;
  created_at: string | null;
}

/** Normalize nullable Supabase columns to the shape the client components expect. */
export function normalizeProperty(row: Partial<Property>): Property {
  return {
    id: row.id ?? '',
    title: row.title ?? '',
    description: row.description ?? '',
    property_type: row.property_type ?? '',
    status: row.status ?? 'available',
    price: Number(row.price ?? 0),
    currency: row.currency ?? 'USD',
    location: row.location ?? '',
    address: row.address ?? '',
    bedrooms: Number(row.bedrooms ?? 0),
    bathrooms: Number(row.bathrooms ?? 0),
    area_sqm: Number(row.area_sqm ?? 0),
    features: row.features ?? [],
    images: row.images ?? [],
    is_featured: Boolean(row.is_featured),
    is_active: row.is_active !== false,
    created_at: row.created_at ?? null,
  };
}
