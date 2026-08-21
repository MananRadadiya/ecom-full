import { 
  Leaf, Droplet, Wheat, ShoppingBag, Box, Coffee,
  Apple, Carrot,  Fish, Pizza, Cake, Cookie, Wine, Utensils,
  Baby, Dog, Sparkles, HeartPulse, Pill, Shirt, Scissors
} from 'lucide-react';

export const AVATAR_PALETTES = [
  // Existing Options
  { id: 'leaf', bg: '#F0F8F1', border: '#D4E8D7', text: '#3E7B47', Icon: Leaf, label: 'Leaf' },
  { id: 'droplet', bg: '#EBF4FF', border: '#C3DDFD', text: '#2A64D4', Icon: Droplet, label: 'Water' },
  { id: 'wheat', bg: '#FFF6E5', border: '#FDE0B2', text: '#B26600', Icon: Wheat, label: 'Wheat' },
  { id: 'shoppingBag', bg: '#F3EBFF', border: '#E0C3FD', text: '#7A36D4', Icon: ShoppingBag, label: 'Bag' },
  { id: 'box', bg: '#FFEBF0', border: '#FDC3D4', text: '#D42A64', Icon: Box, label: 'Box' },
  { id: 'coffee', bg: '#F3ECE7', border: '#E6D7CB', text: '#6D4C41', Icon: Coffee, label: 'Coffee' },
  
  // New Food & Grocery Options
  { id: 'apple', bg: '#FFEBEB', border: '#FFD6D6', text: '#D32F2F', Icon: Apple, label: 'Apple' },
  { id: 'carrot', bg: '#FFF0E5', border: '#FFD9B3', text: '#E65100', Icon: Carrot, label: 'Carrot' },
  { id: 'fish', bg: '#E0F7FA', border: '#B2EBF2', text: '#00838F', Icon: Fish, label: 'Fish' },
  { id: 'pizza', bg: '#FFF8E1', border: '#FFECB3', text: '#F57F17', Icon: Pizza, label: 'Pizza' },
  { id: 'cake', bg: '#FCE4EC', border: '#F8BBD0', text: '#C2185B', Icon: Cake, label: 'Bakery' },
  { id: 'cookie', bg: '#EFEBE9', border: '#D7CCC8', text: '#5D4037', Icon: Cookie, label: 'Snacks' },
  { id: 'wine', bg: '#F3E5F5', border: '#E1BEE7', text: '#6A1B9A', Icon: Wine, label: 'Drinks' },
  { id: 'utensils', bg: '#ECEFF1', border: '#CFD8DC', text: '#455A64', Icon: Utensils, label: 'Kitchen' },
  { id: 'baby', bg: '#FFF8E1', border: '#FFE082', text: '#F57C00', Icon: Baby, label: 'Baby' },
  { id: 'dog', bg: '#EFEBE9', border: '#BCAAA4', text: '#4E342E', Icon: Dog, label: 'Pet' },
  { id: 'sparkles', bg: '#FFFDE7', border: '#FFF59D', text: '#FBC02D', Icon: Sparkles, label: 'Clean' },
  { id: 'pill', bg: '#E3F2FD', border: '#BBDEFB', text: '#1565C0', Icon: Pill, label: 'Pharma' },
  { id: 'heart', bg: '#FFEBEE', border: '#FFCDD2', text: '#C62828', Icon: HeartPulse, label: 'Health' },
  { id: 'shirt', bg: '#E8EAF6', border: '#C5CAE9', text: '#283593', Icon: Shirt, label: 'Clothing' },
  { id: 'beauty', bg: '#FCE4EC', border: '#F48FB1', text: '#AD1457', Icon: Scissors, label: 'Beauty' }
];

export const getAvatarPalette = (idOrName) => {
  if (!idOrName) return AVATAR_PALETTES[0];
  const found = AVATAR_PALETTES.find(p => p.id === idOrName);
  if (found) return found;
  
  // Hash function fallback
  let h = 0;
  for (let i = 0; i < idOrName.length; i++) h = idOrName.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_PALETTES[Math.abs(h) % AVATAR_PALETTES.length];
};
