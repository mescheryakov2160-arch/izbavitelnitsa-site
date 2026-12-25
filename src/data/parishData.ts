import type { ImageMetadata } from 'astro';

// Автоматически импортируем все изображения из src/assets/images/parish/
const parishImages = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/images/parish/*.{webp,jpg,jpeg,png}',
  { eager: true }
);

const getAsset = (fileName: string): ImageMetadata | string => {
  const match = parishImages[`../assets/images/parish/${fileName}`];
  return match ? match.default : `/images/parish/${fileName}`;
};

// Вспомогательная функция для разделения заголовка на 2 части для компонента Heading
export const formatHeadingParts = (fullTitle: string) => {
  const [firstWord, ...restWords] = fullTitle.trim().split(/\s+/);
  return {
    first: firstWord || '',
    accent: restWords.join(' '),
  };
};

export interface ParishItem {
  slug: string;
  title: string;
  image: ImageMetadata | string;
  shortDesc: string;
  content: string;
}

export const parishSummary = {
  title: 'Наш Приход',
  linkText: 'Все о приходе →',
  linkHref: '/parish',
  image: getAsset('parish.jpg'),
  description:
    'Храм в честь иконы Божией Матери «Избавительница» возведен на территории Научно-исследовательского института акушерства и педиатрии Ростовского-на-Дону государственного медицинского университета Минздрава России. Приход был организован в 2010 году, основной целью которого, на тот момент, было строительство храма. В настоящее время в храме продолжаются отделочные работы, наполняющие пространство особой атмосферой, а рядом благоустраивается территория — с каждым днём она становится всё уютнее и приветливее для прихожан. На территории храма работает «Церковная лавка», организованы и функционируют Воскресная школа для детей и катехизаторские беседы для взрослых прихожан. В храме совершаются регулярные богослужения, наполняя святое пространство молитвой, благодатью и духовным светом.',
};

export const parishCards: ParishItem[] = [
  {
    slug: 'istoriya-prihoda',
    title: 'История Прихода',
    image: getAsset('history.webp'),
    shortDesc: 'Летопись основания храма, этапы строительства и возрождения приходской жизни.',
    content: '<p>Здесь размещается подробный рассказ об истории основания и развития нашего прихода...</p>',
  },
  {
    slug: 'istoriya-ikony',
    title: 'История иконы',
    image: getAsset('icon.webp'),
    shortDesc: 'Сведения о главной святыне храма, её обретении и почитании.',
    content: '<p>Здесь размещается история храмовой иконы и святынь прихода...</p>',
  },
  {
    slug: 'duhovenstvo-hrama',
    title: 'Духовенство храма',
    image: getAsset('clergy.webp'),
    shortDesc: 'Сведения о настоятеле и штатных клириках нашего храма.',
    content: '',
  },
  {
    slug: 'raspisanie-bogosluzheniy',
    title: 'Расписание богослужений',
    image: getAsset('schedule.webp'),
    shortDesc: 'Актуальное расписание Литургий, всенощных бдений, молебнов и панихид.',
    content: '',
  },
  {
    slug: 'voskresnaya-shkola',
    title: 'Воскресная школа',
    image: getAsset('sunday-school.webp'),
    shortDesc: 'Занятия для детей и взрослых, творческие кружки и изучение Закона Божия.',
    content: '<p>Расписание занятий, возрастные группы и программа обучения в воскресной школе...</p>',
  },
  {
    slug: 'socialnoe-sluzhenie',
    title: 'Социальное служение',
    image: getAsset('social_service.webp'),
    shortDesc: 'Помощь нуждающимся, многодетным семьям, пожилым и одиноким людям.',
    content: '<p>Направления социальной и благотворительной деятельности прихода...</p>',
  },
  {
    slug: 'svyatyni-hrama',
    title: 'Святыни храма',
    image: getAsset('temple_shrine.webp'),
    shortDesc: 'Чтимые образы и ковчеги с частицами мощей святых угодников Божиих.',
    content: '<p>Подробное описание святынь, пребывающих в нашем храме...</p>',
  },
  {
    slug: 'molodezhnyy-klub',
    title: 'Молодёжный клуб',
    image: getAsset('youth_club.webp'),
    shortDesc: 'Евангельские беседы, паломнические поездки и волонтёрские проекты молодёжи.',
    content: '<p>Информация о встречах и мероприятиях приходского молодёжного объединения...</p>',
  },
];
