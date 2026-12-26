export interface ForeignLeagueSpec {
  code: string;
  name: string;
  iso: string;
  region: "CONMEBOL" | "CONCACAF" | "AFC" | "UEFA";
  detailed: boolean;
  divA: string[];
  divB: string[];
}

/** Ordem inicial do Coeficiente UEFA (1-8 Bloco 1 | 9-16 Bloco 2 | 17-24 Bloco 3). */
export const INITIAL_UEFA_RANKING: string[] = [
  "ESP", "ITA", "ENG", "FRA", "GER", "POR", "NED", "GRE",
  "RUS", "ROU", "SCO", "BEL", "UKR", "CZE", "TUR", "SUI",
  "BUL", "ISR", "NOR", "AUT", "SRB", "POL", "DEN", "HUN",
];

/** Campeões / Vices / Copas reais de 2007 para estrear as Copas Europeias de 2008. */
export const UEFA_2007_SEED: Record<string, { league1: string; league2: string; cup: string }> = {
  ESP: { league1: "Real Madrid", league2: "Barcelona", cup: "Sevilla" },
  ITA: { league1: "Internazionale", league2: "Roma", cup: "Lazio" },
  ENG: { league1: "Manchester United", league2: "Chelsea", cup: "Arsenal" },
  FRA: { league1: "Lyon", league2: "Olympique de Marseille", cup: "Sochaux" },
  GER: { league1: "Stuttgart", league2: "Schalke 04", cup: "Nürnberg" },
  POR: { league1: "Porto", league2: "Sporting", cup: "Belenenses" },
  NED: { league1: "PSV", league2: "Ajax", cup: "AZ Alkmaar" },
  GRE: { league1: "Olympiacos", league2: "AEK Atenas", cup: "Larissa" },
  RUS: { league1: "Zenit", league2: "Spartak Moscou", cup: "Lokomotiv Moscou" },
  ROU: { league1: "Dinamo Bucareste", league2: "Steaua Bucareste", cup: "Rapid Bucareste" },
  SCO: { league1: "Celtic", league2: "Rangers", cup: "Dunfermline" },
  BEL: { league1: "Anderlecht", league2: "Genk", cup: "Club Brugge" },
  UKR: { league1: "Dínamo de Kiev", league2: "Shakhtar Donetsk", cup: "Metalist Kharkiv" },
  CZE: { league1: "Sparta Praga", league2: "Slavia Praga", cup: "Jablonec" },
  TUR: { league1: "Fenerbahçe", league2: "Beşiktaş", cup: "Galatasaray" },
  SUI: { league1: "Zürich", league2: "Basel", cup: "Young Boys" },
  BUL: { league1: "Levski Sofia", league2: "CSKA Sofia", cup: "Litex Lovech" },
  ISR: { league1: "Beitar Jerusalém", league2: "Maccabi Netanya", cup: "Hapoel Tel Aviv" },
  NOR: { league1: "Brann", league2: "Stabæk", cup: "Lillestrøm" },
  AUT: { league1: "Red Bull Salzburg", league2: "Ried", cup: "Austria Viena" },
  SRB: { league1: "Estrela Vermelha", league2: "Partizan", cup: "Vojvodina" },
  POL: { league1: "Zagłębie Lubin", league2: "GKS Bełchatów", cup: "Dyskobolia" },
  DEN: { league1: "Copenhague", league2: "Midtjylland", cup: "Odense" },
  HUN: { league1: "Debrecen", league2: "MTK Budapeste", cup: "Honvéd" },
};

