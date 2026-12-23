import type { AtmosphereReading, ScienceLog } from './types';

export const SCIENCE_LOGS: ScienceLog[] = [
  {
    id: 'no_surface',
    number: '01',
    title: 'A World Without Ground',
    category: 'Interior',
    summary: 'Saturn has no rocky surface—only gas thickening seamlessly into liquid.',
    detail:
      'Made of roughly 96% hydrogen and 3% helium, Saturn never hits a solid floor beneath its golden clouds. As you sink, the gas simply compresses until it behaves like a dense supercritical fluid—a place where buoyancy replaces landing gear.',
  },
  {
    id: 'ammonia_decks',
    number: '02',
    title: 'Layered Cloud Decks',
    category: 'Atmosphere',
    summary: 'Three distinct cloud ceilings hang stacked across hundreds of kilometers.',
    detail:
      'At the top drift pale ammonia-ice clouds around 130 K. Below them lie darker ammonium hydrosulfide clouds, and deeper still, towering water-ice and liquid-water storms that feed lightning flashes over a thousand times stronger than Earth’s.',
  },
  {
    id: 'lightweight_giant',
    number: '03',
    title: 'Less Dense Than Water',
    category: 'Physics',
    summary: 'Saturn’s average density (0.687 g/cm³) is lower than liquid water.',
    detail:
      'Even though Saturn spans nine Earths across and carries 95 times Earth’s mass, it is so puffed up by light hydrogen and helium that an impossibly large bathtub would float it. Inside the deep layers, however, densities soar far beyond iron.',
  },
  {
    id: 'crushing_pressure',
    number: '04',
    title: 'The Crushing Envelope',
    category: 'Physics',
    summary: 'No spacecraft hull built can survive a deep descent into Saturn.',
    detail:
      'Earth’s deepest ocean trench sits near 1,100 bar. Just a few hundred kilometers into Saturn, pressures climb past thousands of bar and temperatures bake past 1,000 K. NASA’s Cassini probe burned apart in the upper atmosphere long before reaching the heavy depths.',
  },
  {
    id: 'helium_rain',
    number: '05',
    title: 'Helium Rain',
    category: 'Interior',
    summary: 'Deep inside Saturn, liquid helium separates and falls like metallic sleet.',
    detail:
      'Under immense pressure, helium stops mixing cleanly with hydrogen and condenses into heavy droplets that sink toward the core. As those droplets fall, friction releases extra heat—explaining why Saturn radiates more than twice the energy it receives from the Sun.',
  },
  {
    id: 'metallic_hydrogen',
    number: '06',
    title: 'Liquid Metallic Hydrogen',
    category: 'Interior',
    summary: 'Squeezed past millions of atmospheres, hydrogen conducts electricity like a metal.',
    detail:
      'Roughly 15,000 to 30,000 km down, pressures exceed one million bar (100 GPa). Hydrogen atoms pack so tightly that their electrons break free and flow freely through the fluid. Churning currents in this metallic ocean generate Saturn’s massive magnetic field.',
  },
  {
    id: 'enceladus_jets',
    number: '07',
    title: 'Enceladus Water Plumes',
    category: 'Moons',
    summary: 'A tiny frozen moon venting a hidden saltwater ocean into space.',
    detail:
      'Unlike hostile Saturn, Enceladus shelters a global liquid water ocean beneath its bright ice shell. Tidal flexing cracks its south pole into warm "tiger stripes" that blast icy water vapor hundreds of kilometers skyward—directly feeding Saturn’s faint E ring.',
  },
  {
    id: 'titan_methane',
    number: '08',
    title: 'Titan’s Methane Seas',
    category: 'Moons',
    summary: 'Thick orange nitrogen haze, rain, rivers, and lakes of liquid hydrocarbons.',
    detail:
      'Titan is the only moon in the Solar System with a thick atmosphere—four times denser at the surface than Earth’s air at sea level, wrapped in golden organic smog. At 94 K (−179 °C), water ice acts like bedrock while methane forms clouds, rain, and glassy dark lakes.',
  },
];

export const SCIENCE_LOG_BY_ID: Record<string, ScienceLog> = Object.fromEntries(
  SCIENCE_LOGS.map((log) => [log.id, log]),
);

