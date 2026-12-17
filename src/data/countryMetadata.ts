import { CountryBaseData, WealthTier } from '../types/game';

export function classifyWealthTier(gdpB: number, populationM: number): WealthTier {
  const gdpPerCapitaUsd = (gdpB * 1000) / Math.max(0.001, populationM);
  if (gdpPerCapitaUsd >= 20000) return 'rich';
  if (gdpPerCapitaUsd >= 2700) return 'medium';
  return 'poor';
}

export function getWealthTierLabel(tier: WealthTier): string {
  if (tier === 'rich') return 'Giàu';
  if (tier === 'medium') return 'Trung bình';
  return 'Nghèo';
}

export function getInitialMoneyByTier(tier: WealthTier): number {
  if (tier === 'rich') return 1000;
  if (tier === 'medium') return 500;
  return 200;
}

export function getBaseDailyIncomeByTier(tier: WealthTier): number {
  if (tier === 'rich') return 50;
  if (tier === 'medium') return 25;
  return 10;
}

// Warm cartographic palette matching the reference political world map
const MAP_PALETTE = [
  '#F4DD6A', // butter yellow
  '#F1A173', // warm coral peach
  '#B1C16B', // sage olive green
  '#F5B95E', // sunlit amber
  '#94C47D', // fresh meadow green
  '#E8C96B', // warm sand gold
];

const EXPLICIT_COLORS: Record<string, string> = {
  '643': '#B1C16B', // Russia - sage olive
  '124': '#F4DD6A', // Canada - butter yellow
  '840': '#F1A173', // USA - coral peach
  '156': '#F4DD6A', // China - butter yellow
  '076': '#F4DD6A', // Brazil - butter yellow
  '036': '#F5B95E', // Australia - sunlit amber
  '356': '#F5B95E', // India - sunlit amber
  '398': '#F1A173', // Kazakhstan - coral peach
  '304': '#B1C16B', // Greenland - sage olive
  '484': '#B1C16B', // Mexico - sage olive
  '032': '#F1A173', // Argentina - coral peach
  '704': '#B1C16B', // Vietnam - sage olive
  '764': '#F4DD6A', // Thailand - butter yellow
  '116': '#F1A173', // Cambodia - coral
  '418': '#F5B95E', // Laos - amber
  '104': '#F4DD6A', // Myanmar - butter yellow
  '360': '#B1C16B', // Indonesia - sage olive
  '012': '#F1A173', // Algeria - coral
  '434': '#F1A173', // Libya - coral
  '818': '#F4DD6A', // Egypt - butter yellow
  '729': '#F4DD6A', // Sudan - butter yellow
  '682': '#F1A173', // Saudi Arabia - coral
  '364': '#F5B95E', // Iran - amber
  '250': '#B1C16B', // France - sage olive
  '276': '#F1A173', // Germany - coral
  '826': '#F4DD6A', // UK - butter yellow
  '724': '#F4DD6A', // Spain - butter yellow
  '380': '#B1C16B', // Italy - sage olive
  '392': '#F1A173', // Japan - coral
  '410': '#F5B95E', // South Korea - amber
  '408': '#B1C16B', // North Korea - sage olive
};

// [iso2, nameVi, nameEn, capital, region, populationM, gdpB, leaderTitle, leaderName]
type RawCountryTuple = [
  string,
  string,
  string,
  string,
  string,
  number,
  number,
  string,
  string,
];

