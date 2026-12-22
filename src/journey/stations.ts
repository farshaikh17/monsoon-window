import type { RainLevel } from '../types';
import type { TrainId } from './trains';
import type { Span } from './world';

export interface Station {
  name: string;
  /** In the script of the country, as painted on the platform board. */
  local: string;
  /** Said on arrival. */
  note: string;
  /** Drawing on the station's stamp: SVG path data in a 48 by 48 box. */
  stamp: string;
}

/** Every station, line after line, each line in the order the train runs. */
export const STATIONS: Station[] = [
  { name: 'Roha', local: 'रोहा', note: 'The Konkan Railway begins here.', stamp: 'M12 42l8-34M36 42l-8-34M13 36h22M15 28h18M17 20h14M18.5 13h11' },
  { name: 'Mangaon', local: 'माणगाव', note: 'Red earth, green hills, and the ghats close on the left.', stamp: 'M4 40l14-20 6 7 8-13 12 26zM32 14V6l7 2.5-7 2.5' },
  { name: 'Khed', local: 'खेड', note: 'You came through the hill to get here.', stamp: 'M6 40V26a18 18 0 0 1 36 0v14M14 40V28a10 10 0 0 1 20 0v12M3 40h42M21 40l3-8 3 8' },
  { name: 'Chiplun', local: 'चिपळूण', note: 'Across the Vashishti, high with rain.', stamp: 'M3 20h42M8 20v14M24 20v14M40 20v14M8 20a8 9 0 0 1 16 0 8 9 0 0 1 16 0M3 39c5-4 8 4 13 0s8 4 13 0 8 4 16 0' },
  { name: 'Ratnagiri', local: 'रत्नागिरी', note: 'Mango country. The longest tunnel on the line, 6.5 km, is just behind you.', stamp: 'M27 13c13 2 16 12 11 20s-17 10-25 3S8 17 27 13zM27 13c0-4 2-6 6-8M27 11c-6-4-11-4-15-2 4 4 10 5 15 2' },
  { name: 'Rajapur Road', local: 'राजापूर रोड', note: 'You crossed the Panval valley on a viaduct 64 metres tall.', stamp: 'M3 11h42M10 11v31M24 11v31M38 11v31M7 42h6M21 42h6M35 42h6M14 5h20v6H14z' },
  { name: 'Kankavli', local: 'कणकवली', note: 'Paddy to the edge of the platform.', stamp: 'M24 43V14M24 20c-6 0-9-3-10-8 6 0 9 3 10 8zM24 20c6 0 9-3 10-8-6 0-9 3-10 8zM24 31c-6 0-9-3-10-8 6 0 9 3 10 8zM24 31c6 0 9-3 10-8-6 0-9 3-10 8z' },
  { name: 'Sindhudurg', local: 'सिंधुदुर्ग', note: 'Named for the fort that stands in the sea.', stamp: 'M7 32V16h5v4h5v-4h5v4h4v-4h5v4h5v-4h5v16M21 32v-5a3 3 0 0 1 6 0v5M3 38c5-4 8 4 13 0s8 4 13 0 8 4 16 0' },
  { name: 'Kudal', local: 'कुडाळ', note: 'Coconut shade, eleven kilometres on.', stamp: 'M24 43c0-10 1-17 3-23M27 20c-8-6-15-3-17 3M27 20c-4-9-12-10-17-7M27 20c2-9 9-11 14-8M27 20c7-4 13-1 14 5' },
  { name: 'Sawantwadi Road', local: 'सावंतवाडी रोड', note: 'Last big stop before Goa.', stamp: 'M11 17h26c0 10-9 16-13 25-4-9-13-15-13-25zM20 17v-8h8v8M14 24h20' },
  { name: 'Thivim', local: 'थिवीं', note: 'You are in Goa now.', stamp: 'M31 9c9 2 10 13 2 15-6 2-6 6-10 11-6 7-17 0-13-9S20 7 31 9zM26 17c-4 1-7 4-9 8' },
  { name: 'Karmali', local: 'करमळी', note: 'Over the Mandovi. The churches of Old Goa are close by.', stamp: 'M9 42V24l8-6 7-9 7 9 8 6v18zM24 3v7M21 5.5h6M20 42v-9a4 4 0 0 1 8 0v9M24 20v4' },
  { name: 'Madgaon', local: 'मडगाव', note: 'Over the wide Zuari, and the end of the ride.', stamp: 'M24 14a10 10 0 1 0 .01 0zM24 3v6M24 39v6M3 24h6M39 24h6M9 9l4 4M35 35l4 4M9 39l4-4M35 13l4-4' },
  { name: 'Mettupalayam', local: 'மேட்டுப்பாளையம்', note: 'Betel palms at the foot of the hills, 330 metres up.', stamp: 'M24 43V20M24 20c-7-7-14-4-17 1M24 20c7-7 14-4 17 1M24 20c-3-8-9-10-14-9M24 20c3-8 9-10 14-9M10 43h28M20 28h8M20 35h8' },
  { name: 'Hillgrove', local: 'ஹில்குரோவ்', note: 'On the rack now: a toothed rail holds the train to the hill.', stamp: 'M4 38l40-20M6 43l40-20M9 35l2 5M15 32l2 5M21 29l2 5M27 26l2 5M33 23l2 5M39 20l2 5M8 24l8-12 8 10' },
  { name: 'Coonoor', local: 'குன்னூர்', note: 'The rack ends here. The air is cool and smells of tea.', stamp: 'M10 20h24v10a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10zM34 23h4a4 4 0 0 1 0 9h-4M17 14c-3-4 3-5 0-9M24 14c-3-4 3-5 0-9' },
  { name: 'Wellington', local: 'வெலிங்டன்', note: 'Eucalyptus, and mist in the cuttings.', stamp: 'M24 43V10M24 30c-9 0-14-5-15-13 9 0 14 5 15 13zM24 24c9 0 14-5 15-13-9 0-14 5-15 13zM14 43h20' },
  { name: 'Aruvankadu', local: 'அருவங்காடு', note: 'A small platform, tucked into the slope.', stamp: 'M4 40c10 0 10-22 20-22s10 22 20 22M9 34h30M13 28h22M18 22h12M36 12a4 4 0 1 0 .01 0z' },
  { name: 'Ketti', local: 'கேத்தி', note: 'The valley opens, terraced from top to bottom.', stamp: 'M4 14c8 6 32 6 40 0M4 22c8 6 32 6 40 0M4 30c8 6 32 6 40 0M4 38c8 6 32 6 40 0' },
  { name: 'Lovedale', local: 'லவ்டேல்', note: 'One bench, one lamp, and a great many trees.', stamp: 'M24 41C12 32 7 26 7 18a8.500 8.500 0 0 1 17-2 8.500 8.500 0 0 1 17 2c0 8-5 14-17 23z' },
  { name: 'Udhagamandalam', local: 'உதகமண்டலம்', note: 'Ooty, 2,200 metres up. The end of the climb.', stamp: 'M3 41l13-24 7 11 7-16 15 29zM30 12l-4 9 4-2 4 3zM10 8a3 3 0 1 0 .01 0z' },
  { name: 'Manamadurai', local: 'மானாமதுரை', note: 'Palmyra palms and red tanks brimming with rain.', stamp: 'M24 43V22M24 22m-12 0a12 12 0 0 1 24 0M24 22L12 14M24 22l12-8M24 22V8M24 22l-7-13M24 22l7-13M14 43h20' },
  { name: 'Paramakkudi', local: 'பரமக்குடி', note: 'A weaving town. Listen for the looms.', stamp: 'M8 8v32M40 8v32M8 12h32M8 36h32M14 12v24M20 12v24M26 12v24M32 12v24M8 20h32M8 28h32' },
  { name: 'Ramanathapuram', local: 'இராமநாதபுரம்', note: 'The land runs out soon. You can smell salt.', stamp: 'M13 42h22M15 42l3-28h12l3 28M18 14l2-7h8l2 7M16 32h16M17 24h14M21 42v-6h6v6' },
  { name: 'Mandapam', local: 'மண்டபம்', note: 'The last of the mainland.', stamp: 'M4 30h40l-6 11H11zM22 30V7M22 9l14 15H22M22 13L11 25h11' },
  { name: 'Pamban', local: 'பாம்பன்', note: 'You crossed two kilometres of open sea.', stamp: 'M3 30h42M15 30V8M33 30V8M15 12h18M15 8h18M8 30v8M40 30v8M15 30v10M33 30v10M3 43c5-4 8 4 13 0s8 4 13 0 8 4 16 0' },
  { name: 'Rameswaram', local: 'இராமேஸ்வரம்', note: 'An island at the end of the line, and a temple by the sea.', stamp: 'M9 43h30M11 43l5-30h16l5 30M16 13l2-6h12l2 6M14 34h20M15 27h18M16 20h16M21 43v-6h6v6M24 7V3' },
  { name: 'Jodhpur', local: 'जोधपुर', note: 'The blue city, under its fort on the rock.', stamp: 'M4 41V26l7-3v-7h6v5l7-3 7 3v-5h6v7l7 3v15zM11 16v-5M37 16v-5M20 41v-8a4 4 0 0 1 8 0v8' },
  { name: 'Mandor', local: 'मंडोर', note: 'The old capital. Its kings are remembered in red stone.', stamp: 'M8 41h32M12 41V25h24v16M10 25h28M14 25a10 11 0 0 1 20 0M24 14V8M18 41V31M30 41V31' },
  { name: 'Osiyan', local: 'ओसियां', note: 'Temples a thousand years old, and the first real dunes.', stamp: 'M10 42h28M14 42V28l3-9 4-7 3-7 3 7 4 7 3 9v14M14 28h20M17 20h14M21 42v-7h6v7' },
  { name: 'Lohawat', local: 'लोहावट', note: 'Khejri trees, goats, and a very long horizon.', stamp: 'M24 43V24M24 32l-8-7M24 29l8-7M9 21a7 7 0 0 1 9-8 8 8 0 0 1 14 0 7 7 0 0 1 7 9c-3 5-26 5-30-1zM12 43h24' },
  { name: 'Phalodi', local: 'फलोदी', note: 'Salt country. Cranes come here in their thousands every winter.', stamp: 'M20 43l2-14M27 43l-2-14M12 25c6-5 14-4 19 1-6 6-15 6-19-1zM31 26c5-4 1-10 5-15M36 11l6 2' },
  { name: 'Ramdevra', local: 'रामदेवरा', note: 'Pilgrims walk here for days, carrying cloth horses.', stamp: 'M15 43V7M15 8l24 7-24 8M9 43h12' },
  { name: 'Pokaran', local: 'पोकरण', note: 'A red fort, and potters working beside the road.', stamp: 'M18 9h12M19 9c0 5-9 8-9 18 0 9 7 14 14 14s14-5 14-14c0-10-9-13-9-18M11 25h26M12 31h24' },
  { name: 'Lathi', local: 'लाठी', note: 'Watch for gazelles. Nobody else is out here.', stamp: 'M14 43l2-16M33 43l-1-16M15 27c5-3 12-2 17 0l5-9M37 18l6 1-3-5zM37 14l-1-9M40 13l2-8M15 27l-4 4' },
  { name: 'Jaisalmer', local: 'जैसलमेर', note: 'The golden fort. The line ends at the sand.', stamp: 'M3 41V25h5v-4h5v4h5v-7h12v7h5v-4h5v4h5v16zM3 33h42M21 18v-6h6v6M24 12V6' },
  { name: 'Banihal', local: 'بانہال', note: 'The foot of the Pir Panjal. The mountain is straight ahead.', stamp: 'M3 39l12-22 6 9 9-17 15 30zM26 17l4 4 4-4M18 39a6 6 0 0 1 12 0' },
  { name: 'Qazigund', local: 'قاضی گنڈ', note: 'You came eleven kilometres under the mountains. This is Kashmir.', stamp: 'M6 41V25a18 18 0 0 1 36 0v16M13 41V27a11 11 0 0 1 22 0v14M3 41h42M24 27v5M24 36v5' },
  { name: 'Anantnag', local: 'اننت ناگ', note: 'A town of springs, cold and clear all year.', stamp: 'M24 6c8 10 12 15 12 21a12 12 0 0 1-24 0c0-6 4-11 12-21zM8 43c5-3 8 3 13 0s8 3 13 0 5 1 7 1' },
  { name: 'Awantipora', local: 'اونتی پورہ', note: 'A ruined temple, eleven centuries old, beside the river.', stamp: 'M6 42h36M10 42V20M18 42V14M30 42V14M38 42V20M14 14h20M7 20h7M34 20h7M21 42V30a3 3 0 0 1 6 0v12' },
  { name: 'Pampore', local: 'پانپور', note: 'Saffron fields. For two weeks in autumn they turn purple.', stamp: 'M24 44V29M24 29C14 26 12 16 14 9c6 3 9 9 10 20zM24 29c10-3 12-13 10-20-6 3-9 9-10 20zM24 29V9' },
  { name: 'Srinagar', local: 'سری نگر', note: 'Lakes, houseboats, and flat boats full of flowers.', stamp: 'M3 32c10 6 32 6 42-4-2 8-10 12-21 12S6 38 3 32zM14 34V20h18v13M12 20h22l-4-6H16z' },
  { name: 'Pattan', local: 'پٹن', note: 'Rice, willows, and wild ducks on the marsh.', stamp: 'M8 27c4 9 24 11 31-2l-8 2c-4-4-10-4-13-1M8 27c-3-7 3-13 8-9 2 2 2 5 1 8M8 23l-5 1M4 42c5-3 8 3 13 0s8 3 13 0 8 3 14 0' },
  { name: 'Sopore', local: 'سوپور', note: 'Apple country, orchard after orchard.', stamp: 'M24 15c-5-5-16-3-16 9 0 11 8 18 12 18 2 0 2-1 4-1s2 1 4 1c4 0 12-7 12-18 0-12-11-14-16-9zM24 15c0-5 2-8 6-10' },
  { name: 'Baramulla', local: 'بارہ مولہ', note: 'The river leaves the valley here, and the line ends.', stamp: 'M3 24L15 8l8 13M45 24L33 8l-8 13M22 21c-8 6 8 8 0 14s-2 7-4 9M27 21c-6 6 9 9 2 14s1 7 0 9' },
  { name: 'New Delhi', local: 'नई दिल्ली', note: 'The capital. The old tomb by the line was finished long before the railway.', stamp: 'M5 42h38M9 42V28h30v14M14 28a10 12 0 0 1 20 0M24 14V6M21 42v-8a3 3 0 0 1 6 0v8M13 42v-7M35 42v-7' },
  { name: 'Mathura', local: 'मथुरा', note: 'Krishna’s birthplace, and peda in every shop window.', stamp: 'M10 38L38 10M15 33l3 3M20 28l3 3M25 23l3 3M31 9c6-3 9 1 8 7-5 1-8-1-8-7zM35 13c-3-1-4-3-4-4' },
  { name: 'Sawai Madhopur', local: 'सवाई माधोपुर', note: 'The Aravalli hills begin here. There are tigers in those woods.', stamp: 'M12 15c4-6 20-6 24 0 5 8 1 25-12 25S7 23 12 15zM12 15l-3-7 8 3M36 15l3-7-8 3M24 10v7M18 12l2 5M30 12l-2 5M19 24h.1M29 24h.1M20 31l4 3 4-3M24 28v6' },
  { name: 'Kota', local: 'कोटा', note: 'Over the deep Chambal. Hot kachori, and thousands of students at their books.', stamp: 'M4 14c7-3 14-3 20 2 6-5 13-5 20-2v24c-7-3-14-3-20 2-6-5-13-5-20-2zM24 16v24M10 21c3-.5 6 0 9 1M29 22c3-1 6-1.500 9-1M10 27c3-.5 6 0 9 1M29 28c3-1 6-1.500 9-1' },
  { name: 'Ratlam', local: 'रतलाम', note: 'Midnight on the old timetable. Everyone gets down for poha and sev.', stamp: 'M8 26h32c0 9-7 15-16 15S8 35 8 26zM12 26c2-8 22-8 24 0M17 14c-3-4 3-5 0-9M24 13c-3-4 3-5 0-9M31 14c-3-4 3-5 0-9' },
  { name: 'Vadodara', local: 'वडोदरा', note: 'Banyan country. The city is named for the tree.', stamp: 'M24 43V24M18 43V30M30 43V30M10 42V28M38 42V28M5 24c0-10 8-16 19-16s19 6 19 16c-5 5-33 5-38 0z' },
  { name: 'Surat', local: 'सूरत', note: 'You crossed the Narmada and the Tapi. Silk, diamonds and undhiyu.', stamp: 'M10 17l6-7h16l6 7-14 23zM10 17h28M18 17l6 23 6-23M16 10l2 7 6-7 6 7 2-7' },
  { name: 'Borivali', local: 'बोरीवली', note: 'The first of Mumbai. Everyone is suddenly on their feet.', stamp: 'M10 6h28v30H10zM10 14h28M15 20h18v9H15zM16 33h.1M32 33h.1M15 36l-4 7M33 36l4 7M20 10h8' },
  { name: 'Mumbai Central', local: 'मुंबई सेंट्रल', note: 'The end of the line. The sea is a short walk away.', stamp: 'M4 42V24h7v18M14 42V12h9v30M26 42V20h7v22M36 42V28h7v14M17 17h3M17 23h3M17 29h3M29 25h1M29 31h1M3 42h42' },
  { name: 'Howrah', local: 'হাওড়া', note: 'The great bridge, the brown river, and a million people a day.', stamp: 'M2 32h44M6 32V20l5-10 5 10v12M32 32V20l5-10 5 10v12M11 10c6 12 20 12 26 0M16 24v8M21 26v6M27 26v6M32 24v8M3 40c5-4 8 4 13 0s8 4 13 0 8 4 16 0' },
  { name: 'Barddhaman', local: 'বর্ধমান', note: 'Rice country. Ask for mihidana, sweet and yellow.', stamp: 'M24 43V18M24 24c-6 0-9-3-10-8 6 0 9 3 10 8zM24 24c6 0 9-3 10-8-6 0-9 3-10 8zM24 33c-6 0-9-3-10-8 6 0 9 3 10 8zM24 33c6 0 9-3 10-8-6 0-9 3-10 8zM24 18c-3-4-3-8 0-12 3 4 3 8 0 12z' },
  { name: 'Asansol', local: 'আসানসোল', note: 'Coal and steel. The furnaces glow at night.', stamp: 'M6 42V26l10 6v-6l10 6V10h7v32M36 42V18h6v24M3 42h42M29 6c3-3 6 0 9-2' },
  { name: 'Gaya', local: 'गया', note: 'The Buddha found his answer near here, under a fig tree.', stamp: 'M24 42c-2-6-14-9-14-21 0-6 5-10 9-8 2 1 4 3 5 6 1-3 3-5 5-6 4-2 9 2 9 8 0 12-12 15-14 21zM24 42V19M24 30l-7-6M24 30l7-6' },
  { name: 'Dehri on Sone', local: 'डेहरी ऑन सोन', note: 'One of the longest rail bridges in India is just ahead.', stamp: 'M2 20h44M4 20v16M12 20v16M20 20v16M28 20v16M36 20v16M44 20v16M4 20l4-8 4 8 4-8 4 8 4-8 4 8 4-8 4 8 4-8 4 8M3 41c5-3 8 3 13 0s8 3 13 0 8 3 16 0' },
  { name: 'Varanasi', local: 'वाराणसी', note: 'You crossed the Ganga. The steps go down to the water, and the lamps are lit.', stamp: 'M12 30c0 6 5 10 12 10s12-4 12-10zM12 30h24M24 30c-5-4-5-9 0-16 5 7 5 12 0 16zM8 42h32M20 40v2M28 40v2' },
  { name: 'Prayagraj', local: 'प्रयागराज', note: 'Three rivers meet here, one of them unseen.', stamp: 'M8 6c0 14 12 14 16 24M40 6c0 14-12 14-16 24M24 4v26M24 30v14M18 44h12M17 38h14' },
  { name: 'Kanpur Central', local: 'कानपुर सेंट्रल', note: 'Tanneries, mills and wide wheat fields. Not long now.', stamp: 'M6 42V24h36v18M6 24l6-8 6 8M18 24l6-8 6 8M30 24l6-8 6 8M12 42v-9h6v9M30 42v-9h6v9M24 16V6' },
  { name: 'New Delhi', local: 'नई दिल्ली', note: 'The capital, a night and a day from Howrah.', stamp: 'M5 42h38M9 42V28h30v14M14 28a10 12 0 0 1 20 0M24 14V6M21 42v-8a3 3 0 0 1 6 0v8M13 42v-7M35 42v-7' },
  { name: 'New Jalpaiguri', local: 'न्यू जलपाईगुड़ी', note: 'The plains end here. Change to the little blue train.', stamp: 'M7 34V18h12v-8h16v24M7 26h28M13 18v-6h4M39 34h5M14 38a4 4 0 1 0 .01 0zM29 38a4 4 0 1 0 .01 0zM24 15h7v6h-7z' },
  { name: 'Sukna', local: 'सुकना', note: 'Elephant forest. The climb starts at the end of the platform.', stamp: 'M8 40V26c0-9 7-14 15-14 9 0 15 5 15 13v15h-6V31H17v9zM38 22c5 1 6 6 5 12 0 3-3 3-3 0M30 19h.1M24 17c-5 1-6 8-1 10 4-1 5-7 1-10z' },
  { name: 'Rangtong', local: 'रंगटोंग', note: 'Sal trees, ferns, and the road crossing back and forth.', stamp: 'M24 43V8M24 14l-9 8h18zM24 21L12 32h24zM24 30L10 40h28z' },
  { name: 'Tindharia', local: 'तिनधरिया', note: 'The train goes backwards up a zigzag to gain height.', stamp: 'M6 41h30L12 29h26L16 17h20L22 7' },
  { name: 'Kurseong', local: 'खरसाङ', note: 'White orchids, and the first of the snow mountains.', stamp: 'M24 24c-8-10-3-18 0-18s8 8 0 18zM24 24c-12-2-17 5-15 9s13 2 15-9zM24 24c12-2 17 5 15 9s-13 2-15-9zM24 24v18' },
  { name: 'Sonada', local: 'सोनादा', note: 'Cloud on the platform, and a dog asleep in it.', stamp: 'M12 30a8 8 0 0 1 2-15 11 11 0 0 1 20-1 8 8 0 0 1 2 16zM10 36h22M18 42h22' },
  { name: 'Ghum', local: 'घुम', note: '2,258 metres. The highest railway station in India.', stamp: 'M8 42V26h32v16M4 26l8-8h24l8 8M14 18l6-7h8l6 7M24 11V5M21 42v-9h6v9M12 32h5M31 32h5' },
  { name: 'Darjeeling', local: 'दार्जिलिङ', note: 'Kangchenjunga, if the cloud lifts. And tea, whether it does or not.', stamp: 'M2 40l11-17 5 6 9-20 6 12 3-4 10 23zM21 22l6 4 4-5' },
  { name: 'Mumbai CSMT', local: 'छ. शि. म. टर्मिनस', note: 'The grandest station in India. The office crowd runs for this train.', stamp: 'M4 42V26h10v16M34 42V26h10v16M14 42V20h20v22M17 20a7 9 0 0 1 14 0M24 11V4M21 42v-8a3 3 0 0 1 6 0v8M9 26v-6M39 26v-6' },
  { name: 'Dadar', local: 'दादर', note: 'Marigolds by the basketful, at five in the morning.', stamp: 'M24 18a6 6 0 1 0 .01 0zM24 18c-4-10 4-10 0 0M30 24c10-4 10 4 0 0M24 30c4 10-4 10 0 0M18 24c-10 4-10-4 0 0M28 20c4-10 10-4 0 0M28 28c10 4 4 10 0 0M20 28c-4 10-10 4 0 0M20 20c-10-4-4-10 0 0' },
  { name: 'Kalyan', local: 'कल्याण', note: 'The lines part here. Ours goes to the mountains.', stamp: 'M24 43V28M24 28C24 18 12 18 12 6M24 28c0-10 12-10 12-22M20 36h8M16 18h8M26 18h8M10 11h5M33 11h5' },
  { name: 'Karjat', local: 'कर्जत', note: 'Extra engines couple on behind. Eat your vada pav now.', stamp: 'M8 22c0-8 32-8 32 0M8 22h32M8 34h32c0 6-4 8-8 8H16c-4 0-8-2-8-8zM10 28c4-4 7 3 11 0s7 3 11 0 5-1 6 0' },
  { name: 'Khandala', local: 'खंडाळा', note: 'Up the ghat, tunnel after tunnel, with waterfalls in between.', stamp: 'M4 42L16 10h16l12 32M20 10v14c0 6 2 8 1 18M27 10v10c0 8-2 12 0 22M10 42h28' },
  { name: 'Lonavala', local: 'लोणावळा', note: 'Everyone buys chikki. Nobody knows why it tastes better here.', stamp: 'M8 14h32v22H8zM16 14v22M24 14v22M32 14v22M8 25h32M12 19h.1M20 30h.1M28 19h.1M36 30h.1' },
  { name: 'Shivajinagar', local: 'शिवाजीनगर', note: 'Two rivers and a thousand scooters.', stamp: 'M12 34a5 5 0 1 0 .01 0zM36 34a5 5 0 1 0 .01 0zM17 39h14l4-14h-6M33 25l-3-13h-5M17 39c0-7-5-9-9-9' },
  { name: 'Pune', local: 'पुणे', note: 'The Queen is home. She has been doing this since 1930.', stamp: 'M8 36l-3-20 10 8 9-14 9 14 10-8-3 20zM8 42h32M24 27a2 2 0 1 0 .01 0z' },
];