/**
 * Formats atmospheric pressure from bar into readable scientific units.
 */
export function formatPressure(pressureBar: number): { value: string; unit: string } {
  if (pressureBar < 1) {
    return { value: pressureBar.toFixed(2), unit: 'bar' };
  }
  if (pressureBar < 1000) {
    return { value: Math.round(pressureBar).toLocaleString('en-US'), unit: 'bar' };
  }
  if (pressureBar < 10000) {
    return { value: (pressureBar / 1000).toFixed(1), unit: 'kbar' };
  }
  // 1 GPa = 10,000 bar
  return { value: (pressureBar / 10000).toFixed(1), unit: 'GPa' };
}

/**
 * Returns realistic physical readings for a given depth below Saturn's 1-bar cloud tops.
 * Special negative sentinel values represent orbit/moon environments:
 * -1 => Enceladus surface/plume altitude
 * -2 => Titan surface/lakes altitude
 */
export function computeAtmosphere(depthKm: number): AtmosphereReading {
  if (depthKm === -1) {
    return {
      depthKm: 0,
      pressureBar: 0.0001,
      pressureFormatted: '<0.01',
      pressureUnit: 'bar',
      tempK: 75,
      tempC: -198,
      layerName: 'Enceladus South Pole',
      phaseLabel: 'Cryo-plume vacuum',
      dangerLevel: 'nominal',
    };
  }
  if (depthKm === -2) {
    return {
      depthKm: 0,
      pressureBar: 1.45,
      pressureFormatted: '1.45',
      pressureUnit: 'bar',
      tempK: 94,
      tempC: -179,
      layerName: 'Titan · Kraken Mare',
      phaseLabel: 'Dense nitrogen haze',
      dangerLevel: 'nominal',
    };
  }

  const d = Math.max(0, depthKm);
  // Piecewise smooth model anchored to Saturn atmospheric profiles
  let pressureBar = 1;
  let tempK = 135;
  let layerName = 'Upper Cloud Tops';
  let phaseLabel = 'Ammonia ice gas';
  let dangerLevel: AtmosphereReading['dangerLevel'] = 'nominal';

  if (d <= 220) {
    const t = d / 220;
    pressureBar = Math.pow(10, t * 1.15); // ~1 to 14 bar
    tempK = 135 + t * 195; // 135 K to 330 K
    layerName = d < 90 ? 'Ammonia Cloud Deck' : 'Hydrosulfide Haze';
    phaseLabel = d < 90 ? 'Gas · NH₃ ice' : 'Dense gas · H₂/He';
    dangerLevel = d < 140 ? 'nominal' : 'elevated';
  } else if (d <= 1200) {
    const t = (d - 220) / 980;
    pressureBar = 14 + Math.pow(t, 1.9) * 1400; // 14 to ~1,414 bar
    tempK = 330 + t * 880; // 330 K to 1,210 K
    layerName = d < 550 ? 'Water Storm Deck' : 'Deep Squall Layer';
    phaseLabel = 'Superheated vapor';
    dangerLevel = d < 550 ? 'elevated' : 'severe';
  } else if (d <= 14000) {
    const t = (d - 1200) / 12800;
    pressureBar = 1414 + Math.pow(t, 2.2) * 850000; // up to ~86 GPa
    tempK = 1210 + t * 4400; // up to 5,610 K
    layerName = d < 6000 ? 'Supercritical Fluid' : 'Helium Rain Zone';
    phaseLabel = 'Supercritical H₂/He';
    dangerLevel = 'extreme';
  } else {
    const t = Math.min(1, (d - 14000) / 16000);
    pressureBar = 851414 + t * 1600000; // 85 to 245 GPa
    tempK = 5610 + t * 2800; // 5,610 to 8,410 K
    layerName = 'Metallic Hydrogen Ocean';
    phaseLabel = 'Liquid metallic H';
    dangerLevel = 'extreme';
  }

  const formatted = formatPressure(pressureBar);
  return {
    depthKm: Math.round(d),
    pressureBar,
    pressureFormatted: formatted.value,
    pressureUnit: formatted.unit,
    tempK: Math.round(tempK),
    tempC: Math.round(tempK - 273.15),
    layerName,
    phaseLabel,
    dangerLevel,
  };
}
