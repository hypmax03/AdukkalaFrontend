import type { MenuItem } from '../types';

export type DietaryFilterType = 'all' | 'veg' | 'non-veg' | 'bestseller' | 'special';

export function getItemClassification(item: Pick<MenuItem, 'classification' | 'isVeg'>): 'Veg' | 'Non-Veg' {
  if (item.classification === 'Veg' || item.classification === 'Non-Veg') {
    return item.classification;
  }
  return item.isVeg === false ? 'Non-Veg' : 'Veg';
}

function matchesSelectedCategory(item: MenuItem, selectedCategory: string): boolean {
  if (selectedCategory === 'All') return true;
  if (item.category === selectedCategory) return true;

  const catLower = selectedCategory.trim().toLowerCase();
  const itemCatLower = item.category.trim().toLowerCase();
  const itemNameLower = item.name.toLowerCase();

  if (catLower === 'breakfast') {
    return itemCatLower === 'kerala breakfast' || itemCatLower === 'breakfast';
  }
  if (catLower === 'malabar') {
    return itemCatLower === 'malabar specials' || itemCatLower === 'malabar';
  }
  if (catLower === 'drinks') {
    return itemCatLower === 'beverages' || itemCatLower === 'drinks';
  }
  if (catLower === 'desserts') {
    return itemCatLower === 'kerala desserts' || itemCatLower === 'desserts';
  }
  if (catLower === 'biriyani' || catLower === 'biryani') {
    return (
      itemCatLower === 'biriyani' ||
      itemCatLower === 'biryani' ||
      itemNameLower.includes('biryani') ||
      itemNameLower.includes('biriyani') ||
      Boolean(item.collections?.includes('malabar-biryani'))
    );
  }
  if (catLower === 'starters') {
    return (
      itemCatLower === 'starters' ||
      itemCatLower === 'snacks & street food' ||
      /cutlet|vada|puffs|fry|arikkadukka|pazhampori|sukhiyan|unnakaya/i.test(item.name)
    );
  }
  if (catLower === 'grills') {
    return (
      itemCatLower === 'grills' ||
      /pollichathu|roast|ularthiyathu|fry|nirachathu|grill/i.test(item.name)
    );
  }
  if (catLower === 'main course') {
    return (
      itemCatLower === 'main course' ||
      itemCatLower === 'kerala meals' ||
      itemCatLower === 'kerala seafood' ||
      /curry|meals|sadya|stew|moilee|biryani|biriyani/i.test(item.name)
    );
  }

  return false;
}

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

    if (!matchesSelectedCategory(item, selectedCategory)) return false;

    const classification = getItemClassification(item);
    if (dietaryFilter === 'veg' && classification !== 'Veg') return false;
    if (dietaryFilter === 'non-veg' && classification !== 'Non-Veg') return false;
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