/** A railway, and which of the stations above are its own: `first` up to but not including `end`. */
export interface Route { id: string; name: string; tagline: string; first: number; end: number; /** 1 is main-line pace. */ pace: number; /** The language of its boards. */ lang: string; /** Weather it can have; the first is what you find on arrival. */ sky: RainLevel[]; /** The train that runs here, unless the passenger chooses another. */ train: TrainId; }
const MONSOON: RainLevel[] = ['steady', 'easing', 'downpour', 'fog', 'clear'];
export const ROUTES: Route[] = [
  { id: 'konkan', name: 'Konkan Railway', tagline: 'Paddy, palms and red rock, Roha to Goa', first: 0, end: 13, pace: 1, lang: 'mr', sky: MONSOON, train: 'express' },
  { id: 'nilgiri', name: 'Nilgiri Mountain Railway', tagline: 'Up through jungle and tea, into the mist', first: 13, end: 21, pace: 0.6, lang: 'ta', sky: MONSOON, train: 'toy' },
  { id: 'pamban', name: 'Pamban Line', tagline: 'Palmyra country, then a bridge over the sea', first: 21, end: 27, pace: 0.9, lang: 'ta', sky: MONSOON, train: 'express' },
  { id: 'desert', name: 'Desert Line', tagline: 'Dunes, camels and gold forts, Jodhpur to Jaisalmer', first: 27, end: 36, pace: 1, lang: 'hi', sky: ['clear', 'dust', 'fog', 'steady'], train: 'palace' },
  { id: 'kashmir', name: 'Kashmir Valley Railway', tagline: 'Snow peaks, orchards and lakes, by way of Srinagar', first: 36, end: 45, pace: 0.9, lang: 'ur', sky: ['snow', 'bright', 'clear', 'fog', 'steady'], train: 'vande' },
  { id: 'rajdhani', name: 'Rajdhani Route', tagline: 'New Delhi to Mumbai, through mustard fields and over the Chambal and the Narmada', first: 45, end: 54, pace: 1.2, lang: 'hi', sky: ['clear', 'fog', 'steady', 'easing', 'downpour'], train: 'rajdhani' },
  { id: 'ganga', name: 'Ganga Mail Route', tagline: 'Howrah to New Delhi, by Gaya, Varanasi and the great river', first: 54, end: 63, pace: 1.15, lang: 'hi', sky: ['fog', 'clear', 'steady', 'easing', 'downpour'], train: 'duronto' },
  { id: 'darjeeling', name: 'Darjeeling Himalayan Railway', tagline: 'The toy train, from the plains to Ghum and the snow mountains', first: 63, end: 71, pace: 0.55, lang: 'ne', sky: ['clear', 'fog', 'easing', 'steady', 'downpour'], train: 'toy' },
  { id: 'deccan', name: 'Deccan Queen Route', tagline: 'Mumbai to Pune, up the ghats among the waterfalls', first: 71, end: 79, pace: 1, lang: 'mr', sky: ['steady', 'easing', 'downpour', 'fog', 'clear'], train: 'queen' },
];
export const routeOf = (station: number): Route => ROUTES.find((r) => station < r.end) ?? ROUTES[0];

