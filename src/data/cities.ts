import { CityInfo } from '../types/game';

export const WORLD_CITIES: CityInfo[] = [
  // Vietnam & Southeast Asia
  { id: 'hanoi', countryId: '704', name: 'Hà Nội', isCapital: true, lon: 105.85, lat: 21.03, populationM: 8.5 },
  { id: 'hcmc', countryId: '704', name: 'TP. Hồ Chí Minh', isCapital: false, lon: 106.66, lat: 10.78, populationM: 9.4 },
  { id: 'danang', countryId: '704', name: 'Đà Nẵng', isCapital: false, lon: 108.22, lat: 16.05, populationM: 1.2 },
  { id: 'bangkok', countryId: '764', name: 'Bangkok', isCapital: true, lon: 100.5, lat: 13.75, populationM: 11.0 },
  { id: 'phnompenh', countryId: '116', name: 'Phnôm Pênh', isCapital: true, lon: 104.92, lat: 11.56, populationM: 2.3 },
  { id: 'vientiane', countryId: '418', name: 'Viêng Chăn', isCapital: true, lon: 102.63, lat: 17.97, populationM: 1.0 },
  { id: 'singapore', countryId: '702', name: 'Singapore', isCapital: true, lon: 103.82, lat: 1.35, populationM: 6.0 },
  { id: 'kualalumpur', countryId: '458', name: 'Kuala Lumpur', isCapital: true, lon: 101.69, lat: 3.14, populationM: 8.4 },
  { id: 'jakarta', countryId: '360', name: 'Jakarta', isCapital: true, lon: 106.85, lat: -6.2, populationM: 11.2 },
  { id: 'surabaya', countryId: '360', name: 'Surabaya', isCapital: false, lon: 112.75, lat: -7.25, populationM: 3.0 },
  { id: 'manila', countryId: '608', name: 'Manila', isCapital: true, lon: 120.98, lat: 14.6, populationM: 14.4 },
  { id: 'naypyidaw', countryId: '104', name: 'Naypyidaw', isCapital: true, lon: 96.13, lat: 19.76, populationM: 1.2 },
  { id: 'yangon', countryId: '104', name: 'Yangon', isCapital: false, lon: 96.16, lat: 16.84, populationM: 5.6 },
  { id: 'bandarseri', countryId: '096', name: 'Bandar Seri Begawan', isCapital: true, lon: 114.94, lat: 4.9, populationM: 0.3 },
  { id: 'dili', countryId: '626', name: 'Dili', isCapital: true, lon: 125.57, lat: -8.55, populationM: 0.3 },

  // East & South Asia
  { id: 'beijing', countryId: '156', name: 'Bắc Kinh', isCapital: true, lon: 116.4, lat: 39.9, populationM: 21.8 },
  { id: 'shanghai', countryId: '156', name: 'Thượng Hải', isCapital: false, lon: 121.47, lat: 31.23, populationM: 28.5 },
  { id: 'guangzhou', countryId: '156', name: 'Quảng Châu', isCapital: false, lon: 113.26, lat: 23.13, populationM: 18.6 },
  { id: 'chengdu', countryId: '156', name: 'Thành Đô', isCapital: false, lon: 104.06, lat: 30.57, populationM: 20.9 },
  { id: 'hongkong', countryId: '344', name: 'Hồng Kông', isCapital: true, lon: 114.17, lat: 22.32, populationM: 7.5 },
  { id: 'taipei', countryId: '158', name: 'Đài Bắc', isCapital: true, lon: 121.56, lat: 25.03, populationM: 7.0 },
  { id: 'tokyo', countryId: '392', name: 'Tokyo', isCapital: true, lon: 139.69, lat: 35.69, populationM: 37.4 },
  { id: 'osaka', countryId: '392', name: 'Osaka', isCapital: false, lon: 135.5, lat: 34.69, populationM: 19.1 },
  { id: 'seoul', countryId: '410', name: 'Seoul', isCapital: true, lon: 126.98, lat: 37.56, populationM: 9.9 },
  { id: 'busan', countryId: '410', name: 'Busan', isCapital: false, lon: 129.07, lat: 35.18, populationM: 3.4 },
  { id: 'pyongyang', countryId: '408', name: 'Bình Nhưỡng', isCapital: true, lon: 125.76, lat: 39.04, populationM: 3.1 },
  { id: 'ulaanbaatar', countryId: '496', name: 'Ulaanbaatar', isCapital: true, lon: 106.91, lat: 47.92, populationM: 1.6 },
  { id: 'newdelhi', countryId: '356', name: 'New Delhi', isCapital: true, lon: 77.21, lat: 28.61, populationM: 32.9 },
  { id: 'mumbai', countryId: '356', name: 'Mumbai', isCapital: false, lon: 72.88, lat: 19.07, populationM: 21.3 },
  { id: 'bengaluru', countryId: '356', name: 'Bengaluru', isCapital: false, lon: 77.59, lat: 12.97, populationM: 13.6 },
  { id: 'islamabad', countryId: '586', name: 'Islamabad', isCapital: true, lon: 73.04, lat: 33.68, populationM: 1.2 },
  { id: 'karachi', countryId: '586', name: 'Karachi', isCapital: false, lon: 67.0, lat: 24.86, populationM: 17.2 },
  { id: 'dhaka', countryId: '050', name: 'Dhaka', isCapital: true, lon: 90.41, lat: 23.81, populationM: 23.2 },
  { id: 'kathmandu', countryId: '524', name: 'Kathmandu', isCapital: true, lon: 85.32, lat: 27.72, populationM: 1.5 },
  { id: 'colombo', countryId: '144', name: 'Colombo', isCapital: true, lon: 79.86, lat: 6.93, populationM: 0.8 },
  { id: 'kabul', countryId: '004', name: 'Kabul', isCapital: true, lon: 69.2, lat: 34.55, populationM: 4.6 },
  { id: 'astana', countryId: '398', name: 'Astana', isCapital: true, lon: 71.47, lat: 51.16, populationM: 1.3 },
  { id: 'tashkent', countryId: '860', name: 'Tashkent', isCapital: true, lon: 69.24, lat: 41.3, populationM: 2.9 },

  // Middle East & Europe
  { id: 'tehran', countryId: '364', name: 'Tehran', isCapital: true, lon: 51.39, lat: 35.69, populationM: 9.5 },
  { id: 'riyadh', countryId: '682', name: 'Riyadh', isCapital: true, lon: 46.67, lat: 24.71, populationM: 7.7 },
  { id: 'dubai', countryId: '784', name: 'Dubai', isCapital: false, lon: 55.27, lat: 25.2, populationM: 3.6 },
  { id: 'abudhabi', countryId: '784', name: 'Abu Dhabi', isCapital: true, lon: 54.37, lat: 24.45, populationM: 1.5 },
  { id: 'doha', countryId: '634', name: 'Doha', isCapital: true, lon: 51.53, lat: 25.28, populationM: 2.4 },
  { id: 'baghdad', countryId: '368', name: 'Baghdad', isCapital: true, lon: 44.36, lat: 33.31, populationM: 7.7 },
  { id: 'jerusalem', countryId: '376', name: 'Jerusalem', isCapital: true, lon: 35.21, lat: 31.77, populationM: 0.98 },
  { id: 'ankara', countryId: '792', name: 'Ankara', isCapital: true, lon: 32.85, lat: 39.93, populationM: 5.7 },
  { id: 'istanbul', countryId: '792', name: 'Istanbul', isCapital: false, lon: 28.98, lat: 41.01, populationM: 15.8 },
  { id: 'moscow', countryId: '643', name: 'Moskva', isCapital: true, lon: 37.62, lat: 55.75, populationM: 13.1 },
  { id: 'stpetersburg', countryId: '643', name: 'Saint Petersburg', isCapital: false, lon: 30.33, lat: 59.93, populationM: 5.6 },
  { id: 'novosibirsk', countryId: '643', name: 'Novosibirsk', isCapital: false, lon: 82.92, lat: 55.0, populationM: 1.6 },
  { id: 'vladivostok', countryId: '643', name: 'Vladivostok', isCapital: false, lon: 131.89, lat: 43.12, populationM: 0.6 },
  { id: 'kyiv', countryId: '804', name: 'Kyiv', isCapital: true, lon: 30.52, lat: 50.45, populationM: 3.0 },
  { id: 'warsaw', countryId: '616', name: 'Warsaw', isCapital: true, lon: 21.01, lat: 52.23, populationM: 1.8 },
  { id: 'berlin', countryId: '276', name: 'Berlin', isCapital: true, lon: 13.4, lat: 52.52, populationM: 3.7 },
  { id: 'munich', countryId: '276', name: 'Munich', isCapital: false, lon: 11.58, lat: 48.13, populationM: 1.5 },
  { id: 'paris', countryId: '250', name: 'Paris', isCapital: true, lon: 2.35, lat: 48.85, populationM: 11.2 },
  { id: 'marseille', countryId: '250', name: 'Marseille', isCapital: false, lon: 5.37, lat: 43.3, populationM: 1.6 },
  { id: 'london', countryId: '826', name: 'London', isCapital: true, lon: -0.12, lat: 51.5, populationM: 9.6 },
  { id: 'manchester', countryId: '826', name: 'Manchester', isCapital: false, lon: -2.24, lat: 53.48, populationM: 2.8 },
  { id: 'madrid', countryId: '724', name: 'Madrid', isCapital: true, lon: -3.7, lat: 40.42, populationM: 6.7 },
  { id: 'barcelona', countryId: '724', name: 'Barcelona', isCapital: false, lon: 2.17, lat: 41.38, populationM: 5.6 },
  { id: 'lisbon', countryId: '620', name: 'Lisbon', isCapital: true, lon: -9.14, lat: 38.72, populationM: 2.9 },
  { id: 'rome', countryId: '380', name: 'Rome', isCapital: true, lon: 12.49, lat: 41.9, populationM: 4.3 },
  { id: 'milan', countryId: '380', name: 'Milan', isCapital: false, lon: 9.19, lat: 45.46, populationM: 3.1 },
  { id: 'amsterdam', countryId: '528', name: 'Amsterdam', isCapital: true, lon: 4.9, lat: 52.37, populationM: 1.2 },
  { id: 'brussels', countryId: '056', name: 'Brussels', isCapital: true, lon: 4.35, lat: 50.85, populationM: 2.1 },
  { id: 'bern', countryId: '756', name: 'Bern', isCapital: true, lon: 7.45, lat: 46.95, populationM: 0.4 },
  { id: 'vienna', countryId: '040', name: 'Vienna', isCapital: true, lon: 16.37, lat: 48.21, populationM: 1.9 },
  { id: 'prague', countryId: '203', name: 'Prague', isCapital: true, lon: 14.43, lat: 50.07, populationM: 1.3 },
  { id: 'athens', countryId: '300', name: 'Athens', isCapital: true, lon: 23.73, lat: 37.98, populationM: 3.1 },
  { id: 'stockholm', countryId: '752', name: 'Stockholm', isCapital: true, lon: 18.07, lat: 59.33, populationM: 1.7 },
  { id: 'oslo', countryId: '578', name: 'Oslo', isCapital: true, lon: 10.75, lat: 59.91, populationM: 1.1 },
  { id: 'helsinki', countryId: '246', name: 'Helsinki', isCapital: true, lon: 24.94, lat: 60.17, populationM: 1.3 },
  { id: 'copenhagen', countryId: '208', name: 'Copenhagen', isCapital: true, lon: 12.57, lat: 55.68, populationM: 1.4 },
  { id: 'dublin', countryId: '372', name: 'Dublin', isCapital: true, lon: -6.26, lat: 53.35, populationM: 1.3 },
  { id: 'reykjavik', countryId: '352', name: 'Reykjavík', isCapital: true, lon: -21.94, lat: 64.15, populationM: 0.24 },
  { id: 'bucharest', countryId: '642', name: 'Bucharest', isCapital: true, lon: 26.1, lat: 44.43, populationM: 1.8 },
  { id: 'budapest', countryId: '348', name: 'Budapest', isCapital: true, lon: 19.04, lat: 47.5, populationM: 1.7 },
  { id: 'belgrade', countryId: '688', name: 'Belgrade', isCapital: true, lon: 20.45, lat: 44.79, populationM: 1.4 },
  { id: 'sofia', countryId: '100', name: 'Sofia', isCapital: true, lon: 23.32, lat: 42.7, populationM: 1.3 },

  // Africa
  { id: 'cairo', countryId: '818', name: 'Cairo', isCapital: true, lon: 31.23, lat: 30.04, populationM: 22.1 },
  { id: 'algiers', countryId: '012', name: 'Algiers', isCapital: true, lon: 3.06, lat: 36.75, populationM: 2.9 },
  { id: 'rabat', countryId: '504', name: 'Rabat', isCapital: true, lon: -6.85, lat: 34.02, populationM: 1.9 },
  { id: 'tripoli', countryId: '434', name: 'Tripoli', isCapital: true, lon: 13.19, lat: 32.89, populationM: 1.2 },
  { id: 'tunis', countryId: '788', name: 'Tunis', isCapital: true, lon: 10.18, lat: 36.8, populationM: 2.4 },
  { id: 'khartoum', countryId: '729', name: 'Khartoum', isCapital: true, lon: 32.56, lat: 15.5, populationM: 6.3 },
  { id: 'addisababa', countryId: '231', name: 'Addis Ababa', isCapital: true, lon: 38.75, lat: 9.0, populationM: 5.4 },
  { id: 'nairobi', countryId: '404', name: 'Nairobi', isCapital: true, lon: 36.82, lat: -1.29, populationM: 5.3 },
  { id: 'abuja', countryId: '566', name: 'Abuja', isCapital: true, lon: 7.49, lat: 9.07, populationM: 3.8 },
  { id: 'lagos', countryId: '566', name: 'Lagos', isCapital: false, lon: 3.38, lat: 6.52, populationM: 15.9 },
  { id: 'accra', countryId: '288', name: 'Accra', isCapital: true, lon: -0.19, lat: 5.6, populationM: 2.6 },
  { id: 'kinshasa', countryId: '180', name: 'Kinshasa', isCapital: true, lon: 15.26, lat: -4.44, populationM: 16.3 },
  { id: 'luanda', countryId: '024', name: 'Luanda', isCapital: true, lon: 13.23, lat: -8.84, populationM: 9.2 },
  { id: 'pretoria', countryId: '710', name: 'Pretoria', isCapital: true, lon: 28.23, lat: -25.75, populationM: 2.8 },
  { id: 'johannesburg', countryId: '710', name: 'Johannesburg', isCapital: false, lon: 28.05, lat: -26.2, populationM: 6.2 },
  { id: 'capetown', countryId: '710', name: 'Cape Town', isCapital: false, lon: 18.42, lat: -33.92, populationM: 4.9 },
  { id: 'antananarivo', countryId: '450', name: 'Antananarivo', isCapital: true, lon: 47.51, lat: -18.88, populationM: 3.8 },

  // Americas & Oceania
  { id: 'washington', countryId: '840', name: 'Washington, D.C.', isCapital: true, lon: -77.04, lat: 38.9, populationM: 5.4 },
  { id: 'newyork', countryId: '840', name: 'New York', isCapital: false, lon: -74.0, lat: 40.71, populationM: 19.6 },
  { id: 'losangeles', countryId: '840', name: 'Los Angeles', isCapital: false, lon: -118.24, lat: 34.05, populationM: 12.8 },
  { id: 'chicago', countryId: '840', name: 'Chicago', isCapital: false, lon: -87.63, lat: 41.88, populationM: 8.9 },
  { id: 'ottawa', countryId: '124', name: 'Ottawa', isCapital: true, lon: -75.7, lat: 45.42, populationM: 1.4 },
  { id: 'toronto', countryId: '124', name: 'Toronto', isCapital: false, lon: -79.38, lat: 43.65, populationM: 6.4 },
  { id: 'vancouver', countryId: '124', name: 'Vancouver', isCapital: false, lon: -123.12, lat: 49.28, populationM: 2.6 },
  { id: 'nuuk', countryId: '304', name: 'Nuuk', isCapital: true, lon: -51.72, lat: 64.18, populationM: 0.02 },
  { id: 'mexicocity', countryId: '484', name: 'Mexico City', isCapital: true, lon: -99.13, lat: 19.43, populationM: 22.3 },
  { id: 'havana', countryId: '192', name: 'La Habana', isCapital: true, lon: -82.37, lat: 23.11, populationM: 2.1 },
  { id: 'bogota', countryId: '170', name: 'Bogotá', isCapital: true, lon: -74.07, lat: 4.71, populationM: 11.5 },
  { id: 'lima', countryId: '604', name: 'Lima', isCapital: true, lon: -77.04, lat: -12.05, populationM: 11.2 },
  { id: 'caracas', countryId: '862', name: 'Caracas', isCapital: true, lon: -66.9, lat: 10.48, populationM: 2.9 },
  { id: 'brasilia', countryId: '076', name: 'Brasília', isCapital: true, lon: -47.93, lat: -15.79, populationM: 4.8 },
  { id: 'saopaulo', countryId: '076', name: 'São Paulo', isCapital: false, lon: -46.63, lat: -23.55, populationM: 22.6 },
  { id: 'riodejaneiro', countryId: '076', name: 'Rio de Janeiro', isCapital: false, lon: -43.17, lat: -22.91, populationM: 13.7 },
  { id: 'santiago', countryId: '152', name: 'Santiago', isCapital: true, lon: -70.67, lat: -33.45, populationM: 6.9 },
  { id: 'buenosaires', countryId: '032', name: 'Buenos Aires', isCapital: true, lon: -58.38, lat: -34.6, populationM: 15.5 },
  { id: 'canberra', countryId: '036', name: 'Canberra', isCapital: true, lon: 149.13, lat: -35.28, populationM: 0.46 },
  { id: 'sydney', countryId: '036', name: 'Sydney', isCapital: false, lon: 151.21, lat: -33.87, populationM: 5.4 },
  { id: 'melbourne', countryId: '036', name: 'Melbourne', isCapital: false, lon: 144.96, lat: -37.81, populationM: 5.2 },
  { id: 'wellington', countryId: '554', name: 'Wellington', isCapital: true, lon: 174.78, lat: -41.29, populationM: 0.42 },
  { id: 'auckland', countryId: '554', name: 'Auckland', isCapital: false, lon: 174.76, lat: -36.85, populationM: 1.7 },
];

export function getCitiesForCountry(countryId: string): CityInfo[] {
  return WORLD_CITIES.filter((c) => c.countryId === countryId);
}

export function getCountryCapitalCoords(country: {
  id: string;
  capital?: string;
  centroidLon: number;
  centroidLat: number;
}): { lon: number; lat: number; name: string } {
  const cap = WORLD_CITIES.find((c) => c.countryId === country.id && c.isCapital);
  if (cap) {
    return { lon: cap.lon, lat: cap.lat, name: cap.name };
  }
  return {
    lon: country.centroidLon,
    lat: country.centroidLat,
    name: country.capital || '',
  };
}