export const FOREIGN_LEAGUES_2007: ForeignLeagueSpec[] = [
  {
    code: "ARG", name: "Argentina", iso: "AR", region: "CONMEBOL", detailed: true,
    divA: ["Boca Juniors", "River Plate", "San Lorenzo", "Estudiantes", "Vélez Sarsfield", "Independiente", "Racing", "Lanús", "Arsenal de Sarandí", "Newell's Old Boys", "Rosario Central", "Banfield", "Argentinos Juniors", "Colón", "Gimnasia y Esgrima", "Tigre"],
    divB: ["Huracán", "Olimpo", "San Martín-SJ", "Godoy Cruz", "Belgrano", "Quilmes", "Nueva Chicago", "Chacarita Juniors", "Unión Santa Fe", "Talleres", "Instituto", "Atlético Rafaela", "Ferro Carril Oeste", "Almagro", "Defensa y Justicia", "Tiro Federal"],
  },
  {
    code: "MEX", name: "México", iso: "MX", region: "CONCACAF", detailed: true,
    divA: ["Toluca", "Cruz Azul", "Pachuca", "Atlas", "América-MEX", "Chivas Guadalajara", "Santos Laguna", "Morelia", "Necaxa", "Pumas UNAM", "Monterrey", "Tigres UANL", "Puebla", "Tecos UAG", "Atlante", "León"],
    divB: ["Celaya", "Toros Neza", "Irapuato", "San Luis", "Veracruz", "Correcaminos", "Zacatepec", "La Piedad", "Dorados", "Querétaro", "Tijuana", "Cobras", "Tampico Madero", "Durango", "Aguascalientes", "Mérida"],
  },
    {
    code: "KSA", name: "Arábia Saudita", iso: "SA", region: "AFC", detailed: false,
    divA: ["Al-Hilal", "Al-Ittihad", "Al-Nassr", "Al-Ahli-KSA", "Al-Shabab-KSA", "Al-Ettifaq", "Al-Qadsiah", "Al-Riyadh", "Al-Tai", "Al-Wehda-KSA", "Al-Raed", "Al-Taawoun", "Al-Fateh", "Al-Faisaly", "Abha", "Najran"],
    divB: ["Al-Khaleej", "Al-Hazem", "Hajer", "Al-Ansar", "Al-Shoalah", "Al-Nahda", "Al-Batin", "Al-Orobah", "Damac", "Al-Fayha", "Ohod", "Al-Kawkab", "Al-Jabalain", "Al-Jeel", "Al-Adalah", "Al-Watani"],
  },
  {
    code: "USA", name: "Estados Unidos", iso: "US", region: "CONCACAF", detailed: false,
    divA: ["LA Galaxy", "DC United", "Chicago Fire", "Columbus Crew", "Kansas City Wizards", "Tampa Bay Mutiny", "MetroStars", "Dallas Burn", "Colorado Rapids", "San Jose Earthquakes", "New England Revolution", "Miami Fusion", "Seattle Sounders", "Portland Timbers", "Real Salt Lake", "Houston Dynamo"],
    divB: ["Rochester Rhinos", "Charleston Battery", "Richmond Kickers", "Minnesota Thunder", "Pittsburgh Riverhounds", "Atlanta Silverbacks", "Vancouver Whitecaps", "Montreal Impact", "Toronto Lynx", "El Paso Patriots", "San Diego Flash", "Orange County Zodiac", "Indiana Blast", "Milwaukee Rampage", "Hershey Wildcats", "Long Island Rough Riders"],
  },
  {
    code: "UAE", name: "Emirados Árabes", iso: "AE", region: "AFC", detailed: false,
    divA: ["Al-Ain", "Al-Wahda-UAE", "Al-Ahli-UAE", "Al-Wasl", "Al-Nasr-UAE", "Al-Jazira", "Al-Sharjah", "Al-Shabab-UAE", "Baniyas", "Al-Shaab", "Emirates Club", "Ajman", "Al-Dhafra", "Kalba", "Al-Khaleej-UAE", "Fujairah"],
    divB: ["Dibba Al-Hisn", "Al-Urooba", "Hatta", "Al-Rams", "Masafi", "Al-Dhaid", "Al-Hamriyah", "Al-Taawon-UAE", "Ras Al-Khaimah", "Al-Jazira Al-Hamra", "Dibba Al-Fujairah", "Al-Arabi-UAE", "Baynounah", "City FC-UAE", "Gulf United", "Fursan Hispania"],
  },
  {
    code: "QAT", name: "Catar", iso: "QA", region: "AFC", detailed: false,
    divA: ["Al-Sadd", "Al-Rayyan", "Al-Arabi-QAT", "Al-Gharafa", "Al-Wakrah", "Qatar SC", "Al-Khor", "Al-Ahli-QAT", "Umm Salal", "Al-Sailiya", "Al-Shamal", "Al-Kharaitiyat", "Al-Shahania", "Mesaimeer", "Al-Markhiya", "Muaither"],
    divB: ["Lusail", "Al-Bidda", "Al-Waab", "Al-Mesaimeer B", "Al-Jazeera-QAT", "Al-Nasr-QAT", "Al-Hilal-QAT", "Al-Ittihad-QAT", "Al-Duhail", "El Jaish", "Lekhwiya", "Al-Qadsia-QAT", "Al-Shabab-QAT", "Al-Wehda-QAT", "Al-Minaa-QAT", "Al-Sulaibikhat"],
  },
  {
    code: "URU", name: "Uruguai", iso: "UY", region: "CONMEBOL", detailed: false,
    divA: ["Nacional-URU", "Peñarol", "Defensor", "Danubio", "Montevideo Wanderers", "River Plate-URU", "Liverpool-URU", "Bella Vista", "Rampla Juniors", "Cerro", "Central Español", "Miramar Misiones", "Tacuarembó", "Progreso", "Rocha", "Fénix"],
    divB: ["Juventud-URU", "Cerro Largo", "Villa Española", "Racing-URU", "Atenas", "Sud América", "Rentistas", "Deportivo Maldonado", "Plaza Colonia", "Cerrito", "El Tanque Sisley", "Boston River", "Durazno", "La Luz", "Uruguay Montevideo", "Basáñez"],
  },
  {
    code: "CHI", name: "Chile", iso: "CL", region: "CONMEBOL", detailed: false,
    divA: ["Colo-Colo", "Universidad de Chile", "Universidad Católica", "Audax Italiano", "Cobreloa", "Huachipato", "Unión Española", "Everton-CHI", "Palestino", "Cobresal", "O'Higgins", "Deportes Concepción", "Deportes La Serena", "Santiago Wanderers", "Coquimbo Unido", "Ñublense"],
    divB: ["Provincial Osorno", "Rangers-CHI", "Santiago Morning", "Deportes Melipilla", "Deportes Antofagasta", "Puerto Montt", "Lota Schwager", "Curicó Unido", "San Luis Quillota", "Unión La Calera", "Unión San Felipe", "Deportes Copiapó", "Fernández Vial", "Deportes Temuco", "San Marcos de Arica", "Deportes Iquique"],
  },
  {
    code: "COL", name: "Colômbia", iso: "CO", region: "CONMEBOL", detailed: false,
    divA: ["Atlético Nacional", "América de Cali", "Millonarios", "Deportivo Cali", "Santa Fe", "Once Caldas", "Junior", "Independiente Medellín", "Deportes Tolima", "Cúcuta Deportivo", "Deportivo Pasto", "Atlético Huila", "Boyacá Chicó", "Deportes Quindío", "Atlético Bucaramanga", "La Equidad"],
    divB: ["Envigado", "Real Cartagena", "Deportivo Pereira", "Cortuluá", "Unión Magdalena", "Bogotá FC", "Patriotas", "Academia", "Valledupar", "Rionegro", "Centauros", "Barranquilla FC", "Bajo Cauca", "Depor FC", "Expreso Rojo", "Girardot FC"],
  },
  {
    code: "PAR", name: "Paraguai", iso: "PY", region: "CONMEBOL", detailed: false,
    divA: ["Libertad", "Cerro Porteño", "Olimpia", "Nacional-PAR", "Guaraní-PAR", "Sportivo Luqueño", "Sol de América", "Tacuary", "2 de Mayo PAR", "3 de Febrero", "12 de Octubre", "Sportivo Trinidense", "Silvio Pettirossi", "Rubio Ñu", "General Caballero", "Fernando de la Mora"],
    divB: ["Sport Colombia", "Sportivo Iteño", "Presidente Hayes", "Cerro Porteño PF", "Deportivo Caaguazú", "General Díaz", "Independiente CG", "San Lorenzo-PAR", "River Plate-PAR", "Colegiales-PAR", "Resistencia", "Martín Ledesma", "Choré Central", "Universal-PAR", "Oriental-PAR", "Tembetary"],
  },
  {
    code: "PER", name: "Peru", iso: "PE", region: "CONMEBOL", detailed: false,
    divA: ["Universitario", "Alianza Lima", "Sporting Cristal", "Cienciano", "Universidad San Martín", "Coronel Bolognesi", "Sport Boys", "Melgar", "Alianza Atlético", "Sport Áncash", "Total Clean", "Deportivo Municipal-PER", "Juan Aurich", "José Gálvez", "César Vallejo", "Atlético Minero"],
    divB: ["Unión Huaral", "UTC Cajamarca", "Sport Águila", "Inti Gas", "Hijos de Acosvinchos", "América Cochahuayco", "Universidad Técnica", "Alfonso Ugarte", "Cobresol", "Deportivo Aviación", "Sport Huancayo", "León de Huánuco", "Carlos A. Mannucci", "CNI Iquitos", "Aurora-PER", "Defensor Villa del Mar"],
  },
  {
    code: "VEN", name: "Venezuela", iso: "VE", region: "CONMEBOL", detailed: false,
    divA: ["Caracas", "Deportivo Táchira", "Unión Maracaibo", "Mineros", "Aragua", "Deportivo Italia", "Zamora", "Carabobo", "Trujillanos", "Portuguesa-VEN", "Estudiantes de Mérida", "Monagas", "Deportivo Anzoátegui", "Guaros", "Llaneros-VEN", "Estrella Roja-VEN"],
    divB: ["Zulia", "El Vigía", "Minervén", "UA Trujillo", "Deportivo Lara", "Caroní", "Real Esppor", "Yaracuyanos", "Atlético Venezuela", "Tucanes", "Universidad Central", "Deportivo Petare", "Arroceros", "Hermandad Gallega", "Pdvsa Gas", "Nacional Táchira"],
  },
  {
    code: "BOL", name: "Bolívia", iso: "BO", region: "CONMEBOL", detailed: false,
    divA: ["Bolívar", "The Strongest", "Oriente Petrolero", "Blooming", "Jorge Wilstermann", "San José-BOL", "Real Potosí", "Universitario de Sucre", "La Paz FC", "Aurora-BOL", "Real Mamoré", "Guabirá", "Destroyers", "Nacional Potosí", "Unión Central", "Iberoamericana"],
    divB: ["Ciclón", "Petrolero", "Sport Boys-BOL", "Chaco Petrolero", "Independiente Petrolero", "Mariscal Braun", "Litoral-BOL", "1º de Mayo-BOL", "Fancesa", "Oruro Royal", "Primero de Mayo", "Municipal Real Mamoré", "Universidad Cruceña", "Vaca Díez", "Stormers", "Enrique Happ"],
  },
  {
    code: "ECU", name: "Equador", iso: "EC", region: "CONMEBOL", detailed: false,
    divA: ["LDU", "El Nacional", "Emelec", "Barcelona-EQU", "Deportivo Cuenca", "Deportivo Quito", "Olmedo", "Macará", "Imbabura", "Deportivo Azogues", "ESPOLI", "Universidad Católica-ECU", "Técnico Universitario", "Aucas", "LDU Portoviejo", "Manta"],
    divB: ["Independiente del Valle", "Liga de Loja", "Grecia-ECU", "Brasilia-ECU", "Municipal Cañar", "Audaz Octubrino", "9 de Octubre", "América de Quito", "Delfín", "Deportivo Quevedo", "River Ecuador", "Rocafuerte", "Valle del Chota", "Utuana", "Ferroviarios-ECU", "Panamá-ECU"],
  },
  {
    code: "JPN", name: "Japão", iso: "JP", region: "AFC", detailed: true,
    divA: ["Kashima Antlers", "Urawa Red Diamonds", "Gamba Osaka", "Shimizu S-Pulse", "Kawasaki Frontale", "Albirex Niigata", "Yokohama F. Marinos", "Kashiwa Reysol", "Júbilo Iwata", "Vissel Kobe", "Nagoya Grampus", "FC Tokyo", "Oita Trinita", "JEF United Chiba", "Omiya Ardija", "Sanfrecce Hiroshima"],
    divB: ["Consadole Sapporo", "Tokyo Verdy", "Kyoto Sanga", "Vegalta Sendai", "Cerezo Osaka", "Montedio Yamagata", "Avispa Fukuoka", "Sagan Tosu", "Mito HollyHock", "Ehime FC", "Shonan Bellmare", "Yokohama FC", "Ventforet Kofu", "Thespa Kusatsu", "Tokushima Vortis", "Roasso Kumamoto"],
  },
  {
    code: "KOR", name: "Coreia do Sul", iso: "KR", region: "AFC", detailed: false,
    divA: ["Pohang Steelers", "Seongnam Ilhwa", "Suwon Samsung Bluewings", "Ulsan Hyundai", "Gyeongnam FC", "Daejeon Citizen", "FC Seoul", "Jeonbuk Hyundai Motors", "Incheon United", "Jeonnam Dragons", "Jeju United", "Daegu FC", "Busan IPark", "Gwangju Sangmu", "Gangwon FC", "Chungnam Asan"],
    divB: ["Ulsan Hyundai Mipo", "Goyang Kookmin Bank", "Suwon City", "Incheon Korail", "Changwon City", "Busan Transportation", "Daejeon Korail", "Ansan Hallelujah", "Gangneung City", "Gimpo Hallelujah", "Icheon Hummel", "Yesan FC", "Hongcheon Idu", "Seosan Omega", "Cheonan City", "Mokpo City"],
  },
];
export const UEFA_LEAGUES_2007: ForeignLeagueSpec[] = [
  // ---------- BLOCO 1 (1º ao 8º) ----------
  {
    code: "ESP", name: "Espanha", iso: "ES", region: "UEFA", detailed: true,
    divA: ["Real Madrid", "Barcelona", "Sevilla", "Valencia", "Villarreal", "Zaragoza", "Atlético de Madrid", "Recreativo Huelva", "Getafe", "Racing Santander", "Espanyol", "Mallorca", "Deportivo La Coruña", "Osasuna", "Levante", "Athletic Bilbao"],
    divB: ["Real Valladolid", "Almería", "Real Murcia", "Celta de Vigo", "Real Sociedad", "Gimnàstic", "Cádiz", "Albacete", "Tenerife", "Numancia", "Real Betis", "Ciudad de Murcia", "Sporting Gijón", "Castellón", "Poli Ejido", "Alavés"],
  },
  {
    code: "ITA", name: "Itália", iso: "IT", region: "UEFA", detailed: true,
    divA: ["Internazionale", "Roma", "Lazio", "Milan", "Palermo", "Fiorentina", "Empoli", "Atalanta", "Sampdoria", "Udinese", "Livorno", "Parma", "Catania", "Reggina", "Siena", "Torino"],
    divB: ["Juventus", "Napoli", "Genoa", "Chievo", "Ascoli", "Messina", "Piacenza", "Rimini", "Brescia", "Bologna", "Mantova", "Lecce", "Albinoleffe", "Vicenza", "Frosinone", "Treviso"],
  },
  {
    code: "ENG", name: "Inglaterra", iso: "GB", region: "UEFA", detailed: true,
    divA: ["Manchester United", "Chelsea", "Liverpool", "Arsenal", "Tottenham", "Everton", "Bolton", "Reading", "Portsmouth", "Blackburn", "Aston Villa", "Middlesbrough", "Newcastle", "Manchester City", "West Ham", "Fulham"],
    divB: ["Sunderland", "Birmingham", "Derby County", "Sheffield United", "Charlton", "Watford", "West Bromwich", "Wolverhampton", "Southampton", "Preston", "Stoke City", "Sheffield Wednesday", "Cardiff City", "Plymouth", "Crystal Palace", "Ipswich Town"],
  },
  {
    code: "FRA", name: "França", iso: "FR", region: "UEFA", detailed: true,
    divA: ["Lyon", "Olympique de Marseille", "Toulouse", "Rennes", "Lens", "Bordeaux", "Sochaux", "Auxerre", "Monaco", "Lille", "Saint-Étienne", "Le Mans", "Nancy", "Lorient", "Paris Saint-Germain", "Valenciennes"],
    divB: ["Metz", "Caen", "Strasbourg", "Nice", "Nantes", "Sedan", "Troyes", "Amiens", "Grenoble", "Le Havre", "Châteauroux", "Dijon", "Bastia", "Gueugnon", "Reims", "Guingamp"],
  },
  {
    code: "GER", name: "Alemanha", iso: "DE", region: "UEFA", detailed: true,
    divA: ["Stuttgart", "Schalke 04", "Werder Bremen", "Bayern de Munique", "Bayer Leverkusen", "Nürnberg", "Hamburgo", "Bochum", "Borussia Dortmund", "Hertha Berlim", "Hannover 96", "Arminia Bielefeld", "Energie Cottbus", "Eintracht Frankfurt", "Wolfsburg", "Mainz 05"],
    divB: ["Karlsruher", "Hansa Rostock", "Duisburg", "Alemannia Aachen", "Borussia Mönchengladbach", "Freiburg", "Greuther Fürth", "Kaiserslautern", "Augsburg", "1860 Munique", "Colônia", "Erzgebirge Aue", "Paderborn", "Koblenz", "Carl Zeiss Jena", "Kickers Offenbach"],
  },
  {
    code: "POR", name: "Portugal", iso: "PT", region: "UEFA", detailed: true,
    divA: ["Porto", "Sporting", "Benfica", "Braga", "Belenenses", "Paços de Ferreira", "União de Leiria", "Nacional-POR", "Estrela Amadora", "Boavista", "Marítimo", "Naval", "Académica", "Vitória de Setúbal", "Beira-Mar", "Desportivo das Aves"],
    divB: ["Leixões", "Vitória de Guimarães", "Rio Ave", "Santa Clara", "Gondomar", "Feirense", "Varzim", "Penafiel", "Olhanense", "Estoril", "Trofense", "Gil Vicente", "Vizela", "Portimonense", "Académico de Viseu", "Freamunde"],
  },
  {
    code: "NED", name: "Holanda", iso: "NL", region: "UEFA", detailed: true,
    divA: ["PSV", "Ajax", "AZ Alkmaar", "Twente", "Heerenveen", "Roda JC", "Feyenoord", "Groningen", "Utrecht", "NEC Nijmegen", "NAC Breda", "Vitesse", "Sparta Rotterdam", "Heracles Almelo", "Willem II", "Excelsior"],
    divB: ["De Graafschap", "VVV-Venlo", "RKC Waalwijk", "ADO Den Haag", "FC Den Bosch", "FC Volendam", "Go Ahead Eagles", "FC Zwolle", "MVV Maastricht", "FC Emmen", "Helmond Sport", "Cambuur", "FC Dordrecht", "Stormvogels Telstar", "Veendam", "Fortuna Sittard"],
  },
  {
    code: "GRE", name: "Grécia", iso: "GR", region: "UEFA", detailed: false,
    divA: ["Olympiacos", "AEK Atenas", "Panathinaikos", "Aris", "Panionios", "PAOK", "OFI Creta", "Atromitos", "Ergotelis", "Larissa", "Xanthi", "Apollon Kalamarias", "Iraklis", "Kerkyra", "Egaleo", "Ionikos"],
    divB: ["Asteras Tripolis", "Levadiakos", "Veria", "Kastoria", "PAS Giannina", "Ethnikos Piraeus", "Kalamata", "Agrotikos Asteras", "Ilisiakos", "Panserraikos", "Ethnikos Asteras", "Proodeftiki", "Haidari", "Messiniakos", "Niki Volos", "Panthrakikos"],
  },
  // ---------- BLOCO 2 (9º ao 16º) ----------
  {
    code: "RUS", name: "Rússia", iso: "RU", region: "UEFA", detailed: false,
    divA: ["Zenit", "Spartak Moscou", "CSKA Moscou", "FC Moscou", "Saturn", "Dínamo Moscou", "Lokomotiv Moscou", "Amkar Perm", "Khimki", "Rubin Kazan", "Tom Tomsk", "Spartak Nalchik", "Krylia Sovetov", "Luch-Energiya", "Kuban Krasnodar", "Rostov"],
    divB: ["Shinnik Yaroslavl", "Terek Grozny", "KAMAZ", "Ural", "Sibir Novosibirsk", "Anzhi", "Torpedo Moscou", "Zvezda Irkutsk", "Alania Vladikavkaz", "Salyut-Energiya", "Dynamo Bryansk", "Nosta Novotroitsk", "SKA-Energiya", "Baltika Kaliningrad", "Sodovik", "Mashuk-KMV"],
  },
  {
    code: "ROU", name: "Romênia", iso: "RO", region: "UEFA", detailed: false,
    divA: ["Dinamo Bucareste", "Steaua Bucareste", "CFR Cluj", "Rapid Bucareste", "Oțelul Galați", "Gloria Bistrița", "Politehnica Timișoara", "Politehnica Iași", "Unirea Urziceni", "Universitatea Craiova", "Ceahlăul", "UTA Arad", "Farul Constanța", "Vaslui", "Pandurii", "Mioveni"],
    divB: ["Universitatea Cluj", "Gloria Buzău", "Dacia Mioveni", "Petrolul Ploiești", "Forex Brașov", "FC Brașov", "Sportul Studențesc", "Dunărea Giurgiu", "Delta Tulcea", "Botoșani", "Prefa Modelu", "Săcele", "CSM Râmnicu Vâlcea", "Gaz Metan Mediaș", "Bihor Oradea", "Minerul Lupeni"],
  },
  {
    code: "SCO", name: "Escócia", iso: "GB", region: "UEFA", detailed: false,
    divA: ["Celtic", "Rangers", "Aberdeen", "Hearts", "Kilmarnock", "Hibernian", "Falkirk", "Inverness", "Dundee United", "Motherwell", "St Mirren", "Dunfermline", "Gretna", "St Johnstone", "Dundee", "Partick Thistle"],
    divB: ["Hamilton Academical", "Clyde", "Livingston", "Queen of the South", "Airdrie United", "Ross County", "Greenock Morton", "Stirling Albion", "Raith Rovers", "Cowdenbeath", "Brechin City", "Peterhead", "Alloa Athletic", "Ayr United", "Forfar Athletic", "Stranraer"],
  },
  {
    code: "BEL", name: "Bélgica", iso: "BE", region: "UEFA", detailed: false,
    divA: ["Anderlecht", "Genk", "Standard Liège", "Gent", "Charleroi", "Club Brugge", "Germinal Beerschot", "Westerlo", "Mons", "Mouscron", "Roeselare", "Cercle Brugge", "FC Bruxelas", "Zulte Waregem", "Lokeren", "Lierse"],
    divB: ["Dender", "Mechelen", "Beveren", "Antwerp", "Kortrijk", "OH Leuven", "Tienen", "Tubize", "Oostende", "Eupen", "Tournai", "Union Saint-Gilloise", "Waasland", "Virton", "Hamme", "Deinze"],
  },
  {
    code: "UKR", name: "Ucrânia", iso: "UA", region: "UEFA", detailed: false,
    divA: ["Dínamo de Kiev", "Shakhtar Donetsk", "Metalist Kharkiv", "Dnipro", "Tavriya Simferopol", "Chornomorets Odessa", "Metalurh Zaporizhya", "Karpaty Lviv", "Metalurh Donetsk", "Kryvbas", "Zorya Luhansk", "Kharkiv", "Vorskla Poltava", "Illichivets", "Stal Alchevsk", "Arsenal Kiev"],
    divB: ["Naftovyk-Ukrnafta", "Zakarpattia", "Obolon Kiev", "Krymskyi Teplichnik", "Oleksandriya", "Dynamo-2 Kiev", "Helios Kharkiv", "CSKA Kiev", "Desna Chernihiv", "Dnipro Cherkasy", "Volyn Lutsk", "IgroService", "Lviv", "Mykolaiv", "Enerhetyk Burshtyn", "Podillya"],
  },
  {
    code: "CZE", name: "República Tcheca", iso: "CZ", region: "UEFA", detailed: false,
    divA: ["Sparta Praga", "Slavia Praga", "Mladá Boleslav", "Slovan Liberec", "Brno", "Baník Ostrava", "Teplice", "Jablonec", "Dynamo České Budějovice", "Kladno", "SIAD Most", "Sigma Olomouc", "Zlín", "Viktoria Plzeň", "Příbram", "Slovácko"],
    divB: ["Viktoria Žižkov", "Bohemians 1905", "Hradec Králové", "Čáslav", "Vysočina Jihlava", "Ústí nad Labem", "Sokolov", "Vítkovice", "Třinec", "Opava", "Dukla Praga", "Fulnek", "Hlučín", "Olomouc B", "Sparta Krč", "Blšany"],
  },
  {
    code: "TUR", name: "Turquia", iso: "TR", region: "UEFA", detailed: false,
    divA: ["Fenerbahçe", "Beşiktaş", "Galatasaray", "Trabzonspor", "Kayserispor", "Gençlerbirliği", "Sivasspor", "Ankaraspor", "Konyaspor", "Bursaspor", "Gaziantepspor", "Manisaspor", "Ankaragücü", "Denizlispor", "Çaykur Rizespor", "Antalyaspor"],
    divB: ["Gençlerbirliği OFTAŞ", "İstanbul BB", "Kasımpaşa", "Malatyaspor", "Diyarbakırspor", "Altay", "Elazığspor", "Orduspor", "İstanbulspor", "Samsunspor", "Kocaelispor", "Gaziantep BB", "Eskişehirspor", "Karşıyaka", "Mardinspor", "Türk Telekom"],
  },
  {
    code: "SUI", name: "Suíça", iso: "CH", region: "UEFA", detailed: false,
    divA: ["Zürich", "Basel", "Sion", "Young Boys", "St. Gallen", "Grasshopper", "Thun", "Luzern", "Aarau", "Schaffhausen", "Neuchâtel Xamax", "Bellinzona", "Kriens", "Chiasso", "Concordia Basel", "Winterthur"],
    divB: ["Servette", "Wohlen", "La Chaux-de-Fonds", "Wil", "Vaduz", "Lausanne-Sport", "Lugano", "Baulmes", "Delémont", "Locarno", "Yverdon-Sport", "YF Juventus", "Biel-Bienne", "Gossau", "Cham", "Stade Nyonnais"],
  },
];
export const UEFA_BLOCK3_2007: ForeignLeagueSpec[] = [
  {
    code: "BUL", name: "Bulgária", iso: "BG", region: "UEFA", detailed: false,
    divA: ["Levski Sofia", "CSKA Sofia", "Lokomotiv Sofia", "Litex Lovech", "Slavia Sofia", "Cherno More", "Lokomotiv Plovdiv", "Belasitsa", "Botev Plovdiv", "Vihren", "Beroe", "Marek", "Rilski Sportist", "Spartak Varna", "Rodopa", "Chernomorets Burgas"],
    divB: ["Pirin Blagoevgrad", "Vidima-Rakovski", "Naftex Burgas", "Dunav Ruse", "Haskovo", "Sliven", "Kaliakra", "Nesebar", "Minior Pernik", "Spartak Pleven", "Etar Veliko Tarnovo", "Maritsa Plovdiv", "Velbazhd", "Dobrudzha", "Lokomotiv Mezdra", "Montana"],
  },
  {
    code: "ISR", name: "Israel", iso: "IL", region: "UEFA", detailed: false,
    divA: ["Beitar Jerusalém", "Maccabi Netanya", "Maccabi Tel Aviv", "Hapoel Tel Aviv", "Maccabi Haifa", "Maccabi Petah Tikva", "Ashdod", "Hapoel Kfar Saba", "Bnei Yehuda", "Maccabi Herzliya", "Hakoah Amidar", "Hapoel Petah Tikva", "Ironi Kiryat Shmona", "Bnei Sakhnin", "Hapoel Haifa", "Hapoel Beer Sheva"],
    divB: ["Hapoel Acre", "Hapoel Ramat Gan", "Hapoel Ra'anana", "Hapoel Nazareth Illit", "Maccabi Ahi Nazareth", "Hapoel Jerusalem", "Hapoel Bnei Lod", "Ramat HaSharon", "Maccabi Kafr Kanna", "Hapoel Ashkelon", "Maccabi Beer Sheva", "Hapoel Marmorek", "Sektzia Nes Tziona", "Maccabi Ironi Tirat", "Hapoel Rishon LeZion", "Beitar Shimshon"],
  },
  {
    code: "NOR", name: "Noruega", iso: "NO", region: "UEFA", detailed: false,
    divA: ["Brann", "Stabæk", "Viking", "Lillestrøm", "Rosenborg", "Tromsø", "Vålerenga", "Fredrikstad", "Lyn", "Strømsgodset", "Aalesund", "Odd Grenland", "Start", "Sandefjord", "Molde", "HamKam"],
    divB: ["Bodø/Glimt", "Moss", "Bryne", "Sogndal", "Haugesund", "Notodden", "Hønefoss", "Kongsvinger", "Løv-Ham", "Tromsdalen", "Skeid", "Sparta Sarpsborg", "Mandalskameratene", "Raufoss", "Sandnes Ulf", "Nybergsund"],
  },
  {
    code: "AUT", name: "Áustria", iso: "AT", region: "UEFA", detailed: false,
    divA: ["Red Bull Salzburg", "Ried", "Mattersburg", "Rapid Viena", "Pasching", "Austria Viena", "Sturm Graz", "Altach", "Wacker Tirol", "Grazer AK", "LASK Linz", "Schwanenstadt", "Kapfenberg", "Gratkorn", "Austria Lustenau", "FC Lustenau"],
    divB: ["Kärnten", "Parndorf", "Leoben", "Hartberg", "Admira Wacker", "Austria Amateure", "Salzburg Amateure", "Bad Aussee", "Schwadorf", "St. Pölten", "Wiener Sportklub", "First Vienna", "Blau-Weiß Linz", "Vöcklabruck", "Wattens", "Feldkirch"],
  },
  {
    code: "SRB", name: "Sérvia", iso: "RS", region: "UEFA", detailed: false,
    divA: ["Estrela Vermelha", "Partizan", "Vojvodina", "Bežanija", "Hajduk Kula", "Mladost Apatin", "OFK Belgrado", "Smederevo", "Banat Zrenjanin", "Borac Čačak", "Voždovac", "Zemun", "Mladost Lučani", "Čukarički", "Napredak", "BSK Borča"],
    divB: ["Rad Belgrado", "Radnički Pirot", "Sevojno", "Vlasina", "ČSK Čelarevo", "Inđija", "Novi Pazar", "Srem", "Javor Ivanjica", "Mladenovac", "Radnički Niš", "Mačva Šabac", "Spartak Subotica", "Dinamo Vranje", "Obilić", "BASK"],
  },
  {
    code: "POL", name: "Polônia", iso: "PL", region: "UEFA", detailed: false,
    divA: ["Zagłębie Lubin", "GKS Bełchatów", "Legia Varsóvia", "Cracovia", "Dyskobolia", "Lech Poznań", "Korona Kielce", "Wisła Cracóvia", "ŁKS Łódź", "Odra Wodzisław", "Widzew Łódź", "Górnik Zabrze", "Arka Gdynia", "Górnik Łęczna", "Pogoń Szczecin", "Wisła Płock"],
    divB: ["Ruch Chorzów", "Jagiellonia Białystok", "Polonia Bytom", "Zagłębie Sosnowiec", "Lechia Gdańsk", "Polonia Varsóvia", "Śląsk Wrocław", "Piast Gliwice", "Hydrobudowa", "Odra Opole", "KSZO Ostrowiec", "Stal Stalowa Wola", "Podbeskidzie", "Kmita Zabierzów", "Łomża", "Miedź Legnica"],
  },
  {
    code: "DEN", name: "Dinamarca", iso: "DK", region: "UEFA", detailed: false,
    divA: ["Copenhague", "Midtjylland", "Aalborg", "Odense", "Nordsjælland", "Brøndby", "Esbjerg", "Randers", "Viborg", "Horsens", "Vejle", "Silkeborg", "Lyngby", "AGF Aarhus", "SønderjyskE", "Køge"],
    divB: ["Fredericia", "Frem", "AB", "Hvidovre", "Næstved", "Ølstykke", "Fremad Amager", "Kolding", "Lolland-Falster", "Herfølge", "Brabrand", "Thisted", "Skive", "Hobro", "Roskilde", "Vendsyssel"],
  },
  {
    code: "HUN", name: "Hungria", iso: "HU", region: "UEFA", detailed: false,
    divA: ["Debrecen", "MTK Budapeste", "Zalaegerszeg", "Újpest", "Vasas", "Fehérvár", "Kaposvár", "Honvéd", "Diósgyőr", "Sopron", "Paks", "Tatabánya", "Győr", "Rákospalota", "Pécs", "Dunakanyar-Vác"],
    divB: ["Nyíregyháza", "Siófok", "Ferencváros", "Szolnok", "Kecskemét", "Bőcs", "Jászberény", "Makó", "Orosháza", "Kazincbarcika", "Tuzsér", "Vecsés", "Haladás", "Felcsút", "Lombard Pápa", "Barcs"],
  },
];