const COUNTRY_TABLE: Record<string, RawCountryTuple> = {
  '704': ['VN', 'Việt Nam', 'Vietnam', 'Hà Nội', 'Đông Nam Á', 100.3, 468, 'Chủ tịch nước', 'Lương Cường'],
  '840': ['US', 'Hoa Kỳ', 'United States', 'Washington, D.C.', 'Bắc Mỹ', 336.0, 28780, 'Tổng thống', 'Donald Trump'],
  '156': ['CN', 'Trung Quốc', 'China', 'Bắc Kinh', 'Đông Á', 1409.0, 18530, 'Chủ tịch nước', 'Tập Cận Bình'],
  '392': ['JP', 'Nhật Bản', 'Japan', 'Tokyo', 'Đông Á', 124.0, 4110, 'Thủ tướng', 'Shigeru Ishiba'],
  '276': ['DE', 'Đức', 'Germany', 'Berlin', 'Tây Âu', 84.5, 4590, 'Thủ tướng', 'Olaf Scholz'],
  '250': ['FR', 'Pháp', 'France', 'Paris', 'Tây Âu', 68.4, 3130, 'Tổng thống', 'Emmanuel Macron'],
  '826': ['GB', 'Vương quốc Anh', 'United Kingdom', 'London', 'Tây Âu', 68.2, 3495, 'Thủ tướng', 'Keir Starmer'],
  '356': ['IN', 'Ấn Độ', 'India', 'New Delhi', 'Nam Á', 1441.0, 3940, 'Thủ tướng', 'Narendra Modi'],
  '643': ['RU', 'Nga', 'Russia', 'Moskva', 'Đông Âu & Bắc Á', 143.8, 2060, 'Tổng thống', 'Vladimir Putin'],
  '410': ['KR', 'Hàn Quốc', 'South Korea', 'Seoul', 'Đông Á', 51.7, 1760, 'Tổng thống', 'Han Duck-soo'],
  '076': ['BR', 'Brazil', 'Brazil', 'Brasília', 'Nam Mỹ', 216.4, 2330, 'Tổng thống', 'Luiz Inácio Lula'],
  '124': ['CA', 'Canada', 'Canada', 'Ottawa', 'Bắc Mỹ', 40.8, 2240, 'Thủ tướng', 'Mark Carney'],
  '036': ['AU', 'Úc', 'Australia', 'Canberra', 'Châu Đại Dương', 26.8, 1790, 'Thủ tướng', 'Anthony Albanese'],
  '380': ['IT', 'Ý', 'Italy', 'Rome', 'Nam Âu', 58.9, 2330, 'Thủ tướng', 'Giorgia Meloni'],
  '724': ['ES', 'Tây Ban Nha', 'Spain', 'Madrid', 'Nam Âu', 48.6, 1650, 'Thủ tướng', 'Pedro Sánchez'],
  '484': ['MX', 'Mexico', 'Mexico', 'Mexico City', 'Bắc Mỹ', 129.7, 2010, 'Tổng thống', 'Claudia Sheinbaum'],
  '360': ['ID', 'Indonesia', 'Indonesia', 'Jakarta', 'Đông Nam Á', 279.8, 1480, 'Tổng thống', 'Prabowo Subianto'],
  '764': ['TH', 'Thái Lan', 'Thailand', 'Bangkok', 'Đông Nam Á', 71.8, 548, 'Thủ tướng', 'Paetongtarn Shinawatra'],
  '702': ['SG', 'Singapore', 'Singapore', 'Singapore', 'Đông Nam Á', 6.0, 525, 'Thủ tướng', 'Lawrence Wong'],
  '458': ['MY', 'Malaysia', 'Malaysia', 'Kuala Lumpur', 'Đông Nam Á', 34.6, 445, 'Thủ tướng', 'Anwar Ibrahim'],
  '608': ['PH', 'Philippines', 'Philippines', 'Manila', 'Đông Nam Á', 118.2, 471, 'Tổng thống', 'Ferdinand Marcos Jr.'],
  '116': ['KH', 'Campuchia', 'Cambodia', 'Phnôm Pênh', 'Đông Nam Á', 17.1, 46, 'Thủ tướng', 'Hun Manet'],
  '418': ['LA', 'Lào', 'Laos', 'Viêng Chăn', 'Đông Nam Á', 7.7, 16, 'Chủ tịch nước', 'Thongloun Sisoulith'],
  '104': ['MM', 'Myanmar', 'Myanmar', 'Naypyidaw', 'Đông Nam Á', 54.8, 68, 'Lãnh đạo', 'Min Aung Hlaing'],
  '096': ['BN', 'Brunei', 'Brunei', 'Bandar Seri Begawan', 'Đông Nam Á', 0.45, 16, 'Quốc vương', 'Hassanal Bolkiah'],
  '626': ['TL', 'Đông Timor', 'Timor-Leste', 'Dili', 'Đông Nam Á', 1.38, 2.2, 'Tổng thống', 'José Ramos-Horta'],
  '528': ['NL', 'Hà Lan', 'Netherlands', 'Amsterdam', 'Tây Âu', 17.9, 1140, 'Thủ tướng', 'Dick Schoof'],
  '756': ['CH', 'Thụy Sĩ', 'Switzerland', 'Bern', 'Tây Âu', 8.9, 938, 'Tổng thống', 'Karin Keller-Sutter'],
  '616': ['PL', 'Ba Lan', 'Poland', 'Warsaw', 'Trung Âu', 36.8, 845, 'Thủ tướng', 'Donald Tusk'],
  '752': ['SE', 'Thụy Điển', 'Sweden', 'Stockholm', 'Bắc Âu', 10.6, 623, 'Thủ tướng', 'Ulf Kristersson'],
  '578': ['NO', 'Na Uy', 'Norway', 'Oslo', 'Bắc Âu', 5.5, 526, 'Thủ tướng', 'Jonas Gahr Støre'],
  '246': ['FI', 'Phần Lan', 'Finland', 'Helsinki', 'Bắc Âu', 5.6, 308, 'Tổng thống', 'Alexander Stubb'],
  '208': ['DK', 'Đan Mạch', 'Denmark', 'Copenhagen', 'Bắc Âu', 5.9, 410, 'Thủ tướng', 'Mette Frederiksen'],
  '056': ['BE', 'Bỉ', 'Belgium', 'Brussels', 'Tây Âu', 11.7, 655, 'Thủ tướng', 'Bart De Wever'],
  '040': ['AT', 'Áo', 'Austria', 'Vienna', 'Trung Âu', 9.1, 541, 'Thủ tướng', 'Christian Stocker'],
  '372': ['IE', 'Ireland', 'Ireland', 'Dublin', 'Tây Âu', 5.3, 564, 'Thủ tướng', 'Micheál Martin'],
  '620': ['PT', 'Bồ Đào Nha', 'Portugal', 'Lisbon', 'Nam Âu', 10.5, 298, 'Tổng thống', 'Marcelo Rebelo'],
  '300': ['GR', 'Hy Lạp', 'Greece', 'Athens', 'Nam Âu', 10.4, 252, 'Thủ tướng', 'Kyriakos Mitsotakis'],
  '203': ['CZ', 'Séc', 'Czechia', 'Prague', 'Trung Âu', 10.9, 342, 'Tổng thống', 'Petr Pavel'],
  '642': ['RO', 'Romania', 'Romania', 'Bucharest', 'Đông Âu', 19.0, 369, 'Thủ tướng', 'Marcel Ciolacu'],
  '348': ['HU', 'Hungary', 'Hungary', 'Budapest', 'Trung Âu', 9.6, 228, 'Thủ tướng', 'Viktor Orbán'],
  '804': ['UA', 'Ukraine', 'Ukraine', 'Kyiv', 'Đông Âu', 37.4, 189, 'Tổng thống', 'Volodymyr Zelenskyy'],
  '112': ['BY', 'Belarus', 'Belarus', 'Minsk', 'Đông Âu', 9.1, 73, 'Tổng thống', 'Alexander Lukashenko'],
  '792': ['TR', 'Thổ Nhĩ Kỳ', 'Turkey', 'Ankara', 'Tây Á', 85.4, 1150, 'Tổng thống', 'Recep Tayyip Erdoğan'],
  '682': ['SA', 'Ả Rập Xê Út', 'Saudi Arabia', 'Riyadh', 'Trung Đông', 37.0, 1110, 'Thái tử', 'Mohammed bin Salman'],
  '784': ['AE', 'UAE', 'United Arab Emirates', 'Abu Dhabi', 'Trung Đông', 9.6, 537, 'Tổng thống', 'Mohamed bin Zayed'],
  '634': ['QA', 'Qatar', 'Qatar', 'Doha', 'Trung Đông', 2.7, 244, 'Quốc vương', 'Tamim bin Hamad'],
  '376': ['IL', 'Israel', 'Israel', 'Jerusalem', 'Trung Đông', 9.8, 530, 'Thủ tướng', 'Benjamin Netanyahu'],
  '275': ['PS', 'Palestine', 'Palestine', 'Ramallah', 'Trung Đông', 5.4, 18, 'Tổng thống', 'Mahmoud Abbas'],
  '364': ['IR', 'Iran', 'Iran', 'Tehran', 'Trung Đông', 89.2, 464, 'Tổng thống', 'Masoud Pezeshkian'],
  '368': ['IQ', 'Iraq', 'Iraq', 'Baghdad', 'Trung Đông', 45.5, 265, 'Thủ tướng', 'Mohammed Al-Sudani'],
  '818': ['EG', 'Ai Cập', 'Egypt', 'Cairo', 'Bắc Phi', 112.7, 380, 'Tổng thống', 'Abdel Fattah el-Sisi'],
  '710': ['ZA', 'Nam Phi', 'South Africa', 'Pretoria', 'Nam Phi', 62.0, 403, 'Tổng thống', 'Cyril Ramaphosa'],
  '566': ['NG', 'Nigeria', 'Nigeria', 'Abuja', 'Tây Phi', 229.0, 362, 'Tổng thống', 'Bola Tinubu'],
  '404': ['KE', 'Kenya', 'Kenya', 'Nairobi', 'Đông Phi', 55.1, 116, 'Tổng thống', 'William Ruto'],
  '231': ['ET', 'Ethiopia', 'Ethiopia', 'Addis Ababa', 'Đông Phi', 126.5, 205, 'Thủ tướng', 'Abiy Ahmed'],
  '504': ['MA', 'Maroc', 'Morocco', 'Rabat', 'Bắc Phi', 37.8, 152, 'Quốc vương', 'Mohammed VI'],
  '012': ['DZ', 'Algeria', 'Algeria', 'Algiers', 'Bắc Phi', 45.6, 266, 'Tổng thống', 'Abdelmadjid Tebboune'],
  '032': ['AR', 'Argentina', 'Argentina', 'Buenos Aires', 'Nam Mỹ', 46.6, 604, 'Tổng thống', 'Javier Milei'],
  '152': ['CL', 'Chile', 'Chile', 'Santiago', 'Nam Mỹ', 19.6, 333, 'Tổng thống', 'Gabriel Boric'],
  '170': ['CO', 'Colombia', 'Colombia', 'Bogotá', 'Nam Mỹ', 52.2, 386, 'Tổng thống', 'Gustavo Petro'],
  '604': ['PE', 'Peru', 'Peru', 'Lima', 'Nam Mỹ', 34.4, 282, 'Tổng thống', 'Dina Boluarte'],
  '862': ['VE', 'Venezuela', 'Venezuela', 'Caracas', 'Nam Mỹ', 28.8, 102, 'Tổng thống', 'Nicolás Maduro'],
  '192': ['CU', 'Cuba', 'Cuba', 'La Habana', 'Caribe', 11.0, 107, 'Chủ tịch nước', 'Miguel Díaz-Canel'],
  '554': ['NZ', 'New Zealand', 'New Zealand', 'Wellington', 'Châu Đại Dương', 5.2, 257, 'Thủ tướng', 'Christopher Luxon'],
  '408': ['KP', 'Triều Tiên', 'North Korea', 'Bình Nhưỡng', 'Đông Á', 26.2, 28, 'Lãnh đạo', 'Kim Jong-un'],
  '158': ['TW', 'Đài Loan', 'Taiwan', 'Đài Bắc', 'Đông Á', 23.4, 803, 'Lãnh đạo', 'Lại Thanh Đức'],
  '344': ['HK', 'Hồng Kông', 'Hong Kong', 'Hồng Kông', 'Đông Á', 7.5, 406, 'Trưởng đặc khu', 'Lý Gia Siêu'],
  '446': ['MO', 'Ma Cao', 'Macao', 'Ma Cao', 'Đông Á', 0.7, 54, 'Trưởng đặc khu', 'Sầm Hạo Huy'],
  '586': ['PK', 'Pakistan', 'Pakistan', 'Islamabad', 'Nam Á', 240.5, 374, 'Thủ tướng', 'Shehbaz Sharif'],
  '050': ['BD', 'Bangladesh', 'Bangladesh', 'Dhaka', 'Nam Á', 173.0, 455, 'Cố vấn trưởng', 'Muhammad Yunus'],
  '144': ['LK', 'Sri Lanka', 'Sri Lanka', 'Colombo', 'Nam Á', 21.9, 84, 'Tổng thống', 'Anura Kumara Dissanayake'],
  '524': ['NP', 'Nepal', 'Nepal', 'Kathmandu', 'Nam Á', 30.9, 46, 'Thủ tướng', 'KP Sharma Oli'],
  '064': ['BT', 'Bhutan', 'Bhutan', 'Thimphu', 'Nam Á', 0.79, 3.1, 'Thủ tướng', 'Tshering Tobgay'],
  '462': ['MV', 'Maldives', 'Maldives', 'Malé', 'Nam Á', 0.52, 7.2, 'Tổng thống', 'Mohamed Muizzu'],
  '004': ['AF', 'Afghanistan', 'Afghanistan', 'Kabul', 'Nam Á', 42.2, 14, 'Lãnh đạo', 'Hibatullah Akhundzada'],
  '398': ['KZ', 'Kazakhstan', 'Kazakhstan', 'Astana', 'Trung Á', 20.0, 296, 'Tổng thống', 'Kassym-Jomart Tokayev'],
  '860': ['UZ', 'Uzbekistan', 'Uzbekistan', 'Tashkent', 'Trung Á', 36.4, 102, 'Tổng thống', 'Shavkat Mirziyoyev'],
  '795': ['TM', 'Turkmenistan', 'Turkmenistan', 'Ashgabat', 'Trung Á', 6.5, 81, 'Tổng thống', 'Serdar Berdimuhamedow'],
  '417': ['KG', 'Kyrgyzstan', 'Kyrgyzstan', 'Bishkek', 'Trung Á', 7.1, 14, 'Tổng thống', 'Sadyr Japarov'],
  '762': ['TJ', 'Tajikistan', 'Tajikistan', 'Dushanbe', 'Trung Á', 10.1, 13, 'Tổng thống', 'Emomali Rahmon'],
  '496': ['MN', 'Mông Cổ', 'Mongolia', 'Ulaanbaatar', 'Đông Á', 3.4, 21, 'Tổng thống', 'Ukhnaagiin Khürelsükh'],
  '031': ['AZ', 'Azerbaijan', 'Azerbaijan', 'Baku', 'Tây Á', 10.4, 78, 'Tổng thống', 'Ilham Aliyev'],
  '051': ['AM', 'Armenia', 'Armenia', 'Yerevan', 'Tây Á', 2.8, 25, 'Thủ tướng', 'Nikol Pashinyan'],
  '268': ['GE', 'Georgia', 'Georgia', 'Tbilisi', 'Tây Á', 3.7, 32, 'Thủ tướng', 'Irakli Kobakhidze'],
  '400': ['JO', 'Jordan', 'Jordan', 'Amman', 'Trung Đông', 11.3, 53, 'Quốc vương', 'Abdullah II'],
  '414': ['KW', 'Kuwait', 'Kuwait', 'Kuwait City', 'Trung Đông', 4.3, 160, 'Quốc vương', 'Mishal Al-Ahmad'],
  '512': ['OM', 'Oman', 'Oman', 'Muscat', 'Trung Đông', 4.6, 109, 'Quốc vương', 'Haitham bin Tariq'],
  '048': ['BH', 'Bahrain', 'Bahrain', 'Manama', 'Trung Đông', 1.5, 47, 'Quốc vương', 'Hamad bin Isa'],
  '422': ['LB', 'Lebanon', 'Lebanon', 'Beirut', 'Trung Đông', 5.3, 21, 'Tổng thống', 'Joseph Aoun'],
  '760': ['SY', 'Syria', 'Syria', 'Damascus', 'Trung Đông', 23.2, 18, 'Tổng thống', 'Ahmed al-Sharaa'],
  '887': ['YE', 'Yemen', 'Yemen', 'Sanaa', 'Trung Đông', 34.4, 20, 'Chủ tịch', 'Rashad al-Alimi'],
  '196': ['CY', 'Síp', 'Cyprus', 'Nicosia', 'Nam Âu', 1.3, 34, 'Tổng thống', 'Nikos Christodoulides'],
  'N. Cyprus': ['CY', 'Bắc Síp', 'N. Cyprus', 'Nicosia', 'Nam Âu', 0.38, 4.2, 'Tổng thống', 'Ersin Tatar'],
  '352': ['IS', 'Iceland', 'Iceland', 'Reykjavík', 'Bắc Âu', 0.39, 33, 'Tổng thống', 'Halla Tómasdóttir'],
  '442': ['LU', 'Luxembourg', 'Luxembourg', 'Luxembourg', 'Tây Âu', 0.67, 89, 'Thủ tướng', 'Luc Frieden'],
  '492': ['MC', 'Monaco', 'Monaco', 'Monaco', 'Tây Âu', 0.04, 9.5, 'Thân vương', 'Albert II'],
  '020': ['AD', 'Andorra', 'Andorra', 'Andorra la Vella', 'Nam Âu', 0.08, 3.8, 'Thủ tướng', 'Xavier Espot Zamora'],
  '336': ['VA', 'Vatican', 'Vatican', 'Vatican', 'Nam Âu', 0.001, 0.03, 'Giáo hoàng', 'Francis'],
  '674': ['SM', 'San Marino', 'San Marino', 'San Marino', 'Nam Âu', 0.03, 1.9, 'Đại chấp chính', 'San Marino'],
  '438': ['LI', 'Liechtenstein', 'Liechtenstein', 'Vaduz', 'Trung Âu', 0.04, 7.4, 'Thủ tướng', 'Daniel Risch'],
  '470': ['MT', 'Malta', 'Malta', 'Valletta', 'Nam Âu', 0.55, 22, 'Thủ tướng', 'Robert Abela'],
  '233': ['EE', 'Estonia', 'Estonia', 'Tallinn', 'Bắc Âu', 1.37, 43, 'Thủ tướng', 'Kristen Michal'],
  '428': ['LV', 'Latvia', 'Latvia', 'Riga', 'Bắc Âu', 1.88, 46, 'Thủ tướng', 'Evika Siliņa'],
  '440': ['LT', 'Litva', 'Lithuania', 'Vilnius', 'Bắc Âu', 2.86, 82, 'Tổng thống', 'Gitanas Nausėda'],
  '703': ['SK', 'Slovakia', 'Slovakia', 'Bratislava', 'Trung Âu', 5.4, 140, 'Thủ tướng', 'Robert Fico'],
  '705': ['SI', 'Slovenia', 'Slovenia', 'Ljubljana', 'Nam Âu', 2.1, 72, 'Thủ tướng', 'Robert Golob'],
  '191': ['HR', 'Croatia', 'Croatia', 'Zagreb', 'Nam Âu', 3.85, 88, 'Thủ tướng', 'Andrej Plenković'],
  '688': ['RS', 'Serbia', 'Serbia', 'Belgrade', 'Nam Âu', 6.6, 82, 'Tổng thống', 'Aleksandar Vučić'],
  '070': ['BA', 'Bosnia & Herzegovina', 'Bosnia & Herz.', 'Sarajevo', 'Nam Âu', 3.2, 28, 'Chủ tịch', 'Željka Cvijanović'],
  '499': ['ME', 'Montenegro', 'Montenegro', 'Podgorica', 'Nam Âu', 0.62, 7.9, 'Tổng thống', 'Jakov Milatović'],
  '807': ['MK', 'Bắc Macedonia', 'North Macedonia', 'Skopje', 'Nam Âu', 1.83, 16, 'Tổng thống', 'Gordana Siljanovska'],
  '008': ['AL', 'Albania', 'Albania', 'Tirana', 'Nam Âu', 2.8, 25, 'Thủ tướng', 'Edi Rama'],
  'Kosovo': ['XK', 'Kosovo', 'Kosovo', 'Pristina', 'Nam Âu', 1.76, 11, 'Tổng thống', 'Vjosa Osmani'],
  '100': ['BG', 'Bulgaria', 'Bulgaria', 'Sofia', 'Đông Âu', 6.4, 108, 'Tổng thống', 'Rumen Radev'],
  '498': ['MD', 'Moldova', 'Moldova', 'Chișinău', 'Đông Âu', 2.5, 18, 'Tổng thống', 'Maia Sandu'],
  '304': ['GL', 'Greenland', 'Greenland', 'Nuuk', 'Bắc Mỹ', 0.06, 3.2, 'Thủ tướng', 'Múte Bourup Egede'],
  '234': ['FO', 'Quần đảo Faroe', 'Faroe Islands', 'Tórshavn', 'Bắc Âu', 0.05, 3.6, 'Thủ tướng', 'Aksel Johannesen'],
  '248': ['AX', 'Quần đảo Åland', 'Åland', 'Mariehamn', 'Bắc Âu', 0.03, 1.5, 'Thủ hiến', 'Katrin Sjögren'],
  '630': ['PR', 'Puerto Rico', 'Puerto Rico', 'San Juan', 'Caribe', 3.2, 117, 'Thống đốc', 'Jenniffer González'],
  '214': ['DO', 'CH Dominica', 'Dominican Rep.', 'Santo Domingo', 'Caribe', 11.3, 126, 'Tổng thống', 'Luis Abinader'],
  '332': ['HT', 'Haiti', 'Haiti', 'Port-au-Prince', 'Caribe', 11.7, 24, 'Chủ tịch', 'Leslie Voltaire'],
  '388': ['JM', 'Jamaica', 'Jamaica', 'Kingston', 'Caribe', 2.8, 20, 'Thủ tướng', 'Andrew Holness'],
  '044': ['BS', 'Bahamas', 'Bahamas', 'Nassau', 'Caribe', 0.41, 14, 'Thủ tướng', 'Philip Davis'],
  '780': ['TT', 'Trinidad & Tobago', 'Trinidad & Tobago', 'Port of Spain', 'Caribe', 1.53, 28, 'Thủ tướng', 'Keith Rowley'],
  '052': ['BB', 'Barbados', 'Barbados', 'Bridgetown', 'Caribe', 0.28, 6.8, 'Thủ tướng', 'Mia Mottley'],
  '662': ['LC', 'Saint Lucia', 'Saint Lucia', 'Castries', 'Caribe', 0.18, 2.5, 'Thủ tướng', 'Philip J. Pierre'],
  '308': ['GD', 'Grenada', 'Grenada', "St. George's", 'Caribe', 0.12, 1.4, 'Thủ tướng', 'Dickon Mitchell'],
  '670': ['VC', 'St. Vincent & Gren.', 'St. Vincent', 'Kingstown', 'Caribe', 0.10, 1.1, 'Thủ tướng', 'Ralph Gonsalves'],
  '659': ['KN', 'St. Kitts & Nevis', 'St. Kitts & Nevis', 'Basseterre', 'Caribe', 0.05, 1.1, 'Thủ tướng', 'Terrance Drew'],
  '212': ['DM', 'Dominica', 'Dominica', 'Roseau', 'Caribe', 0.07, 0.7, 'Thủ tướng', 'Roosevelt Skerrit'],
  '028': ['AG', 'Antigua & Barbuda', 'Antigua & Barb.', "St. John's", 'Caribe', 0.09, 2.1, 'Thủ tướng', 'Gaston Browne'],
  '084': ['BZ', 'Belize', 'Belize', 'Belmopan', 'Trung Mỹ', 0.41, 3.3, 'Thủ tướng', 'Johnny Briceño'],
  '320': ['GT', 'Guatemala', 'Guatemala', 'Guatemala City', 'Trung Mỹ', 18.1, 110, 'Tổng thống', 'Bernardo Arévalo'],
  '340': ['HN', 'Honduras', 'Honduras', 'Tegucigalpa', 'Trung Mỹ', 10.6, 37, 'Tổng thống', 'Xiomara Castro'],
  '222': ['SV', 'El Salvador', 'El Salvador', 'San Salvador', 'Trung Mỹ', 6.4, 35, 'Tổng thống', 'Nayib Bukele'],
  '558': ['NI', 'Nicaragua', 'Nicaragua', 'Managua', 'Trung Mỹ', 7.0, 18, 'Tổng thống', 'Daniel Ortega'],
  '188': ['CR', 'Costa Rica', 'Costa Rica', 'San José', 'Trung Mỹ', 5.2, 96, 'Tổng thống', 'Rodrigo Chaves'],
  '591': ['PA', 'Panama', 'Panama', 'Panama City', 'Trung Mỹ', 4.5, 87, 'Tổng thống', 'José Raúl Mulino'],
  '218': ['EC', 'Ecuador', 'Ecuador', 'Quito', 'Nam Mỹ', 18.2, 121, 'Tổng thống', 'Daniel Noboa'],
  '068': ['BO', 'Bolivia', 'Bolivia', 'Sucre', 'Nam Mỹ', 12.4, 49, 'Tổng thống', 'Luis Arce'],
  '600': ['PY', 'Paraguay', 'Paraguay', 'Asunción', 'Nam Mỹ', 6.9, 45, 'Tổng thống', 'Santiago Peña'],
  '858': ['UY', 'Uruguay', 'Uruguay', 'Montevideo', 'Nam Mỹ', 3.4, 82, 'Tổng thống', 'Yamandú Orsi'],
  '328': ['GY', 'Guyana', 'Guyana', 'Georgetown', 'Nam Mỹ', 0.81, 21, 'Tổng thống', 'Irfaan Ali'],
  '740': ['SR', 'Suriname', 'Suriname', 'Paramaribo', 'Nam Mỹ', 0.62, 4.3, 'Tổng thống', 'Chan Santokhi'],
  '238': ['FK', 'Quần đảo Falkland', 'Falkland Islands', 'Stanley', 'Nam Mỹ', 0.004, 0.3, 'Thống đốc', 'Alison Blake'],
  '788': ['TN', 'Tunisia', 'Tunisia', 'Tunis', 'Bắc Phi', 12.5, 52, 'Tổng thống', 'Kais Saied'],
  '434': ['LY', 'Libya', 'Libya', 'Tripoli', 'Bắc Phi', 6.9, 45, 'Thủ tướng', 'Abdul Hamid Dbeibeh'],
  '732': ['EH', 'Tây Sahara', 'Western Sahara', 'El Aaiún', 'Bắc Phi', 0.6, 0.9, 'Tổng thư ký', 'Brahim Ghali'],
  '729': ['SD', 'Sudan', 'Sudan', 'Khartoum', 'Đông Phi', 48.1, 28, 'Chủ tịch', 'Abdel Fattah al-Burhan'],
  '728': ['SS', 'Nam Sudan', 'South Sudan', 'Juba', 'Đông Phi', 11.1, 6.5, 'Tổng thống', 'Salva Kiir'],
  '232': ['ER', 'Eritrea', 'Eritrea', 'Asmara', 'Đông Phi', 3.7, 2.6, 'Tổng thống', 'Isaias Afwerki'],
  '262': ['DJ', 'Djibouti', 'Djibouti', 'Djibouti', 'Đông Phi', 1.1, 4.3, 'Tổng thống', 'Ismaïl Omar Guelleh'],
  '706': ['SO', 'Somalia', 'Somalia', 'Mogadishu', 'Đông Phi', 18.1, 12, 'Tổng thống', 'Hassan Sheikh Mohamud'],
  'Somaliland': ['SO', 'Somaliland', 'Somaliland', 'Hargeisa', 'Đông Phi', 5.7, 2.5, 'Tổng thống', 'Abdirahman Mohamed'],
  '800': ['UG', 'Uganda', 'Uganda', 'Kampala', 'Đông Phi', 48.6, 55, 'Tổng thống', 'Yoweri Museveni'],
  '834': ['TZ', 'Tanzania', 'Tanzania', 'Dodoma', 'Đông Phi', 67.4, 80, 'Tổng thống', 'Samia Suluhu Hassan'],
  '646': ['RW', 'Rwanda', 'Rwanda', 'Kigali', 'Đông Phi', 14.1, 14, 'Tổng thống', 'Paul Kagame'],
  '108': ['BI', 'Burundi', 'Burundi', 'Gitega', 'Đông Phi', 13.2, 3.1, 'Tổng thống', 'Évariste Ndayishimiye'],
  '180': ['CD', 'CHDC Congo', 'DR Congo', 'Kinshasa', 'Trung Phi', 102.3, 73, 'Tổng thống', 'Félix Tshisekedi'],
  '178': ['CG', 'CH Congo', 'Congo', 'Brazzaville', 'Trung Phi', 6.1, 15, 'Tổng thống', 'Denis Sassou Nguesso'],
  '140': ['CF', 'CH Trung Phi', 'Central African Rep.', 'Bangui', 'Trung Phi', 5.7, 2.8, 'Tổng thống', 'Faustin-Archange Touadéra'],
  '148': ['TD', 'Chad', 'Chad', 'N’Djamena', 'Trung Phi', 18.3, 18, 'Tổng thống', 'Mahamat Déby'],
  '120': ['CM', 'Cameroon', 'Cameroon', 'Yaoundé', 'Trung Phi', 28.6, 53, 'Tổng thống', 'Paul Biya'],
  '266': ['GA', 'Gabon', 'Gabon', 'Libreville', 'Trung Phi', 2.4, 21, 'Tổng thống', 'Brice Oligui Nguema'],
  '226': ['GQ', 'Guinea Xích Đạo', 'Eq. Guinea', 'Malabo', 'Trung Phi', 1.7, 11, 'Tổng thống', 'Teodoro Obiang'],
  '678': ['ST', 'São Tomé & Príncipe', 'São Tomé', 'São Tomé', 'Trung Phi', 0.23, 0.7, 'Thủ tướng', 'Patrice Trovoada'],
  '024': ['AO', 'Angola', 'Angola', 'Luanda', 'Nam Phi', 36.7, 92, 'Tổng thống', 'João Lourenço'],
  '894': ['ZM', 'Zambia', 'Zambia', 'Lusaka', 'Nam Phi', 20.6, 29, 'Tổng thống', 'Hakainde Hichilema'],
  '716': ['ZW', 'Zimbabwe', 'Zimbabwe', 'Harare', 'Nam Phi', 16.7, 34, 'Tổng thống', 'Emmerson Mnangagwa'],
  '454': ['MW', 'Malawi', 'Malawi', 'Lilongwe', 'Đông Phi', 20.9, 11, 'Tổng thống', 'Lazarus Chakwera'],
  '508': ['MZ', 'Mozambique', 'Mozambique', 'Maputo', 'Đông Phi', 33.9, 22, 'Tổng thống', 'Daniel Chapo'],
  '450': ['MG', 'Madagascar', 'Madagascar', 'Antananarivo', 'Đông Phi', 30.3, 16, 'Tổng thống', 'Andry Rajoelina'],
  '174': ['KM', 'Comoros', 'Comoros', 'Moroni', 'Đông Phi', 0.85, 1.4, 'Tổng thống', 'Azali Assoumani'],
  '480': ['MU', 'Mauritius', 'Mauritius', 'Port Louis', 'Đông Phi', 1.26, 16, 'Thủ tướng', 'Navin Ramgoolam'],
  '690': ['SC', 'Seychelles', 'Seychelles', 'Victoria', 'Đông Phi', 0.11, 2.2, 'Tổng thống', 'Wavel Ramkalawan'],
  '072': ['BW', 'Botswana', 'Botswana', 'Gaborone', 'Nam Phi', 2.68, 21, 'Tổng thống', 'Duma Boko'],
  '516': ['NA', 'Namibia', 'Namibia', 'Windhoek', 'Nam Phi', 2.6, 13, 'Tổng thống', 'Netumbo Nandi-Ndaitwah'],
  '426': ['LS', 'Lesotho', 'Lesotho', 'Maseru', 'Nam Phi', 2.3, 2.4, 'Thủ tướng', 'Sam Matekane'],
  '748': ['SZ', 'Eswatini', 'Eswatini', 'Mbabane', 'Nam Phi', 1.2, 5.1, 'Quốc vương', 'Mswati III'],
  '288': ['GH', 'Ghana', 'Ghana', 'Accra', 'Tây Phi', 34.1, 76, 'Tổng thống', 'John Mahama'],
  '384': ['CI', 'Bờ Biển Ngà', "Côte d'Ivoire", 'Yamoussoukro', 'Tây Phi', 28.9, 86, 'Tổng thống', 'Alassane Ouattara'],
  '686': ['SN', 'Senegal', 'Senegal', 'Dakar', 'Tây Phi', 17.8, 35, 'Tổng thống', 'Bassirou Diomaye Faye'],
  '466': ['ML', 'Mali', 'Mali', 'Bamako', 'Tây Phi', 23.3, 22, 'Tổng thống', 'Assimi Goïta'],
  '854': ['BF', 'Burkina Faso', 'Burkina Faso', 'Ouagadougou', 'Tây Phi', 23.3, 22, 'Tổng thống', 'Ibrahim Traoré'],
  '562': ['NE', 'Niger', 'Niger', 'Niamey', 'Tây Phi', 27.2, 19, 'Lãnh đạo', 'Abdourahamane Tchiani'],
  '478': ['MR', 'Mauritania', 'Mauritania', 'Nouakchott', 'Tây Phi', 4.9, 11, 'Tổng thống', 'Mohamed Ould Ghazouani'],
  '324': ['GN', 'Guinea', 'Guinea', 'Conakry', 'Tây Phi', 14.2, 25, 'Tổng thống', 'Mamady Doumbouya'],
  '624': ['GW', 'Guinea-Bissau', 'Guinea-Bissau', 'Bissau', 'Tây Phi', 2.1, 2.1, 'Tổng thống', 'Umaro Sissoco Embaló'],
  '270': ['GM', 'Gambia', 'Gambia', 'Banjul', 'Tây Phi', 2.8, 2.6, 'Tổng thống', 'Adama Barrow'],
  '694': ['SL', 'Sierra Leone', 'Sierra Leone', 'Freetown', 'Tây Phi', 8.8, 4.5, 'Tổng thống', 'Julius Maada Bio'],
  '430': ['LR', 'Liberia', 'Liberia', 'Monrovia', 'Tây Phi', 5.4, 4.7, 'Tổng thống', 'Joseph Boakai'],
  '768': ['TG', 'Togo', 'Togo', 'Lomé', 'Tây Phi', 9.1, 9.8, 'Tổng thống', 'Faure Gnassingbé'],
  '204': ['BJ', 'Benin', 'Benin', 'Porto-Novo', 'Tây Phi', 13.7, 21, 'Tổng thống', 'Patrice Talon'],
  '132': ['CV', 'Cabo Verde', 'Cabo Verde', 'Praia', 'Tây Phi', 0.6, 2.7, 'Thủ tướng', 'Ulisses Correia e Silva'],
  '598': ['PG', 'Papua New Guinea', 'Papua New Guinea', 'Port Moresby', 'Châu Đại Dương', 10.3, 32, 'Thủ tướng', 'James Marape'],
  '242': ['FJ', 'Fiji', 'Fiji', 'Suva', 'Châu Đại Dương', 0.94, 5.8, 'Thủ tướng', 'Sitiveni Rabuka'],
  '090': ['SB', 'Quần đảo Solomon', 'Solomon Islands', 'Honiara', 'Châu Đại Dương', 0.74, 1.7, 'Thủ tướng', 'Jeremiah Manele'],
  '548': ['VU', 'Vanuatu', 'Vanuatu', 'Port Vila', 'Châu Đại Dương', 0.33, 1.2, 'Thủ tướng', 'Charlot Salwai'],
  '540': ['NC', 'New Caledonia', 'New Caledonia', 'Nouméa', 'Châu Đại Dương', 0.29, 9.6, 'Chủ tịch', 'Louis Mapou'],
  '258': ['PF', 'Polynesia thuộc Pháp', 'Fr. Polynesia', 'Papeete', 'Châu Đại Dương', 0.31, 6.1, 'Chủ tịch', 'Moetai Brotherson'],
  '882': ['WS', 'Samoa', 'Samoa', 'Apia', 'Châu Đại Dương', 0.22, 1.0, 'Thủ tướng', 'Fiame Naomi Mataʻafa'],
  '776': ['TO', 'Tonga', 'Tonga', 'Nukuʻalofa', 'Châu Đại Dương', 0.11, 0.55, 'Thủ tướng', 'Siaosi Sovaleni'],
  '296': ['KI', 'Kiribati', 'Kiribati', 'Tarawa', 'Châu Đại Dương', 0.13, 0.31, 'Tổng thống', 'Taneti Maamau'],
  '583': ['FM', 'Micronesia', 'Micronesia', 'Palikir', 'Châu Đại Dương', 0.11, 0.48, 'Tổng thống', 'Wesley Simina'],
  '584': ['MH', 'Quần đảo Marshall', 'Marshall Islands', 'Majuro', 'Châu Đại Dương', 0.04, 0.28, 'Tổng thống', 'Hilda Heine'],
  '585': ['PW', 'Palau', 'Palau', 'Ngerulmud', 'Châu Đại Dương', 0.02, 0.28, 'Tổng thống', 'Surangel Whipps Jr.'],
  '520': ['NR', 'Nauru', 'Nauru', 'Yaren', 'Châu Đại Dương', 0.01, 0.16, 'Tổng thống', 'David Adeang'],
  '570': ['NU', 'Niue', 'Niue', 'Alofi', 'Châu Đại Dương', 0.002, 0.03, 'Thủ tướng', 'Dalton Tagelagi'],
  '184': ['CK', 'Quần đảo Cook', 'Cook Islands', 'Avarua', 'Châu Đại Dương', 0.017, 0.36, 'Thủ tướng', 'Mark Brown'],
  '580': ['MP', 'Bắc Mariana', 'N. Mariana Is.', 'Saipan', 'Châu Đại Dương', 0.05, 1.2, 'Thống đốc', 'Arnold Palacios'],
  '316': ['GU', 'Guam', 'Guam', 'Hagåtña', 'Châu Đại Dương', 0.17, 6.9, 'Thống đốc', 'Lou Leon Guerrero'],
  '016': ['AS', 'Samoa thuộc Mỹ', 'American Samoa', 'Pago Pago', 'Châu Đại Dương', 0.04, 0.87, 'Thống đốc', 'Pulaaliʻi Nikolao Pula'],
  '850': ['VI', 'Quần đảo Virgin (Mỹ)', 'U.S. Virgin Is.', 'Charlotte Amalie', 'Caribe', 0.10, 4.6, 'Thống đốc', 'Albert Bryan'],
  '092': ['VG', 'Quần đảo Virgin (Anh)', 'British Virgin Is.', 'Road Town', 'Caribe', 0.03, 1.5, 'Thủ hiến', 'Natalio Wheatley'],
  '136': ['KY', 'Quần đảo Cayman', 'Cayman Islands', 'George Town', 'Caribe', 0.07, 6.8, 'Thủ hiến', 'Juliana O’Connor'],
  '060': ['BM', 'Bermuda', 'Bermuda', 'Hamilton', 'Bắc Mỹ', 0.06, 7.8, 'Thủ hiến', 'David Burt'],
  '796': ['TC', 'Turks & Caicos', 'Turks & Caicos', 'Cockburn Town', 'Caribe', 0.05, 1.4, 'Thủ hiến', 'Washington Misick'],
  '660': ['AI', 'Anguilla', 'Anguilla', 'The Valley', 'Caribe', 0.015, 0.35, 'Thủ hiến', 'Ellis Webster'],
  '500': ['MS', 'Montserrat', 'Montserrat', 'Plymouth', 'Caribe', 0.004, 0.08, 'Thủ hiến', 'Reuben Meade'],
  '533': ['AW', 'Aruba', 'Aruba', 'Oranjestad', 'Caribe', 0.11, 3.6, 'Thủ tướng', 'Evelyn Wever-Croes'],
  '531': ['CW', 'Curaçao', 'Curaçao', 'Willemstad', 'Caribe', 0.15, 3.1, 'Thủ tướng', 'Gilmar Pisas'],
  '534': ['SX', 'Sint Maarten', 'Sint Maarten', 'Philipsburg', 'Caribe', 0.04, 1.6, 'Thủ tướng', 'Luc Mercelina'],
  '663': ['MF', 'Saint-Martin', 'St-Martin', 'Marigot', 'Caribe', 0.03, 0.6, 'Chủ tịch', 'Louis Mussington'],
  '652': ['BL', 'Saint-Barthélemy', 'St-Barthélemy', 'Gustavia', 'Caribe', 0.01, 0.5, 'Chủ tịch', 'Xavier Lédée'],
  '666': ['PM', 'St. Pierre & Miquelon', 'St. Pierre', 'Saint-Pierre', 'Bắc Mỹ', 0.006, 0.26, 'Chủ tịch', 'Bernard Briand'],
  '876': ['WF', 'Wallis & Futuna', 'Wallis & Futuna', 'Mata-Utu', 'Châu Đại Dương', 0.011, 0.2, 'Chủ tịch', 'Munipoese Muliʻakaʻaka'],
  '832': ['JE', 'Jersey', 'Jersey', 'Saint Helier', 'Tây Âu', 0.10, 6.7, 'Thủ hiến', 'Lyndon Farnham'],
  '831': ['GG', 'Guernsey', 'Guernsey', 'Saint Peter Port', 'Tây Âu', 0.06, 4.4, 'Chủ tịch', 'Lyndon Trott'],
  '833': ['IM', 'Đảo Man', 'Isle of Man', 'Douglas', 'Tây Âu', 0.08, 7.5, 'Thủ hiến', 'Alfred Cannan'],
  '654': ['SH', 'Saint Helena', 'Saint Helena', 'Jamestown', 'Nam Đại Tây Dương', 0.005, 0.05, 'Thống đốc', 'Nigel Phillips'],
  '612': ['PN', 'Quần đảo Pitcairn', 'Pitcairn Is.', 'Adamstown', 'Châu Đại Dương', 0.0001, 0.01, 'Thị trưởng', 'Simon Young'],
  '239': ['GS', 'Nam Georgia', 'S. Georgia & S. Sandwich', 'King Edward Point', 'Nam Đại Tây Dương', 0.0001, 0.01, 'Cao ủy', 'Alison Blake'],
  '086': ['IO', 'Lãnh thổ Ấn Độ Dương', 'Br. Indian Ocean Ter.', 'Diego Garcia', 'Ấn Độ Dương', 0.003, 0.05, 'Cao ủy', 'Paul Candler'],
  'Indian Ocean Ter.': ['AU', 'Lãnh thổ Ấn Độ Dương (Úc)', 'Indian Ocean Ter.', 'Flying Fish Cove', 'Ấn Độ Dương', 0.002, 0.04, 'Quản trị viên', 'Farzian Zainal'],
  '334': ['HM', 'Đảo Heard & McDonald', 'Heard & McDonald Is.', '—', 'Ấn Độ Dương', 0.0, 0.01, 'Quản trị', 'Úc'],
  '574': ['NF', 'Đảo Norfolk', 'Norfolk Island', 'Kingston', 'Châu Đại Dương', 0.002, 0.1, 'Quản trị viên', 'George Plant'],
  '260': ['TF', 'Vùng đất Nam cực Pháp', 'Fr. S. Antarctic Lands', 'Port-aux-Français', 'Nam Đại Dương', 0.0002, 0.01, 'Tỉnh trưởng', 'Florence Jeanblanc'],
  'Siachen Glacier': ['IN', 'Sông băng Siachen', 'Siachen Glacier', '—', 'Nam Á', 0.003, 0.01, 'Khu vực tranh chấp', '—'],
  '010': ['AQ', 'Châu Nam Cực', 'Antarctica', '—', 'Nam Cực', 0.004, 0.1, 'Hiệp ước Nam Cực', 'Quản trị quốc tế'],
};