/** The weather asked for, if this railway ever has it. */
export const weatherAt = (station: number, w: RainLevel): RainLevel => { const { sky } = routeOf(station); return sky.includes(w) ? w : (w === 'easing' || w === 'downpour') && sky.includes('steady') ? 'steady' : sky[0]; };

export type Land = 'konkan' | 'goa' | 'jungle' | 'tea' | 'plain' | 'coast' | 'desert' | 'vale' | 'north' | 'city' | 'hima';

/** The script a name is painted in, for the browser to choose a typeface by. */
export const scriptOf = (local: string): string => (/[\u0980-\u09ff]/.test(local) ? 'bn' : /[\u0b80-\u0bff]/.test(local) ? 'ta' : /[\u0600-\u06ff]/.test(local) ? 'ur' : 'hi');

/** What lies between a station and the next one. Distances are metres from departure. */
export interface Leg {
  cycle: number;
  river: Span | null;
  tunnel: Span | null;
  /** The river is crossed on a tall viaduct. */
  high?: boolean;
  /** 0 to 1: how much of the country is palms and how much is villages. */
  palms: number;
  villages: number;
  /** Height of the hills, 1 being usual. */
  hills: number;
  land: Land;
  /** Something famous beside this stretch: how far along, and how far out. */
  sight?: { name: string; at: number; z: number };
}
export const LEGS: Leg[] = [
  { cycle: 2200, river: { from: 480, to: 760 }, tunnel: { from: 1420, to: 1620 }, palms: 0.4, villages: 0.6, hills: 1, land: 'konkan' },
  { cycle: 2500, river: { from: 1500, to: 1660 }, tunnel: { from: 640, to: 1000 }, palms: 0.2, villages: 0.4, hills: 1.45, land: 'konkan' },
  { cycle: 2300, river: { from: 460, to: 900 }, tunnel: { from: 1560, to: 1700 }, palms: 0.35, villages: 0.6, hills: 1.3, land: 'konkan' },
  { cycle: 2800, river: { from: 1900, to: 2080 }, tunnel: { from: 620, to: 1240 }, palms: 0.4, villages: 0.4, hills: 1.35, land: 'konkan' },
  { cycle: 2500, river: { from: 660, to: 740 }, tunnel: { from: 1500, to: 1720 }, high: true, palms: 0.45, villages: 0.4, hills: 1.3, land: 'konkan' },
  { cycle: 2200, river: { from: 700, to: 900 }, tunnel: { from: 1440, to: 1560 }, palms: 0.45, villages: 0.7, hills: 1, land: 'konkan' },
  { cycle: 2100, river: { from: 520, to: 720 }, tunnel: null, palms: 0.5, villages: 0.9, hills: 0.8, land: 'konkan' },
  { cycle: 2200, river: { from: 900, to: 1240 }, tunnel: null, palms: 0.85, villages: 0.6, hills: 0.7, land: 'konkan' },
  { cycle: 2300, river: { from: 560, to: 800 }, tunnel: { from: 1500, to: 1620 }, palms: 0.8, villages: 0.6, hills: 1.05, land: 'konkan' },
  { cycle: 2200, river: { from: 640, to: 960 }, tunnel: { from: 1540, to: 1660 }, palms: 0.7, villages: 0.7, hills: 0.9, land: 'goa' },
  { cycle: 2300, river: { from: 420, to: 1120 }, tunnel: null, palms: 0.9, villages: 0.7, hills: 0.5, land: 'goa' },
  { cycle: 2400, river: { from: 440, to: 1160 }, tunnel: { from: 1700, to: 1800 }, palms: 0.9, villages: 0.8, hills: 0.55, land: 'goa' },
  { cycle: 2400, river: { from: 500, to: 900 }, tunnel: { from: 1560, to: 1720 }, palms: 0.6, villages: 0.6, hills: 1, land: 'goa' },
  { cycle: 2000, river: { from: 420, to: 520 }, tunnel: { from: 1240, to: 1400 }, high: true, palms: 0.5, villages: 0.2, hills: 1.5, land: 'jungle' },
  { cycle: 1900, river: { from: 1200, to: 1290 }, tunnel: { from: 520, to: 660 }, high: true, palms: 0.2, villages: 0.1, hills: 1.75, land: 'jungle' },
  { cycle: 1900, river: { from: 900, to: 930 }, tunnel: null, palms: 0, villages: 0.6, hills: 1.3, land: 'tea' },
  { cycle: 1900, river: { from: 620, to: 650 }, tunnel: null, palms: 0, villages: 0.5, hills: 1.35, land: 'tea' },
  { cycle: 2000, river: { from: 1300, to: 1330 }, tunnel: { from: 640, to: 760 }, palms: 0, villages: 0.4, hills: 1.45, land: 'tea' },
  { cycle: 2100, river: { from: 520, to: 560 }, tunnel: null, palms: 0, villages: 0.6, hills: 1.4, land: 'tea' },
  { cycle: 1900, river: { from: 1100, to: 1300 }, tunnel: { from: 560, to: 660 }, palms: 0, villages: 0.7, hills: 1.25, land: 'tea' },
  { cycle: 2000, river: { from: 700, to: 730 }, tunnel: null, palms: 0, villages: 0.5, hills: 1.3, land: 'tea' },
  { cycle: 2200, river: { from: 700, to: 980 }, tunnel: null, palms: 0.6, villages: 0.7, hills: 0.1, land: 'plain' },
  { cycle: 2300, river: { from: 1300, to: 1500 }, tunnel: null, palms: 0.7, villages: 0.7, hills: 0.06, land: 'plain' },
  { cycle: 2400, river: { from: 1500, to: 1640 }, tunnel: null, palms: 0.7, villages: 0.5, hills: 0, land: 'coast' },
  { cycle: 3400, river: { from: 420, to: 2490 }, tunnel: null, palms: 0.7, villages: 0.4, hills: 0, land: 'coast' },
  { cycle: 2300, river: { from: 1200, to: 1300 }, tunnel: null, palms: 0.8, villages: 0.6, hills: 0, land: 'coast' },
  { cycle: 2300, river: { from: 1200, to: 1300 }, tunnel: null, palms: 0.8, villages: 0.6, hills: 0, land: 'coast' },
  { cycle: 2200, river: null, tunnel: null, palms: 0.3, villages: 0.8, hills: 0.1, land: 'desert' },
  { cycle: 2300, river: null, tunnel: null, palms: 0.3, villages: 0.5, hills: 0.1, land: 'desert' },
  { cycle: 2400, river: null, tunnel: null, palms: 0.2, villages: 0.4, hills: 0.1, land: 'desert' },
  { cycle: 2300, river: null, tunnel: null, palms: 0.25, villages: 0.5, hills: 0.1, land: 'desert' },
  { cycle: 2500, river: { from: 700, to: 900 }, tunnel: null, palms: 0.2, villages: 0.4, hills: 0.1, land: 'desert' },
  { cycle: 2300, river: null, tunnel: null, palms: 0.2, villages: 0.5, hills: 0.1, land: 'desert' },
  { cycle: 2400, river: null, tunnel: null, palms: 0.15, villages: 0.5, hills: 0.1, land: 'desert' },
  { cycle: 2600, river: null, tunnel: null, palms: 0.1, villages: 0.3, hills: 0.1, land: 'desert' },
  { cycle: 2400, river: null, tunnel: null, palms: 0.2, villages: 0.5, hills: 0.1, land: 'desert' },
  { cycle: 2900, river: { from: 2100, to: 2180 }, tunnel: { from: 420, to: 1500 }, palms: 0.2, villages: 0.4, hills: 2.1, land: 'vale' },
  { cycle: 2200, river: { from: 700, to: 800 }, tunnel: null, palms: 0.4, villages: 0.7, hills: 1.8, land: 'vale' },
  { cycle: 2300, river: { from: 520, to: 720 }, tunnel: null, palms: 0.45, villages: 0.7, hills: 1.6, land: 'vale' },
  { cycle: 2200, river: { from: 900, to: 1080 }, tunnel: null, palms: 0.35, villages: 0.6, hills: 1.5, land: 'vale' },
  { cycle: 2300, river: { from: 1300, to: 1480 }, tunnel: null, palms: 0.4, villages: 0.9, hills: 1.5, land: 'vale' },
  { cycle: 2500, river: { from: 520, to: 1240 }, tunnel: null, palms: 0.4, villages: 0.8, hills: 1.6, land: 'vale' },
  { cycle: 2300, river: { from: 600, to: 900 }, tunnel: null, palms: 0.5, villages: 0.6, hills: 1.5, land: 'vale' },
  { cycle: 2300, river: { from: 1200, to: 1400 }, tunnel: null, palms: 0.35, villages: 0.6, hills: 1.7, land: 'vale' },
  { cycle: 2300, river: { from: 800, to: 980 }, tunnel: null, palms: 0.35, villages: 0.6, hills: 1.8, land: 'vale' },
  { cycle: 2400, river: { from: 1500, to: 1580 }, tunnel: null, palms: 0.1, villages: 0.8, hills: 0, land: 'north' },
  { cycle: 2500, river: { from: 1100, to: 1220 }, tunnel: null, palms: 0.1, villages: 0.7, hills: 0.12, land: 'north' },
  { cycle: 2500, river: { from: 1300, to: 1720 }, tunnel: null, high: true, palms: 0.12, villages: 0.4, hills: 0.75, land: 'north' },
  { cycle: 2600, river: { from: 1500, to: 1580 }, tunnel: { from: 620, to: 820 }, palms: 0.12, villages: 0.4, hills: 0.8, land: 'north' },
  { cycle: 2500, river: { from: 900, to: 1000 }, tunnel: { from: 1500, to: 1620 }, palms: 0.15, villages: 0.5, hills: 0.7, land: 'north' },
  { cycle: 2700, river: { from: 760, to: 1620 }, tunnel: null, palms: 0.35, villages: 0.7, hills: 0.05, land: 'north' },
  { cycle: 2500, river: { from: 700, to: 1060 }, tunnel: null, palms: 0.5, villages: 0.7, hills: 0.12, land: 'north' },
  { cycle: 2200, river: { from: 1100, to: 1300 }, tunnel: null, palms: 0.3, villages: 1, hills: 0.4, land: 'city' },
  { cycle: 2200, river: null, tunnel: null, palms: 0.3, villages: 1, hills: 0.2, land: 'city' },
  { cycle: 2400, river: { from: 600, to: 760 }, tunnel: null, palms: 0.75, villages: 0.8, hills: 0, land: 'north' },
  { cycle: 2300, river: { from: 1200, to: 1300 }, tunnel: null, palms: 0.55, villages: 0.8, hills: 0, land: 'north' },
  { cycle: 2500, river: { from: 1100, to: 1220 }, tunnel: { from: 560, to: 700 }, palms: 0.15, villages: 0.4, hills: 0.9, land: 'north' },
  { cycle: 2400, river: { from: 1200, to: 1360 }, tunnel: null, palms: 0.15, villages: 0.6, hills: 0.35, land: 'north' },
  { cycle: 3200, river: { from: 480, to: 1780 }, tunnel: null, sight: { name: 'ghats', at: 1712, z: 104 }, palms: 0.12, villages: 0.6, hills: 0.12, land: 'north' },
  { cycle: 2500, river: { from: 1000, to: 1500 }, tunnel: null, sight: { name: 'ghats', at: 1432, z: 104 }, palms: 0.1, villages: 0.8, hills: 0, land: 'north' },
  { cycle: 2400, river: { from: 760, to: 1160 }, tunnel: null, palms: 0.08, villages: 0.7, hills: 0, land: 'north' },
  { cycle: 2500, river: { from: 900, to: 1000 }, tunnel: null, palms: 0.08, villages: 0.8, hills: 0, land: 'north' },
  { cycle: 2400, river: { from: 1200, to: 1280 }, tunnel: null, palms: 0.08, villages: 0.9, hills: 0, land: 'north' },
  { cycle: 2000, river: { from: 900, to: 1060 }, tunnel: null, palms: 0.3, villages: 0.4, hills: 0.8, land: 'tea' },
  { cycle: 1900, river: { from: 1100, to: 1160 }, tunnel: null, palms: 0.2, villages: 0.2, hills: 1.4, land: 'jungle' },
  { cycle: 1900, river: { from: 1000, to: 1060 }, tunnel: null, high: true, palms: 0.1, villages: 0.2, hills: 1.6, land: 'jungle' },
  { cycle: 1900, river: { from: 1240, to: 1290 }, tunnel: null, palms: 0, villages: 0.5, hills: 1.3, land: 'hima' },
  { cycle: 1900, river: { from: 1300, to: 1330 }, tunnel: null, palms: 0, villages: 0.6, hills: 1.35, land: 'hima' },
  { cycle: 1900, river: { from: 900, to: 930 }, tunnel: null, palms: 0, villages: 0.5, hills: 1.3, land: 'hima' },
  { cycle: 2000, river: null, tunnel: null, palms: 0, villages: 0.8, hills: 1.4, land: 'hima' },
  { cycle: 2000, river: null, tunnel: null, palms: 0, villages: 0.8, hills: 1.4, land: 'hima' },
  { cycle: 2100, river: null, tunnel: null, palms: 0.35, villages: 1, hills: 0.05, land: 'city' },
  { cycle: 2200, river: { from: 1100, to: 1360 }, tunnel: null, palms: 0.35, villages: 1, hills: 0.3, land: 'city' },
  { cycle: 2300, river: { from: 900, to: 1060 }, tunnel: null, palms: 0.4, villages: 0.6, hills: 0.9, land: 'konkan' },
  { cycle: 2700, river: { from: 1500, to: 1590 }, tunnel: { from: 560, to: 860 }, high: true, palms: 0.15, villages: 0.2, hills: 1.7, land: 'jungle' },
  { cycle: 2300, river: { from: 900, to: 960 }, tunnel: { from: 1300, to: 1480 }, palms: 0.1, villages: 0.5, hills: 1.5, land: 'konkan' },
  { cycle: 2400, river: { from: 1000, to: 1120 }, tunnel: null, palms: 0.1, villages: 0.6, hills: 0.8, land: 'north' },
  { cycle: 2200, river: { from: 700, to: 860 }, tunnel: null, palms: 0.2, villages: 1, hills: 0.4, land: 'city' },
  { cycle: 2200, river: { from: 900, to: 1000 }, tunnel: null, palms: 0.2, villages: 1, hills: 0.4, land: 'city' },
];

export function nextStationIndex(index: number): number {
  const r = routeOf(index); return index + 1 < r.end ? index + 1 : r.first;
}
