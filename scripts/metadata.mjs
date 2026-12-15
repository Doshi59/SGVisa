import { escape } from '../src/shared.js';

const titles = {
  'index.html': 'Visa Guidance for Indian Passport Holders Worldwide',
  'about.html': 'About Shiksha Guide | Visa and Travel Guidance',
  'guides.html': 'Study Abroad & Visa Preparation Guides',
  'faqs.html': 'Visa & Study Abroad FAQs',
  'contact.html': 'Contact the Visa Hub in Surat',
  'study.html': 'Study Abroad & Programme Finder',
};

export function pageMetadata({ title, description, origin, path, privatePage = false }) {
  const address = origin && !privatePage ? origin + path : '';
  const schema = {
    '@context': 'https://schema.org', '@type': 'WebPage', name: title, description,
    ...(address && { url: address }),
    publisher: {
      '@type': 'Organization', name: 'Shiksha Guide', url: 'https://www.shikshaguide.in/',
      telephone: '+919924619959', email: 'chirag@shikshaguide.in',
      ...(origin && {logo: origin + '/assets/sg-logo.png'}),
      address: { '@type': 'PostalAddress', streetAddress: 'C6, 1812, The Junomoneta Tower, Opp. Pal RTO, Pal Gam',
        addressLocality: 'Surat', addressRegion: 'Gujarat', postalCode: '395009', addressCountry: 'IN' }
    }
  };
  return '<meta name="twitter:card" content="summary">' +
    (address ? '<link rel="canonical" href="' + escape(address) + '"><meta property="og:url" content="' +
      escape(address) + '"><meta property="og:image" content="' + escape(origin) + '/assets/sg-logo.png">' : '') +
    (privatePage ? '' : '<script type="application/ld+json">' + JSON.stringify(schema).replaceAll('<', '\\u003c') + '</script>');
}

export function legacyMetadata(html, name, origin) {
  const path = name === 'index.html' ? '/' : '/' + name;
  const title = titles[name] ? titles[name] + ' | Shiksha Guide' : null;
  return html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, head => {
    if (name === 'index.html') head = head.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g,
      '$1Visa and study abroad support for Indian passport holders in India and overseas. Plan family visits to Canada or a visitor visa while studying in the US or UK.').replace('</head>', '<link rel="preload" as="image" href="/airport.webp"></head>');
    if (title) {
      head = head.replace(/<title>.*?<\/title>/i, '<title>' + escape(title) + '</title>')
        .replace(/<meta property="og:title"[^>]*>/i, '<meta property="og:title" content="' + escape(title) + '">');
    }
    const decode = s => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
    const heading = title || decode(head.match(/<title>(.*?)<\/title>/i)?.[1] || 'Shiksha Guide');
    const description = decode(head.match(/<meta name="description" content="([^"]*)"/i)?.[1] || heading);
    head = head.replace(/<link rel="canonical"[^>]*>|<meta (?:property="og:(?:url|image)"|name="twitter:card")[^>]*>/gi, '')
      .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, block =>
        block.includes('"@type":"Organization"') ? '' : block)
      .replaceAll('https://visa.shikshaguide.in/', (origin || '') + '/');
    if (!origin || name === 'student-plan.html' || name === '404.html' || /^SG[_-]/.test(name)) {
      head = head.replace(/<meta[^>]+name=["']robots["'][^>]*>/gi, '')
        .replace('</head>', '<meta name="robots" content="noindex,nofollow"></head>');
    }
    return head.replace('</head>', () => pageMetadata({ title: heading, description, path, origin,
      privatePage: name === 'student-plan.html' || name === '404.html' }) + '</head>');
  });
}