function hashIndex(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % MAP_PALETTE.length;
}

export function getCountryBaseData(id: string, fallbackName: string): CountryBaseData {
  const entry = COUNTRY_TABLE[id];
  const colorHex = EXPLICIT_COLORS[id] || MAP_PALETTE[hashIndex(id)];
  if (entry) {
    const [iso2, nameVi, nameEn, capital, region, populationM, gdpB, leaderTitle, leaderName] = entry;
    return {
      id,
      iso2,
      nameVi,
      nameEn,
      capital,
      region,
      populationM,
      gdpB,
      wealthTier: classifyWealthTier(gdpB, populationM),
      leaderTitle,
      leaderName,
      colorHex,
    };
  }
  return {
    id,
    iso2: 'UN',
    nameVi: fallbackName,
    nameEn: fallbackName,
    capital: fallbackName,
    region: 'Thế giới',
    populationM: 1.0,
    gdpB: 10,
    wealthTier: 'medium',
    leaderTitle: 'Lãnh đạo',
    leaderName: 'Đại diện Chính phủ',
    colorHex,
  };
}

export function getAllCuratedCountries(): CountryBaseData[] {
  return Object.keys(COUNTRY_TABLE)
    .filter((id) => id !== '010' && id !== '260' && id !== '334' && id !== '239')
    .map((id) => getCountryBaseData(id, id))
    .sort((a, b) => b.gdpB - a.gdpB);
}


