import { escape as e } from './shared.js';

const verifiedLandmarks = {
  "AD": [
    "Refuge perafita andorra.jpg",
    "Madriu-Perafita-Claror Valley, Andorra",
    "Aliento Más Allá",
    "by/2.0"
  ],
  "AE": [
    "Burj Khalifa (worlds tallest building) and the Dubai skyline (25781049892).jpg",
    "Burj Khalifa, United Arab Emirates",
    "imran shahabuddin",
    "by/2.0"
  ],
  "AF": [
    "Stamp of Afghanistan - 1961 - Colnect 486094 - Band e Amir Lakes.jpeg",
    "Band-e Amir Lakes, Afghanistan",
    "Post of Afghanistan",
    "public-domain"
  ],
  "AG": [
    "Unnamed Road, Antigua and Barbuda - panoramio (2).jpg",
    "Half Moon Bay, Antigua and Barbuda",
    "Андрей Бобровский",
    "by/3.0"
  ],
  "AL": [
    "Ksamil-ksamil islands.jpg",
    "Ksamil Islands, Albania",
    "Artur Malinowski - @Flickr: https://www.flickr.com/photos/am1974/",
    "by/2.0"
  ],
  "AM": [
    "Lake Sevan 2022-08-14 Sentinel-2 L2A.jpg",
    "Lake Sevan, Armenia",
    "Copernicus Sentinel-2 L2A",
    "by/3.0"
  ],
  "AO": [
    "Kalandula Falls Pan.jpg",
    "Kalandula Falls, Angola",
    "Zorglub",
    "by-sa/3.0"
  ],
  "AR": [
    "Perito Moreno Glacier 2023.jpg",
    "Perito Moreno Glacier, Argentina",
    "Fernando",
    "by-sa/4.0"
  ],
  "AT": [
    "Hallstatt - Zentrum .JPG",
    "Hallstatt Alpine Village, Austria",
    "C.Stadler/Bwag",
    "by-sa/4.0"
  ],
  "AU": [
    "Sydney_Opera_House_-_Dec_2008.jpg",
    "Sydney Opera House, Sydney",
    "David Iliff",
    "by-sa/3.0"
  ],
  "AZ": [
    "Maiden tower IMG 8521.jpg",
    "Maiden Tower & Old City, Azerbaijan",
    "AlixSaz",
    "by-sa/4.0"
  ],
  "BA": [
    "Waterfalls Kravica 5, Bosnia and Herzegovina.jpg",
    "Kravica Waterfall, Bosnia and Herzegovina",
    "Matěj Baťha",
    "by-sa/2.5"
  ],
  "BB": [
    "Bathsheba, Barbados 08.jpg",
    "Bathsheba Coast, Barbados",
    "Postdlf",
    "by-sa/3.0"
  ],
  "BD": [
    "Save the sundarbans 20.jpg",
    "Sundarbans Mangrove Forest, Bangladesh",
    "Shihabur Rahman",
    "by-sa/4.0"
  ],
  "BE": [
    "Grand-Place, Brussels - panorama, June 2018.jpg",
    "Grand-Place Brussels, Belgium",
    "Celuici",
    "by-sa/4.0"
  ],
  "BG": [
    "Rila Monastery, August 2013.jpg",
    "Rila Monastery, Bulgaria",
    "Raggatt2000",
    "by-sa/3.0"
  ],
  "BH": [
    "AlFatehMosque.jpg",
    "Al Fateh Grand Mosque, Bahrain",
    "XIDME",
    "by/4.0"
  ],
  "BJ": [
    "Lion at Pendjari National Park, Benin (48910327546).jpg",
    "Pendjari National Park, Benin",
    "Raini Svensson",
    "public-domain"
  ],
  "BN": [
    "Long way to go....jpg",
    "Ulu Temburong National Park, Brunei",
    "SomeBaL_",
    "by-sa/2.0"
  ],
  "BO": [
    "Watching Sunset Salar de Uyuni Bolivia Luca Galuzzi 2006.jpg",
    "Salar de Uyuni, Bolivia",
    "Luca Galuzzi",
    "by-sa/2.5"
  ],
  "BR": [
    "Unique Moment with the Moon and Christ the Redeemer 3.jpg",
    "Christ the Redeemer, Brazil",
    "Donatas Dabravolskas",
    "by-sa/4.0"
  ],
  "BS": [
    "Exuma Cays Land and Sea Park.jpg",
    "Exuma Cays, Bahamas",
    "Craig Stanfill",
    "by-sa/2.0"
  ],
  "BT": [
    "Paro Taktsang, Bhutan (edited).jpg",
    "Paro Taktsang (Tiger's Nest), Bhutan",
    "Original: Nina R from Africa Derivative work: UnpetitproleX",
    "by/2.0"
  ],
  "BW": [
    "Okavango Delta, Botswana1.jpg",
    "Okavango Delta, Botswana",
    "Joachim Huber",
    "by-sa/2.0"
  ],
  "BY": [
    "Belarus Mir Mir Castle Complex Chapel of Sviatopolk-Mirski family 8129 2100.jpg",
    "Mir Castle Complex, Belarus",
    "Alexxx1979",
    "by-sa/4.0"
  ],
  "BZ": [
    "Xunantunich Belize 1 19.jpg",
    "Xunantunich Maya Ruins, Belize",
    "Denis Barthel",
    "by-sa/4.0"
  ],
  "CA": [
    "CN_Tower_Toronto_Canada_and_Rogers_Centre.jpg",
    "CN Tower and Rogers Centre, Toronto",
    "Runner1928",
    "by-sa/3.0"
  ],
  "CD": [
    "An aerial view of the towering volcanic peak of Mt. Nyiragongo.jpg",
    "Mount Nyiragongo, Congo (Democratic Republic)",
    "MONUSCO/Neil Wetmore",
    "by-sa/2.0"
  ],
  "CF": [
    "Dzanga Sangha Entry Point, Central African Republic.jpg",
    "Dzanga-Sangha Special Reserve, Central African Republic",
    "JosepMGracia",
    "by-sa/4.0"
  ],
  "CG": [
    "Loxodonta cyclotis, Odzala-Kokoua National Park, Republic of the Congo 53146541.jpg",
    "Odzala-Kokoua National Park, Congo (Republic of the)",
    "(c) John P Friel, some rights reserved (CC BY)",
    "by/4.0"
  ],
  "CH": [
    "Matterhorn from Domhütte - 2.jpg",
    "The Matterhorn, Switzerland",
    "Photo: chil, on Camptocamp.org Derivative work: Zacharie Grossen",
    "by-sa/3.0"
  ],
  "CI": [
    "Cathedral Basilica of Our Lady of Peace (15279073289).jpg",
    "Basilica of Our Lady of Peace, Côte d'Ivoire",
    "Prayitno / Thank you for (12 millions +) view from Los Angeles, USA",
    "by/2.0"
  ],
  "CL": [
    "Easter Island 5.jpg",
    "Easter Island (Rapa Nui), Chile",
    "kallerna",
    "by-sa/4.0"
  ],
  "CM": [
    "Mount Cameroon view from Buea (Soppo).jpg",
    "Mount Cameroon, Cameroon",
    "Yona Tientcheu",
    "by-sa/4.0"
  ],
  "CN": [
    "The Great Wall of China at Jinshanling-edit.jpg",
    "Great Wall of China, China",
    "Severin.stalder",
    "by-sa/3.0"
  ],
  "CO": [
    "Horses in Cocora Valley, Colombia.jpg",
    "Cocora Valley, Colombia",
    "Bernard Gagnon",
    "by-sa/4.0"
  ],
  "CR": [
    "Arenal volcano (70785p) (cropped).jpg",
    "Arenal Volcano, Costa Rica",
    "Rhododendrites",
    "by-sa/4.0"
  ],
  "CU": [
    "Secretary Kerry Looks at a Cigar Humidor From a Street Vendor as He Walks Through the Plaza de San Francisco in Old Havana (19955544554).jpg",
    "Old Havana, Cuba",
    "U.S. Department of State from United States",
    "public-domain"
  ],
  "CV": [
    "Cape Verde Pico do Fogo b.jpg",
    "Pico do Fogo, Cabo Verde",
    "Cayambe",
    "by-sa/3.0"
  ],
  "CY": [
    "Ancient Kourion, Episkopi, Cyprus - panoramio (2).jpg",
    "Ancient Kourion, Cyprus",
    "Ray Ok",
    "by/3.0"
  ],
  "CZ": [
    "Charles Bridge Prague September 2016-1.jpg",
    "Charles Bridge & Prague, Czechia",
    "Alvesgaspar",
    "by-sa/4.0"
  ],
  "DE": [
    "Brandenburger Tor abends.jpg",
    "Brandenburg Gate, Germany",
    "Thomas Wolf, www.foto-tw.de",
    "by-sa/3.0"
  ],
  "DJ": [
    "Lake Assal 1-Djibouti.jpg",
    "Lake Assal, Djibouti",
    "Fishercd",
    "public-domain"
  ],
  "DK": [
    "The Nyhavn Canal 3.jpg",
    "Nyhavn Harbor, Denmark",
    "© European Union, 2026",
    "by/4.0"
  ],
  "DM": [
    "Dominica Boiling Lake.jpg",
    "Boiling Lake, Dominica",
    "Bayukjdr",
    "by-sa/4.0"
  ],
  "DO": [
    "Saona Island December 2020.jpg",
    "Saona Island, Dominican Republic",
    "Danu Widjajanto",
    "by-sa/4.0"
  ],
  "DZ": [
    "The Tanzoumaitak cave painting in Tassili n'ajjer.jpg",
    "Tassili n'Ajjer, Algeria",
    "IssamBarhoumi",
    "by-sa/4.0"
  ],
  "EC": [
    "Cotopaxi volcano 2008-06-27T1322.jpg",
    "Cotopaxi Volcano, Ecuador",
    "Gerard Prins",
    "by-sa/3.0"
  ],
  "EE": [
    "View of Tallinn old town 1.jpg",
    "Tallinn Old Town, Estonia",
    "kallerna",
    "by-sa/3.0"
  ],
  "EG": [
    "Temple de Louxor 68.jpg",
    "Karnak & Luxor Temples, Egypt",
    "René Hourdry",
    "by-sa/4.0"
  ],
  "ES": [
    "Barcelona - Exterior of the Apse of the Sagrada Família - Western exposure.jpg",
    "Sagrada Família, Spain",
    "Didier Descouens",
    "by-sa/4.0"
  ],
  "ET": [
    "Simien Mountains National Park, Ethiopia. (2447516919).jpg",
    "Simien Mountains National Park, Ethiopia",
    "A. Davey from Where I Live Now: Pacific Northwest",
    "by/2.0"
  ],
  "FI": [
    "Suomenlinna Sea Fortress (54591139961).jpg",
    "Suomenlinna Sea Fortress, Finland",
    "Francisco Anzola from United States",
    "by/2.0"
  ],
  "FJ": [
    "Mamanuca.jpg",
    "Mamanuca Islands, Fiji",
    "American",
    "by-sa/3.0"
  ],
  "FM": [
    "Nan Madol megalithic site, Pohnpei (Federated States of Micronesia) 5.jpg",
    "Nan Madol, Micronesia",
    "Patrick Nunn",
    "by-sa/4.0"
  ],
  "FR": [
    "The_Eiffel_Tower_from_Champ_de_Mars.jpg",
    "Eiffel Tower from the Champ de Mars, Paris",
    "Eutouring",
    "by-sa/4.0"
  ],
  "GA": [
    "Waterfall ivindo gabon.jpg",
    "Ivindo National Park, Gabon",
    "Jefe Le Gran",
    "by/2.0"
  ],
  "GB": [
    "Elizabeth_Tower_(Big_Ben),_London_(geograph_5416840).jpg",
    "Elizabeth Tower (Big Ben), London",
    "Christine Matthews",
    "by-sa/2.0"
  ],
  "GD": [
    "Underwater sculptures at Molinere Underwater Sculpture Park.jpg",
    "Molinere Underwater Sculpture Park, Grenada",
    "Boris Kasimov",
    "by/2.0"
  ],
  "GE": [
    "Gergeti Trinity Church, Mountain pasture, Georgia.jpg",
    "Gergeti Trinity Church, Georgia",
    "© Vyacheslav Argenberg",
    "by/4.0"
  ],
  "GH": [
    "Cape Coast Castle, Cape Coast, Ghana.JPG",
    "Cape Coast Castle, Ghana",
    "Rjruiziii",
    "by-sa/3.0"
  ],
  "GM": [
    "Kunta Kinteh Island seen from Albadar beach.jpg",
    "Kunta Kinteh Island, Gambia",
    "Kenneth Aitchison",
    "by-sa/4.0"
  ],
  "GQ": [
    "Pico Basilé.jpg",
    "Pico Basile, Equatorial Guinea",
    "Serge Moons",
    "by-sa/3.0"
  ],
  "GR": [
    "1029 Acropolis of Athens in Greece at night Photo by Giles Laurent.jpg",
    "Acropolis of Athens, Greece",
    "Giles Laurent",
    "by-sa/4.0"
  ],
  "GT": [
    "Lake Atitlán is one of the major sources of water in Guatemala.JPG",
    "Lake Atitlán, Guatemala",
    "Annkat22",
    "by-sa/4.0"
  ],
  "GY": [
    "GuyanaKaieteurFalls2004.jpg",
    "Kaieteur Falls, Guyana",
    "Sorenriise at English Wikipedia",
    "by-sa/3.0"
  ],
  "HR": [
    "View in Plitvice Lakes National Park.jpg",
    "Plitvice Lakes National Park, Croatia",
    "Zysko serhii",
    "by-sa/4.0"
  ],
  "HU": [
    "Hungarian Parliament Building from across the Danube, 2025-01-11.jpg",
    "Hungarian Parliament Building, Hungary",
    "Kilyann Le Hen",
    "by/4.0"
  ],
  "ID": [
    "Pradaksina.jpg",
    "Borobudur Temple, Indonesia",
    "Heri nugroho",
    "by-sa/4.0"
  ],
  "IE": [
    "Cliffs-Of-Moher-OBriens-From-South.JPG",
    "Cliffs of Moher, Ireland",
    "Bjørn Christian Tørrissen",
    "by-sa/3.0"
  ],
  "IL": [
    "Israel-2013-Aerial 21-Masada.jpg",
    "Masada Fortress, Israel",
    "Andrew Shiva / Wikipedia",
    "by-sa/4.0"
  ],
  "IN": [
    "Taj_Mahal_full_view.jpg",
    "Taj Mahal, Agra",
    "DeyaRoy",
    "by-sa/3.0"
  ],
  "IQ": [
    "Great Ziggurat of Ur.JPG",
    "Great Ziggurat of Ur, Iraq",
    "Defense Dept. photo by Cherie A. Thurlby",
    "public-domain"
  ],
  "IR": [
    "2018-09-21 Iran, Persepolis, Tachara (from the southeast).jpg",
    "Persepolis, Iran",
    "Laurens R. Krol",
    "by/4.0"
  ],
  "IS": [
    "Skógafoss Waterfall, Iceland, 20240720 1320 2981.jpg",
    "Skógafoss Waterfall, Iceland",
    "Jakub Hałun",
    "by/4.0"
  ],
  "IT": [
    "The Grand Canal. Venice, Italy.jpg",
    "Grand Canal (Venice), Italy",
    "Ввласенко",
    "by-sa/3.0"
  ],
  "JM": [
    "Jamaica Ocho Rios Dunn's River Falls 1.jpg",
    "Dunn's River Falls, Jamaica",
    "Dr. Thomas Liptak",
    "by-sa/4.0"
  ],
  "JO": [
    "Mountain in Wadi Rum, Jordan.jpg",
    "Wadi Rum Desert, Jordan",
    "Daniel Case",
    "by-sa/3.0"
  ],
  "JP": [
    "View of Mount Fuji from Ōwakudani 20211202.jpg",
    "Mount Fuji, Japan",
    "Suicasmo",
    "by-sa/4.0"
  ],
  "KE": [
    "MtKenya.jpg",
    "Mount Kenya, Kenya",
    "Don Elvis Muraya",
    "by-sa/4.0"
  ],
  "KG": [
    "Issyk kul Lake 1.jpg",
    "Issyk-Kul Lake, Kyrgyzstan",
    "Jaya govinda",
    "by-sa/4.0"
  ],
  "KH": [
    "Angkor Wat.jpg",
    "Angkor Wat, Cambodia",
    "Bjørn Christian Tørrissen",
    "by-sa/4.0"
  ],
  "KI": [
    "Kiritimati - Christmas Island (14199542658).jpg",
    "Kiritimati (Christmas Island), Kiribati",
    "Calvin Smith from Madrid, Spain",
    "by/2.0"
  ],
  "KM": [
    "Mount Karthala (11000398163).jpg",
    "Mount Karthala, Comoros",
    "David Stanley from Nanaimo, Canada",
    "by/2.0"
  ],
  "KP": [
    "Buses in Paektu Mountain.jpg",
    "Paektu Mountain, Korea (North)",
    "Dquai",
    "by-sa/4.0"
  ],
  "KR": [
    "Seongsan Ilchulbong from the air.jpg",
    "Seongsan Ilchulbong (Jeju), Korea (South)",
    "Korea.net / Korean Culture and Information Service (Photographer name)",
    "by-sa/2.0"
  ],
  "KW": [
    "Kuwait City - Kuwait Towers - 20210925230711.jpg",
    "Kuwait Towers, Kuwait",
    "Saa3eed",
    "by-sa/4.0"
  ],
  "KZ": [
    "Charyn canyon.jpg",
    "Charyn Canyon, Kazakhstan",
    "EkaterinaK42",
    "by-sa/4.0"
  ],
  "LA": [
    "Kuang Si Falls and its emerald water pools in Luang Prabang province Laos.jpg",
    "Kuang Si Falls, Laos",
    "Basile Morin",
    "by-sa/4.0"
  ],
  "LB": [
    "Temple of Bacchus, Baalbek, Lebanon (49890013476).jpg",
    "Baalbek Roman Temples, Lebanon",
    "Lodo from Moscow, Russia",
    "by-sa/2.0"
  ],
  "LC": [
    "Soufriere town and the Pitons, Saint Lucia.jpg",
    "The Pitons, Saint Lucia",
    "DavidMPyle",
    "by/4.0"
  ],
  "LI": [
    "Malbun seen from Augstenberg (valo139).jpg",
    "Malbun Alpine Valley, Liechtenstein",
    "Valo139",
    "by-sa/4.0"
  ],
  "LK": [
    "Sigiriya (141688197).jpeg",
    "Sigiriya (Lion Rock), Sri Lanka",
    "Wrobell",
    "by-sa/3.0"
  ],
  "LR": [
    "Robertsport hillside.jpg",
    "Robertsport, Liberia",
    "mjmkeating",
    "by/2.0"
  ],
  "LS": [
    "Sani Pass heading into Lesotho.jpg",
    "Sani Pass, Lesotho",
    "Vaiz Ha",
    "by/2.0"
  ],
  "LT": [
    "Traku pilis by Augustas Didzgalvis.jpg",
    "Trakai Island Castle, Lithuania",
    "BigHead",
    "by-sa/4.0"
  ],
  "LU": [
    "Burg Vianden, Luxemburg.jpg",
    "Vianden Castle, Luxembourg",
    "Jeff Croisé",
    "by-sa/4.0"
  ],
  "LV": [
    "Turaida Castle.JPG",
    "Turaida Castle (Gauja), Latvia",
    "Pudelek (Marcin Szala)",
    "by-sa/3.0"
  ],
  "LY": [
    "Leptis Magna (29) (8288918733).jpg",
    "Leptis Magna, Libya",
    "joepyrek from Richmond, Va, USA",
    "by-sa/2.0"
  ],
  "MA": [
    "Chefchaouen-the-blue-city-of-morocco-with-palm-trees-and-the-mountain-view-in-the-backrgound.jpg",
    "Chefchaouen, Morocco",
    "Badr Rachadi",
    "by-sa/4.0"
  ],
  "MC": [
    "Monte Carlo Casino, Monaco (Riviera)-LCCN2002707976.jpg",
    "Monte Carlo Casino, Monaco",
    "Photochrom Print Collection",
    "public-domain"
  ],
  "MD": [
    "Monasterio Orheiul Vechi, Orhei, Moldavia, 2023-11-02, DD 15-17 HDR.jpg",
    "Orheiul Vechi, Moldova",
    "Diego Delso",
    "by-sa/4.0"
  ],
  "ME": [
    "Durmitor.jpg",
    "Durmitor National Park, Montenegro",
    "Andrea Polereczky",
    "by-sa/3.0"
  ],
  "MG": [
    "Adansonia grandidieri Pat Hooper.jpg",
    "Avenue of the Baobabs, Madagascar",
    "Pat Hooper from Chicago, IL, USA",
    "by-sa/2.0"
  ],
  "MH": [
    "Eneko Islet 02.JPG",
    "Majuro Atoll, Marshall Islands",
    "Cliff Hansen",
    "by-sa/4.0"
  ],
  "MK": [
    "Matka Canyon Skopje 3.jpg",
    "Matka Canyon, North Macedonia",
    "kallerna",
    "by-sa/4.0"
  ],
  "ML": [
    "Les Falaises de Bandiagara.jpg",
    "Bandiagara Escarpment, Mali",
    "Timm Guenther",
    "by-sa/3.0"
  ],
  "MM": [
    "Shwedagon Pagoda 2017.jpg",
    "Shwedagon Pagoda, Myanmar",
    "Bjørn Christian Tørrissen",
    "by-sa/4.0"
  ],
  "MN": [
    "Flaming cliffs 5.jpg",
    "Flaming Cliffs (Bayanzag), Mongolia",
    "Christopher Michel",
    "by/2.0"
  ],
  "MR": [
    "Chinguetti-Vue Goblale Vieille ville.jpg",
    "Chinguetti Mosque, Mauritania",
    "François COLIN",
    "by-sa/2.5"
  ],
  "MT": [
    "Sudika Kemmuna.jpg",
    "Comino & Blue Lagoon, Malta",
    "Sudika",
    "by-sa/3.0"
  ],
  "MU": [
    "Seven Coloured Earths Geopark in Chamarel, Mauritius (53697998768).jpg",
    "Seven Colored Earths, Mauritius",
    "\"dronepicr\"",
    "by/2.0"
  ],
  "MV": [
    "2025-08-14 Mohamed Muizzu arrives back in Malé following trip to Baa Atoll (3).jpg",
    "Baa Atoll, Maldives",
    "The President's Office of the Republic of Maldives",
    "by/4.0"
  ],
  "MW": [
    "Mammals of Lake Malawi area exhibit - Lake Malawi Museum.jpg",
    "Lake Malawi, Malawi",
    "TimCowley",
    "by-sa/4.0"
  ],
  "MX": [
    "Chichen Itza 3.jpg",
    "Chichén Itzá, Mexico",
    "Daniel Schwen",
    "by-sa/4.0"
  ],
  "MY": [
    "Batu Caves stairs 2022-05.jpg",
    "Batu Caves, Malaysia",
    "Chainwit.",
    "by-sa/4.0"
  ],
  "MZ": [
    "Bazaruto Archipelago National Park (154448 - zm oli2 20240803).jpg",
    "Bazaruto Archipelago, Mozambique",
    "NASA",
    "public-domain"
  ],
  "NA": [
    "Dust Cloud in Etosha National Park.jpg",
    "Etosha National Park, Namibia",
    "Yathin S Krishnappa",
    "by-sa/3.0"
  ],
  "NE": [
    "1997 277-16A Agadez hotel.jpg",
    "Historic Centre of Agadez, Niger",
    "Dan Lundberg",
    "by-sa/2.0"
  ],
  "NG": [
    "Zuma Rock.jpg",
    "Zuma Rock, Nigeria",
    "Jeff Attaway",
    "by/2.0"
  ],
  "NI": [
    "Nicaragua 2017-03-15 (33978834325).jpg",
    "Granada Cathedral, Nicaragua",
    "Guillaume Baviere from Uppsala, Sweden",
    "by-sa/2.0"
  ],
  "NL": [
    "Canals of Amsterdam.jpg",
    "Canals of Amsterdam, Netherlands",
    "User: (WT-shared) Jtesla16 at wts wikivoyage",
    "by-sa/4.0"
  ],
  "NO": [
    "Geirangerfjord .jpg",
    "Geirangerfjord, Norway",
    "Andreas Trepte",
    "by-sa/2.5"
  ],
  "NP": [
    "Mt. Everest from Gokyo Ri November 5, 2012.jpg",
    "Mount Everest, Nepal",
    "Rdevany",
    "by-sa/3.0"
  ],
  "NR": [
    "Living on a Blue Planet - Nauru.jpg",
    "Anibare Bay, Nauru",
    "Hadi Zaher from Melbourne, Australia",
    "by/2.0"
  ],
  "NZ": [
    "Milford_Sound,_Mitre_Peak.jpg",
    "Mitre Peak, Milford Sound",
    "MSTravel",
    "by-sa/3.0"
  ],
  "OM": [
    "Sultan Qaboos Grand Mosque - Outside.jpg",
    "Sultan Qaboos Grand Mosque, Oman",
    "Sherenk1",
    "by-sa/4.0"
  ],
  "PA": [
    "San Blas Islands.jpg",
    "San Blas Islands, Panama",
    "Stan Shebs",
    "by-sa/3.0"
  ],
  "PE": [
    "Machu Picchu, 2023 (012).jpg",
    "Machu Picchu, Peru",
    "Draceane",
    "by-sa/4.0"
  ],
  "PG": [
    "Tavurvur volcano 2.jpg",
    "Tavurvur Volcano, Papua New Guinea",
    "Taro Taylor",
    "by/2.0"
  ],
  "PH": [
    "Limestone island in Bacuit Bay, El Nido, Palawan, Philippines.jpg",
    "El Nido (Palawan), Philippines",
    "© Vyacheslav Argenberg",
    "by/4.0"
  ],
  "PK": [
    "Badshahi Mosque front picture.jpg",
    "Badshahi Mosque, Pakistan",
    "Romero Maia",
    "by-sa/4.0"
  ],
  "PL": [
    "Wawel Bernardine Gate-Wawel Castle-Kraków.jpg",
    "Wawel Castle & Kraków, Poland",
    "Yair Haklai",
    "by-sa/4.0"
  ],
  "PS": [
    "Church of the Nativity (7703592746).jpg",
    "Church of the Nativity, Palestine",
    "Neil Ward",
    "by/2.0"
  ],
  "PT": [
    "Praia de Benagil - Portugal 🇵🇹 (53651979938).jpg",
    "Benagil Sea Cave, Portugal",
    "Vitor Oliveira from Torres Vedras, PORTUGAL",
    "by-sa/2.0"
  ],
  "PW": [
    "Jellyfish Lake aerial (March 2008).jpg",
    "Jellyfish Lake, Palau",
    "Lukas from Munich, Germany",
    "by/2.0"
  ],
  "QA": [
    "Tombstone of carved marble, Egypt, Fatimid or Ayyubid era, 12th cent.; Museum of Islamic Art, Cairo (2).jpg",
    "Museum of Islamic Art, Qatar",
    "Richard Mortel",
    "by/2.0"
  ],
  "RO": [
    "Bran castle courtyard round tower.jpg",
    "Bran Castle, Romania",
    "Photo: Myrabella / Wikimedia Commons",
    "by-sa/3.0"
  ],
  "RS": [
    "P037152-661920 - Belgrade fortress stand at the downtown of Belgrade.jpg",
    "Belgrade Fortress, Serbia",
    "© European Union, 2018",
    "by/4.0"
  ],
  "RW": [
    "Sunset of Lake Kivu on Kivu belt.jpg",
    "Lake Kivu, Rwanda",
    "UWIMPUHWE Va",
    "by/4.0"
  ],
  "SA": [
    "Ancient inscriptions at Jabal Ithlib, Hegra (MAdain Salih), Saudi Arabia.jpg",
    "Hegra (Madain Salih), Saudi Arabia",
    "Richard Mortel",
    "by/2.0"
  ],
  "SC": [
    "Anse Source d'Argent 2-La Digue.jpg",
    "Anse Source d'Argent, Seychelles",
    "Tobias Alt, Tobi 87",
    "by-sa/4.0"
  ],
  "SD": [
    "Aethiopen. Dynastie XXV, 3. Barkal (Jebel Barkal). Grosser Felsentempel, Westwand der Cella (NYPL b14291191-44158).jpg",
    "Jebel Barkal, Sudan",
    "Scan by NYPL",
    "public-domain"
  ],
  "SE": [
    "Gamla stan September 2014 01.jpg",
    "Gamla Stan (Stockholm), Sweden",
    "Arild Vågen",
    "by-sa/4.0"
  ],
  "SG": [
    "Merlion.JPG",
    "Merlion Park, Singapore",
    "Terence Ong",
    "by/2.5"
  ],
  "SI": [
    "Lake Bled from the Mountain.jpg",
    "Lake Bled, Slovenia",
    "Canadianhockey91",
    "by-sa/3.0"
  ],
  "SK": [
    "High Tatras from Malolaczniak.jpg",
    "High Tatras, Slovakia",
    "Leafnode",
    "by-sa/2.5"
  ],
  "SM": [
    "Palazzo Pubblico - esterno.jpg",
    "Palazzo Pubblico, San Marino",
    "Fiat 500e",
    "by/4.0"
  ],
  "SV": [
    "Section of Santa Ana Volcano, El Salvador.jpg",
    "Santa Ana Volcano, El Salvador",
    "Bobjgalindo",
    "by/4.0"
  ],
  "SY": [
    "KRAK DES CHEVALIERS - GAR - 6-00.jpg",
    "Krak des Chevaliers, Syria",
    "Gianfranco Gazzetti / GAR",
    "by-sa/4.0"
  ],
  "SZ": [
    "Zabras in Mlilwane Wildlife Sanctuary.jpg",
    "Mlilwane Wildlife Sanctuary, Eswatini",
    "Vaiz Ha",
    "by/2.0"
  ],
  "TD": [
    "Ennedi Plateau (39815457451) (banner).jpg",
    "Ennedi Plateau, Chad",
    "anmede",
    "by-sa/2.0"
  ],
  "TG": [
    "Alyssa K. Barry Koutammakou,Togo (banner).jpg",
    "Koutammakou, Togo",
    "Kalyss",
    "by-sa/4.0"
  ],
  "TH": [
    "A roof of a building at the Grand Palace, Bangkok, sunrise, 2017.jpg",
    "Grand Palace (Bangkok), Thailand",
    "Bjørn Erik Pedersen",
    "by-sa/4.0"
  ],
  "TL": [
    "Atauro coast 2.jpg",
    "Atauro Island, Timor-Leste",
    "molly+",
    "by-sa/2.0"
  ],
  "TM": [
    "Darvaza gas crater, Jähennem derwezesi, Door to Hell, Gates of Hell, Derweze, Turkmenistan.jpg",
    "Darvaza Gas Crater, Turkmenistan",
    "Benjamin Goetzinger",
    "by-sa/4.0"
  ],
  "TN": [
    "The Amphitheatre of El Jem, built around AD 238 in Thysdrus in Africa Proconsularis, the estimated capacity is 35,000, Tunisia - 52717762494.jpg",
    "Amphitheatre of El Jem, Tunisia",
    "Carole Raddato",
    "by-sa/2.0"
  ],
  "TR": [
    "Cappadocia balloon trip, Ortahisar Castle (11893715185).jpg",
    "Cappadocia, Turkey",
    "Arian Zwegers from Brussels, Belgium",
    "by/2.0"
  ],
  "TT": [
    "Maracas Bay - panoramio.jpg",
    "Maracas Bay, Trinidad and Tobago",
    "James Roberts (Jampp…",
    "by-sa/3.0"
  ],
  "TV": [
    "Funafuti airport - Fiji Airways.jpg",
    "Funafuti Atoll, Tuvalu",
    "Michael Coghlan",
    "by-sa/2.0"
  ],
  "TZ": [
    "Serengeti-Landscape-2012.JPG",
    "Serengeti National Park, Tanzania",
    "Bjørn Christian Tørrissen",
    "by-sa/3.0"
  ],
  "UA": [
    "80-391-0151 Kyiv St.Sophia's Cathedral RB 18 2 (cropped).jpg",
    "Saint Sophia Cathedral (Kyiv), Ukraine",
    "Rbrechko",
    "by-sa/4.0"
  ],
  "UG": [
    "070 Dark-capped bulbul at Bwindi Impenetrable Forest National Park Photo by Giles Laurent.jpg",
    "Bwindi Impenetrable Forest, Uganda",
    "© Giles Laurent , gileslaurent.com , License CC BY-SA",
    "by-sa/4.0"
  ],
  "US": [
    "Statue_of_Liberty_from_front.jpg",
    "Statue of Liberty, New York",
    "Andrew Maiman",
    "by-sa/3.0"
  ],
  "UY": [
    "Colonia del Sacramento 2016 015.jpg",
    "Colonia del Sacramento, Uruguay",
    "Photograph by Mike Peel ( www.mikepeel.net ).",
    "by-sa/4.0"
  ],
  "UZ": [
    "RegistanSquare Samarkand.jpg",
    "Registan Square (Samarkand), Uzbekistan",
    "Registan_-_Gusjer.jpg : Gustavo Jeronimo from Aranjuez, Spain derivative work: MrPanyGoff",
    "by/2.0"
  ],
  "VA": [
    "Sistine Chapel ceiling 02 (brightened).jpg",
    "Sistine Chapel Ceiling, Vatican City",
    "Antoine Taveneaux",
    "by-sa/3.0"
  ],
  "VC": [
    "Tobagocays2018.jpg",
    "Tobago Cays, Saint Vincent and the Grenadines",
    "Stefan Schäfer, Lich",
    "by-sa/4.0"
  ],
  "VE": [
    "SaltoAngel1.jpg",
    "Angel Falls, Venezuela",
    "Rich Childs",
    "by/2.0"
  ],
  "VN": [
    "Hạ Long Bay, Ti Tốp Island, 2020-01 CN-01.jpg",
    "Hạ Long Bay, Vietnam",
    "© Steffen Schmitz ( Carschten ) / Wikimedia Commons / CC BY-SA 4.0",
    "by-sa/4.0"
  ],
  "VU": [
    "Mount Yasur eruption 2006, Tanna Island, Vanuatu, VAN 0516.jpg",
    "Mount Yasur Volcano, Vanuatu",
    "Rolf Cosar",
    "by/2.5"
  ],
  "WS": [
    "Lalomanu Beach - Samoa.jpg",
    "Lalomanu Beach, Samoa",
    "Neil",
    "by/2.0"
  ],
  "ZA": [
    "Table Mountain DanieVDM.jpg",
    "Table Mountain, South Africa",
    "Danie van der Merwe from Cape Town, South Africa",
    "by/2.0"
  ],
  "ZM": [
    "Cataratas Victoria, Zambia-Zimbabue, 2018-07-27, DD 04.jpg",
    "Victoria Falls, Zambia",
    "Diego Delso",
    "by-sa/4.0"
  ],
  "ZW": [
    "Conical Tower - Great Enclosure III (33736918448).jpg",
    "Great Zimbabwe, Zimbabwe",
    "Andrew Moore from Johannesburg, South Africa",
    "by-sa/2.0"
  ]
};
const licenceDetails = path => {
  if (path === 'public-domain') return ['Public domain', 'https://commons.wikimedia.org/wiki/Commons:Licensing#Public_domain'];
  if (path === 'zero/1.0') return ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'];
  return ['CC ' + path.replace('/', ' ').toUpperCase(), 'https://creativecommons.org/licenses/' + path + '/'];
};

export function landmarkFigure(code) {
  const photo = verifiedLandmarks[code];
  if (!photo) return '';
  const [file, title, author, license] = photo;
  const source = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file);
  const [label, credit] = licenceDetails(license);
  return '<figure class="stage-landmark" id="destination-landmark" aria-label="Destination landmark">' +
    '<img src="/staging-destination-media/photos/' + code.toLowerCase() + '.jpg" alt="' + e(title) + '" loading="lazy" decoding="async">' +
    '<figcaption><strong>' + e(title) + '</strong><small>' + e(author) + ' · <a href="' + e(source) + '">' +
    'Wikimedia Commons</a> · <a href="' + e(credit) + '">' + label + '</a> · Resized thumbnail</small></figcaption></figure>';
}
