const features = [
  ['CA', 'Canada', 'Study, visit, family and work permits', '/visa-ca.html', 'Toronto skyline', 'Runner1928', 'CN_Tower_Toronto_Canada_and_Rogers_Centre.jpg'],
  ['US', 'United States', 'B1/B2 visitor and F-1 student visas', '/visa-us.html', 'Statue of Liberty', 'Andrew Maiman', 'Statue_of_Liberty_from_front.jpg'],
];

export const servicesTitle = 'Visa Services from India | Visitor, Study, Family & Work | Shiksha Guide';
export const servicesDescription = 'Find Shiksha Guide visa application support by country or visa type. Browse visitor, study, family and work visa support, then check services for your destination.';

export function servicesView(media) {
  const featured = features.map(([code, name, summary, href]) =>
    '<figure class="sx-feature"><a href="' + href + '" data-sx-country="' + code + '"' +
    ' class="sx-feature-link">' +
    (media ? '<img class="sx-landmark" src="/staging-destination-media/photos/' + code.toLowerCase() +
      '.jpg" width="900" height="600" alt="" decoding="async">' : '') +
    '<span class="sx-feature-copy">' +
    (media ? '<img class="sx-flag" src="/staging-destination-media/flags/' + code.toLowerCase() +
      '.svg" width="30" height="20" alt="">' : '') +
    '<strong>' + name + '</strong><span>' + summary + '</span></span><span class="sx-arrow" aria-hidden="true">↗</span></a>' +
    '</figure>').join('');
  return '<div id="services-experience" class="sx">' +
    '<div class="sx-hero"><div class="shell sx-hero-layout"><div class="sx-intro">' +
    '<h1>Visa services for Indian travellers</h1>' +
    '<p>Choose a destination or a visa type to see how Shiksha Guide can help you apply.</p>' +
    '<a class="sx-primary" href="#visa-service-list">See all visa services ↓</a>' +
    '</div><div class="sx-featured" aria-label="Featured destinations">' + featured + '</div></div></div>' +
    '<div class="shell sx-body"><section id="visa-service-list" class="sx-explorer" aria-labelledby="visa-service-title">' +
    '<h2 id="visa-service-title">Visa services we offer</h2><div id="sx-service-overview"><p>Browse <a href="/service-catalogue/">all available visa services</a>.</p></div></section>' +
    '<section id="find-services" class="sx-explorer" aria-labelledby="sx-title">' +
    '<h2 id="sx-title">Find your visa service</h2><p><a href="/visa-finder/">Browse visas by destination</a></p>' +
    '<div id="sx-controls"><p><a href="/service-catalogue/">Browse the service catalogue</a> or <a href="/contact.html">contact Shiksha Guide</a>.</p></div>' +
    '<div id="sx-results"></div></section>' +
    '<section class="sx-travel" aria-label="Entry rules and travel preparation">' +
    '<a href="/indian-passport-entry/"><strong>Visa-free and visa on arrival</strong><span>Check short-visit entry options for an Indian passport.</span><span class="sx-arrow" aria-hidden="true">↗</span></a>' +
    '<a href="/travel-essentials/"><strong>Travel Help</strong><span>Prepare your documents, baggage and airport checklist.</span><span class="sx-arrow" aria-hidden="true">↗</span></a>' +
    '</section>' +
    (media ? '<details class="sx-credits" style="margin:24px 0;font-size:14px"><summary style="cursor:pointer">Photo credits</summary>' +
      features.map(([, name, , , landmark, author, file]) =>
        '<p>' + name + ' · <a href="https://commons.wikimedia.org/wiki/File:' + file + '">' + landmark + ' · ' + author +
        '</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a> · Resized</p>').join('') +
      '</details>' : '') + '</div></div>';
}

export function contactView() {
  return '<div class="sx sx-contact"><div class="sx-hero"><div class="shell sx-contact-heading">' +
    '<h1>Contact Shiksha Guide Visa Hub</h1><p>Ask about a visa service or tell us about your trip.</p></div></div>' +
    '<div class="shell sx-contact-layout"><section class="sx-explorer" id="enquiry" aria-labelledby="contact-enquiry-title">' +
    '<h2 id="contact-enquiry-title">Send a visa enquiry</h2><div data-visa-contact>' +
    '<a href="/enquire/">Open the enquiry form</a></div></section>' +
    '<section aria-labelledby="contact-office-title"><h2 id="contact-office-title">Surat office</h2>' +
    '<p><a href="tel:+919924619959">+91 99246 19959</a><br><a href="mailto:chirag@shikshaguide.in">chirag@shikshaguide.in</a></p>' +
    '<address>C6, 1812, The Junomoneta Tower, Opp. Pal RTO, Pal Gam, Surat, Gujarat – 395009</address>' +
    '<p>Monday–Saturday, 10:30 AM–7:30 PM<br>Sunday by appointment only. Please book at least one hour in advance.</p></section></div></div>';
}
