import type { MenuItem } from '../types';

export type DietaryFilterType = 'all' | 'veg' | 'non-veg' | 'bestseller' | 'special';

export function filterMenuItems(
  menuItems: MenuItem[],
  filters: {
    selectedCategory: string;
    selectedCollection: string | null;
    dietaryFilter: DietaryFilterType;
    searchQuery: string;
  }
): MenuItem[] {
  const { selectedCategory, selectedCollection, dietaryFilter, searchQuery } = filters;
  const trimmedQuery = searchQuery.trim().toLowerCase();

  return menuItems.filter((item) => {
    if (selectedCollection && !item.collections?.includes(selectedCollection)) return false;

    if (selectedCategory === 'Biryani') {
      const isBiryani =
        item.name.toLowerCase().includes('biryani') ||
        item.collections?.includes('malabar-biryani');
      if (!isBiryani) return false;
    } else if (selectedCategory !== 'All' && item.category !== selectedCategory) {
      return false;
    }

    if (dietaryFilter === 'veg' && !item.isVeg) return false;
    if (dietaryFilter === 'non-veg' && item.isVeg) return false;
    if (dietaryFilter === 'bestseller' && !item.isBestseller) return false;
    if (dietaryFilter === 'special' && !item.isChefSpecial) return false;

    if (trimmedQuery) {
      const matchesName = item.name.toLowerCase().includes(trimmedQuery);
      const matchesMl = item.malayalamName?.toLowerCase().includes(trimmedQuery);
      const matchesDesc = item.description.toLowerCase().includes(trimmedQuery);
      const matchesCat = item.category.toLowerCase().includes(trimmedQuery);
      const matchesRegion = item.region?.toLowerCase().includes(trimmedQuery);
      const matchesTags = item.tags?.some((t) => t.toLowerCase().includes(trimmedQuery));
      if (!matchesName && !matchesMl && !matchesDesc && !matchesCat && !matchesRegion && !matchesTags) {
        return false;
      }
    }

    return true;
  });
}