export const ALL_FOREIGN_LEAGUES: ForeignLeagueSpec[] = [
  ...FOREIGN_LEAGUES_2007,
  ...UEFA_LEAGUES_2007,
  ...UEFA_BLOCK3_2007,
];

export const FOREIGN_LEAGUE_MAP: Record<string, ForeignLeagueSpec> = Object.fromEntries(
  ALL_FOREIGN_LEAGUES.map((l) => [l.code, l]),
);

const CLUB_COUNTRY_LOOKUP: Record<string, string> = {};
for (const l of ALL_FOREIGN_LEAGUES) {
  for (const t of [...l.divA, ...l.divB]) CLUB_COUNTRY_LOOKUP[t] = l.code;
}
export function foreignCountryOf(team: string): string | null {
  return CLUB_COUNTRY_LOOKUP[team] ?? null;
}

const t2 = (a: number, b: number): [number, number] => [a, b];
/** Forças base calibradas por país e divisão (2007/2008). */
const COUNTRY_TIER_RATING: Record<string, [number, number]> = {
  ESP: t2(90, 68), ITA: t2(90, 69), ENG: t2(91, 70), GER: t2(87, 67), FRA: t2(84, 65),
  POR: t2(84, 60), NED: t2(83, 59), ARG: t2(85, 65), RUS: t2(79, 58), GRE: t2(77, 55),
  TUR: t2(78, 56), UKR: t2(78, 55), SCO: t2(77, 53), BEL: t2(75, 54), CZE: t2(74, 53),
  ROU: t2(74, 53), SUI: t2(73, 53), COL: t2(76, 56), CHI: t2(76, 55), URU: t2(75, 54),
  PAR: t2(74, 53), ECU: t2(75, 53), PER: t2(70, 50), JPN: t2(73, 55), KOR: t2(72, 53),
  BUL: t2(70, 50), NOR: t2(71, 51), AUT: t2(71, 51), SRB: t2(72, 51), POL: t2(70, 50),
  DEN: t2(71, 51), ISR: t2(69, 49), HUN: t2(67, 48), BOL: t2(67, 48), VEN: t2(66, 47),
  MEX: t2(79, 58), KSA: t2(73, 52), USA: t2(73, 52), UAE: t2(71, 50), QAT: t2(70, 49),
};

