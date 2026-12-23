import type { Biome } from './types';

export const TITLE_KEY_ART = '/src/assets/images/saturn_title_bg_1797956976176.jpg';

export const BIOME_ART: Record<Biome, { src: string; alt: string; gradientFallback: string }> = {
  upper_clouds: {
    src: '/src/assets/images/scene_upper_clouds_1797956977030.jpg',
    alt: 'Sunlit cream-gold ammonia cloud decks sweeping endlessly across Saturn with a descending probe silhouette',
    gradientFallback: 'radial-gradient(ellipse at 60% 35%, #5f5039 0%, #24211f 55%, #0b0d12 100%)',
  },
  storm_deck: {
    src: '/src/assets/images/scene_crushing_storm_1797956974316.jpg',
    alt: 'Towering burnt-umber storm clouds inside Saturn lit by a stark ivory lightning bolt',
    gradientFallback: 'radial-gradient(ellipse at 50% 40%, #6b3b22 0%, #2a1812 52%, #0b0d12 100%)',
  },
  metallic_deep: {
    src: '/src/assets/images/scene_metallic_hydrogen_1797956976376.jpg',
    alt: 'Shimmering silver-blue ocean of liquid metallic hydrogen inside Saturn under faint aurora light',
    gradientFallback: 'radial-gradient(ellipse at 50% 70%, #2c4a63 0%, #151c29 52%, #090b10 100%)',
  },
  enceladus: {
    src: '/src/assets/images/scene_enceladus_plumes_1797956977820.jpg',
    alt: 'Icy grooved canyons of Enceladus blasting glowing cryo-water plumes toward space with Saturn on the horizon',
    gradientFallback: 'radial-gradient(ellipse at 55% 65%, #3f6a7a 0%, #15212b 52%, #070a0f 100%)',
  },
  titan: {
    src: '/src/assets/images/scene_titan_lakes_1797956976192.jpg',
    alt: 'Mirror-dark methane lake along the frosty pebbled shoreline of Titan beneath thick copper haze',
    gradientFallback: 'radial-gradient(ellipse at 60% 40%, #7c4924 0%, #2b1a12 55%, #0c0908 100%)',
  },
};
