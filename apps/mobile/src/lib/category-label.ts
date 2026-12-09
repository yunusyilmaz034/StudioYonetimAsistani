// The member-facing name of a product category (closed enum, AD-41). Unknown values show as-is.
const CATEGORY_TR: Record<string, string> = {
  pilates_group: 'Pilates',
  fitness: 'Fitness',
  private: 'Özel ders',
}

export const categoryLabel = (category: string): string => CATEGORY_TR[category] ?? category
