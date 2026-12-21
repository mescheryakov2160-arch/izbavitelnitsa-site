export interface ResourceItem {
  title: string;
  description: string;
  href: string;
  category: 'official' | 'media';
  domain: string;
}

export const resourcesList: ResourceItem[] = [
  {
    title: 'Русская Православная Церковь',
    description: 'Официальный сайт Московского Патриархата: документы, заявления, хроника служения Патриарха.',
    href: 'https://patriarchia.ru',
    category: 'official',
    domain: 'patriarchia.ru',
  },
  {
    title: 'Ростовская-на-Дону епархия',
    description: 'Официальный портал Донской митрополии: новости епархии, расписание архиерейских богослужений, храмы.',
    href: 'https://rostoveparhia.ru',
    category: 'official',
    domain: 'rostoveparhia.ru',
  },
  {
    title: 'Северо-Западное благочиние',
    description: 'Новости и приходская жизнь храмов Северо-Западного благочиния города Ростова-на-Дону.',
    href: 'https://szb-rostov.ru',
    category: 'official',
    domain: 'szb-rostov.ru',
  },
  {
    title: 'Азбука веры',
    description: 'Крупнейшая православная энциклопедия, библиотека святоотеческих трудов, молитвослов и видео.',
    href: 'https://azbyka.ru',
    category: 'media',
    domain: 'azbyka.ru',
  },
  {
    title: 'Православие.Ru',
    description: 'Ежедневное интернет-издание: новости церковной жизни, проповеди, статьи о вере и истории.',
    href: 'https://pravoslavie.ru',
    category: 'media',
    domain: 'pravoslavie.ru',
  },
  {
    title: 'Журнал «Фома»',
    description: 'Культурно-просветительский журнал о Православии, семье, воспитании детей и ответы священников.',
    href: 'https://foma.ru',
    category: 'media',
    domain: 'foma.ru',
  },
];
