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
    href: 'https://rostoveparhia.ru/blagochinie/%d1%81%d0%b5%d0%b2%d0%b5%d1%80%d0%be-%d0%b7%d0%b0%d0%bf%d0%b0%d0%b4%d0%bd%d0%be%d0%b5-%d0%b1%d0%bb%d0%b0%d0%b3%d0%be%d1%87%d0%b8%d0%bd%d0%b8%d0%b5-%d1%80%d0%be%d1%81%d1%82%d0%be%d0%b2-%d0%bd%d0%b0/',
    category: 'official',
    domain: 'rostoveparhia.ru/blagochinie',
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