/** Ajustes individuais para clubes de camisa/elenco acima da posição na lista de 2007. */
export const FOREIGN_CLUB_OVERRIDES: Record<string, number> = {
  // Espanha (1999/2000)
  "Real Madrid": 92, "Barcelona": 91, "Valencia": 90, "Deportivo La Coruña": 89, "Zaragoza": 84, "Celta de Vigo": 83, "Athletic Bilbao": 81, "Espanyol": 80, "Atlético de Madrid": 80, "Sevilla": 78,
  // Itália (1999/2000)
  "Lazio": 91, "Juventus": 91, "Milan": 90, "Internazionale": 89, "Roma": 88, "Parma": 87, "Fiorentina": 85, "Udinese": 81, "Bologna": 79, "Livorno": 70,
  // Inglaterra (1999/2000)
  "Manchester United": 92, "Arsenal": 90, "Leeds United": 88, "Liverpool": 88, "Chelsea": 87, "Aston Villa": 83, "Sunderland": 82, "Tottenham": 81, "Newcastle": 80, "West Ham": 80, "Blackburn": 74,
  // Alemanha (1999/2000)
  "Bayern de Munique": 91, "Bayer Leverkusen": 88, "Hamburgo": 85, "1860 Munique": 83, "Kaiserslautern": 82, "Hertha Berlim": 82, "Borussia Dortmund": 81, "Werder Bremen": 81, "Schalke 04": 80, "Stuttgart": 80, "Eintracht Frankfurt": 74,
  // França (1999/2000)
  "Monaco": 87, "Paris Saint-Germain": 85, "Lyon": 85, "Bordeaux": 84, "Lens": 82, "Nantes": 81, "Auxerre": 80, "Olympique de Marseille": 80,
  // Portugal & Holanda (1999/2000)
  "Sporting": 85, "Porto": 85, "Benfica": 84, "Boavista": 80, "Braga": 76,
  "PSV": 85, "Feyenoord": 84, "Ajax": 84, "Heerenveen": 81, "Vitesse": 80,
  // Argentina & México (1999/2000)
  "Boca Juniors": 88, "River Plate": 87, "San Lorenzo": 83, "Independiente": 82, "Rosario Central": 81, "Vélez Sarsfield": 81, "Racing": 79, "Estudiantes": 79,
  "Toluca": 82, "Cruz Azul": 81, "Pachuca": 80, "América-MEX": 80, "Chivas Guadalajara": 80, "Atlas": 79, "Santos Laguna": 79, "Necaxa": 78, "Pumas UNAM": 77, "Monterrey": 76,
};

export function defaultForeignRating(team: string): number {
  if (FOREIGN_CLUB_OVERRIDES[team] != null) return FOREIGN_CLUB_OVERRIDES[team]!;
  const code = foreignCountryOf(team);
  if (!code) return 65;
  const spec = FOREIGN_LEAGUE_MAP[code]!;
  const [topA, topB] = COUNTRY_TIER_RATING[code] ?? t2(68, 50);
  const idxA = spec.divA.indexOf(team);
  if (idxA >= 0) return Math.max(58, Math.round(topA - idxA * 1.15));
  const idxB = spec.divB.indexOf(team);
  if (idxB >= 0) return Math.max(48, Math.round(topB - idxB * 0.75));
  return topA;
}
