import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { LegalTable, LegalTableRow } from '../../components/legal-table/legal-table';
import { LanguageService } from '../../services/language';

/**
 * Legal text is verbatim from docs/legal-source/privacy-policy.docx and exists in
 * English only, so it lives here rather than in the i18n files.
 */
@Component({
  selector: 'app-privacy-policy',
  imports: [TranslateModule, LegalTable],
  templateUrl: './privacy-policy.html',
  styleUrl: './privacy-policy.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyPolicy {
  private languageService = inject(LanguageService);

  readonly showLanguageNotice = computed(() => this.languageService.current() !== 'en');

  // Split so the compiled bundle holds no plain address for scrapers
  readonly email = ['betsles', 'myblessing.co.za'].join('@');
  readonly phone = ['+27 (0)83', '881', '1734'].join(' ');
  readonly telHref = 'tel:' + ['+27', '83', '881', '1734'].join('');

  readonly collectedHeadings: LegalTableRow = ['Who', 'Personal information'];
  readonly collected: LegalTableRow[] = [
    [
      'Guests (including everyone staying in the unit)',
      'Full name, ID or passport number, nationality, contact details (phone, email, address), vehicle registration, arrival and departure dates, unit booked, number of adults and children, payment and invoicing details, correspondence with us, reviews and feedback',
    ],
    [
      'Guests, where you choose to tell us',
      'Dietary needs, allergies, accessibility or medical requirements, religious preferences (these can be special personal information, see section 7)',
    ],
    [
      'Prospective guests and enquirers',
      'Name, contact details, intended dates and the content of your enquiry',
    ],
    [
      'Suppliers and service providers',
      'Names of contact persons, contact details, banking details, contract and invoice information',
    ],
    [
      'Website visitors',
      'Information you submit through a contact or booking form, and technical data such as IP address, browser type and pages visited (see section 7)',
    ],
  ];

  readonly channelHeadings: LegalTableRow = ['Channel', 'What happens'];
  readonly channels: LegalTableRow[] = [
    [
      'Booking.com, Airbnb and Lekkeslaap',
      'The platform collects your details under its own privacy policy and passes us what we need to manage your stay (name, dates, guest numbers, contact or messaging details, special requests). Messages you send us through the platform are kept on that platform.',
    ],
    [
      'Google (Business Profile, Maps, Search)',
      'We receive the enquiries, messages and reviews you send us through Google.',
    ],
    [
      'Direct and private bookings',
      'You give us your details by phone, email, WhatsApp, our website or in person, including bookings made through referrals.',
    ],
    [
      'On arrival',
      'You complete our guest registration form, which we are required to keep by law.',
    ],
  ];

  readonly purposeHeadings: LegalTableRow = ['Purpose', 'Legal ground (POPIA s11(1))'];
  readonly purposes: LegalTableRow[] = [
    [
      'Answering enquiries, taking and confirming bookings, and communicating before, during and after your stay',
      'Needed to conclude or perform our contract with you',
    ],
    [
      'Providing the accommodation and any services you ask for, including special requirements',
      'Contract; your consent for special personal information',
    ],
    [
      'Taking payments, issuing invoices and keeping accounting and tax records',
      'Contract; legal obligation (tax and company law)',
    ],
    [
      'Keeping the guest register of persons accommodated',
      'Legal obligation (Immigration Act 13 of 2002)',
    ],
    [
      'Keeping guests, the property and our staff safe, and dealing with incidents, damage or disputes',
      'Our legitimate interest and yours; establishing or defending legal claims',
    ],
    ['Managing suppliers and service providers', 'Contract'],
    ['Responding to reviews and improving our service', 'Our legitimate interest'],
    ['Sending news and special offers', 'Your consent, or as a past guest (see below)'],
    ['Complying with the law, court orders and requests from authorities', 'Legal obligation'],
  ];

  readonly recipientHeadings: LegalTableRow = ['Recipient', 'Why'];
  readonly recipients: LegalTableRow[] = [
    [
      'Booking.com, Airbnb, Lekkeslaap and Google',
      'To manage bookings, messages and reviews made through them. Each platform is a separate responsible party with its own privacy policy.',
    ],
    ['Banks and payment processors', 'To receive payments and process refunds'],
    [
      'Our accountant, auditors and attorneys',
      'To keep our books, meet tax duties and obtain legal advice',
    ],
    [
      'IT, email, messaging and cloud storage providers',
      'To store our records and communicate with you',
    ],
    ['Insurers', 'To manage claims for damage, injury or loss'],
    [
      'SARS, the Department of Home Affairs, SAPS and other authorities',
      'Only where the law requires it or a lawful request is made',
    ],
  ];

  readonly retentionHeadings: LegalTableRow = ['Record', 'Retention period'];
  readonly retention: LegalTableRow[] = [
    [
      'Invoices, payment and accounting records',
      '7 years (Companies Act 71 of 2008; Tax Administration Act 28 of 2011)',
    ],
    ['Booking records and guest registration forms', '5 years after your stay'],
    ['Supplier contracts and records', '7 years after the relationship ends'],
    ['Enquiries that did not lead to a booking', '12 months'],
    ['Marketing list', 'Until you opt out; we then keep only what we need to stop contacting you'],
    ['CCTV footage', '30 days, unless needed for an incident or claim'],
  ];
}
