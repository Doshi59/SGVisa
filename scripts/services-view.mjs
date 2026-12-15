export const servicesTitle = 'Visa Services from India | Visitor, Study, Family & Work | Shiksha Guide';
export const servicesDescription = 'Find Shiksha Guide visa application support by country or visa type. Browse visitor, study, family and work visa support, then check services for your destination.';

export function servicesView() {
  return '<div id="services-experience" class="sx">' +
    '<div class="sx-hero hero-services"><div class="shell sx-global-intro"><div class="sx-intro">' +
    '<div class="eyebrow">Visa services</div><h1>What brings <em>you abroad?</em></h1>' +
    '<p>Visiting family, studying or travelling for work? Explore the support available for your destination.</p>' +
    '<a class="sx-primary" href="#visa-service-list">Explore destinations ↓</a>' +
    '</div></div></div>' +
    '<div class="shell sx-body"><section id="visa-service-list" class="sx-explorer" aria-labelledby="visa-service-title">' +
    '<h2 id="visa-service-title">Visa services we offer</h2><div id="sx-service-overview"><p>Browse <a href="/service-catalogue/">all available visa services</a>.</p></div></section>' +
    '<section id="find-services" class="sx-explorer" aria-labelledby="sx-title">' +
    '<h2 id="sx-title">Find your visa service</h2><p><a href="/visa-finder/">Find visa requirements</a></p>' +
    '<div id="sx-controls"><p><a href="/service-catalogue/">Browse the service catalogue</a> or <a href="/contact.html">contact Shiksha Guide</a>.</p></div>' +
    '<div id="sx-results"></div></section>' +
    '<section class="sx-travel" aria-label="Entry rules and travel preparation">' +
    '<a href="/indian-passport-entry/"><strong>Worldwide visitor entry</strong><span>Visa-free, arrival, ETA, eVisa and regular visa routes.</span><span class="sx-arrow" aria-hidden="true">↗</span></a>' +
    '<a href="/travel-essentials/"><strong>Travel Help</strong><span>Prepare your documents, baggage and airport checklist.</span><span class="sx-arrow" aria-hidden="true">↗</span></a>' +
    '</section>' +
    '</div></div>';
}

export function contactView() {
  return '<div class="sx sx-contact"><div class="sx-hero hero-contact"><div class="shell sx-contact-heading">' +
    '<div class="eyebrow">Contact Shiksha Guide</div><h1>Have a visa <em>question?</em></h1><p>Tell us where you’re going and what you need help with. Our Surat team can guide you by phone or WhatsApp.</p><a class="sx-primary" href="https://wa.me/919924619959">Message us on WhatsApp →</a></div></div>' +
    '<div class="shell sx-contact-layout"><section class="sx-explorer" id="enquiry" aria-labelledby="contact-enquiry-title">' +
    '<h2 id="contact-enquiry-title">Send a visa enquiry</h2><div data-visa-contact>' +
    '<a href="/enquire/">Open the enquiry form</a></div></section>' +
    '<section aria-labelledby="contact-office-title"><h2 id="contact-office-title">Surat office</h2>' +
    '<p><a href="tel:+919924619959">+91 99246 19959</a><br><a href="mailto:chirag@shikshaguide.in">chirag@shikshaguide.in</a></p>' +
    '<address>C6, 1812, The Junomoneta Tower, Opp. Pal RTO, Pal Gam, Surat, Gujarat – 395009</address>' +
    '<p>Monday–Saturday, 10:30 AM–7:30 PM<br>Sunday by appointment only. Please book at least one hour in advance.</p></section></div></div>';
}
